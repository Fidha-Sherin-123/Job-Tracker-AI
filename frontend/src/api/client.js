const TOKEN_KEY = 'jobtrack_token'

// In development this stays relative and Vite proxies /api to Flask.
// For a deployed frontend, set VITE_API_URL (e.g. https://user.pythonanywhere.com/api).
export const API_BASE = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '')

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

/**
 * Small wrapper around fetch that:
 * - prefixes /api (Vite forwards it to Flask)
 * - attaches the JWT token
 * - turns error responses into thrown Error objects
 */
export async function apiFetch(
  path,
  { method = 'GET', body, formData, auth = true } = {}
) {
  const headers = {}
  let payload

  if (formData !== undefined) {
    // Let the browser set the multipart boundary itself.
    payload = formData
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  const token = getToken()
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: payload,
  })

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { error: text }
    }
  }

  if (!response.ok) {
    const message =
      data?.error ||
      (data?.errors && Object.values(data.errors)[0]) ||
      `Request failed (${response.status})`
    const error = new Error(message)
    error.status = response.status
    error.data = data
    throw error
  }

  return data
}
