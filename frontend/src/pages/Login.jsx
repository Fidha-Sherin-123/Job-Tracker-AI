import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'
import '../styles/auth.css'

export default function Login() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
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
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(form.email.trim(), form.password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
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
          <h1>Track every application. Land the right job.</h1>
          <p>
            One calm workspace for your job search, from the first application
            to the signed offer.
          </p>
          <ul className="auth-features">
            <li>Keep every application in one organised pipeline</li>
            <li>Understand your resume with AI feedback</li>
            <li>Walk into interviews prepared for the role</li>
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

          <h2>Welcome back</h2>
          <p className="auth-sub">Log in to continue to your dashboard.</p>

          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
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
                required
                autoFocus
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <p className="auth-switch">
            New to JobTrack AI? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </section>
    </div>
  )
}
