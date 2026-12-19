import { useCallback, useEffect, useMemo, useState } from 'react'
import { authService } from '../services/authService'
import { safeStorageRemove, safeStorageSet } from '../utils/safeStorage'
import { AuthContext } from './authContextValue'
const CHANNEL = 'voxera-auth'
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); const [status, setStatus] = useState('loading')
  const clear = useCallback(() => { setUser(null); setStatus('guest'); safeStorageRemove('voxera.auth-hint') }, [])
  const accept = useCallback((nextUser) => { setUser(nextUser); setStatus('authenticated'); safeStorageSet('voxera.auth-hint', true) }, [])
  const refresh = useCallback(async () => { setStatus('loading'); try { const result = await authService.me(); accept(result.user || result); return result.user || result } catch { clear(); return null } }, [accept, clear])
  const logout = useCallback(async () => { try { await authService.logout() } catch { /* Always clear local state, including when the API is unavailable. */ } finally { clear(); try { new BroadcastChannel(CHANNEL).postMessage('LOGOUT') } catch { localStorage.setItem('voxera.auth-sync', String(Date.now())) } } }, [clear])
  useEffect(() => { refresh(); let channel; try { channel = new BroadcastChannel(CHANNEL); channel.onmessage = (event) => { if (event.data === 'LOGOUT') clear(); if (event.data === 'LOGIN') refresh() } } catch { /* storage event below is the fallback */ }
    const onStorage = (event) => { if (event.key === 'voxera.auth-sync') clear() }
    window.addEventListener('storage', onStorage)
    return () => { channel?.close(); window.removeEventListener('storage', onStorage) }
  }, [clear, refresh])
  const value = useMemo(() => ({ user, status, login: accept, logout, refresh }), [user, status, accept, logout, refresh])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
