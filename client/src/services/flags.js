// Small yes-or-no notes this browser keeps for one account. Losing them only shows a hint again.
const key = (name, who) => 'voxera.' + name + ':' + (who ?? '')

export function flag(name, who) {
  try { return localStorage.getItem(key(name, who)) === '1' } catch { return false }
}

export function setFlag(name, who) {
  try { localStorage.setItem(key(name, who), '1') } catch { /* Storage unavailable. */ }
}
