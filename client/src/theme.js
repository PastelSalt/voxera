import { createTheme } from '@mui/material/styles'
import { colors, states } from './tokens.js'

const text = '"Atkinson Hyperlegible Next", system-ui, -apple-system, "Segoe UI", sans-serif'
// Headings are a wide, heavy cut of Archivo, like the title printed at the top of a form.
const display = { fontFamily: '"Archivo Variable", "Atkinson Hyperlegible Next", system-ui, sans-serif', fontStretch: '118%', fontWeight: 800, letterSpacing: '-0.01em', lineHeight: 1.15 }
const focusRing = { outline: '3px solid ' + colors.action, outlineOffset: 2 }

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: colors.action, light: '#5262CF', dark: colors.actionDeep, contrastText: colors.paper },
    secondary: { main: colors.current, contrastText: colors.ink },
    error: { main: colors.danger, dark: '#8E1B1B', contrastText: colors.paper },
    background: { default: colors.ground, paper: colors.paper },
    text: { primary: colors.ink, secondary: colors.soft },
    divider: colors.line,
    brand: colors,
    state: states,
  },
  shape: { borderRadius: 3 },
  typography: {
    fontFamily: text,
    h1: display,
    h2: display,
    h3: display,
    h4: display,
    h5: display,
    h6: { ...display, fontSize: '1.05rem', lineHeight: 1.3 },
    button: { fontFamily: text, fontWeight: 700, textTransform: 'none' },
  },
  components: {
    MuiButtonBase: {
      styleOverrides: { root: { '&.Mui-focusVisible': focusRing } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 3, border: '2px solid transparent', paddingInline: 16, paddingBlock: 6, lineHeight: 1.5 },
        contained: { borderColor: 'currentcolor', '&.MuiButton-containedPrimary': { borderColor: colors.action }, '&.MuiButton-containedPrimary:hover': { borderColor: colors.actionDeep }, '&.MuiButton-containedError': { borderColor: colors.danger }, '&.Mui-disabled': { borderColor: 'transparent' } },
        outlined: { border: '2px solid ' + colors.ink, color: colors.ink, backgroundColor: colors.paper, '&:hover': { border: '2px solid ' + colors.ink, backgroundColor: colors.actionSoft }, '&.MuiButton-outlinedError': { color: colors.danger, borderColor: colors.danger }, '&.Mui-disabled': { borderColor: colors.line } },
        sizeSmall: { paddingInline: 12, paddingBlock: 3 },
        sizeLarge: { paddingInline: 22, paddingBlock: 10, fontSize: '1.05rem' },
      },
    },
    MuiLink: { defaultProps: { underline: 'always' } },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none' }, outlined: { borderColor: colors.line } },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { border: '1px solid ' + colors.line } },
    },
    MuiCardContent: {
      styleOverrides: { root: { padding: 24, '&:last-child': { paddingBottom: 24 } } },
    },
    MuiChip: { styleOverrides: { root: { borderRadius: 3, fontWeight: 700 } } },
    // Labels sit above their fields and stay there, so a filled form still reads as questions and answers.
    MuiInputLabel: {
      defaultProps: { shrink: true },
      styleOverrides: {
        outlined: { position: 'static', transform: 'none', maxWidth: '100%', whiteSpace: 'normal', pointerEvents: 'auto', marginBottom: 4, fontSize: '0.9rem', fontWeight: 700, lineHeight: 1.35, color: colors.ink, '&.Mui-focused': { color: colors.ink }, '&.Mui-disabled': { color: colors.soft } },
      },
    },
    MuiOutlinedInput: {
      defaultProps: { notched: false },
      styleOverrides: {
        root: {
          backgroundColor: colors.paper,
          '& .MuiOutlinedInput-notchedOutline': { top: 0, borderColor: colors.control, borderWidth: 1.5 },
          '& .MuiOutlinedInput-notchedOutline legend': { display: 'none' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: colors.ink },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: colors.action, borderWidth: 3 },
          '&.Mui-disabled': { backgroundColor: colors.ground },
        },
      },
    },
    MuiFormHelperText: { styleOverrides: { root: { marginInline: 0 } } },
    MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 700, minWidth: 0, paddingInline: 16, color: colors.soft, '&.Mui-selected': { color: colors.ink } } } },
    MuiTabs: { styleOverrides: { indicator: { height: 3, backgroundColor: colors.ink } } },
    MuiDialog: { styleOverrides: { paper: { border: '1px solid ' + colors.line, borderTop: '3px solid ' + colors.ink } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 3 } } },
    MuiToggleButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 700, color: colors.ink, borderColor: colors.control, '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: colors.ink, color: colors.paper } } } },
  },
})

export default theme
