import hashlib
from django.db import transaction
from django.db.models import F
from rest_framework import serializers

from .exceptions import StorageQuotaExceeded
from .models import File, PhysicalFile
from users.models import UserProfile

# ==============================================================================
# READ SERIALIZER (For GET requests)
# ==============================================================================

class FileSerializer(serializers.ModelSerializer):
    """
    Serializer for reading file data. It is carefully structured to match the
    API contract for GET /api/files/ and GET /api/files/{id}/.
    """
    file = serializers.FileField(source='physical_file.file', read_only=True)
    file_type = serializers.CharField(source='physical_file.file_type', read_only=True)
    size = serializers.IntegerField(source='physical_file.size', read_only=True)
    file_hash = serializers.CharField(source='physical_file.file_hash', read_only=True)
    user_id = serializers.CharField(source='user.username', read_only=True)
    
    # This field is added via annotation in the viewset's queryset for efficiency.
    reference_count = serializers.IntegerField(read_only=True)
    
    original_file = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = File
        fields = [
            'id', 'file', 'original_filename', 'file_type', 'size',
            'uploaded_at', 'user_id', 'file_hash', 'reference_count',
            'is_reference', 'original_file'
        ]
        read_only_fields = fields

# ==============================================================================
# WRITE SERIALIZER (For POST requests)
# ==============================================================================

class FileUploadSerializer(serializers.ModelSerializer):
    """

    Serializer for handling file uploads (write-only). It encapsulates all the
    complex business logic: hashing, quota checks, and deduplication.
    """
    file = serializers.FileField(write_only=True, required=True)

    class Meta:
        model = File
        fields = ('file', 'original_filename')

    def validate(self, attrs):
        """
        Performs all pre-creation checks before hitting the database.
        """
        uploaded_file = attrs['file']
        user = self.context['request'].user

        # 1. Calculate file hash
        hasher = hashlib.sha256()
        for chunk in uploaded_file.chunks():
            hasher.update(chunk)
        file_hash = hasher.hexdigest()
        uploaded_file.seek(0)  # Rewind file for saving

        attrs['file_hash'] = file_hash
        attrs['file_size'] = uploaded_file.size
        attrs['file_type'] = uploaded_file.content_type or 'application/octet-stream'
        
        # 2. Check for storage quota if it's a new physical file
        is_new_physical_file = not PhysicalFile.objects.filter(file_hash=file_hash).exists()
        if is_new_physical_file:
            profile = user.profile
            if profile.storage_used + uploaded_file.size > profile.storage_limit:
                # Use a specific error code that the exception handler can't mistake
                raise StorageQuotaExceeded()

        return attrs

    def create(self, validated_data):
        """
        Creates the database records atomically. Handles both new files and duplicates.
        """
        user = self.context['request'].user
        file_hash = validated_data['file_hash']
        
        # Use a transaction to ensure all or nothing
        with transaction.atomic():
            # 1. Get or Create the PhysicalFile (core of deduplication)
            physical_file, created = PhysicalFile.objects.get_or_create(
                file_hash=file_hash,
                defaults={
                    'file': validated_data['file'],
                    'size': validated_data['file_size'],
                    'file_type': validated_data['file_type'],
                    'uploader': user
                }
            )

            # 2. If it's a brand new physical file, update the uploader's storage usage
            if created:
                UserProfile.objects.filter(user=user).update(storage_used=F('storage_used') + physical_file.size)

            # 3. Create the user's File reference
            is_reference = not created
            original_file_instance = None
            if is_reference:
                # Find the original file entry to link to
                original_file_instance = File.objects.filter(
                    physical_file=physical_file, 
                    is_reference=False
                ).first()

            file_instance = File.objects.create(
                user=user,
                physical_file=physical_file,
                original_filename=validated_data['original_filename'],
                is_reference=is_reference,
                original_file=original_file_instance
            )

        return file_instance

# ==============================================================================
# STATS SERIALIZER
# ==============================================================================

class StorageStatsSerializer(serializers.Serializer):
    """Serializer for validating and presenting storage statistics."""
    user_id = serializers.CharField()
    total_storage_used = serializers.IntegerField()
    original_storage_used = serializers.IntegerField()
    storage_savings = serializers.IntegerField()
    savings_percentage = serializers.FloatField()