// Each preset swaps primary/secondary only - status colors (error/warning/
// success/info) and surface colors never change with accent, since those
// carry fixed semantic meaning throughout the app (alert severity, status
// chips, etc.) independent of the user's cosmetic preference.
const ACCENT_PRESETS = {
  blue: {
    primary: { main: '#2563eb', light: '#60a5fa', dark: '#1e40af', contrastText: '#ffffff' },
    secondary: { main: '#0ea5e9', light: '#38bdf8', dark: '#0369a1' },
  },
  indigo: {
    primary: { main: '#4f46e5', light: '#818cf8', dark: '#3730a3', contrastText: '#ffffff' },
    secondary: { main: '#8b5cf6', light: '#a78bfa', dark: '#6d28d9' },
  },
  teal: {
    primary: { main: '#0d9488', light: '#5eead4', dark: '#115e59', contrastText: '#ffffff' },
    secondary: { main: '#06b6d4', light: '#67e8f9', dark: '#0e7490' },
  },
  rose: {
    primary: { main: '#e11d48', light: '#fb7185', dark: '#9f1239', contrastText: '#ffffff' },
    secondary: { main: '#f43f5e', light: '#fda4af', dark: '#be123c' },
  },
  amber: {
    primary: { main: '#b45309', light: '#fbbf24', dark: '#78350f', contrastText: '#ffffff' },
    secondary: { main: '#d97706', light: '#fcd34d', dark: '#92400e' },
  },
};

export const ACCENT_COLOR_VALUES = Object.keys(ACCENT_PRESETS);

export const getPalette = (mode, accentColor = 'blue') => ({
  mode,
  ...(ACCENT_PRESETS[accentColor] || ACCENT_PRESETS.blue),
  error: {
    main: '#ef4444',
  },
  warning: {
    main: '#f59e0b',
  },
  success: {
    main: '#22c55e',
  },
  info: {
    main: '#0ea5e9',
  },
  ...(mode === 'light'
    ? {
        background: {
          default: '#f1f5f9',
          paper: '#ffffff',
        },
        text: {
          primary: '#0f172a',
          secondary: '#475569',
        },
        divider: '#e2e8f0',
      }
    : {
        background: {
          default: '#0f172a',
          paper: '#1e293b',
        },
        text: {
          primary: '#f1f5f9',
          secondary: '#94a3b8',
        },
        divider: '#334155',
      }),
});
