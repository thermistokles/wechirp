import { createTheme } from '@mui/material/styles';

// Sky blue, darker in light mode and lighter in dark mode, so links, buttons and the text
// on them meet the WCAG AA contrast ratio (4.5:1) on every background the app uses
const primaryLight = { main: '#0369a1', contrastText: '#ffffff' };
const primaryDark = { main: '#38bdf8', contrastText: '#0b0d0f' };

// Light and dark schemes; the app follows the system setting by default.
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: { primary: primaryLight, background: { default: '#f5f7f8', paper: '#ffffff' } },
    },
    dark: {
      palette: { primary: primaryDark, background: { default: '#0b0d0f', paper: '#16191d' } },
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // Headings get focus after navigation (see useRouteFocus); they aren't controls,
        // so no focus ring around them
        'h1[tabindex="-1"]:focus': { outline: 'none' },
        // Respect "reduce motion": no animations or smooth transitions
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animationDuration: '0.01ms !important',
            animationIterationCount: '1 !important',
            transitionDuration: '0.01ms !important',
            scrollBehavior: 'auto !important',
          },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 9999 } },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
    },
  },
});
