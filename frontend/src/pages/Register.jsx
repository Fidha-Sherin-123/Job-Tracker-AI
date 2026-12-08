import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'
import '../styles/auth.css'

const EMPTY_FORM = { full_name: '', email: '', password: '', confirm: '' }

export default function Register() {
  const { user, loading, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) {
    return (
      <div className="page-loader">
        <span className="spinner" />
        Loading...
      </div>
    )
  }

  if (user) {
    return <Navigate to="/" replace />
  }

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const localErrors = {}
    if (form.full_name.trim().length < 2) {
      localErrors.full_name = 'Please enter your full name.'
    }
    if (!form.email.trim()) {
      localErrors.email = 'Please enter your email address.'
    }
    if (form.password.length < 8) {
      localErrors.password = 'Use at least 8 characters.'
    }
    if (form.confirm !== form.password) {
      localErrors.confirm = 'Passwords do not match.'
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors)
      return
    }

    setFieldErrors({})
    setSubmitting(true)

    try {
      await register(form.full_name.trim(), form.email.trim(), form.password)
      navigate('/', { replace: true })
    } catch (err) {
      if (err.data?.errors) {
        setFieldErrors(err.data.errors)
      } else {
        setError(err.message)
      }
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-brand">
        <div className="auth-brand-top">
          <Logo size={42} />
          <span className="auth-brand-name">
            JobTrack <em>AI</em>
          </span>
        </div>

        <div className="auth-brand-copy">
          <h1>Your job search, finally in one place.</h1>
          <p>
            Stop juggling spreadsheets and email threads. Track applications,
            improve your resume and prepare smarter.
          </p>
          <ul className="auth-features">
            <li>Free to start, no credit card needed</li>
            <li>Your data stays in your own database</li>
            <li>AI assistance when you are ready for it</li>
          </ul>
        </div>

        <p className="auth-brand-foot">Built with React, Flask and SQLite</p>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <Logo size={36} />
            <span>
              JobTrack <em>AI</em>
            </span>
          </div>

          <h2>Create your account</h2>
          <p className="auth-sub">
            Start organising your job search in a couple of minutes.
          </p>

          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="full_name">Full name</label>
              <input
                id="full_name"
                name="full_name"
                type="text"
                autoComplete="name"
                placeholder="Alex Johnson"
                value={form.full_name}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.full_name)}
                required
                autoFocus
              />
              {fieldErrors.full_name && (
                <span className="field-error">{fieldErrors.full_name}</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.email)}
                required
              />
              {fieldErrors.email && (
                <span className="field-error">{fieldErrors.email}</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.password)}
                required
              />
              {fieldErrors.password ? (
                <span className="field-error">{fieldErrors.password}</span>
              ) : (
                <span className="field-hint">Minimum 8 characters.</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="confirm">Confirm password</label>
              <input
                id="confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                placeholder="Repeat your password"
                value={form.confirm}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.confirm)}
                required
              />
              {fieldErrors.confirm && (
                <span className="field-error">{fieldErrors.confirm}</span>
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </section>
    </div>
  )
}
