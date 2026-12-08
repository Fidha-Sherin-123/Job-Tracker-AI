# JobTrack AI — AI-Powered Job Application Tracker

A full-stack job application tracker built with **React + Vite** (frontend),
**Flask** (backend) and **SQLite** (database).

> Status: **Stage 6 complete** — secure accounts, full job application
> management, live dashboard charts, an ATS resume analyzer, interview
> preparation with saved practice progress, CSV export, follow-up reminders
> and a free deployment guide.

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
- Follow-ups due panel: overdue, due today and due within 14 days
- Recent applications list with status badges
- Friendly empty state for new users

**Job applications**
- Add, edit and delete applications in a dialog with validation
- Fields: company, job title, location, salary, application date,
  status, job description, next action and follow-up date
- Statuses: Applied, Interview, Selected, Rejected
- Follow-up badges in the table (overdue, due today, in N days)
- **Export CSV** of the current search/filter, ready for Excel
- Server-side search by company or job title
- Status filter and combined search/filter
- Pagination (8 per page)
- Success/error toasts and delete confirmation
- Every user only ever sees their own applications

**Resume analyzer**
- Upload a PDF resume (up to 5 MB) with an optional target role
- Text is extracted from the PDF on the server
- ATS score out of 100 with a colour-coded ring
- Skills detected in the resume and skills still missing for the role
- ATS checklist (contact details, sections, bullet points, measurable
  results, length)
- Strengths list and concrete recommended fixes
- Latest analysis is saved per user and reloaded automatically
- **Works offline with no paid API**: a real local heuristic analyzer is the
  default
- Optional AI mode: set an OpenAI-compatible API key and the app uses the
  model automatically, falling back to the local analysis if the provider fails

**Interview preparation**
- Choose any tracked application to prepare for
- Technical, behavioural and role-fit questions with answer guidance
- Questions built from the job description (skills mentioned in the posting)
- Curated local question bank per role family — **no paid API needed**
- Optional AI mode generates questions tailored to the exact posting
- Grouped by category with a progress bar
- "Show answer guidance" for each question
- Mark questions as practised; progress is saved per application and restored
  on reload
- Regenerate a set at any time (with confirmation, since it clears progress)

## Project structure

```
JobTrack-AI/
├── backend/
│   ├── app.py                    # App factory, JWT setup, table creation
│   ├── config.py                 # Settings, SQLite path, uploads, AI config
│   ├── extensions.py             # Shared db / jwt / cors objects
│   ├── requirements.txt
│   ├── .env.example              # Copy to .env and change the secrets
│   ├── models/
│   │   ├── user.py               # User + password hashing
│   │   ├── job_application.py    # Job application table
│   │   ├── interview_session.py  # Saved question sets + practice progress
│   │   ├── resume_analysis.py    # Saved resume reviews
│   │   └── token_blocklist.py    # Revoked JWT IDs
│   ├── routes/
│   │   ├── auth.py               # /api/auth endpoints
│   │   ├── applications.py       # CRUD + dashboard statistics
│   │   ├── interviews.py         # Question sets + practice progress
│   │   └── resumes.py            # Resume upload + analysis endpoints
│   ├── services/
│   │   ├── interview_prep.py     # Local question bank + AI generation
│   │   └── resume_analyzer.py    # PDF text, local ATS checks, AI provider
│   ├── instance/                 # jobtrack.db (auto-created, not committed)
│   ├── uploads/                  # Uploaded resumes, one folder per user
│   └── venv/                     # Python virtual environment (not committed)
├── frontend/
│   ├── src/
│   │   ├── api/                  # fetch wrapper, applications, resumes,
│   │   │                         # interviews
│   │   ├── components/           # AppShell, dialogs, StatCard, badges...
│   │   ├── context/              # AuthContext
│   │   ├── pages/                # Login, Register, Dashboard,
│   │   │                         # Applications, ResumeAnalyzer,
│   │   │                         # InterviewPrep
│   │   ├── styles/               # auth, shell, dashboard, applications,
│   │   │                         # modal, resume, interview
│   │   ├── App.jsx               # Routes
│   │   ├── constants.js          # Statuses + chart colours
│   │   ├── main.jsx
│   │   └── index.css             # Theme variables + shared styles
│   ├── .env.example              # VITE_API_URL for a deployed backend
│   ├── vite.config.js            # Dev proxy /api -> Flask
│   └── package.json
├── DEPLOYMENT.md                 # Free deploy guide (PythonAnywhere + Netlify)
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

## AI configuration (optional)

The resume analyzer and interview prep work out of the box with **no API
key** — they use a local ATS review and a curated question bank. To use a real
AI model instead, copy `backend/.env.example` to `backend/.env` and fill in an
OpenAI-compatible provider:

```env
AI_API_KEY=your-key-here
AI_BASE_URL=https://api.groq.com/openai/v1
AI_MODEL=llama-3.3-70b-versatile
AI_TIMEOUT=45
```

Any OpenAI-compatible endpoint works, for example:

- **Groq** free tier — `https://api.groq.com/openai/v1`
- **Ollama** running locally — `http://localhost:11434/v1`, with
  `AI_API_KEY=ollama` and a model you have pulled (e.g. `llama3.2`)

If the provider is unreachable, the app falls back to the local analysis and
shows a short notice instead of an error.

## Deployment

`DEPLOYMENT.md` contains a step-by-step free deployment guide: Flask + SQLite
on **PythonAnywhere** and the React build on **Netlify** (Render instructions
included too). In short, set `CORS_ORIGINS` on the backend and `VITE_API_URL`
on the frontend, then redeploy.

## API endpoints

| Method | Endpoint                       | Auth | Purpose                            |
| ------ | ------------------------------ | ---- | ---------------------------------- |
| GET    | `/api/health`                  | No   | Server + database status           |
| POST   | `/api/auth/register`           | No   | Create account, return JWT         |
| POST   | `/api/auth/login`              | No   | Log in, return JWT                 |
| GET    | `/api/auth/me`                 | Yes  | Current user profile               |
| POST   | `/api/auth/logout`             | Yes  | Revoke the current JWT             |
| GET    | `/api/applications`            | Yes  | List (supports `?search=&status=`) |
| POST   | `/api/applications`            | Yes  | Create an application              |
| PUT    | `/api/applications/<id>`       | Yes  | Update an application              |
| DELETE | `/api/applications/<id>`       | Yes  | Delete an application              |
| GET    | `/api/applications/stats`      | Yes  | Dashboard counters, charts, follow-ups |
| GET    | `/api/applications/export`     | Yes  | CSV download (same filters as list) |
| POST   | `/api/resumes/analyze`         | Yes  | Upload a PDF and analyze it        |
| GET    | `/api/resumes/latest`          | Yes  | Latest saved resume review         |
| GET    | `/api/interviews`              | Yes  | List sets (supports `?application_id=`) |
| POST   | `/api/interviews`              | Yes  | Generate a set for an application  |
| GET    | `/api/interviews/<id>`         | Yes  | One saved question set             |
| PATCH  | `/api/interviews/<id>`         | Yes  | Save practised question numbers    |

Send the token as `Authorization: Bearer <token>`.

`POST /api/resumes/analyze` expects `multipart/form-data` with a `resume` PDF
file and an optional `target_role` text field.

`POST /api/interviews` expects JSON like `{"application_id": 1}`. There is one
saved question set per application; posting again regenerates it and resets
practice progress. `PATCH` expects `{"practiced": [0, 2, 5]}`.

## Useful commands

| Task                    | Command                                              |
| ----------------------- | ---------------------------------------------------- |
| Install Python packages | `pip install -r requirements.txt`                    |
| Check the API directly  | `Invoke-RestMethod http://127.0.0.1:5000/api/health` |
| Build the frontend      | `npm run build`                                      |

## Notes

- `venv/`, `node_modules/`, `.env`, the SQLite file and uploaded resumes are
  ignored by Git.
- Uploaded PDFs are stored per user in `backend/uploads/<user id>/`.
- Tokens expire after 24 hours; logging out revokes the token immediately.
- Charts are drawn with plain CSS/SVG, so no paid chart library is needed.
- The analyzer accepts text-based PDFs only; scanned image PDFs are rejected
  with a clear message.
- Deleting an application also deletes its saved interview question set.
- `GET /api/applications/export` returns UTF-8 CSV with a BOM so Excel opens
  symbols such as £/€ correctly, and respects the current search/status filter.
- The dashboard shows follow-ups for Applied/Interview applications only;
  Selected/Rejected ones are treated as finished.
- Older SQLite databases are upgraded automatically on startup (the two new
  columns are added without touching existing rows).
