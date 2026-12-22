// The browser tab says which page this is, then what it is about.
export function pageTitle(...parts) {
  const named = parts.filter(Boolean)
  return named.length ? [...named, 'Voxera'].join(', ') : 'Voxera — Every voice matters.'
}
