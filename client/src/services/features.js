// Enable hosted E2EE only after the independent review described in PROTOCOL-F11.md.
export const e2eeEnabled = Boolean(import.meta.env?.DEV || import.meta.env?.VITE_E2EE_ENABLED === 'true')
