import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AppShell from '../components/AppShell'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { getStats } from '../api/applications'
import { STATUSES, STATUS_COLORS } from '../constants'
import { useAuth } from '../context/AuthContext'
import '../styles/dashboard.css'

function formatDate(value) {
  if (!value) return '—'
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function followUpWhen(daysUntil) {
  if (daysUntil < 0) {
    const days = Math.abs(daysUntil)
    return {
      tone: 'overdue',
      text: days === 1 ? 'Overdue by 1 day' : `Overdue by ${days} days`,
    }
  }
  if (daysUntil === 0) return { tone: 'today', text: 'Due today' }
  if (daysUntil === 1) return { tone: 'soon', text: 'Due tomorrow' }
  return { tone: 'soon', text: `In ${daysUntil} days` }
}

function buildDonutGradient(byStatus, total) {
  if (!total) return '#e2e8f0'
  const segments = []
  let cursor = 0
  for (const status of STATUSES) {
    const count = byStatus[status] || 0
    if (count === 0) continue
    const start = (cursor / total) * 100
    cursor += count
    const end = (cursor / total) * 100
    segments.push(`${STATUS_COLORS[status]} ${start}% ${end}%`)
  }
  return `conic-gradient(${segments.join(', ')})`
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setError('')

    getStats()
      .then((data) => {
        if (active) setStats(data)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  if (!user) return null

  const firstName = user.full_name.split(' ')[0]
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  const byStatus = stats?.by_status ?? {}
  const total = stats?.total ?? 0
  const maxMonthly = Math.max(...(stats?.monthly ?? []).map((m) => m.count), 1)

  return (
    <AppShell>
      <header className="topbar">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Welcome back, {firstName}</h1>
        </div>
        <Link className="btn btn-primary" to="/applications?new=1">
          + Add application
        </Link>
      </header>

      <p className="dashboard-date">{today}</p>

      {error && (
        <div className="panel error-panel" role="alert">
          <p>Could not load your dashboard: {error}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {!error && !stats && (
        <div className="panel inline-loading">
          <span className="spinner" />
          Loading your dashboard...
        </div>
      )}

      {stats && (
        <>
          <section className="stats-grid" aria-label="Application statistics">
            <StatCard label="Total" value={total} icon="total" tone="total" />
            <StatCard
              label="Applied"
              value={byStatus.Applied ?? 0}
              icon="applied"
              tone="applied"
            />
            <StatCard
              label="Interviews"
              value={byStatus.Interview ?? 0}
              icon="interview"
              tone="interview"
            />
            <StatCard
              label="Selected"
              value={byStatus.Selected ?? 0}
              icon="selected"
              tone="selected"
            />
            <StatCard
              label="Rejected"
              value={byStatus.Rejected ?? 0}
              icon="rejected"
              tone="rejected"
            />
          </section>

          {total === 0 ? (
            <section className="panel dashboard-empty">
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
                    <rect x="3" y="7" width="18" height="13" rx="2.5" />
                    <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
                    <path d="M3 12h18" />
                  </svg>
                </span>
                <h2>No applications yet</h2>
                <p>
                  Add your first job application and this dashboard will fill
                  up with live statistics and charts.
                </p>
                <Link className="btn btn-primary" to="/applications?new=1">
                  Add your first application
                </Link>
              </div>
            </section>
          ) : (
            <>
              <section className="charts-grid">
                <article className="panel">
                  <header className="panel-header">
                    <h2>Status breakdown</h2>
                    <span className="panel-sub">{total} total</span>
                  </header>
                  <div className="donut-wrap">
                    <div
                      className="donut"
                      style={{ background: buildDonutGradient(byStatus, total) }}
                      role="img"
                      aria-label="Applications grouped by status"
                    >
                      <div className="donut-hole">
                        <strong>{total}</strong>
                        <span>Total</span>
                      </div>
                    </div>
                    <ul className="legend">
                      {STATUSES.map((status) => {
                        const count = byStatus[status] ?? 0
                        return (
                          <li key={status}>
                            <span
                              className="legend-dot"
                              style={{ background: STATUS_COLORS[status] }}
                            />
                            <span className="legend-label">{status}</span>
                            <strong>{count}</strong>
                            <span className="legend-pct">
                              {total ? Math.round((count / total) * 100) : 0}%
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                </article>

                <article className="panel">
                  <header className="panel-header">
                    <h2>Applications per month</h2>
                    <span className="panel-sub">Last 6 months</span>
                  </header>
                  <div className="bar-chart">
                    {stats.monthly.map((month) => (
                      <div className="bar-col" key={month.key}>
                        <span className="bar-value">{month.count}</span>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{
                              height: `${(month.count / maxMonthly) * 100}%`,
                            }}
                            title={`${month.count} application(s)`}
                          />
                        </div>
                        <span className="bar-label">{month.label}</span>
                      </div>
                    ))}
                  </div>
                </article>
              </section>

              {stats.follow_ups?.length > 0 && (
                <section className="panel followup-panel">
                  <header className="panel-header">
                    <h2>Follow-ups due</h2>
                    <span className="panel-sub">Next 14 days</span>
                  </header>
                  <ul className="followup-list">
                    {stats.follow_ups.map((item) => {
                      const when = followUpWhen(item.days_until)
                      return (
                        <li className="followup-item" key={item.id}>
                          <span className={`followup-when ${when.tone}`}>
                            {when.text}
                          </span>
                          <div className="followup-main">
                            <strong>{item.company_name}</strong>
                            <span>
                              {item.next_action || item.job_title}
                            </span>
                          </div>
                          <div className="followup-side">
                            <span className="followup-date">
                              {formatDate(item.follow_up_date)}
                            </span>
                            <StatusBadge status={item.status} />
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}

              <section className="panel">
                <header className="panel-header">
                  <h2>Recent applications</h2>
                  <Link to="/applications">View all</Link>
                </header>
                <ul className="recent-list">
                  {stats.recent.map((application) => (
                    <li className="recent-item" key={application.id}>
                      <span className="company-avatar" aria-hidden="true">
                        {application.company_name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="recent-main">
                        <strong>{application.company_name}</strong>
                        <span>{application.job_title}</span>
                      </div>
                      <div className="recent-meta">
                        <span className="recent-date">
                          {formatDate(application.application_date)}
                        </span>
                        <StatusBadge status={application.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </>
      )}
    </AppShell>
  )
}
