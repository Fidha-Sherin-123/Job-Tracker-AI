# JobTrack AI — AI-Powered Job Application Tracker

A full-stack job application tracker built with **React + Vite** (frontend),
**Flask** (backend) and **SQLite** (database).

> Status: **Stage 1 complete** — project structure, Flask API skeleton,
> SQLite configuration and a live frontend/backend connection check.

## Project structure

```
JobTrack-AI/
├── backend/
│   ├── app.py              # Flask entry point (health check for now)
│   ├── config.py           # Settings, SQLite path, CORS
│   ├── requirements.txt    # Python packages
│   ├── .env.example        # Copy to .env and change the secrets
│   ├── models/             # Database models (next stages)
│   ├── routes/             # API blueprints (next stages)
│   ├── services/           # Business logic + AI calls (later)
│   ├── instance/           # jobtrack.db lives here (auto-created)
│   ├── uploads/            # Uploaded resumes (later)
│   └── venv/               # Python virtual environment (not committed)
├── frontend/
│   ├── src/
│   │   ├── App.jsx         # Setup check page
│   │   ├── main.jsx
│   │   ├── index.css
│   │   └── App.css
│   ├── vite.config.js      # Dev proxy /api -> Flask
│   └── package.json
└── .gitignore
```

## How to run the project

Open **two terminals** in the `JobTrack-AI` folder.

### Terminal 1 — backend (http://127.0.0.1:5000)

```powershell
cd backend
.\venv\Scripts\Activate.ps1
python app.py
```

### Terminal 2 — frontend (http://localhost:5173)

```powershell
cd frontend
npm run dev
```

Then open **http://localhost:5173**. You should see all three status rows
green: React, Flask and SQLite.

## Useful commands

| Task                       | Command                              |
| -------------------------- | ------------------------------------ |
| Install Python packages    | `pip install -r requirements.txt`     |
| Check the API directly     | `Invoke-RestMethod http://127.0.0.1:5000/api/health` |
| Build the frontend         | `npm run build`                      |

## Notes

- `venv/`, `node_modules/`, `.env` and the SQLite file are ignored by Git.
- The default secrets in `config.py` are for local development only.
