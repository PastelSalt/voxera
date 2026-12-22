import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#D32F2F',
      light: '#EF5350',
      dark: '#A31F1F',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#F5B700',
      light: '#FFD54F',
      dark: '#C79100',
      contrastText: '#1F1A17',
    },
    background: {
      default: '#FFFDF9',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#1F1A17',
      secondary: '#5E534F',
    },
    divider: '#F2E5DF',
    brand: {
      redSoft: '#FFF1F1',
      yellowSoft: '#FFF9E6',
      borderWarm: '#F2E5DF',
      control: '#E0CCC3',
    },
    // Soft background and readable text for each kind of state.
    state: {
      good: { bg: '#E8F4E9', fg: '#1B5E20' },
      waiting: { bg: '#FFF3DC', fg: '#7A4A00' },
      neutral: { bg: '#F1ECEA', fg: '#3D3431' },
      bad: { bg: '#FDEBEB', fg: '#8E1B1B' },
    },
  },
  shape: {
    borderRadius: 16,
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontWeight: 800,
      letterSpacing: '-0.025em',
      lineHeight: 1.1,
    },
    h2: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontWeight: 800,
      letterSpacing: '-0.02em',
      lineHeight: 1.15,
    },
    h3: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontWeight: 700,
      letterSpacing: '-0.015em',
      lineHeight: 1.2,
    },
    h4: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontWeight: 700,
      lineHeight: 1.25,
    },
    h5: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontWeight: 700,
      lineHeight: 1.3,
    },
    h6: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontWeight: 700,
      lineHeight: 1.35,
    },
    button: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontWeight: 600,
      textTransform: 'none',
    },
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingInline: 20,
          paddingBlock: 10,
          fontWeight: 600,
        },
        sizeLarge: {
          paddingInline: 26,
          paddingBlock: 12,
          fontSize: '0.975rem',
        },
      },
      // Secondary actions: outlined and neutral, so the one filled red button stands out.
      variants: [
        { props: { variant: 'outlined', color: 'inherit' }, style: { borderColor: '#E0CCC3', backgroundColor: '#FFFFFF' } },
      ],
    },
    MuiCardContent: {
      styleOverrides: {
        root: { padding: 20, '&:last-child': { paddingBottom: 20 } },
      },
    },
    MuiLink: {
      defaultProps: { underline: 'always' },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderRadius: 24,
          backgroundImage: 'none',
        },
        outlined: {
          borderColor: '#F2E5DF',
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderRadius: 24,
          border: '1px solid #F2E5DF',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          fontWeight: 600,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          backgroundColor: '#FFFFFF',
          '& fieldset': {
            borderColor: '#E7D6CE',
          },
          '&:hover fieldset': {
            borderColor: '#D32F2F',
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 24,
          border: '1px solid #F2E5DF',
        },
      },
    },
  },
})

export default theme
