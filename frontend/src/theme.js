import { createTheme } from '@mui/material/styles';

const primary = { main: '#0284c7' };

// Light and dark schemes; the app follows the system setting by default.
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: { primary, background: { default: '#f5f7f8', paper: '#ffffff' } },
    },
    dark: {
      palette: { primary, background: { default: '#0b0d0f', paper: '#16191d' } },
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 9999 } },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
    },
  },
});
