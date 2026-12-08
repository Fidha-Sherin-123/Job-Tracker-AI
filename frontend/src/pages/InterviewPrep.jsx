import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AppShell from '../components/AppShell'
import StatusBadge from '../components/StatusBadge'
import { listApplications } from '../api/applications'
import {
  generateInterviewSession,
  getSessionForApplication,
  savePracticeProgress,
} from '../api/interviews'
import '../styles/interview.css'

const CATEGORY_ORDER = ['Technical', 'Problem solving', 'Behavioural', 'Role fit']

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

function providerLabel(provider) {
  if (provider === 'ai') return 'AI-generated'
  if (provider === 'local-fallback') return 'Local question bank — AI unavailable'
  return 'Local question bank'
}

export default function InterviewPrep() {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedId = searchParams.get('application') || ''

  const [applications, setApplications] = useState([])
  const [loadingApps, setLoadingApps] = useState(true)
  const [appsError, setAppsError] = useState('')

  const [session, setSession] = useState(null)
  const [loadingSession, setLoadingSession] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [expanded, setExpanded] = useState([])
  const [practiced, setPracticed] = useState([])
  const [savingProgress, setSavingProgress] = useState(false)
  const [confirmRegenerate, setConfirmRegenerate] = useState(false)
  const resultsRef = useRef(null)

  useEffect(() => {
    let active = true
    setLoadingApps(true)

    listApplications({})
      .then((data) => {
        if (!active) return
        setApplications(data.applications)
        setAppsError('')
      })
      .catch((err) => {
        if (active) setAppsError(err.message)
      })
      .finally(() => {
        if (active) setLoadingApps(false)
      })

    return () => {
      active = false
    }
  }, [])

  // If no application was chosen yet, select the most recent one.
  useEffect(() => {
    if (loadingApps || selectedId || applications.length === 0) return
    setSearchParams(
      { application: String(applications[0].id) },
      { replace: true }
    )
  }, [loadingApps, selectedId, applications, setSearchParams])

  useEffect(() => {
    if (!selectedId) {
      setSession(null)
      setPracticed([])
      setExpanded([])
      return undefined
    }

    let active = true
    setLoadingSession(true)
    setError('')
    setNotice('')
    setSession(null)
    setPracticed([])
    setExpanded([])
    setConfirmRegenerate(false)

    getSessionForApplication(selectedId)
      .then((data) => {
        if (!active) return
        const found = data.sessions[0] || null
        setSession(found)
        setPracticed(found?.practiced ?? [])
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoadingSession(false)
      })

    return () => {
      active = false
    }
  }, [selectedId])

  const selectedApplication = applications.find(
    (application) => String(application.id) === selectedId
  )

  const questions = session?.result?.questions ?? []
  const focusAreas = session?.result?.focus_areas ?? []
  const practicedPct = questions.length
    ? Math.round((practiced.length / questions.length) * 100)
    : 0

  const groups = useMemo(() => {
    const map = new Map()
    questions.forEach((question, index) => {
      const category = CATEGORY_ORDER.includes(question.category)
        ? question.category
        : 'Other'
      if (!map.has(category)) map.set(category, [])
      map.get(category).push({ question, index })
    })

    const ordered = []
    for (const category of [...CATEGORY_ORDER, 'Other']) {
      if (map.has(category)) {
        ordered.push({ category, items: map.get(category) })
      }
    }
    return ordered
  }, [questions])

  function selectApplication(id) {
    if (id) {
      setSearchParams({ application: id })
    } else {
      setSearchParams({})
    }
  }

  async function handleGenerate() {
    if (!selectedId || generating) return
    setGenerating(true)
    setError('')
    setNotice('')
    setConfirmRegenerate(false)

    try {
      const data = await generateInterviewSession(Number(selectedId))
      setSession(data.session)
      setPracticed(data.session.practiced ?? [])
      setExpanded([])
      if (data.notice) setNotice(data.notice)
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      }, 80)
    } catch (err) {
      setError(err.message)
    } finally {
      setGenerating(false)
    }
  }

  function toggleExpanded(index) {
    setExpanded((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index]
    )
  }

  async function togglePracticed(index) {
    if (!session || savingProgress) return

    const previous = practiced
    const next = previous.includes(index)
      ? previous.filter((item) => item !== index)
      : [...previous, index].sort((a, b) => a - b)

    setPracticed(next)
    setSavingProgress(true)
    setError('')

    try {
      const data = await savePracticeProgress(session.id, next)
      setPracticed(data.session.practiced)
    } catch (err) {
      setPracticed(previous)
      setError(err.message)
    } finally {
      setSavingProgress(false)
    }
  }

  return (
    <AppShell>
      <header className="topbar">
        <div>
          <p className="eyebrow">AI tools</p>
          <h1>Interview prep</h1>
        </div>
        {session && (
          <span className="prep-header-badge">
            {questions.length} questions
          </span>
        )}
      </header>

      <p className="prep-intro">
        Pick a tracked application and get technical and behavioural questions
        tailored to that role, with guidance on how to answer each one. Tick
        questions off as you practise them.
      </p>

      <section className="panel prep-setup" aria-label="Choose an application">
        <div className="prep-setup-head">
          <h2>Choose an application</h2>
          <p>
            Questions are based on the company, job title and job description.
          </p>
        </div>

        {loadingApps && (
          <div className="inline-loading prep-inline-loading">
            <span className="spinner" />
            Loading your applications...
          </div>
        )}

        {!loadingApps && appsError && (
          <div className="inline-error" role="alert">
            <p>{appsError}</p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        )}

        {!loadingApps && !appsError && applications.length === 0 && (
          <div className="empty-state prep-empty-apps">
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
                <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.8 8.8 0 0 1-3.8-.9L3 21l1.9-4.8a8.3 8.3 0 0 1-1-4A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z" />
              </svg>
            </span>
            <h2>Add an application first</h2>
            <p>
              Interview questions are built from a job application, so start by
              adding the role you are preparing for.
            </p>
            <Link className="btn btn-primary" to="/applications?new=1">
              Add an application
            </Link>
          </div>
        )}

        {!loadingApps && !appsError && applications.length > 0 && (
          <>
            <div className="prep-controls">
              <div className="field prep-select-field">
                <label htmlFor="prep-application">Application</label>
                <select
                  id="prep-application"
                  value={selectedId}
                  onChange={(event) => selectApplication(event.target.value)}
                >
                  {applications.map((application) => (
                    <option key={application.id} value={application.id}>
                      {application.company_name} — {application.job_title}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="btn btn-primary prep-generate"
                onClick={() =>
                  session ? setConfirmRegenerate(true) : handleGenerate()
                }
                disabled={!selectedId || generating}
              >
                {generating ? (
                  <>
                    <span className="spinner spinner-light" />
                    Preparing questions...
                  </>
                ) : session ? (
                  'Regenerate questions'
                ) : (
                  'Generate questions'
                )}
              </button>
            </div>

            {selectedApplication && (
              <div className="prep-app-summary">
                <StatusBadge status={selectedApplication.status} />
                <span>
                  {selectedApplication.location || 'Location not set'}
                </span>
                <span>
                  Applied {formatDate(selectedApplication.application_date)}
                </span>
                {!selectedApplication.job_description && (
                  <span className="prep-warning">
                    No job description yet —{' '}
                    <Link to="/applications">add one</Link> for more tailored
                    questions.
                  </span>
                )}
              </div>
            )}

            {confirmRegenerate && (
              <div className="prep-confirm" role="alertdialog">
                <p>
                  Generating again replaces the current questions and clears
                  your practice progress.
                </p>
                <div className="prep-confirm-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setConfirmRegenerate(false)}
                    disabled={generating}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleGenerate}
                    disabled={generating}
                  >
                    Regenerate
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {error && (
        <div className="form-alert prep-alert" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="notice-panel prep-alert" role="status">
          {notice}
        </div>
      )}

      {loadingSession && (
        <div className="panel inline-loading">
          <span className="spinner" />
          Loading your questions...
        </div>
      )}

      {!loadingSession &&
        !session &&
        selectedApplication &&
        !appsError &&
        applications.length > 0 && (
          <div className="panel prep-empty">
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
                  <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.8 8.8 0 0 1-3.8-.9L3 21l1.9-4.8a8.3 8.3 0 0 1-1-4A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z" />
                </svg>
              </span>
              <h2>No questions yet</h2>
              <p>
                Generate a question set for {selectedApplication.company_name}{' '}
                and practise whenever you are ready. Your progress is saved
                automatically.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleGenerate}
                disabled={generating}
              >
                {generating ? 'Preparing questions...' : 'Generate questions'}
              </button>
            </div>
          </div>
        )}

      {session && (
        <section className="prep-session" ref={resultsRef}>
          <header className="panel prep-head">
            <div className="prep-head-copy">
              <p className="eyebrow">Question set</p>
              <h2>
                {session.company_name}
                <span> · {session.job_title}</span>
              </h2>
              <div className="prep-meta">
                <span
                  className={`prep-provider provider-${session.provider}`}
                >
                  {providerLabel(session.provider)}
                </span>
                <span>Generated {formatDate(session.updated_at)}</span>
                {session.practiced_count > 0 && (
                  <span>Saved progress restored</span>
                )}
              </div>
            </div>

            <div className="prep-progress">
              <div className="prep-progress-copy">
                <strong>{practiced.length}</strong> of {questions.length}{' '}
                practised
              </div>
              <div
                className="prep-progress-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={questions.length}
                aria-valuenow={practiced.length}
                aria-label="Questions practised"
              >
                <div
                  className="prep-progress-fill"
                  style={{ width: `${practicedPct}%` }}
                />
              </div>
            </div>
          </header>

          {focusAreas.length > 0 && (
            <div className="panel prep-focus">
              <span className="prep-focus-label">Focus areas</span>
              <ul className="prep-chip-list">
                {focusAreas.map((area) => (
                  <li className="prep-chip" key={area}>
                    {area}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {groups.map(({ category, items }) => (
            <div className="prep-group" key={category}>
              <h3 className="prep-group-title">
                {category}
                <span>{items.length}</span>
              </h3>

              <div className="prep-list">
                {items.map(({ question, index }) => {
                  const isDone = practiced.includes(index)
                  const isOpen = expanded.includes(index)
                  return (
                    <article
                      className={`prep-card${isDone ? ' is-done' : ''}`}
                      key={question.question}
                    >
                      <span className="prep-number" aria-hidden="true">
                        {index + 1}
                      </span>

                      <div className="prep-card-body">
                        <p className="prep-question-text">{question.question}</p>

                        <div className="prep-card-actions">
                          <button
                            type="button"
                            className="btn-ghost prep-answer-toggle"
                            onClick={() => toggleExpanded(index)}
                            aria-expanded={isOpen}
                          >
                            {isOpen ? 'Hide answer guidance' : 'Show answer guidance'}
                          </button>

                          <label className="prep-check">
                            <input
                              type="checkbox"
                              checked={isDone}
                              onChange={() => togglePracticed(index)}
                              disabled={savingProgress}
                            />
                            <span>{isDone ? 'Practised' : 'Mark as practised'}</span>
                          </label>
                        </div>

                        {isOpen && (
                          <div className="prep-answer">
                            <span className="prep-answer-label">
                              How to answer
                            </span>
                            <p>{question.answer}</p>
                          </div>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          ))}

          {practiced.length === questions.length && questions.length > 0 && (
            <div className="prep-complete" role="status">
              <span aria-hidden="true">🎯</span>
              Every question is marked as practised. Run through them once more
              out loud before the interview.
            </div>
          )}
        </section>
      )}
    </AppShell>
  )
}
