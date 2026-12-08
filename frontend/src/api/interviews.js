import { apiFetch } from './client'

export function getSessionForApplication(applicationId) {
  return apiFetch(`/interviews?application_id=${applicationId}`)
}

export function generateInterviewSession(applicationId) {
  return apiFetch('/interviews', {
    method: 'POST',
    body: { application_id: applicationId },
  })
}

export function savePracticeProgress(sessionId, practiced) {
  return apiFetch(`/interviews/${sessionId}`, {
    method: 'PATCH',
    body: { practiced },
  })
}
