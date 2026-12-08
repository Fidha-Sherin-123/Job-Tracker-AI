import { createContext, useContext, useEffect, useState } from 'react'
import { apiFetch, clearToken, getToken, setToken } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On page reload, check whether the saved token still works.
  useEffect(() => {
    if (!getToken()) {
      setLoading(false)
      return
    }

    apiFetch('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => {
        clearToken()
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  async function login(email, password) {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    })
    setToken(data.access_token)
    setUser(data.user)
  }

  async function register(fullName, email, password) {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: { full_name: fullName, email, password },
      auth: false,
    })
    setToken(data.access_token)
    setUser(data.user)
  }

  async function logout() {
    try {
      await apiFetch('/auth/logout', { method: 'POST' })
    } catch {
      // Even if the server call fails (e.g. expired token), log out locally.
    } finally {
      clearToken()
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return context
}
