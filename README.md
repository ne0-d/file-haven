# FileHaven

A full-stack file manager with **content-addressed storage** and **per-user deduplication**. The React app is how you upload, browse, and delete files. The Django API stores each unique file once and gives every user their own filename and quota.

## Preview

<table>
  <tr>
    <td width="33%" valign="top">
      <strong>Library</strong><br>
      Search and filter your files. Duplicates are marked as references instead of new copies.
      <br><br>
      <img src="docs/screenshots/files.png" width="260" alt="File library showing original and reference files">
    </td>
    <td width="33%" valign="top">
      <strong>Upload</strong><br>
      Drop a file in. Matching bytes reuse the blob already on disk.
      <br><br>
      <img src="docs/screenshots/upload.png" width="260" alt="Drag-and-drop upload">
    </td>
    <td width="33%" valign="top">
      <strong>Savings</strong><br>
      See bytes actually stored versus what the library would cost without deduplication.
      <br><br>
      <img src="docs/screenshots/statistics.png" width="260" alt="Storage usage and deduplication savings">
    </td>
  </tr>
</table>

## How it works

| Piece | What it does |
| --- | --- |
| `PhysicalFile` | One on-disk blob per SHA-256 hash |
| `File` | A user's filename pointing at that blob |
| `UserProfile` | Quota for the person who first uploaded new bytes |
| Delete | Removes the user's row, and the blob only when nothing else references it |

Demo identity is a `UserId` header (`user1`, `user2`, `user3` in the header menu). It is not a login system.

Other behavior you can try in the UI:

- Filter the library by name, type, size, and date
- Watch the storage bar update after upload and delete
- Hit the API rate limit if you send requests faster than the configured burst

## Tech stack

| Layer | Choices |
| --- | --- |
| Backend | Django, Django REST Framework, SQLite |
| Frontend | React 18, Tailwind CSS, React Router, Axios |
| Run | Docker Compose, Gunicorn, WhiteNoise, Nginx |

## Run it

**Docker**

```bash
docker compose up --build -d
```

**Local**

```bash
# API
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
mkdir -p media staticfiles data
python manage.py migrate
python manage.py runserver
```

```bash
# UI, from frontend/
npm install
npm start
```

Or, from the repo root: `./start-local.sh`

- App: http://localhost:3000
- API: http://localhost:8000/api

The React dev server proxies `/api` to port 8000.

## API

Send `UserId` on every request. Uploads are `multipart/form-data` with `file` and `original_filename`. Default max upload size is 10 MB.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/files/` | List the current user's files |
| `POST` | `/api/files/` | Upload, or attach a reference if the hash already exists |
| `GET` | `/api/files/<id>/` | One file's metadata |
| `DELETE` | `/api/files/<id>/` | Delete that user's reference |
| `GET` | `/api/files/storage_stats/` | Usage and deduplication savings |
| `GET` | `/api/files/file_types/` | MIME types in the current library |

## Layout

```
file-haven/
├── backend/            # Django project (core, files, users)
├── frontend/           # React app
├── docs/screenshots/   # README images
├── docker-compose.yml
└── start-local.sh
```

## Tests

```bash
cd backend
source venv/bin/activate
python manage.py test
```

## Troubleshooting

- **Port already in use.** Change the port in `docker-compose.yml`, or start Django / React on another port.
- **Upload fails.** Check the size limit, `media/` permissions, and the browser network tab.
- **Reset the dev database.** Delete `backend/data/db.sqlite3` and run `python manage.py migrate` again.
- **UI looks stale.** Remove `frontend/node_modules`, run `npm install`, and hard-refresh the browser.

## Author

**Dhruv Bhati** ([@ne0-d](https://github.com/ne0-d))

## License

MIT. Use and modify it freely; attribution is appreciated.
