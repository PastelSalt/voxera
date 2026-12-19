export const sanitizeCell = (value) => { const text = String(value ?? ''); return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text }
export function toCsv(rows) { return rows.map((row) => row.map((cell) => `"${sanitizeCell(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n') }
