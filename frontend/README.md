# JobTrack AI — Frontend

React 19 + Vite client for **JobTrack AI**. See the
[root README](../README.md) for the full project overview, features and setup
instructions.

## Local development

```bash
npm install
npm run dev
```

The dev server runs on <http://localhost:5173> and proxies `/api` requests to
the Flask backend at `http://127.0.0.1:5000` (see `vite.config.js`).

## Scripts

| Command | Purpose |
| ------- | ------- |
| `npm run dev` | Start the Vite dev server with HMR |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint |
