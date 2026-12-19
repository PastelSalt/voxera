const stores = { local: () => window.localStorage, session: () => window.sessionStorage }

export function safeStorageGet(key, area = 'local') {
  try {
    const raw = stores[area]?.().getItem(key)
    if (raw == null) return null
    try { return JSON.parse(raw) } catch {
      stores[area]?.().removeItem(key)
      return null
    }
  } catch { return null }
}

export function safeStorageSet(key, value, area = 'local') {
  try { stores[area]?.().setItem(key, JSON.stringify(value)); return true } catch { return false }
}

export function safeStorageRemove(key, area = 'local') {
  try { stores[area]?.().removeItem(key); return true } catch { return false }
}

export const safeStorage = { get: safeStorageGet, set: safeStorageSet, remove: safeStorageRemove }
