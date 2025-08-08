from django.test import TestCase
from django.contrib.auth.models import User
from django.conf import settings
from .models import UserProfile

class UserProfileCreationTest(TestCase):
    """
    Tests the automatic creation of a UserProfile when a new User is created.
    """

    def test_profile_is_created_for_new_user(self):
        """
        Verify that a UserProfile is created via a post_save signal when a User is created.
        """
        print("\n--- Running UserProfile Creation Test ---")
        
        # 1. Check the initial state
        initial_count = UserProfile.objects.count()
        print(f"Step 1: Initial number of UserProfiles in database: {initial_count}")
        self.assertEqual(initial_count, 0)

        # 2. Create a new user, which should trigger our signal
        print("Step 2: Creating a new 'User' object with username 'testuser'...")
        new_user = User.objects.create_user(username='testuser', password='password123')
        print(f"         -> User '{new_user.username}' created successfully.")

        # 3. Assert that a UserProfile was created
        final_count = UserProfile.objects.count()
        print(f"Step 3: Final number of UserProfiles in database: {final_count}")
        self.assertEqual(final_count, 1)
        print("         -> Assertion PASSED: A new profile was created.")

        # 4. Get the created profile and check its attributes
        print("Step 4: Retrieving the newly created UserProfile...")
        created_profile = UserProfile.objects.first()
        
        # 5. Assert that the profile is linked to the correct user
        print(f"         -> Checking if profile's user ('{created_profile.user.username}') matches new user ('{new_user.username}')...")
        self.assertEqual(created_profile.user, new_user)
        print("         -> Assertion PASSED: Profile is correctly linked to the new user.")
        
        # 6. Assert that the default values are set correctly from settings
        print(f"         -> Checking if default storage limit is correct...")
        print(f"            - Profile Limit: {created_profile.storage_limit}")
        print(f"            - Expected Limit (from settings): {settings.USER_STORAGE_LIMIT_BYTES}")
        self.assertEqual(created_profile.storage_limit, settings.USER_STORAGE_LIMIT_BYTES)
        print("         -> Assertion PASSED: Default storage limit is correct.")
        
        print(f"         -> Checking if initial storage used is 0...")
        self.assertEqual(created_profile.storage_used, 0)
        print("         -> Assertion PASSED: Initial storage used is 0.")
        
        print("--- Test Finished Successfully ---")