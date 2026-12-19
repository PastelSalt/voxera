import { apiRequest, jsonRequest } from './api'
export const authService = {
  me: () => apiRequest('/v1/auth/me'),
  login: (data) => jsonRequest('/v1/auth/login', 'POST', data, { auth: false }),
  register: (data) => jsonRequest('/v1/auth/register', 'POST', data, { auth: false }),
  logout: () => jsonRequest('/v1/auth/logout', 'POST'),
  resendVerification: () => jsonRequest('/v1/auth/email/resend', 'POST'),
  verifyEmail: (token) => jsonRequest('/v1/auth/email/verify/' + encodeURIComponent(token), 'POST', undefined, { auth: false }),
  forgotPassword: (email) => jsonRequest('/v1/auth/password/forgot', 'POST', { email }, { auth: false }),
  resetPassword: (data) => jsonRequest('/v1/auth/password/reset', 'POST', data, { auth: false }),
}
