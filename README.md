# FileHaven

A full-stack file manager with **content-addressed storage** and **per-user deduplication**. Upload, browse, search, and delete files through a React UI backed by a Django REST API.

Built as a personal project to practice multi-user APIs, efficient storage (one physical copy per unique file), and a Dockerized dev workflow.

## Highlights

- **SHA-256 deduplication** — identical uploads share one on-disk blob; users keep separate references and filenames
- **User-scoped file library** — UUID-based identity header for demo multi-tenancy
- **Storage analytics** — usage stats and savings from deduplication
- **Filtering & search** — query files by name, type, size, and date
- **Rate limiting** — upload throttling on the API
- **Docker & local dev** — production-style compose stack or hot-reload dev setup

## Tech stack

| Layer | Choices |
|--------|---------|
| Backend | Django, Django REST Framework, SQLite |
| Frontend | React 18, Tailwind CSS, React Router, Axios |
| Ops | Docker Compose, Gunicorn, WhiteNoise, Nginx (frontend image) |

## Quick start (Docker)

```bash
# Production-style stack
docker compose up --build -d

# Development (hot reload)
docker compose -f docker-compose.dev.yml up --build
```

- **App:** http://localhost:3000  
- **API:** http://localhost:8000/api  

## Local development

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
mkdir -p media staticfiles data
python manage.py migrate
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
npm start
```

Or use the helper script from the repo root:

```bash
./start-local.sh
```

## API overview

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/files/` | List files (filters: name, type, size, date) |
| `POST` | `/api/files/` | Upload (`multipart/form-data`, field `file`) |
| `GET` | `/api/files/<id>/` | File metadata |
| `DELETE` | `/api/files/<id>/` | Delete user reference; physical file removed when unused |
| `GET` | `/api/files/storage_stats/` | Storage usage and deduplication savings |

Authenticated demo users send a `User-Id` header (see frontend `api.js`). Max upload size defaults to **10 MB** (configurable in Django settings).

## Project layout

```
file-haven/
├── backend/           # Django project (core, files, users)
├── frontend/          # React SPA
├── docker-compose.yml
├── docker-compose.dev.yml
└── start-local.sh
```

## Tests

```bash
cd backend
source venv/bin/activate
python manage.py test
```

## Troubleshooting

**Ports in use** — change mapped ports in `docker-compose.yml`, or run `runserver` / `npm start` on alternate ports.

**Upload failures** — check file size limits, `media/` permissions, and the browser network tab.

**Reset DB (dev)** — remove `backend/data/db.sqlite3` and run `migrate` again.

**Frontend weirdness** — reinstall `node_modules` and hard-refresh the browser.

## Author

**Dhruv Bhati** ([@ne0-d](https://github.com/ne0-d))

## License

MIT — use and modify freely; attribution appreciated.