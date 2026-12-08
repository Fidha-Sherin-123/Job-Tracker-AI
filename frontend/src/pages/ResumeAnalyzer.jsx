import { useEffect, useRef, useState } from 'react'
import AppShell from '../components/AppShell'
import { analyzeResume, getLatestAnalysis } from '../api/resumes'
import '../styles/resume.css'

const MAX_SIZE = 5 * 1024 * 1024

const ROLE_OPTIONS = [
  'Data Analyst',
  'Data Engineer',
  'Data Scientist',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'DevOps Engineer',
  'QA Engineer',
  'Product Manager',
  'UX Designer',
  'Mobile Developer',
]

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function providerLabel(provider) {
  if (provider === 'ai') return 'AI review'
  if (provider === 'local-fallback') return 'Local ATS review — AI unavailable'
  return 'Local ATS review'
}

function scoreTone(score) {
  if (score >= 80) return 'strong'
  if (score >= 60) return 'solid'
  return 'developing'
}

function ScoreRing({ score }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference

  return (
    <div
      className={`score-ring ${scoreTone(score)}`}
      role="img"
      aria-label={`Overall ATS score: ${score} out of 100`}
    >
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <circle className="score-track" cx="64" cy="64" r={radius} />
        <circle
          className="score-progress"
          cx="64"
          cy="64"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="score-center">
        <strong>{score}</strong>
        <span>/ 100</span>
      </div>
    </div>
  )
}

function CheckIcon({ passed }) {
  return (
    <svg
      className="check-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {passed ? (
        <path d="M20 6 9 17l-5-5" />
      ) : (
        <>
          <path d="M12 8v5" />
          <path d="M12 17h.01" />
          <circle cx="12" cy="12" r="9" />
        </>
      )}
    </svg>
  )
}

export default function ResumeAnalyzer() {
  const [analysis, setAnalysis] = useState(null)
  const [loadingLatest, setLoadingLatest] = useState(true)
  const [file, setFile] = useState(null)
  const [targetRole, setTargetRole] = useState('')
  const [dragging, setDragging] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const inputRef = useRef(null)
  const resultsRef = useRef(null)

  useEffect(() => {
    let active = true
    getLatestAnalysis()
      .then((data) => {
        if (active) setAnalysis(data.analysis)
      })
      .catch(() => {
        // A missing history is not an error for the user.
      })
      .finally(() => {
        if (active) setLoadingLatest(false)
      })

    return () => {
      active = false
    }
  }, [])

  function pickFile(candidate) {
    if (!candidate) return
    setNotice('')
    const isPdf =
      candidate.type === 'application/pdf' ||
      candidate.name.toLowerCase().endsWith('.pdf')

    if (!isPdf) {
      setError('Please choose a PDF file. Word and image files are not supported.')
      return
    }
    if (candidate.size > MAX_SIZE) {
      setError('That file is larger than 5 MB. Please upload a smaller PDF.')
      return
    }

    setError('')
    setFile(candidate)
  }

  function onDrop(event) {
    event.preventDefault()
    setDragging(false)
    pickFile(event.dataTransfer.files?.[0])
  }

  function clearFile() {
    setFile(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    if (!file) {
      setError('Choose a PDF resume before analyzing.')
      return
    }

    setSubmitting(true)
    setError('')
    setNotice('')

    try {
      const data = await analyzeResume({ file, targetRole })
      setAnalysis(data.analysis)
      setNotice(data.notice || '')
      clearFile()
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 80)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const result = analysis?.result

  return (
    <AppShell>
      <header className="topbar">
        <div>
          <p className="eyebrow">AI tools</p>
          <h1>Resume analyzer</h1>
        </div>
        {analysis && (
          <span className="resume-version-badge">
            Last review {formatDate(analysis.created_at)}
          </span>
        )}
      </header>

      <p className="resume-intro">
        Upload your resume as a PDF and get an ATS score, the skills we found,
        the skills a target role usually needs, and concrete fixes. Nothing is
        shared with anyone else.
      </p>

      <div className="resume-layout">
        <section className="panel upload-panel" aria-label="Upload a resume">
          <h2>Analyze a resume</h2>
          <p className="upload-help">
            PDF only, up to 5 MB. Text-based PDFs work best — scanned images
            cannot be read.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <label
              className={`dropzone${dragging ? ' is-dragging' : ''}${
                file ? ' has-file' : ''
              }`}
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              <input
                ref={inputRef}
                className="visually-hidden"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(event) => pickFile(event.target.files?.[0])}
              />
              <span className="dropzone-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4" />
                  <path d="m7 9 5-5 5 5" />
                  <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                </svg>
              </span>
              {file ? (
                <>
                  <strong className="dropzone-filename">{file.name}</strong>
                  <span className="dropzone-meta">{formatSize(file.size)} — ready to analyze</span>
                  <span className="dropzone-action">Choose a different file</span>
                </>
              ) : (
                <>
                  <strong>Drop your PDF here</strong>
                  <span className="dropzone-meta">or click to browse your files</span>
                </>
              )}
            </label>

            {file && (
              <button
                type="button"
                className="link-button"
                onClick={clearFile}
                disabled={submitting}
              >
                Remove selected file
              </button>
            )}

            <div className="field">
              <label htmlFor="target-role">Target role (optional)</label>
              <input
                id="target-role"
                type="text"
                list="role-options"
                placeholder="e.g. Data Analyst"
                value={targetRole}
                maxLength={120}
                onChange={(event) => setTargetRole(event.target.value)}
              />
              <datalist id="role-options">
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role} />
                ))}
              </datalist>
              <span className="field-hint">
                We use this to check the skills that role usually requires.
              </span>
            </div>

            {error && (
              <div className="form-alert" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner spinner-light" />
                  Analyzing your resume...
                </>
              ) : (
                'Analyze resume'
              )}
            </button>
          </form>

          <div className="upload-privacy">
            <span aria-hidden="true">🔒</span>
            Your PDF stays on this server and is only visible to your account.
          </div>
        </section>

        <section className="resume-results" ref={resultsRef} aria-live="polite">
          {notice && (
            <div className="notice-panel" role="status">
              {notice}
            </div>
          )}

          {loadingLatest && (
            <div className="panel inline-loading">
              <span className="spinner" />
              Loading your latest review...
            </div>
          )}

          {!loadingLatest && !analysis && (
            <div className="panel resume-empty">
              <div className="empty-state">
                <span className="empty-icon">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z" />
                    <path d="M14 2v5h5" />
                    <path d="M9 13h6M9 17h4" />
                  </svg>
                </span>
                <h2>No review yet</h2>
                <p>
                  Upload your resume and we will review its structure, skills
                  and keyword coverage. You will see your first result here.
                </p>
              </div>
            </div>
          )}

          {analysis && result && (
            <>
              <article className="panel score-panel">
                <ScoreRing score={result.ats_score} />
                <div className="score-copy">
                  <div className="score-headline">
                    <h2>Your resume score</h2>
                    <span className={`provider-badge provider-${analysis.provider}`}>
                      {providerLabel(analysis.provider)}
                    </span>
                  </div>
                  <p className="score-summary">{result.summary}</p>
                  <dl className="score-meta">
                    <div>
                      <dt>File</dt>
                      <dd title={analysis.filename}>{analysis.filename}</dd>
                    </div>
                    <div>
                      <dt>Target role</dt>
                      <dd>{analysis.target_role || 'Not specified'}</dd>
                    </div>
                    <div>
                      <dt>Analyzed</dt>
                      <dd>{formatDate(analysis.created_at)}</dd>
                    </div>
                  </dl>
                </div>
              </article>

              <div className="results-grid">
                <article className="panel">
                  <header className="panel-header">
                    <h2>Skills found</h2>
                    <span className="panel-sub">
                      {result.skills_found.length} detected
                    </span>
                  </header>
                  {result.skills_found.length ? (
                    <ul className="chip-list">
                      {result.skills_found.map((skill) => (
                        <li className="chip chip-found" key={skill}>
                          {skill}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="results-muted">No known skills were detected in the text.</p>
                  )}
                </article>

                <article className="panel">
                  <header className="panel-header">
                    <h2>Skills to add</h2>
                    <span className="panel-sub">For this target role</span>
                  </header>
                  {result.missing_skills.length ? (
                    <ul className="chip-list">
                      {result.missing_skills.map((skill) => (
                        <li className="chip chip-missing" key={skill}>
                          {skill}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="results-muted">
                      Every key skill for this role was found. Mention the role
                      in your summary to make the match obvious.
                    </p>
                  )}
                </article>
              </div>

              <article className="panel">
                <header className="panel-header">
                  <h2>ATS checks</h2>
                  <span className="panel-sub">
                    {result.ats_checks.filter((check) => check.passed).length} of{' '}
                    {result.ats_checks.length} passed
                  </span>
                </header>
                <ul className="checks-list">
                  {result.ats_checks.map((check) => (
                    <li
                      className={`check-item ${check.passed ? 'pass' : 'fail'}`}
                      key={check.label}
                    >
                      <CheckIcon passed={check.passed} />
                      <div>
                        <strong>{check.label}</strong>
                        {check.detail && <span>{check.detail}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              </article>

              <div className="results-grid">
                <article className="panel">
                  <header className="panel-header">
                    <h2>What works</h2>
                  </header>
                  {result.strengths.length ? (
                    <ul className="point-list point-list-good">
                      {result.strengths.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="results-muted">No standout strengths were detected yet.</p>
                  )}
                </article>

                <article className="panel">
                  <header className="panel-header">
                    <h2>Recommended fixes</h2>
                  </header>
                  {result.suggestions.length ? (
                    <ul className="point-list point-list-fix">
                      {result.suggestions.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="results-muted">Nothing to fix — nice work.</p>
                  )}
                </article>
              </div>
            </>
          )}
        </section>
      </div>
    </AppShell>
  )
}
