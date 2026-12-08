import { apiFetch } from './client'

export function getLatestAnalysis() {
  return apiFetch('/resumes/latest')
}

export function analyzeResume({ file, targetRole = '' }) {
  const formData = new FormData()
  formData.append('resume', file)
  if (targetRole.trim()) {
    formData.append('target_role', targetRole.trim())
  }
  return apiFetch('/resumes/analyze', { method: 'POST', formData })
}
