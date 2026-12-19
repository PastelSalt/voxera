import { useEffect, useState } from 'react'
import { apiRequest, jsonRequest } from '../services/api'
export function useLiveState(id) {
  const [state, setState] = useState({ id: null, data: null, error: '', connected: false })
  useEffect(() => {
    if (!id) return undefined
    let active = true, timer, socket, etag, failures = 0, fetching = false
    const controller = new AbortController()
    const poll = async () => {
      if (!active || fetching) return
      fetching = true
      try {
        const response = await apiRequest('/v1/sessions/' + id + '/state', {
          signal: controller.signal, responseType: 'response', headers: etag ? { 'If-None-Match': etag } : {},
        })
        if (response.status !== 304) {
          const data = await response.json(); etag = response.headers.get('ETag')
          if (active) setState((s) => ({ id, data, error: '', connected: s.id === id && s.connected }))
        }
        failures = 0
      } catch (err) {
        failures++
        if (active) setState((s) => ({ id, data: s.id === id && ![401, 403, 423].includes(err.status) ? s.data : null, error: err.message, connected: false }))
      } finally {
        fetching = false
        if (active) { clearTimeout(timer); timer = setTimeout(poll, Math.min(60000, 15000 * 2 ** Math.min(failures, 2))) }
      }
    }
    poll()
    const key = import.meta.env.VITE_REVERB_APP_KEY, host = import.meta.env.VITE_REVERB_HOST
    if (key && host) import('pusher-js').then(({ default: Pusher }) => {
      if (!active) return
      const tls = import.meta.env.VITE_REVERB_SCHEME !== 'http'
      socket = new Pusher(key, { cluster: 'mt1', wsHost: host, wsPort: Number(import.meta.env.VITE_REVERB_PORT || 80),
        wssPort: Number(import.meta.env.VITE_REVERB_PORT || 443), forceTLS: tls, enabledTransports: ['ws', 'wss'], disableStats: true,
        channelAuthorization: { customHandler: (params, callback) => {
          jsonRequest('/broadcasting/auth', 'POST', { socket_id: params.socketId, channel_name: params.channelName })
            .then((data) => callback(null, data), (err) => callback(err, null))
        } },
      })
      socket.connection.bind('state_change', ({ current }) => {
        if (active && current !== 'connected') setState((s) => ({ ...s, id, connected: false }))
      })
      const channel = socket.subscribe('private-live-session.' + id)
      channel.bind('pusher:subscription_succeeded', () => {
        if (active) setState((s) => ({ ...s, id, connected: true }))
      })
      channel.bind('pusher:subscription_error', () => {
        if (active) setState((s) => ({ ...s, id, connected: false }))
      })
      channel.bind('session.snapshot', poll)
    }).catch(() => {})
    const online = () => poll()
    window.addEventListener('online', online)
    return () => { active = false; controller.abort(); clearTimeout(timer); socket?.disconnect(); window.removeEventListener('online', online) }
  }, [id])
  return state.id === id ? state : { data: null, error: '', connected: false }
}
