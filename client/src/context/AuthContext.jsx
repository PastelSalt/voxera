import { useCallback, useEffect, useMemo, useState } from 'react'
import { keyVault } from '../services/cryptoService'
import { clearParticipationMemory } from '../services/publicAssessmentService'
import { authService } from '../services/authService'
import { getAccessToken, setAccessToken } from '../services/api'
import { AuthContext } from './authContextValue'

function broadcast(message) {
  try {
    const channel = new BroadcastChannel('voxera-auth')
    channel.postMessage(message)
    channel.close()
  } catch {
    if (message.type === 'LOGOUT') {
      try { localStorage.setItem('voxera.auth-sync', String(Date.now())) } catch { /* Unavailable. */ }
    }
  }
}
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading')
  const clear = useCallback(() => { keyVault.clear(); clearParticipationMemory(); setAccessToken(null); setUser(null); setStatus('guest') }, [])
  const login = useCallback(({ user: next, token }) => {
    if (!next || !token) throw new Error('The server did not return a valid session.')
    keyVault.clear(); clearParticipationMemory(); setAccessToken(token); setUser(next); setStatus('authenticated')
    broadcast({ type: 'LOGIN', token })
  }, [])
  const refresh = useCallback(async () => {
    if (!getAccessToken()) { clear(); return null }
    try {
      const token = getAccessToken()
      const result = await authService.me()
      if (getAccessToken() !== token) return null
      setUser(result.user); setStatus('authenticated')
      return result.user
    } catch (error) {
      if ([401, 403, 423].includes(error.status)) clear()
      else setStatus('unavailable')
      return null
    }
  }, [clear])
  const logout = useCallback(async ({ localOnly = false } = {}) => {
    try { if (getAccessToken() && !localOnly) await authService.logout() }
    catch { /* Local sign out still completes when offline. */ }
    finally { clear(); broadcast({ type: 'LOGOUT' }) }
  }, [clear])
  useEffect(() => {
    refresh()
    let channel
    try {
      channel = new BroadcastChannel('voxera-auth')
      channel.onmessage = ({ data }) => {
        if (data.type === 'LOGOUT') clear()
        if (data.type === 'LOGIN' && data.token) { keyVault.clear(); clearParticipationMemory(); setUser(null); setAccessToken(data.token); refresh() }
      }
    } catch { /* Logout also uses a storage event. */ }
    const onStorage = (event) => { if (event.key === 'voxera.auth-sync') clear() }
    window.addEventListener('storage', onStorage)
    window.addEventListener('voxera:session-expired', clear)
    return () => {
      channel?.close()
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('voxera:session-expired', clear)
    }
  }, [clear, refresh])
  const value = useMemo(() => ({ user, status, login, logout, refresh }), [user, status, login, logout, refresh])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
