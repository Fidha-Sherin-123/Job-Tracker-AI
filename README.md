# JobTrack AI — AI-Powered Job Application Tracker

A full-stack job application tracker built with **React + Vite** (frontend),
**Flask** (backend) and **SQLite** (database).

> Status: **Stage 2 complete** — registration, login, logout, session restore
> and protected routes are working. Job tracking and the dashboard come next.

## Features so far

- Register and log in with email + password
- Passwords stored as secure scrypt hashes (never plain text)
- JWT login tokens (24-hour lifetime)
- Server-side logout: the token is added to a blocklist, so it cannot be reused
- Session survives a page reload; protected pages redirect to `/login`
- Responsive login/register pages with inline validation and error messages

## Project structure

```
JobTrack-AI/
├── backend/
│   ├── app.py                 # Flask app factory, JWT setup, health check
│   ├── config.py              # Settings, SQLite path, token lifetime
│   ├── extensions.py          # Shared db / jwt / cors objects
│   ├── requirements.txt       # Python packages
│   ├── .env.example           # Copy to .env and change the secrets
│   ├── models/
│   │   ├── user.py            # User + password hashing
│   │   ├── job_application.py # Job application table (used in Stage 3)
│   │   └── token_blocklist.py # Revoked JWT IDs
│   ├── routes/auth.py         # /api/auth endpoints
│   ├── services/              # Business logic + AI calls (later)
│   ├── instance/              # jobtrack.db (auto-created, not committed)
│   ├── uploads/               # Uploaded resumes (later)
│   └── venv/                  # Python virtual environment (not committed)
├── frontend/
│   ├── src/
│   │   ├── api/client.js      # fetch wrapper + JWT handling
│   │   ├── context/           # AuthContext (login/register/logout)
│   │   ├── components/        # Logo, ProtectedRoute
│   │   ├── pages/             # Login, Register, Home
│   │   ├── styles/            # auth.css, app.css
│   │   ├── App.jsx            # Routes
│   │   ├── main.jsx
│   │   └── index.css          # Theme variables + shared styles
│   ├── vite.config.js         # Dev proxy /api -> Flask
│   └── package.json
├── .gitignore
└── README.md
```

## How to run the project

Open **two terminals** in the `JobTrack-AI` folder.

### Terminal 1 — backend (http://127.0.0.1:5000)

```powershell
cd backend
.\venv\Scripts\Activate.ps1
python app.py
```

If PowerShell blocks activation, run
`Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first, or use
`.\venv\Scripts\python.exe app.py` directly.

### Terminal 2 — frontend (http://localhost:5173)

```powershell
cd frontend
npm run dev
```

Open **http://localhost:5173** and choose **Create an account**. The database
and all tables are created automatically on the first backend start.

## API endpoints

| Method | Endpoint             | Auth | Purpose                          |
| ------ | -------------------- | ---- | -------------------------------- |
| GET    | `/api/health`        | No   | Server + database status         |
| POST   | `/api/auth/register` | No   | Create account, return JWT       |
| POST   | `/api/auth/login`    | No   | Log in, return JWT               |
| GET    | `/api/auth/me`       | Yes  | Current user profile             |
| POST   | `/api/auth/logout`   | Yes  | Revoke the current JWT           |

Send the token as `Authorization: Bearer <token>`.

## Useful commands

| Task                    | Command                                              |
| ----------------------- | ---------------------------------------------------- |
| Install Python packages | `pip install -r requirements.txt`                    |
| Check the API directly  | `Invoke-RestMethod http://127.0.0.1:5000/api/health` |
| Build the frontend      | `npm run build`                                      |

## Notes

- `venv/`, `node_modules/`, `.env` and the SQLite file are ignored by Git.
- The `backend/.env` file holds local development secrets and is not committed.
- Tokens expire after 24 hours; logging out revokes the token immediately.
