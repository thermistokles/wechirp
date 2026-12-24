import { useColorScheme } from '@mui/material/styles';

// The chosen theme ('system' | 'light' | 'dark') and the one actually showing ('light' | 'dark').
// MUI saves the choice in localStorage ("mui-mode"); index.html applies it before the app loads.
export function useThemeMode() {
  const { mode, systemMode, setMode } = useColorScheme();
  const current = mode ?? 'system';
  const resolved = current === 'system' ? (systemMode ?? 'light') : current;
  return { mode: current, resolved, setMode };
}
