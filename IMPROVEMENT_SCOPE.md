# Future Improvements & Roadmap

The current implementation of FileHaven provides a robust and feature-complete foundation that meets all initial project requirements. This document outlines a strategic roadmap for future enhancements that would elevate the application to an enterprise-grade service, focusing on scalability, reliability, security, and user-centric features.

---

## 1. Dynamic, Tiered User Storage

**Current State:**
All users are assigned a static, hard-coded storage quota defined by a single environment variable (`USER_STORAGE_LIMIT_MB`).

**Proposed Improvement:**
Transition to a dynamic, database-driven storage system.

*   **Per-User or Tier-Based Quotas:** Modify the `UserProfile` model to include a `storage_quota` field. This would allow administrators to assign different storage limits to individual users or to groups of users (e.g., "Free Tier," "Pro Tier," "Enterprise Tier").
*   **Admin Interface:** Add functionality to the Django Admin panel to easily view and modify a user's storage quota.
*   **API Integration:** The storage quota check in the `FileUploadSerializer` would be updated to read from `request.user.profile.storage_quota` instead of the global `settings.USER_STORAGE_LIMIT_BYTES`.

**Business Value:** This enhancement directly enables monetization strategies (tiered subscription plans) and provides the flexibility needed to manage different types of customers.

---

## 2. Resumable, Chunked File Uploads

**Current State:**
Files are uploaded in a single HTTP request. If the connection is interrupted or the file is very large, the entire upload fails and must be restarted from the beginning.

**Proposed Improvement:**
Implement a chunked file upload system for enhanced reliability and performance with large files.

*   **Client-Side Chunking:** On the frontend, when a large file is selected, it would be split into smaller, constant-sized chunks (e.g., 10MB).
*   **Parallel or Sequential Uploads:** These chunks could be uploaded using parallel web workers to maximize bandwidth, or sequentially for greater reliability on unstable networks.
*   **Backend Assembly:** The backend would receive these chunks and store them temporarily. A new API endpoint would be needed to signal the completion of all chunks, at which point the backend would reassemble the file, verify its integrity, and move it to permanent storage. Popular libraries like `django-resumable-upload` could be evaluated to accelerate this.
*   **Resumability:** The system would track which chunks have been successfully uploaded. If an upload is interrupted, the user can resume it, and the frontend will only need to re-upload the missing chunks.

**Business Value:** This feature is critical for supporting large file uploads (e.g., video evidence, large forensic reports) and provides a vastly superior user experience, especially for users on less reliable networks. It makes the application feel more robust and professional.

---

## 3. Enhanced Security via Client-Side Hashing (Check-Then-Upload)

**Current State:**
The application uses a secure "Upload-Then-Check" model where the server is the sole authority on file hashing and deduplication. This is robust but can waste bandwidth for duplicate files.

**Proposed Improvement:**
Implement an optional, more advanced "Check-Then-Upload" workflow for enhanced security and efficiency.

*   **Client-Side Hashing:** For certain trusted clients or file types, the frontend could first calculate the file's SHA-256 hash using a background Web Worker to avoid freezing the UI.
*   **Pre-flight Hash Check:** The frontend would make a small API call to the backend, sending only the hash.
    *   If the hash **exists**, the backend would link the file to the user without any file transfer, resulting in a near-instant "upload" and massive bandwidth savings.
    *   If the hash **does not exist**, the frontend would proceed with the full file upload.
*   **Data Integrity Verification:** As a final security measure, after receiving the full file, the backend would **re-calculate the hash** from the received bytes and compare it to the hash sent by the client. If they do not match, the upload is discarded. This protects against data corruption during transit and prevents malicious clients from trying to poison the data store with incorrect hash-file pairings.

**Business Value:** This provides two major benefits:
1.  **Reduced Operational Costs:** Drastically cuts bandwidth usage, which can be a significant cost factor at scale.
2.  **Enhanced Security:** Provides an end-to-end integrity check on file data, ensuring that what the user intended to upload is exactly what is stored.