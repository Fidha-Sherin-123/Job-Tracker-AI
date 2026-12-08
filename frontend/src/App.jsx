import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [health, setHealth] = useState({ loading: true, error: null, data: null })

  useEffect(() => {
    fetch('/api/health')
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Server responded with ${response.status}`)
        }
        return response.json()
      })
      .then((data) => setHealth({ loading: false, error: null, data }))
      .catch((error) =>
        setHealth({ loading: false, error: error.message, data: null })
      )
  }, [])

  return (
    <main className="setup-page">
      <div className="setup-card">
        <span className="badge">Stage 1</span>
        <h1>JobTrack AI</h1>
        <p className="subtitle">AI-Powered Job Application Tracker</p>

        <div className="status-list">
          <div className="status-row">
            <span>React frontend</span>
            <span className="dot ok" />
            <strong>Running</strong>
          </div>
          <div className="status-row">
            <span>Flask backend</span>
            <span
              className={
                health.loading ? 'dot pending' : health.error ? 'dot bad' : 'dot ok'
              }
            />
            <strong>
              {health.loading
                ? 'Checking...'
                : health.error
                  ? 'Not reachable'
                  : 'Connected'}
            </strong>
          </div>
          <div className="status-row">
            <span>SQLite database</span>
            <span
              className={
                health.loading ? 'dot pending' : health.error ? 'dot bad' : 'dot ok'
              }
            />
            <strong>
              {health.loading
                ? 'Checking...'
                : health.error
                  ? 'Unknown'
                  : health.data.database}
            </strong>
          </div>
        </div>

        {health.error && (
          <p className="hint">
            Start the backend with <code>python app.py</code> inside the
            backend folder, then refresh this page.
          </p>
        )}

        <p className="hint">
          Project setup is complete. Dashboard and features come next.
        </p>
      </div>
    </main>
  )
}

export default App
