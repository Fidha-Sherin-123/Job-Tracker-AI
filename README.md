# JobTrack AI — AI-Powered Job Application Tracker

A full-stack job search workspace that keeps every application, resume review and
interview preparation session in one place.

Track applications through each stage, see live dashboard statistics, export your
data to Excel, upload a PDF resume for an ATS-style review, and generate tailored
interview questions with answer guidance. Private accounts, a clean responsive UI
and **no paid API required** — the AI features ship with a local engine and work
fully offline.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.1-000000?logo=flask&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white)

---

## Features

### Accounts and security
- Register and log in with email + password
- Passwords stored as one-way **scrypt** hashes, never plain text
- **JWT** access tokens (24-hour lifetime) sent as `Authorization: Bearer ...`
- Server-side logout: revoked tokens are added to a blocklist
- Sessions survive page reloads; protected routes redirect to `/login`
- Every API query is scoped to the logged-in user — accounts never see each
  other's data

### Dashboard
- Stat cards for total, applied, interviews, selected and rejected
- Status-breakdown donut chart and applications-per-month bar chart (CSS/SVG,
  no chart library)
- **Follow-ups due** panel: overdue, due today and due within 14 days
- Recent applications list with status badges
- Friendly empty states for brand-new accounts

### Job applications
- Add, edit and delete applications in a validated dialog
- Fields: company, job title, location, salary, application date, status,
  job description, next action and follow-up date
- Statuses: **Applied**, **Interview**, **Selected**, **Rejected**
- Follow-up badges in the table (overdue / due today / in N days)
- Search by company or job title, status filter, and combined filtering
- Pagination (8 rows per page) and sticky row actions on narrow screens
- **CSV export** of the current filtered view, UTF-8 with BOM for Excel
- Confirmation dialogs and success/error toasts

### Resume analyzer
- Upload a text-based PDF (up to 5 MB) plus an optional target role
- ATS score out of 100 with a colour-coded ring
- Detected skills and skills still missing for the target role
- ATS checklist (contact details, sections, bullet points, measurable results,
  length) with pass/fail details
- Strengths and concrete recommended fixes
- Latest review saved per user and restored automatically
- Optional OpenAI-compatible AI mode with automatic local fallback

### Interview preparation
- Choose any tracked application to prepare for
- Technical, behavioural and role-fit questions grouped by category
- Questions built from the job description's skills and technologies
- Curated local question bank per role family — no API key needed
- Optional AI mode for questions tailored to the exact posting
- "Show answer guidance" for every question
- Mark questions as practised; progress is saved per application
- Regenerate a set at any time (with confirmation, since it resets progress)

---

## Screenshots

**Login**

![Login screen](docs/screenshots/01-login.png)

**Dashboard**

![Dashboard with stats, charts and follow-ups](docs/screenshots/02-dashboard.png)

**Applications**

![Applications table with filters and row actions](docs/screenshots/03-applications.png)

**Resume analyzer**

![Resume ATS review](docs/screenshots/04-resume-analyzer.png)

**Interview preparation**

![Interview question set with progress](docs/screenshots/05-interview-prep.png)

---

## Tech stack

| Layer      | Technology |
| ---------- | ---------- |
| Frontend   | React 19, React Router 7, Vite 8, plain CSS |
| Backend    | Python, Flask 3.1, Flask-JWT-Extended, Flask-CORS |
| Database   | SQLite via Flask-SQLAlchemy |
| PDF        | pypdf |
| AI (opt.)  | Any OpenAI-compatible chat API (Groq, OpenRouter, Ollama, OpenAI) |
| Tooling    | npm, pip, venv, Oxlint |

---

## Project structure

```text
JobTrack-AI/
├── backend/
│   ├── app.py                  # App factory, blueprint setup, DB migration, health check
│   ├── config.py               # Environment-driven settings (secrets, CORS, uploads, AI)
│   ├── extensions.py           # Shared db / jwt / cors objects
│   ├── request_utils.py        # Safe JSON body parsing helper
│   ├── requirements.txt
│   ├── .env.example            # Copy to .env and set real secrets
│   ├── models/                 # User, JobApplication, ResumeAnalysis, InterviewSession, TokenBlocklist
│   ├── routes/                 # auth, applications, resumes, interviews
│   ├── services/               # Local ATS analyzer + local question bank (with optional AI)
│   ├── instance/               # jobtrack.db — created automatically, not committed
│   └── uploads/                # Uploaded resumes, one folder per user, not committed
├── frontend/
│   ├── src/
│   │   ├── api/                # fetch wrapper and endpoint modules
│   │   ├── components/         # AppShell, dialogs, badges, route guard
│   │   ├── context/            # AuthContext
│   │   ├── pages/              # Login, Register, Dashboard, Applications, ResumeAnalyzer, InterviewPrep
│   │   ├── styles/             # Page-level CSS
│   │   ├── App.jsx             # Routes
│   │   └── main.jsx
│   ├── public/
│   ├── .env.example            # VITE_API_URL for deployed backends
│   ├── vite.config.js          # Dev proxy /api -> Flask
│   └── package.json
├── docs/
│   └── screenshots/            # Images used by this README
├── DEPLOYMENT.md               # Free deployment guide (PythonAnywhere + Netlify)
├── .gitignore
└── README.md
```

---

## Getting started

### Prerequisites

- **Python 3.10+** (tested on Python 3.13)
- **Node.js 20.19+** and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-USERNAME/jobtrack-ai.git
cd jobtrack-ai
```

### 2. Backend setup

**Windows (PowerShell):**

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Create two strong secrets and put them in `backend/.env`:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Run it twice — once for `SECRET_KEY`, once for `JWT_SECRET_KEY`.

> If PowerShell blocks `Activate.ps1`, either run
> `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first, or skip
> activation and use `.\venv\Scripts\python.exe app.py`.

### 3. Frontend setup

Open a **second terminal** at the project root:

```bash
cd frontend
npm install
```

No frontend `.env` is needed for local development — Vite proxies `/api` to
`http://127.0.0.1:5000`.

### 4. Run the backend

```powershell
cd backend
.\venv\Scripts\Activate.ps1   # macOS/Linux: source venv/bin/activate
python app.py
```

The API starts on **http://127.0.0.1:5000**. On first start it creates
`backend/instance/jobtrack.db` and all tables automatically.

Check it is healthy:

```powershell
Invoke-RestMethod http://127.0.0.1:5000/api/health
# {"app":"JobTrack AI","database":"connected","status":"ok"}
```

### 5. Run the frontend

```powershell
cd frontend
npm run dev
```

Open **http://localhost:5173** and choose **Create an account**.

### Production build (optional)

```bash
cd frontend
npm run build      # output in frontend/dist
npm run preview    # serve the built app locally
```

---

## Environment variables

### Backend — `backend/.env`

| Variable         | Required | Purpose |
| ---------------- | -------- | ------- |
| `SECRET_KEY`     | Yes      | Flask signing key |
| `JWT_SECRET_KEY` | Yes      | Signs login tokens |
| `CORS_ORIGINS`   | No       | Comma-separated browser origins; defaults to localhost dev URLs |
| `AI_API_KEY`     | No       | Enables real AI; leave empty for the local engine |
| `AI_BASE_URL`    | No       | OpenAI-compatible endpoint |
| `AI_MODEL`       | No       | Model name at that endpoint |
| `AI_TIMEOUT`     | No       | AI request timeout in seconds (default 45) |
| `FLASK_DEBUG`    | No       | `0` disables Flask debug mode |

### Frontend — `frontend/.env`

| Variable       | Required | Purpose |
| -------------- | -------- | ------- |
| `VITE_API_URL` | Online   | Full backend URL ending in `/api` (e.g. `https://user.pythonanywhere.com/api`). Leave unset locally. |

> **Never commit `.env` files.** They are ignored by `.gitignore`; only the
> `.env.example` templates belong in the repository.

---

## Optional AI mode

The resume analyzer and interview prep work out of the box with **no API key**.
To use a real model instead, set these values in `backend/.env`:

```env
AI_API_KEY=your-key-here
AI_BASE_URL=https://api.groq.com/openai/v1
AI_MODEL=llama-3.3-70b-versatile
AI_TIMEOUT=45
```

Any OpenAI-compatible endpoint works:

- **Groq** free tier — `https://api.groq.com/openai/v1`
- **Ollama** locally — `http://localhost:11434/v1`, with
  `AI_API_KEY=ollama` and a model you have pulled (e.g. `llama3.2`)

If the provider is unreachable or returns an unusable response, the app falls
back to the local analysis and shows a short notice instead of failing.

---

## API overview

All endpoints are under `/api`. Protected routes require
`Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Purpose |
| ------ | -------- | ---- | ------- |
| GET    | `/health` | No | Server and database status |
| POST   | `/auth/register` | No | Create account, return JWT |
| POST   | `/auth/login` | No | Log in, return JWT |
| GET    | `/auth/me` | Yes | Current user profile |
| POST   | `/auth/logout` | Yes | Revoke the current JWT |
| GET    | `/applications` | Yes | List applications (`?search=&status=`) |
| POST   | `/applications` | Yes | Create an application |
| PUT    | `/applications/<id>` | Yes | Update an application |
| DELETE | `/applications/<id>` | Yes | Delete an application |
| GET    | `/applications/stats` | Yes | Dashboard counters, charts, follow-ups |
| GET    | `/applications/export` | Yes | CSV download (same filters as list) |
| POST   | `/resumes/analyze` | Yes | Upload and analyze a PDF (multipart: `resume`, `target_role`) |
| GET    | `/resumes/latest` | Yes | Latest saved resume review |
| GET    | `/interviews` | Yes | List saved question sets (`?application_id=`) |
| POST   | `/interviews` | Yes | Generate a set (`{"application_id": 1}`) |
| GET    | `/interviews/<id>` | Yes | One saved question set |
| PATCH  | `/interviews/<id>` | Yes | Save practised question numbers (`{"practiced": [0, 2]}`) |

There is one interview set per application; posting again regenerates it and
resets practice progress.

---

## Testing

The app was verified end to end in a real browser:

| Area | Checks |
| ---- | ------ |
| Auth | Register, login, logout, wrong-password error, token revocation, protected-route redirects, session persistence |
| Applications | Create, edit, delete with confirmation, validation, pagination, search, status filter, empty/no-match states |
| Dashboard | Correct counters, donut, monthly chart, follow-ups (overdue/future), recent list |
| CSV export | Full and filtered exports, UTF-8 BOM, quoting, headers |
| Resume AI | Valid PDF upload, ATS result, persistence after reload, non-PDF and fake-PDF rejection |
| Interview prep | Generate, answer guidance, save progress, reload persistence, regenerate with confirmation, per-application isolation |
| Edge cases | Empty accounts, malformed request bodies, invalid IDs, oversized files |

The backend log showed no HTTP 500 responses during the full test run.

---

## Security notes

- Passwords are hashed with Werkzeug's **scrypt** implementation.
- Access tokens expire after 24 hours and can be revoked on logout.
- All application, resume and interview queries are filtered by user ID.
- Uploads are size-limited, extension-checked, header-checked and stored with a
  random prefix under a per-user folder.
- CORS only allows the configured frontend origins.
- Secrets and runtime data (`.env`, SQLite database, uploaded resumes) are
  excluded from Git.
- For production, serve over HTTPS, set `FLASK_DEBUG=0`, and keep
  `SECRET_KEY`/`JWT_SECRET_KEY` private.

---

## Deployment

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for a free step-by-step guide using
**PythonAnywhere** (Flask + persistent SQLite) and **Netlify** (React build).
In short: set `CORS_ORIGINS` on the backend and `VITE_API_URL` on the frontend
before deploying.

---

## Troubleshooting

| Problem | Solution |
| ------- | -------- |
| `Activate.ps1 cannot be loaded` | Run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`, or use `.\venv\Scripts\python.exe app.py` |
| Port 5000 already in use | Stop the other process, or change the port in `backend/app.py` and the Vite proxy |
| `npm install` errors | Confirm Node.js 20.19+ is installed, then delete `node_modules` and retry |
| Frontend can't reach the API | The backend must be running on port 5000; check `http://127.0.0.1:5000/api/health` |
| PDF rejected | Only text-based PDFs are supported; scanned images must be exported as text PDFs |
| AI features say "local" | That is expected without `AI_API_KEY`; the local engine is fully functional |

---

## Notes

- The SQLite database is created automatically and upgraded safely when new
  columns are introduced.
- Deleting an application also deletes its saved interview question set.
- Charts use plain CSS/SVG, so there is no paid charting dependency.
- CSV exports include a UTF-8 BOM so Excel opens currency symbols and accents
  correctly.
