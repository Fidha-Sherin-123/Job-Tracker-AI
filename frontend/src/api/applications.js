import { apiFetch } from './client'

export function listApplications({ search = '', status = '' } = {}) {
  const params = new URLSearchParams()
  if (search) params.set('search', search)
  if (status) params.set('status', status)
  const query = params.toString()
  return apiFetch(`/applications${query ? `?${query}` : ''}`)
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
