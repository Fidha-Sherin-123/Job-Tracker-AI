import { useEffect, useRef, useState } from 'react'
import { createApplication, updateApplication } from '../api/applications'
import { STATUSES } from '../constants'
import '../styles/modal.css'

function todayISO() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function emptyForm() {
  return {
    company_name: '',
    job_title: '',
    location: '',
    salary: '',
    application_date: todayISO(),
    status: 'Applied',
    next_action: '',
    follow_up_date: '',
    job_description: '',
  }
}

function formFromApplication(application) {
  return {
    company_name: application.company_name || '',
    job_title: application.job_title || '',
    location: application.location || '',
    salary: application.salary || '',
    application_date: application.application_date || todayISO(),
    status: application.status || 'Applied',
    next_action: application.next_action || '',
    follow_up_date: application.follow_up_date || '',
    job_description: application.job_description || '',
  }
}

export default function ApplicationFormDialog({
  open,
  application,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const firstFieldRef = useRef(null)

  useEffect(() => {
    if (!open) return

    setForm(application ? formFromApplication(application) : emptyForm())
    setErrors({})
    setGeneralError('')
    setSubmitting(false)

    const timer = setTimeout(() => firstFieldRef.current?.focus(), 30)
    return () => clearTimeout(timer)
  }, [open, application])

  useEffect(() => {
    if (!open) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  if (!open) return null

  const isEditing = Boolean(application)

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const localErrors = {}
    if (!form.company_name.trim()) {
      localErrors.company_name = 'Company name is required.'
    }
    if (!form.job_title.trim()) {
      localErrors.job_title = 'Job title is required.'
    }
    if (!form.application_date) {
      localErrors.application_date = 'Choose the application date.'
    }

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors)
      return
    }

    setSubmitting(true)
    setGeneralError('')

    try {
      if (isEditing) {
        await updateApplication(application.id, form)
      } else {
        await createApplication(form)
      }
      onSaved(isEditing ? 'update' : 'create')
    } catch (err) {
      if (err.data?.errors) {
        setErrors(err.data.errors)
      } else {
        setGeneralError(err.message)
      }
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="application-dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <h2 id="application-dialog-title">
              {isEditing ? 'Edit application' : 'Add application'}
            </h2>
            <p>
              {isEditing
                ? 'Update the details of this job application.'
                : 'Track a new role you have applied for.'}
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        {generalError && (
          <div className="form-alert" role="alert">
            {generalError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="company_name">Company name</label>
              <input
                ref={firstFieldRef}
                id="company_name"
                name="company_name"
                type="text"
                placeholder="Acme Corp"
                value={form.company_name}
                onChange={handleChange}
                aria-invalid={Boolean(errors.company_name)}
                required
              />
              {errors.company_name && (
                <span className="field-error">{errors.company_name}</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="job_title">Job title</label>
              <input
                id="job_title"
                name="job_title"
                type="text"
                placeholder="Frontend Developer"
                value={form.job_title}
                onChange={handleChange}
                aria-invalid={Boolean(errors.job_title)}
                required
              />
              {errors.job_title && (
                <span className="field-error">{errors.job_title}</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="location">Location</label>
              <input
                id="location"
                name="location"
                type="text"
                placeholder="Remote, London..."
                value={form.location}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor="salary">Salary</label>
              <input
                id="salary"
                name="salary"
                type="text"
                placeholder="$70,000 / year"
                value={form.salary}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor="application_date">Application date</label>
              <input
                id="application_date"
                name="application_date"
                type="date"
                value={form.application_date}
                onChange={handleChange}
                aria-invalid={Boolean(errors.application_date)}
                required
              />
              {errors.application_date && (
                <span className="field-error">{errors.application_date}</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={form.status}
                onChange={handleChange}
                aria-invalid={Boolean(errors.status)}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              {errors.status && (
                <span className="field-error">{errors.status}</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="follow_up_date">Follow-up date</label>
              <input
                id="follow_up_date"
                name="follow_up_date"
                type="date"
                value={form.follow_up_date}
                onChange={handleChange}
                aria-invalid={Boolean(errors.follow_up_date)}
              />
              {errors.follow_up_date ? (
                <span className="field-error">{errors.follow_up_date}</span>
              ) : (
                <span className="field-hint">
                  Optional — shown on your dashboard when it is due.
                </span>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="next_action">Next action</label>
            <input
              id="next_action"
              name="next_action"
              type="text"
              placeholder="e.g. Send a follow-up email to the recruiter"
              value={form.next_action}
              onChange={handleChange}
              aria-invalid={Boolean(errors.next_action)}
              maxLength={200}
            />
            {errors.next_action && (
              <span className="field-error">{errors.next_action}</span>
            )}
          </div>

          <div className="field">
            <label htmlFor="job_description">Job description</label>
            <textarea
              id="job_description"
              name="job_description"
              rows="4"
              placeholder="Paste the job description here (useful for AI interview prep later)."
              value={form.job_description}
              onChange={handleChange}
            />
            {errors.job_description && (
              <span className="field-error">{errors.job_description}</span>
            )}
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : isEditing
                  ? 'Save changes'
                  : 'Add application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
