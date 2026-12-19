import { apiRequest } from './api'

export const authService = {
  me: () => apiRequest('/v1/auth/me'),
  login: (data) => apiRequest('/v1/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data) => apiRequest('/v1/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  logout: () => apiRequest('/v1/auth/logout', { method: 'POST' }),
  resendVerification: () => apiRequest('/v1/auth/email/resend', { method: 'POST' }),
  verifyEmail: (token) => apiRequest(`/v1/auth/email/verify/${encodeURIComponent(token)}`, { method: 'POST', body: JSON.stringify({ token }) }),
  forgotPassword: (email) => apiRequest('/v1/auth/password/forgot', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (data) => apiRequest('/v1/auth/password/reset', { method: 'POST', body: JSON.stringify(data) }),
}
