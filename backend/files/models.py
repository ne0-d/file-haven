import uuid
import os
import hashlib
from django.db import models
from django.conf import settings
from django.contrib.auth.models import User
from django.dispatch import receiver
from django.db.models.signals import post_save

# --- Physical File (The actual stored data) ---
def get_physical_file_path(instance, filename):
    # The filename is irrelevant; path is determined by hash.
    # We use a dummy extension for compatibility.
    return os.path.join('uploads', f"{instance.file_hash}")

class PhysicalFile(models.Model):
    """Represents a unique file stored on disk, identified by its hash."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    file = models.FileField(upload_to=get_physical_file_path)
    file_hash = models.CharField(max_length=64, unique=True, db_index=True, help_text="SHA-256 hash")
    size = models.BigIntegerField()
    file_type = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    
    # The user who first uploaded this file and "pays" for the storage.
    uploader = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='uploaded_physical_files')

    def __str__(self):
        return self.file_hash

# --- File (User's reference to a Physical File) ---
class File(models.Model):
    """Represents a user's reference to a file. This is the user-facing object."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='files')
    physical_file = models.ForeignKey(PhysicalFile, on_delete=models.CASCADE, related_name='references')
    
    original_filename = models.CharField(max_length=255)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    # Fields to support deduplication tracking as per the API contract
    is_reference = models.BooleanField(default=False)
    original_file = models.ForeignKey(
        'self', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='duplicates'
    )
    
    class Meta:
        ordering = ['-uploaded_at']
        unique_together = ('user', 'original_filename') # A user cannot have two files with the same name.

    def __str__(self):
        return f"{self.original_filename} (User: {self.user.username})"