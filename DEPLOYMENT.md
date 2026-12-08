# Deploying JobTrack AI

This guide walks you through putting the app online for free. You will deploy
two pieces:

| Piece    | What it is              | Suggested host                     |
| -------- | ----------------------- | ---------------------------------- |
| Backend  | Flask API + SQLite file | **PythonAnywhere** (free tier)     |
| Frontend | React build (static)    | **Netlify** or **Vercel** (free)   |

> **Why PythonAnywhere for the backend?** The app stores data in a SQLite file.
> Free hosts that spin down or reset their filesystem (such as Render's free
> web services) will lose your database. PythonAnywhere keeps files between
> restarts on every tier. Render works too — you just need a persistent disk,
> which is a paid add-on.

You can do the steps in any order. The only hard rule is that the frontend must
know the backend URL before you build it.

---

## 0. Before you start

1. Push this project to a GitHub repository.
2. Make sure the local build works:

   ```powershell
   cd frontend
   npm run build
   ```

3. Generate two long random secrets for the backend. In PowerShell:

   ```powershell
   -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | % {[char]$_})
   ```

   Run it twice — one value for `SECRET_KEY`, one for `JWT_SECRET_KEY`.

---

## 1. Deploy the backend (PythonAnywhere)

### 1.1 Create the web app

1. Sign up at <https://www.pythonanywhere.com> and open **Dashboard**.
2. Click **Web → Add a new web app**.
3. Choose **Flask** and the latest **Python 3.13** version.
4. Accept the default project path, e.g. `/home/YOURNAME/mysite`.

### 1.2 Upload the code

Open a **Bash console** on PythonAnywhere and run:

```bash
cd ~
git clone https://github.com/YOURNAME/jobtrack-ai.git
```

(Replace the URL with your repository.) The backend lives in
`~/jobtrack-ai/backend`.

### 1.3 Install packages

```bash
cd ~/jobtrack-ai/backend
python3.13 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 1.4 Add environment variables

Create `~/jobtrack-ai/backend/.env` with your real values:

```env
SECRET_KEY=PASTE_FIRST_RANDOM_STRING
JWT_SECRET_KEY=PASTE_SECOND_RANDOM_STRING
CORS_ORIGINS=https://YOUR-SITE.netlify.app

# Optional — leave AI_API_KEY empty to keep the free local analyzer.
AI_API_KEY=
AI_BASE_URL=https://api.groq.com/openai/v1
AI_MODEL=llama-3.3-70b-versatile
AI_TIMEOUT=45
```

> Update `CORS_ORIGINS` after step 2 gives you the real frontend URL. Use a
> comma-separated list if you have several (for example a Netlify preview and
> the production domain).

### 1.5 Point the web app at this project

In **Web → Code**:

- **Source code:** `/home/YOURNAME/jobtrack-ai/backend`
- **Working directory:** `/home/YOURNAME/jobtrack-ai/backend`
- **WSGI configuration file:** click it and replace its contents with:

  ```python
  import sys

  path = "/home/YOURNAME/jobtrack-ai/backend"
  if path not in sys.path:
      sys.path.insert(0, path)

  from app import app as application
  ```

  Keep the `/home/YOURNAME/mysite` line commented out or delete it.

- Under **Virtualenv**, enter `/home/YOURNAME/jobtrack-ai/backend/venv`.

### 1.6 Create the database and reload

In the Bash console:

```bash
cd ~/jobtrack-ai/backend
source venv/bin/activate
python -c "from app import app"
```

This creates `instance/jobtrack.db` and the tables.

Back on the **Web** tab, click **Reload**. Visit:

```text
https://YOURNAME.pythonanywhere.com/api/health
```

You should see `{"app": "JobTrack AI", "database": "connected", "status": "ok"}`.

> PythonAnywhere free accounts need one click every three months to keep the
> web app running. That is normal.

---

## 2. Deploy the frontend (Netlify)

### 2.1 Create the site

1. Sign up at <https://app.netlify.com>.
2. **Add new site → Import an existing project → GitHub** and pick your repo.
3. Set:
   - **Base directory:** `frontend`
   - **Build command:** `npm run build`
   - **Publish directory:** `frontend/dist`
4. Open **Site configuration → Environment variables** and add:

   | Key            | Value                                              |
   | -------------- | -------------------------------------------------- |
   | `VITE_API_URL` | `https://YOURNAME.pythonanywhere.com/api`          |

   Vite only reads variables that start with `VITE_`, and they are baked in at
   build time — so add this **before** the first deploy (or redeploy after
   changing it).

5. Click **Deploy site**.

### 2.2 Allow the site through CORS

Copy the Netlify URL (for example `https://jobtrack-ai.netlify.app`). Go back to
PythonAnywhere, edit `backend/.env`:

```env
CORS_ORIGINS=https://jobtrack-ai.netlify.app
```

Then click **Reload** on the Web tab.

### 2.3 Single-page routing

Netlify already serves `index.html` for unknown paths on simple sites. If a
direct visit to `/applications` returns a 404, add a `frontend/public/_redirects`
file containing:

```text
/*  /index.html  200
```

and redeploy.

---

## 3. Smoke test the live app

1. Open the Netlify URL.
2. Register a new account and log in.
3. Add an application with a follow-up date in the next few days.
4. Check that the dashboard shows the follow-up panel and the charts.
5. Export the CSV and open it in Excel.
6. Open a browser dev console — there should be no errors.

If requests fail with a CORS message, double-check:
- `VITE_API_URL` ends with `/api` and has no trailing slash.
- The exact frontend origin is listed in `CORS_ORIGINS` (scheme included).
- You reloaded the PythonAnywhere web app after editing `.env`.

---

## Alternative: Render instead of PythonAnywhere

Render's free web services have an **ephemeral filesystem** — your SQLite
database and uploaded resumes disappear on every deploy or restart. Only use
Render if you attach a persistent disk (paid) or accept that data resets.

If you still want to try it:

1. **New → Web Service**, connect the repo.
2. Root directory: `backend`
3. Build command: `pip install -r requirements.txt`
4. Start command: `gunicorn app:app --bind 0.0.0.0:$PORT`
5. Add the environment variables from step 1.4, including `CORS_ORIGINS`.

Add `gunicorn` to `requirements.txt` for that host (it is not needed for local
Windows development or PythonAnywhere).

---

## Environment variables at a glance

| Variable         | Where      | Required | Purpose                                  |
| ---------------- | ---------- | -------- | ---------------------------------------- |
| `SECRET_KEY`     | backend    | Yes      | Flask signing key                        |
| `JWT_SECRET_KEY` | backend    | Yes      | Signs login tokens                       |
| `CORS_ORIGINS`   | backend    | Yes      | Browser origins allowed to call the API  |
| `AI_API_KEY`     | backend    | No       | Enables real AI for resume + interview   |
| `AI_BASE_URL`    | backend    | No       | OpenAI-compatible endpoint               |
| `AI_MODEL`       | backend    | No       | Model name at that endpoint              |
| `AI_TIMEOUT`     | backend    | No       | Request timeout in seconds               |
| `VITE_API_URL`   | frontend   | Online   | Full backend URL ending in `/api`        |

Never commit `.env` files. Both are ignored by Git; only the `.env.example`
files are tracked.
