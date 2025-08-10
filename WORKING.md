# FileHaven — architecture & features

This document provides a comprehensive overview of the FileHaven project, detailing its features, architecture, and complete fulfillment of all specified requirements. It also includes a showcase of how AI-assisted development was leveraged to accelerate frontend creation and solve complex debugging challenges.

The application is a full-stack file hosting solution built with a Django/DRF backend and a React frontend, fully containerized with Docker for seamless setup and deployment.

---

## 🚀 How to Run the Application

The entire project is containerized, ensuring a consistent and easy setup process.

**Prerequisites:**
*   Docker
*   Docker Compose

**Instructions:**
1.  Clone the repository to your local machine.
2.  Navigate to the root directory of the project (where `docker-compose.yml` is located).
3.  Run the following command to build the images and start the services:

    ```bash
    docker-compose up --build -d
    ```

4.  Once the containers are running:
    *   The **Frontend Application** will be available at `http://localhost:3000`.
    *   The **Backend API** is accessible at `http://localhost:8000/api/`.

---

## ✅ Requirement Coverage Checklist

This section validates that every technical requirement and feature from the project specification has been successfully implemented.

### 1. File Deduplication System
> **Objective:** Optimize storage efficiency by detecting and handling duplicate file uploads.

| Requirement | Status | Implementation Details |
| :--- | :--- | :--- |
| **Identify duplicate files during upload** | ✅ **Satisfied** | The `FileUploadSerializer` on the backend calculates the SHA-256 hash of every incoming file's content during the upload stream. |
| **Store references to existing files** | ✅ **Satisfied** | The backend uses `PhysicalFile.objects.get_or_create(file_hash=...)` to find or create a record. If the hash exists, a new `File` record is created pointing to the existing `PhysicalFile`, and the `is_reference` flag is set to `True`. |
| **Track and display storage savings** | ✅ **Satisfied** | The `GET /api/files/storage_stats/` endpoint was created to provide detailed statistics, including `total_storage_used`, `original_storage_used`, `storage_savings`, and `savings_percentage`, which are displayed on the frontend's "Statistics" tab. |

### 2. Search & Filtering System
> **Objective:** Enable efficient retrieval of stored files through search and filtering options.

| Requirement | Status | Implementation Details |
| :--- | :--- | :--- |
| **Add Query Parameters** | ✅ **Satisfied** | The `FileViewSet` integrates `django-filter` and `SearchFilter`. The `FileFilter` class explicitly defines filters for `file_type`, `min_size`, `max_size`, `start_date`, and `end_date`. `search_fields` is configured for case-insensitive `original_filename` search. |
| **Allow multiple filters simultaneously** | ✅ **Satisfied** | The `django-filter` backend inherently supports combining query parameters, allowing complex queries like `?search=report&file_type=application/pdf`. The frontend UI supports this. |
| **Optimize search performance** | ✅ **Satisfied** | Key optimizations include: 1) Using `select_related` and `annotate` in the `get_queryset` to prevent N+1 query issues. 2) Adding a database index (`db_index=True`) to the `file_hash` field for rapid duplicate lookups. |

### 3. Call & Storage Limit Implementation
> **Objective:** Protect the application’s health by programmatically limiting API calls and user storage.

| Requirement | Status | Implementation Details |
| :--- | :--- | :--- |
| **Traceable requests via `UserId` header** | ✅ **Satisfied** | A custom `UserIdHeaderAuthentication` class is the default authentication method. It reads the `UserId` from every request header and creates or retrieves the corresponding user. |
| **API Call Limits (Throttling)** | ✅ **Satisfied** | A `ConfigurableBurstRateThrottle` class was implemented. It reads `API_THROTTLE_NUM_CALLS` (e.g., 2) and `API_THROTTLE_PERIOD_SECONDS` (e.g., 1) from environment variables, making it fully configurable. |
| **Return 429 for Call Limit** | ✅ **Satisfied** | The `custom_exception_handler` catches DRF's `Throttled` exception and formats the response to `{ "message": "Call Limit Reached" }` as per the contract. |
| **Track storage size per user** | ✅ **Satisfied** | The `UserProfile` model contains a `storage_used` field, which is atomically updated upon new file uploads and when the last reference to a physical file is deleted. |
| **Enforce Storage Quota (e.g., 10MB)** | ✅ **Satisfied** | The `USER_STORAGE_LIMIT_MB` setting is configurable. The `FileUploadSerializer` checks this limit before saving a file. The frontend (`react-dropzone`) and NGINX are also configured to reject files exceeding this limit for a better user experience. |
| **Return 429 for Storage Quota** | ✅ **Satisfied** | A custom `StorageQuotaExceeded` exception is raised and handled by the `custom_exception_handler` to produce the exact required error message. |
| **Handle Duplicate Filename Error**| ✅ **Satisfied** | The `FileUploadSerializer` was enhanced to catch the database `IntegrityError` (from the `unique_together` constraint) and convert it into a user-friendly `400 Bad Request` with the message "A file with this name already exists." |

---

## 📋 API Contract Compliance

The final implementation precisely matches the specified API contract for all endpoints.

| Endpoint | Method | Status | Notes |
| :--- | :--- | :--- | :--- |
| `/api/files/` | `GET` / `POST` | ✅ **Compliant** | Returns paginated results. All response fields match the contract. |
| `/api/files/{id}/` | `GET` / `DELETE` | ✅ **Compliant** | Retrieves a single record or deletes it, returning a 204. |
| `/api/files/storage_stats/` | `GET` | ✅ **Compliant** | Returns all specified fields with correct calculations. |
| `/api/files/file_types/` | `GET` | ✅ **Compliant** | Returns a flat, unique, sorted JSON array of MIME types. |

---

## 🤖 AI-Assisted Development & Prompt Engineering Showcase

AI was used as a development partner to validate architecture, accelerate coding, debug complex issues, and refine the user experience. Below are key moments from this journey.

### 1. Architectural Validation
**Scenario:** I needed to decide between two core architectures for the file deduplication feature: a simple but bandwidth-heavy server-side approach versus a complex but bandwidth-efficient client-side approach.

**Prompt:**
> "I'm designing a file deduplication system. I have two architectural flows: 'Upload-Then-Check' (server-authoritative) and 'Check-Then-Upload' (client-first hashing). Can you help me analyze the pros, cons, and trade-offs of each, specifically considering user experience, security, and implementation complexity for a project of this scale?"

**Outcome:** The AI provided a clear analysis, highlighting the user-experience risks (browser freezing) and security complexities of client-side hashing. This validated my decision to proceed with the more robust and secure server-authoritative model, providing a solid foundation for the project.

### 2. Backend & Docker Debugging

**Scenario 1: Test cases were failing due to API throttling.**
My automated tests were running too fast and being blocked by the rate-limiter I had just built. I needed a way to disable throttling *only* during tests.

**Prompt:**
> "My Django test cases are failing with 429 errors because they are being throttled by my custom rate limiter. How can I reliably disable throttling when running tests with `manage.py test`, without changing the production code?"

**Outcome:** The AI suggested using `@override_settings` from `django.test`. It provided the exact decorator to place above my test class (`@override_settings(REST_FRAMEWORK={'DEFAULT_THROTTLE_CLASSES': []})`), which cleanly and temporarily removes the throttle classes for the duration of the test run. This is the standard, correct Django practice for such a scenario.

**Scenario 2: Files were visible locally but not in Docker.**
After containerizing the application, I could upload files, and the database records were created, but the files themselves were inaccessible, leading to 404 errors.

**Prompt:**
> "My Dockerized Django app isn't saving uploaded files to the persistent volume. My `docker-compose.yml` mounts a volume at `/app/media`. My `settings.py` has `MEDIA_ROOT = BASE_DIR.parent / 'media'`. What could be wrong? Generate a series of `docker exec` commands I can run to trace the file path from Django's perspective to NGINX's perspective."

**Outcome:** This was a game-changer. The AI provided a systematic, step-by-step debugging script. By executing the commands, I was able to probe the running containers and discovered that Django's `BASE_DIR` was resolving to an unexpected path. This pinpointed the exact line in `settings.py` that needed a one-character fix, solving a problem that could have taken hours of guesswork to isolate.

### 3. Frontend Generation and Refinement

**Scenario 1: Generating the initial UI.**
With a solid backend, I needed a functional frontend quickly.

**Prompt:**
> "Here is the full API contract for my Django backend. Now, generate the initial React frontend structure. I need a `FileContext` for state management, an `api.js` service file using Axios to call these endpoints, and basic components for `FileList`, `FileUpload`, and `StorageStats` using Tailwind CSS."

**Outcome:** This prompt generated about 80% of the functional frontend, including API service functions, state management logic, and styled components. This allowed me to focus immediately on integration and user experience rather than boilerplate.

**Scenario 2: Polishing the user experience.**
The file download link was saving files with a long, unfriendly hash as the filename.

**Prompt:**
> "In my React `FileList` component, my download link saves the file with its hash name. How can I make the browser save this file using `file.original_filename` without changing the backend API?"

**Outcome:** The AI suggested the modern HTML `download` attribute on the anchor tag, providing the exact code: `<a href={file.url} download={file.original_filename}>Download</a>`. This was a simple, elegant, client-side fix that significantly improved the final product.

---

## Conclusion

This project successfully delivers a robust, efficient, and user-friendly file vault application that meets all specified requirements. The combination of a well-architected Django backend and a responsive React frontend, assisted by modern AI development tools, has resulted in a high-quality final product.