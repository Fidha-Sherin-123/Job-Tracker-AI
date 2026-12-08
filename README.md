# JobTrack AI — AI-Powered Job Application Tracker

A full-stack job application tracker built with **React + Vite** (frontend),
**Flask** (backend) and **SQLite** (database).

> Status: **Stage 3 complete** — secure accounts, full job application
> management and a live dashboard with charts. AI features come next.

## Features so far

**Accounts**
- Register and log in with email + password
- Passwords stored as secure scrypt hashes (never plain text)
- JWT login tokens (24-hour lifetime)
- Server-side logout: the token is added to a blocklist and cannot be reused
- Session survives reload; protected pages redirect to `/login`

**Dashboard**
- Live cards: total, applied, interviews, selected, rejected
- Status breakdown donut chart
- Applications-per-month bar chart (last 6 months)
- Recent applications list with status badges
- Friendly empty state for new users

**Job applications**
- Add, edit and delete applications in a dialog with validation
- Fields: company, job title, location, salary, application date,
  status and job description
- Statuses: Applied, Interview, Selected, Rejected
- Server-side search by company or job title
- Status filter and combined search/filter
- Pagination (8 per page)
- Success/error toasts and delete confirmation
- Every user only ever sees their own applications

## Project structure

```
JobTrack-AI/
├── backend/
│   ├── app.py                    # App factory, JWT setup, table creation
│   ├── config.py                 # Settings, SQLite path, token lifetime
│   ├── extensions.py             # Shared db / jwt / cors objects
│   ├── requirements.txt
│   ├── .env.example              # Copy to .env and change the secrets
│   ├── models/
│   │   ├── user.py               # User + password hashing
│   │   ├── job_application.py    # Job application table
│   │   └── token_blocklist.py    # Revoked JWT IDs
│   ├── routes/
│   │   ├── auth.py               # /api/auth endpoints
│   │   └── applications.py       # CRUD + dashboard statistics
│   ├── services/                 # Business logic + AI calls (later)
│   ├── instance/                 # jobtrack.db (auto-created, not committed)
│   ├── uploads/                  # Uploaded resumes (later)
│   └── venv/                     # Python virtual environment (not committed)
├── frontend/
│   ├── src/
│   │   ├── api/                  # fetch wrapper + applications API
│   │   ├── components/           # AppShell, dialogs, StatCard, badges...
│   │   ├── context/              # AuthContext
│   │   ├── pages/                # Login, Register, Dashboard, Applications
│   │   ├── styles/               # auth, app shell, dashboard, applications, modal
│   │   ├── App.jsx               # Routes
│   │   ├── constants.js          # Statuses + chart colours
│   │   ├── main.jsx
│   │   └── index.css             # Theme variables + shared styles
│   ├── vite.config.js            # Dev proxy /api -> Flask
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

| Method | Endpoint                       | Auth | Purpose                        |
| ------ | ------------------------------ | ---- | ------------------------------ |
| GET    | `/api/health`                  | No   | Server + database status       |
| POST   | `/api/auth/register`           | No   | Create account, return JWT     |
| POST   | `/api/auth/login`              | No   | Log in, return JWT             |
| GET    | `/api/auth/me`                 | Yes  | Current user profile           |
| POST   | `/api/auth/logout`             | Yes  | Revoke the current JWT         |
| GET    | `/api/applications`            | Yes  | List (supports `?search=&status=`) |
| POST   | `/api/applications`            | Yes  | Create an application          |
| PUT    | `/api/applications/<id>`       | Yes  | Update an application          |
| DELETE | `/api/applications/<id>`       | Yes  | Delete an application          |
| GET    | `/api/applications/stats`      | Yes  | Dashboard counters + charts    |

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
- Charts are drawn with plain CSS/SVG, so no paid chart library is needed.
