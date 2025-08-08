#!/usr/bin/env python
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.contrib.auth.models import User
from users.models import UserProfile

def create_users():
    """Create test users for the application."""
    users_to_create = ['user1', 'user2', 'user3']
    
    for username in users_to_create:
        # Check if user already exists
        if User.objects.filter(username=username).exists():
            print(f"User '{username}' already exists, skipping...")
            continue
            
        # Create user
        user = User.objects.create_user(
            username=username,
            email=f'{username}@example.com',
            password='password123'  # Simple password for testing
        )
        
        # Create user profile (this should happen automatically via signal)
        profile, created = UserProfile.objects.get_or_create(user=user)
        
        print(f"Created user '{username}' with profile")
    
    print(f"\nTotal users in database: {User.objects.count()}")
    print(f"Total profiles in database: {UserProfile.objects.count()}")

if __name__ == '__main__':
    create_users()
