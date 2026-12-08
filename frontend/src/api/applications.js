import { API_BASE, apiFetch, getToken } from './client'

export function listApplications({ search = '', status = '' } = {}) {
  const params = new URLSearchParams()
  if (search) params.set('search', search)
  if (status) params.set('status', status)
  const query = params.toString()
  return apiFetch(`/applications${query ? `?${query}` : ''}`)
}

export async function exportApplications({ search = '', status = '' } = {}) {
  const params = new URLSearchParams()
  if (search) params.set('search', search)
  if (status) params.set('status', status)
  const query = params.toString()

  const token = getToken()
  const response = await fetch(
    `${API_BASE}/applications/export${query ? `?${query}` : ''}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  )

  if (!response.ok) {
    let message = `Export failed (${response.status})`
    try {
      const data = await response.json()
      if (data?.error) message = data.error
    } catch {
      // The body was not JSON; keep the generic message.
    }
    throw new Error(message)
  }

  const blob = await response.blob()
  const disposition = response.headers.get('Content-Disposition') || ''
  const match = disposition.match(/filename="?([^";]+)"?/)
  return { blob, filename: match?.[1] || 'job-applications.csv' }
}

export function getStats() {
  return apiFetch('/applications/stats')
}

export function createApplication(payload) {
  return apiFetch('/applications', { method: 'POST', body: payload })
}

export function updateApplication(id, payload) {
  return apiFetch(`/applications/${id}`, { method: 'PUT', body: payload })
}

export function deleteApplication(id) {
  return apiFetch(`/applications/${id}`, { method: 'DELETE' })
}
