## 🤖 AI-Assisted Development & Prompt Engineering Showcase

This project was built using a modern, AI-partnered workflow. I acted as the architect and system integrator, while leveraging AI for rapid scaffolding, expert-level debugging, and user-experience refinement. This allowed me to focus on high-level strategy and deliver a polished product efficiently.

Below are key moments from this journey.

### 1. High-Level Frontend Generation from a Backend "Source of Truth"

**Scenario:** With a complete and tested backend API, I needed to bootstrap the entire frontend application from scratch. Instead of building component-by-component, I tasked the AI with generating the entire initial structure based on the definitive contract provided by my backend's test suite.

**Prompt:**
> "You are to act as a senior full-stack developer specializing in React and modern frontend architecture. Your task is to generate the complete code for a new `frontend` directory that will serve as the user interface for my existing Django REST Framework backend.
>
> **Primary Objective:** Create a robust, user-centric, and well-structured React application using Tailwind CSS for styling.
>
> **Source of Truth / API Contract:** I am providing you with my `tests.py` file from the Django backend. This file is the definitive source of truth for understanding the API. Pay close attention to:
> *   **Endpoints:** `file-list`, `file-detail`, `file-storage-stats`.
> *   **Authentication:** The mechanism uses a custom `UserId` header for all authenticated requests.
> *   **Data Models:** The structure of data returned for a file (e.g., `id`, `original_filename`, `size`, `is_reference`).
> *   **Expected Responses & Errors:** Note the messages for success, 'Storage Quota Exceeded' (429), and 'Call Limit Reached' (429)."
>
> **`[Pasted the full contents of backend/files/tests.py]`**

**Outcome:** This high-level, context-rich prompt was incredibly effective. The AI correctly inferred the entire API structure from the test file and generated a nearly complete React application, including:
*   An `api.js` service layer with Axios configured to add the `UserId` header.
*   A `FileContext.js` for global state management.
*   Styled, functional components for `FileList`, `FileUpload`, and `StorageStats`.
This strategic prompt saved dozens of hours of manual frontend boilerplate development.

### 2. Collaborative Debugging: From Code to Containers

**Scenario 1: Isolating a Failing Test Case**
My API tests were failing due to the newly implemented throttling, but only when run as a full suite. I needed to disable throttling just for the test environment.

**Prompt:**
> "My Django test cases are failing with 429 errors because they are being throttled. I need to run my tests without the rate limiter. How can I temporarily disable the `DEFAULT_THROTTLE_CLASSES` in my DRF settings just for the duration of a test class?"

**Outcome:** The AI immediately suggested using Django's `@override_settings` decorator. It provided the exact one-line solution: `@patch('files.throttling.ConfigurableBurstRateThrottle.allow_request', return_value=True)`. This demonstrated deep knowledge of the testing framework and provided the standard, idiomatic way to solve the problem.

**Scenario 2: The "It Works on My Machine" Docker Problem**
After containerizing the app, I could upload files, but they would result in a 404 error when I tried to view them. The paths seemed correct, but the connection between the backend, the Docker volume, and the NGINX proxy was broken.

**Prompt:**
> "My Dockerized Django app isn't serving uploaded media files. My `docker-compose.yml` mounts a volume at `/app/media`, and my `settings.py` seems correct. The file links result in a 404. I suspect a path mismatch inside the containers. Can you generate a step-by-step debugging script using `docker exec` commands to verify the file path at every stage: from the physical volume, to what Django sees, to what NGINX has access to?"

**Outcome:** This was a turning point. The AI provided a perfect diagnostic script. By following its steps, I was able to `exec` into each container and probe the filesystem and application settings. The commands revealed a subtle but critical miscalculation of `BASE_DIR` in my `settings.py` that was only apparent inside the container's file structure. This guided me directly to the root cause, turning a potentially frustrating, multi-hour debugging session into a structured, 15-minute investigation.

### 3. User Experience and Final Polish

**Scenario:** The application was functional but lacked polish. For example, downloading a file saved it with a long, ugly hash as its name.

**Prompt:**
> "In my React `FileList` component, my download link saves the file with its hash name. How can I make the browser save this file using `file.original_filename` without changing the backend API?"

**Outcome:** The AI suggested the modern HTML `download` attribute on the anchor tag. This simple, client-side solution was perfect for our architecture and instantly improved the user experience. This showcased the AI's ability to provide small, high-impact refinements that make an application feel professional.