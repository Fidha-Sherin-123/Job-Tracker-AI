import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AppShell from '../components/AppShell'
import ApplicationFormDialog from '../components/ApplicationFormDialog'
import ConfirmDialog from '../components/ConfirmDialog'
import StatusBadge from '../components/StatusBadge'
import { deleteApplication, exportApplications, listApplications } from '../api/applications'
import { STATUSES } from '../constants'
import '../styles/applications.css'

const PAGE_SIZE = 8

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

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function followUpInfo(application) {
  if (!application.follow_up_date) return null

  const [year, month, day] = application.follow_up_date.split('-').map(Number)
  if (!year || !month || !day) return null

  const due = new Date(year, month - 1, day)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days = Math.round((due - today) / 86400000)

  let label = formatDate(application.follow_up_date)
  let tone = 'later'
  if (days < 0) {
    label = days === -1 ? 'Overdue by 1 day' : `Overdue by ${Math.abs(days)} days`
    tone = 'overdue'
  } else if (days === 0) {
    label = 'Due today'
    tone = 'today'
  } else if (days <= 7) {
    label = `In ${days} day${days === 1 ? '' : 's'}`
    tone = 'soon'
  }

  return { label, tone, action: application.next_action }
}

export default function Applications() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [dialog, setDialog] = useState({ open: false, application: null })
  const [confirmTarget, setConfirmTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)

    const timer = setTimeout(
      () => {
        listApplications({ search, status })
          .then((data) => {
            if (!active) return
            setApplications(data.applications)
            setError('')
          })
          .catch((err) => {
            if (active) setError(err.message)
          })
          .finally(() => {
            if (active) setLoading(false)
          })
      },
      search ? 300 : 0
    )

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [search, status, reloadKey])

  useEffect(() => {
    setPage(1)
  }, [search, status])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  // Allows links like /applications?new=1 to open the form directly.
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setDialog({ open: true, application: null })
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const pageCount = Math.max(1, Math.ceil(applications.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const startIndex = (safePage - 1) * PAGE_SIZE
  const pageItems = applications.slice(startIndex, startIndex + PAGE_SIZE)

  function clearFilters() {
    setSearch('')
    setStatus('')
  }

  function openCreate() {
    setDialog({ open: true, application: null })
  }

  function openEdit(application) {
    setDialog({ open: true, application })
  }

  function closeDialog() {
    setDialog({ open: false, application: null })
  }

  function handleSaved(mode) {
    closeDialog()
    if (mode === 'create') {
      setSearch('')
      setStatus('')
      setPage(1)
    }
    setReloadKey((key) => key + 1)
    setToast({
      type: 'success',
      message:
        mode === 'create' ? 'Application added.' : 'Application updated.',
    })
  }

  async function handleDelete() {
    if (!confirmTarget) return
    setDeleting(true)
    try {
      await deleteApplication(confirmTarget.id)
      setConfirmTarget(null)
      setReloadKey((key) => key + 1)
      setToast({ type: 'success', message: 'Application deleted.' })
    } catch (err) {
      setConfirmTarget(null)
      setToast({ type: 'error', message: err.message })
    } finally {
      setDeleting(false)
    }
  }

  async function handleExport() {
    if (exporting) return
    setExporting(true)
    try {
      const { blob, filename } = await exportApplications({ search, status })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setToast({ type: 'success', message: 'CSV exported.' })
    } catch (err) {
      setToast({ type: 'error', message: err.message })
    } finally {
      setExporting(false)
    }
  }

  return (
    <AppShell>
      <header className="topbar">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1>Job applications</h1>
        </div>
        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExport}
            disabled={exporting || loading}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3v12" />
              <path d="m7 10 5 5 5-5" />
              <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
            </svg>
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            + Add application
          </button>
        </div>
      </header>

      <section className="toolbar" aria-label="Search and filter">
        <div className="search-box">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            placeholder="Search by company or job title"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search by company or job title"
          />
        </div>

        <select
          className="status-filter"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {STATUSES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        {(search || status) && (
          <button type="button" className="btn-ghost" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </section>

      {!loading && !error && applications.length > 0 && (
        <p className="result-count">
          {applications.length} application
          {applications.length === 1 ? '' : 's'} found
        </p>
      )}

      <div className="table-card">
        {loading ? (
          <div className="inline-loading">
            <span className="spinner" />
            Loading applications...
          </div>
        ) : error ? (
          <div className="inline-error" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Try again
            </button>
          </div>
        ) : applications.length === 0 ? (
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
            <h2>
              {search || status
                ? 'No matching applications'
                : 'No applications yet'}
            </h2>
            <p>
              {search || status
                ? 'Try a different search term or clear the status filter.'
                : 'Add your first job application to start tracking your progress.'}
            </p>
            {search || status ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                Add your first application
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="apps-table">
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Job title</th>
                    <th>Location</th>
                    <th>Salary</th>
                    <th>Applied</th>
                    <th>Status</th>
                    <th>Follow-up</th>
                    <th className="actions-col">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((application) => (
                    <tr key={application.id}>
                      <td>
                        <div className="company-cell">
                          <span className="company-avatar" aria-hidden="true">
                            {initials(application.company_name)}
                          </span>
                          <span className="company-name">
                            {application.company_name}
                          </span>
                        </div>
                      </td>
                      <td className="job-title-cell">{application.job_title}</td>
                      <td className={application.location ? '' : 'muted'}>
                        {application.location || '—'}
                      </td>
                      <td className={application.salary ? '' : 'muted'}>
                        {application.salary || '—'}
                      </td>
                      <td className="date-cell">
                        {formatDate(application.application_date)}
                      </td>
                      <td>
                        <StatusBadge status={application.status} />
                      </td>
                      <td className="followup-cell">
                        {(() => {
                          const followUp = followUpInfo(application)
                          if (!followUp) return <span className="muted">—</span>
                          return (
                            <div className="followup-cell-inner">
                              <span
                                className={`followup-badge ${followUp.tone}`}
                              >
                                {followUp.label}
                              </span>
                              {followUp.action && (
                                <span
                                  className="followup-action"
                                  title={followUp.action}
                                >
                                  {followUp.action}
                                </span>
                              )}
                            </div>
                          )
                        })()}
                      </td>
                      <td className="actions-col">
                        <div className="row-actions">
                          <Link
                            className="icon-btn"
                            to={`/interview?application=${application.id}`}
                            aria-label={`Prepare interview for ${application.company_name}`}
                            title="Interview prep"
                          >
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
                              <path d="M9 10h.01M12 10h.01M15 10h.01" />
                            </svg>
                          </Link>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => openEdit(application)}
                            aria-label={`Edit ${application.company_name} application`}
                            title="Edit"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => setConfirmTarget(application)}
                            aria-label={`Delete ${application.company_name} application`}
                            title="Delete"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M3 6h18" />
                              <path d="M8 6V4h8v2" />
                              <path d="M19 6l-1 14H6L5 6" />
                              <path d="M10 11v5M14 11v5" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <footer className="table-footer">
              <span>
                Showing {startIndex + 1}–{startIndex + pageItems.length} of{' '}
                {applications.length}
              </span>
              <div className="pagination">
                <button
                  type="button"
                  className="page-btn"
                  onClick={() => setPage(safePage - 1)}
                  disabled={safePage === 1}
                >
                  Previous
                </button>
                <span>
                  Page {safePage} of {pageCount}
                </span>
                <button
                  type="button"
                  className="page-btn"
                  onClick={() => setPage(safePage + 1)}
                  disabled={safePage === pageCount}
                >
                  Next
                </button>
              </div>
            </footer>
          </>
        )}
      </div>

      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          {toast.message}
        </div>
      )}

      <ApplicationFormDialog
        open={dialog.open}
        application={dialog.application}
        onClose={closeDialog}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Delete this application?"
        message={
          confirmTarget
            ? `"${confirmTarget.company_name} — ${confirmTarget.job_title}" will be permanently removed.`
            : ''
        }
        confirmLabel="Delete"
        busy={deleting}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={handleDelete}
      />
    </AppShell>
  )
}
