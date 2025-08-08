from django.db import transaction
from django.db.models import Sum, Count, F
from rest_framework import viewsets, status, mixins
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter
from django_filters.rest_framework import DjangoFilterBackend

from .models import File, PhysicalFile
from users.models import UserProfile
from .serializers import FileSerializer, FileUploadSerializer, StorageStatsSerializer
from .auth import UserIdHeaderAuthentication
from .throttling import ConfigurableBurstRateThrottle
from .filters import FileFilter

class FileViewSet(mixins.CreateModelMixin,
                  mixins.RetrieveModelMixin,
                  mixins.DestroyModelMixin,
                  mixins.ListModelMixin,
                  viewsets.GenericViewSet):
    """
    ViewSet to handle all file-related operations: upload, list, retrieve, delete.
    """
    # Use custom auth and throttle classes
    authentication_classes = [UserIdHeaderAuthentication]
    throttle_classes = [ConfigurableBurstRateThrottle]
    permission_classes = [IsAuthenticated]

    # Configure filtering and search
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_class = FileFilter
    search_fields = ['original_filename'] # Enables ?search=...

    def get_queryset(self):
        """
        Dynamically construct the queryset for the current user.
        - `select_related` optimizes by pre-fetching related objects in a single query.
        - `annotate` calculates the reference_count on the database for efficiency.
        """
        if getattr(self, 'swagger_fake_view', False): # For schema generation
            return File.objects.none()
            
        return File.objects.filter(user=self.request.user)\
            .select_related('physical_file', 'user')\
            .annotate(reference_count=Count('physical_file__references'))

    def get_serializer_class(self):
        """
        Return the appropriate serializer based on the action.
        - `FileUploadSerializer` for creating/uploading.
        - `FileSerializer` for all other actions (list, retrieve).
        """
        if self.action == 'create':
            return FileUploadSerializer
        return FileSerializer
    
    def perform_create(self, serializer):
        """The serializer's context already has the request, so we can just save."""
        # The serializer handles associating the user
        serializer.save()

    def create(self, request, *args, **kwargs):
        """Override create to return the full object using the read serializer."""
        # Use the write serializer to validate and create the instance
        write_serializer = self.get_serializer(data=request.data)
        write_serializer.is_valid(raise_exception=True)
        instance = write_serializer.save()
        
        # Now use the read serializer to format the response
        # We need to manually add the annotation for the new instance
        instance.reference_count = instance.physical_file.references.count()
        read_serializer = FileSerializer(instance, context=self.get_serializer_context())
        
        headers = self.get_success_headers(read_serializer.data)
        return Response(read_serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def destroy(self, request, *args, **kwargs):
        """
        Handle file deletion with reference counting for deduplicated files.
        """
        file_to_delete = self.get_object()
        physical_file = file_to_delete.physical_file

        with transaction.atomic():
            # Delete the user's reference to the file
            file_to_delete.delete()

            # Check if any other references to the physical file exist
            if not physical_file.references.exists():
                # This was the last reference. Reclaim storage space.
                original_uploader = physical_file.uploader
                # If the uploader still exists, update their profile atomically.
                if original_uploader:
                    UserProfile.objects.filter(user=original_uploader).update(
                        storage_used=F('storage_used') - physical_file.size
                    )
                    
                # Delete the physical file from storage and the DB record
                physical_file.file.delete(save=False)
                physical_file.delete()


        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=['get'], url_path='storage_stats')
    def storage_stats(self, request):
        """Calculate and return storage usage statistics for the user."""
        user = request.user
        
        # Storage that would be used without deduplication
        # Sum of the sizes of all files the user has a reference to.
        original_storage_data = self.get_queryset().aggregate(total=Sum('physical_file__size'))
        original_storage_used = original_storage_data['total'] or 0

        # Actual storage used by the user (sum of sizes of files they originally uploaded)
        total_storage_used = user.profile.storage_used

        storage_savings = original_storage_used - total_storage_used
        savings_percentage = (storage_savings / original_storage_used * 100) if original_storage_used > 0 else 0

        stats_data = {
            'user_id': user.username,
            'total_storage_used': total_storage_used,
            'original_storage_used': original_storage_used,
            'storage_savings': storage_savings,
            'savings_percentage': round(savings_percentage, 2)
        }
        serializer = StorageStatsSerializer(data=stats_data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='file_types')
    def file_types(self, request):
        """Return a list of unique file MIME types for the user's files."""
        all_types = self.get_queryset()\
            .values_list('physical_file__file_type', flat=True)
        unique_sorted_types = sorted(list(set(all_types)))
        return Response(list(unique_sorted_types))
    
        