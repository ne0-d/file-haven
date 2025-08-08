from io import BytesIO
from unittest.mock import patch
from django.urls import reverse
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.cache import cache
from django.conf import settings
from rest_framework import status
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from .models import File, PhysicalFile
from users.models import UserProfile # Correct import from users app

class FileVaultAPITests(APITestCase):
    """
    Comprehensive test suite for the FileHaven API.
    Each test is decorated to be self-explanatory when run.
    """
    def setUp(self):
        """Set up test users and initial state for each test."""
        cache.clear() # Isolate throttle state between tests
        self.user1 = User.objects.create_user(username='user1')
        self.user2 = User.objects.create_user(username='user2')
        self.auth_headers_user1 = {'UserId': 'user1'}
        self.auth_headers_user2 = {'UserId': 'user2'}
        self.list_create_url = reverse('file-list')

        # Set a smaller, predictable storage limit for testing
        profile1 = UserProfile.objects.get(user=self.user1)
        profile1.storage_limit = 1000  # 1000 bytes
        profile1.save()

    def _upload_file(self, user_headers, filename, content):
        """Helper function to upload a file."""
        file_content = BytesIO(content)
        uploaded_file = SimpleUploadedFile(filename, file_content.getvalue(), content_type='text/plain')
        return self.client.post(
            self.list_create_url, 
            {'file': uploaded_file, 'original_filename': filename}, 
            format='multipart', 
            **{'HTTP_USERID': user_headers['UserId']}
        )

    @patch('files.throttling.ConfigurableBurstRateThrottle.allow_request', return_value=True)
    def test_upload_new_file_success(self, mock_throttle):
        """Ensure a new file can be uploaded successfully."""
        print("\n--- Running Test 1: Upload New File (Success) ---")
        print("Step 1: Uploading a new file 'test.txt' for user1...")
        response = self._upload_file(self.auth_headers_user1, 'test.txt', b'hello world')
        
        print(f"         -> API returned status {response.status_code} (Expected: 201)")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        print("Step 2: Verifying database state...")
        self.assertEqual(File.objects.count(), 1)
        self.assertEqual(PhysicalFile.objects.count(), 1)
        print("         -> Asserted: 1 'File' record and 1 'PhysicalFile' record created.")
        
        print("Step 3: Verifying response data...")
        self.assertEqual(response.data['is_reference'], False)
        print(f"         -> Asserted: 'is_reference' is {response.data['is_reference']}.")
        
        profile = UserProfile.objects.get(user=self.user1)
        print(f"Step 4: Verifying user's storage quota was updated...")
        print(f"         -> Storage used: {profile.storage_used} bytes (Expected: {len(b'hello world')})")
        self.assertEqual(profile.storage_used, len(b'hello world'))
        print("--- Test Finished Successfully ---")

    @patch('files.throttling.ConfigurableBurstRateThrottle.allow_request', return_value=True)
    def test_upload_duplicate_file(self, mock_throttle):
        """Ensure uploading a duplicate file creates a reference, not a new physical file."""
        print("\n--- Running Test 2: Deduplication on Duplicate Upload ---")
        print("Step 1: Uploading 'original.txt' with unique content...")
        original_response = self._upload_file(self.auth_headers_user1, 'original.txt', b'duplicate content')
        original_hash = original_response.data['file_hash']
        print(f"         -> Original file hash: {original_hash[:10]}...")
        
        print("Step 2: Uploading 'copy.txt' with the EXACT SAME content...")
        duplicate_response = self._upload_file(self.auth_headers_user1, 'copy.txt', b'duplicate content')
        duplicate_hash = duplicate_response.data['file_hash']
        print(f"         -> Duplicate file hash: {duplicate_hash[:10]}...")
        
        print("Step 3: Verifying database state for deduplication...")
        print(f"         -> Total 'File' records: {File.objects.count()} (Expected: 2)")
        self.assertEqual(File.objects.count(), 2)
        print(f"         -> Total 'PhysicalFile' records: {PhysicalFile.objects.count()} (Expected: 1)")
        self.assertEqual(PhysicalFile.objects.count(), 1)
        
        print("Step 4: Verifying response data for the duplicate file...")
        self.assertEqual(duplicate_response.data['is_reference'], True)
        print(f"         -> Asserted: 'is_reference' is {duplicate_response.data['is_reference']}.")
        
        profile = UserProfile.objects.get(user=self.user1)
        print(f"Step 5: Verifying storage usage is only counted ONCE...")
        print(f"         -> Storage used: {profile.storage_used} bytes (Expected: {len(b'duplicate content')})")
        self.assertEqual(profile.storage_used, len(b'duplicate content'))
        print("--- Test Finished Successfully ---")

    @patch('files.throttling.ConfigurableBurstRateThrottle.allow_request', return_value=True)
    def test_storage_quota_exceeded(self, mock_throttle):
        """Ensure file upload is rejected if it exceeds the user's storage quota."""
        print("\n--- Running Test 3: Storage Quota Enforcement ---")
        profile = UserProfile.objects.get(user=self.user1)
        print(f"Step 1: User 'user1' has a test storage limit of {profile.storage_limit} bytes.")
        
        content_to_upload = b'a' * 1001
        print(f"Step 2: Attempting to upload a file of {len(content_to_upload)} bytes, which is over the limit...")
        response = self._upload_file(self.auth_headers_user1, 'large.txt', content_to_upload)
        
        print(f"         -> API returned status {response.status_code} (Expected: 429)")
        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        print(f"         -> API returned message: '{response.data['message']}'")
        self.assertEqual(response.data['message'], 'Storage Quota Exceeded')
        
        profile.refresh_from_db()
        print(f"Step 3: Verifying user's storage was NOT updated after failed upload.")
        print(f"         -> Final storage used: {profile.storage_used} bytes (Expected: 0)")
        self.assertEqual(profile.storage_used, 0)
        print("--- Test Finished Successfully ---")

    def test_rate_limit_throttling(self):
        """Ensure API calls are throttled based on the rate limit."""
        print("\n--- Running Test 4: API Rate Limit (Throttling) ---")
        num_calls = settings.API_THROTTLE_NUM_CALLS
        period = settings.API_THROTTLE_PERIOD_SECONDS
        print(f"Step 1: Verifying rate limit of {num_calls} calls per {period} second(s)...")
        
        url = reverse('file-storage-stats')
        print(f"Step 2: Making {num_calls} successful calls...")
        for i in range(num_calls):
            response = self.client.get(url, **{'HTTP_USERID': self.auth_headers_user1['UserId']})
            self.assertEqual(response.status_code, status.HTTP_200_OK)
        print(f"         -> First {num_calls} calls returned 200 OK as expected.")
        
        print(f"Step 3: Making the {num_calls + 1}th call, which should be blocked...")
        response = self.client.get(url, **{'HTTP_USERID': self.auth_headers_user1['UserId']})
        print(f"         -> API returned status {response.status_code} (Expected: 429)")
        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        print(f"         -> API returned message: '{response.data['message']}'")
        self.assertEqual(response.data['message'], 'Call Limit Reached')
        print("--- Test Finished Successfully ---")

    @patch('files.throttling.ConfigurableBurstRateThrottle.allow_request', return_value=True)
    def test_delete_file_reference(self, mock_throttle):
        """Ensure deleting a reference doesn't delete the physical file."""
        print("\n--- Running Test 5: Deletion with Active References ---")
        print("Step 1: user1 and user2 upload the same file content...")
        self._upload_file(self.auth_headers_user1, 'original.txt', b'shared content')
        response_copy = self._upload_file(self.auth_headers_user2, 'user2_copy.txt', b'shared content')
        print(f"         -> Database state: {File.objects.count()} File records, {PhysicalFile.objects.count()} PhysicalFile record.")

        print("Step 2: user2 deletes their file reference...")
        delete_url = reverse('file-detail', kwargs={'pk': response_copy.data['id']})
        response = self.client.delete(delete_url, **{'HTTP_USERID': self.auth_headers_user2['UserId']})
        print(f"         -> API returned status {response.status_code} (Expected: 204)")
        
        print("Step 3: Verifying physical file was NOT deleted...")
        print(f"         -> Final state: {File.objects.count()} File records, {PhysicalFile.objects.count()} PhysicalFile record.")
        self.assertEqual(File.objects.count(), 1)
        self.assertEqual(PhysicalFile.objects.count(), 1)
        print("--- Test Finished Successfully ---")

    @patch('files.throttling.ConfigurableBurstRateThrottle.allow_request', return_value=True)
    def test_delete_last_file_reference(self, mock_throttle):
        """Ensure deleting the last reference removes the physical file and reclaims space."""
        print("\n--- Running Test 6: Deletion of Last Reference ---")
        print("Step 1: user1 uploads a unique file...")
        profile = UserProfile.objects.get(user=self.user1)
        upload_response = self._upload_file(self.auth_headers_user1, 'unique.txt', b'unique content')
        profile.refresh_from_db()
        print(f"         -> Initial storage used by user1: {profile.storage_used} bytes.")
        
        print("Step 2: user1 deletes their file (the last reference)...")
        delete_url = reverse('file-detail', kwargs={'pk': upload_response.data['id']})
        self.client.delete(delete_url, **{'HTTP_USERID': self.auth_headers_user1['UserId']})
        
        print("Step 3: Verifying both file record and physical file were deleted...")
        self.assertEqual(File.objects.count(), 0)
        self.assertEqual(PhysicalFile.objects.count(), 0)
        print("         -> Asserted: Both records are gone.")

        profile.refresh_from_db()
        print(f"Step 4: Verifying storage space was reclaimed...")
        print(f"         -> Final storage used by user1: {profile.storage_used} bytes (Expected: 0).")
        self.assertEqual(profile.storage_used, 0)
        print("--- Test Finished Successfully ---")
        
    @patch('files.throttling.ConfigurableBurstRateThrottle.allow_request', return_value=True)
    def test_list_files_with_filtering_and_search(self, mock_throttle):
        """Test the search and filter query parameters."""
        print("\n--- Running Test 7: Search and Filtering ---")
        print("Step 1: Uploading a set of diverse files...")
        self._upload_file(self.auth_headers_user1, 'report-alpha.pdf', b'a'*100)
        self._upload_file(self.auth_headers_user1, 'data-beta.json', b'b'*200)
        self._upload_file(self.auth_headers_user1, 'report-gamma.txt', b'c'*300)

        def get_results_from_response(response):
            self.assertEqual(response.status_code, status.HTTP_200_OK)
            return response.data.get('results', response.data)

        print("Step 2: Testing partial search for 'report'...")
        response = self.client.get(self.list_create_url, {'search': 'report'}, **{'HTTP_USERID': self.auth_headers_user1['UserId']})
        results = get_results_from_response(response)
        print(f"         -> Found {len(results)} results (Expected: 2).")
        self.assertEqual(len(results), 2)
        
        print("Step 3: Testing filter by size (min_size=150)...")
        response = self.client.get(self.list_create_url, {'min_size': 150}, **{'HTTP_USERID': self.auth_headers_user1['UserId']})
        results = get_results_from_response(response)
        print(f"         -> Found {len(results)} results (Expected: 2).")
        self.assertEqual(len(results), 2)
        print("--- Test Finished Successfully ---")

    @patch('files.throttling.ConfigurableBurstRateThrottle.allow_request', return_value=True)
    def test_storage_stats_endpoint(self, mock_throttle):
        """Tests the storage statistics endpoint for accuracy."""
        print("\n--- Running Test 8: RETRIEVAL - Storage Stats ---")
        # Use a new user for this test to ensure clean calculations
        stats_user = User.objects.create_user(username='stats_user')
        stats_user_headers = {'UserId': 'stats_user'}
        
        self._upload_file(stats_user_headers, 'stats_file1.txt', b'a'*200)
        self._upload_file(stats_user_headers, 'stats_file2.txt', b'b'*300)
        self._upload_file(stats_user_headers, 'stats_file1_copy.txt', b'a'*200) # Duplicate

        url = reverse('file-storage-stats')
        response = self.client.get(url, HTTP_USERID=stats_user_headers['UserId'])
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.data
        self.assertEqual(data['total_storage_used'], 500, "Actual storage used should be 500 bytes.")
        self.assertEqual(data['original_storage_used'], 700, "Original storage should be 700 bytes.")
        self.assertAlmostEqual(data['savings_percentage'], (200/700)*100, places=2)
        print(f"-> PASSED: Stats calculated correctly (Savings: {data['storage_savings']} bytes).")
        print(f" \n \n data: ${data} \n \n ")    
        print("--- Test Finished Successfully ---")
        
    @patch('files.throttling.ConfigurableBurstRateThrottle.allow_request', return_value=True)
    def test_delete_with_initial_file_owner_reference(self, mock_throttle):
        """Ensure deleting a reference doesn't delete the physical file."""
        print("\n--- Running Test 5: Deletion with Active References ---")
        # Step 1: user1 (Person A) and user2 (Person B) upload the same file
        self._upload_file(self.auth_headers_user1, 'original.txt', b'shared content')
        response_copy = self._upload_file(self.auth_headers_user2, 'user2_copy.txt', b'shared content')

        # This creates: 1 PhysicalFile, 2 File records (one for each user)

        # Step 2: user2 (Person B) deletes their file reference
        delete_url = reverse('file-detail', kwargs={'pk': response_copy.data['id']})
        self.client.delete(delete_url, **{'HTTP_USERID': self.auth_headers_user2['UserId']})

        # Step 3: Verifying physical file was NOT deleted
        self.assertEqual(File.objects.count(), 1) # Good, user1's file record remains
        self.assertEqual(PhysicalFile.objects.count(), 1) # Excellent, the physical file remains
        print("--- Test Finished Successfully ---")