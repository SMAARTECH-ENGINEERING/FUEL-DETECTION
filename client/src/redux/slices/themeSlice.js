import { createSlice } from '@reduxjs/toolkit';

const STORAGE_KEYS = { mode: 'themeMode', accentColor: 'themeAccentColor', density: 'themeDensity' };

const getStored = (key, allowed, fallback) => {
  const value = localStorage.getItem(key);
  return allowed.includes(value) ? value : fallback;
};

const systemPrefersDarkNow = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

// 'system' live-follows the OS preference (see the matchMedia listener
// wired up in App.js) rather than only being resolved once at load - the
// resolved boolean lives in state so the reducers below can compute the
// effective light/dark class without every caller re-deriving it.
const initialMode = getStored(STORAGE_KEYS.mode, ['light', 'dark', 'system'], 'system');
const initialAccentColor = getStored(STORAGE_KEYS.accentColor, ['blue', 'indigo', 'teal', 'rose', 'amber'], 'blue');
const initialDensity = getStored(STORAGE_KEYS.density, ['comfortable', 'compact'], 'comfortable');

const resolveEffectiveMode = (mode, systemPrefersDark) => (mode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : mode);

const applyModeToDocument = (mode, systemPrefersDark) => {
  document.documentElement.classList.toggle('dark', resolveEffectiveMode(mode, systemPrefersDark) === 'dark');
};

const initialSystemPrefersDark = systemPrefersDarkNow();
applyModeToDocument(initialMode, initialSystemPrefersDark);

const themeSlice = createSlice({
  name: 'theme',
  initialState: {
    mode: initialMode,
    systemPrefersDark: initialSystemPrefersDark,
    accentColor: initialAccentColor,
    density: initialDensity,
  },
  reducers: {
    // Kept for the header's quick-toggle icon - cycles light/dark directly,
    // bypassing 'system' (a toggle click is an explicit choice to stop
    // following the OS).
    toggleThemeMode: (state) => {
      const current = resolveEffectiveMode(state.mode, state.systemPrefersDark);
      state.mode = current === 'light' ? 'dark' : 'light';
      localStorage.setItem(STORAGE_KEYS.mode, state.mode);
      applyModeToDocument(state.mode, state.systemPrefersDark);
    },
    setThemeMode: (state, action) => {
      state.mode = action.payload;
      localStorage.setItem(STORAGE_KEYS.mode, state.mode);
      applyModeToDocument(state.mode, state.systemPrefersDark);
    },
    // Dispatched by App.js's matchMedia change listener - only visibly
    // changes anything while mode === 'system'.
    setSystemPrefersDark: (state, action) => {
      state.systemPrefersDark = action.payload;
      applyModeToDocument(state.mode, state.systemPrefersDark);
    },
    setAccentColor: (state, action) => {
      state.accentColor = action.payload;
      localStorage.setItem(STORAGE_KEYS.accentColor, state.accentColor);
    },
    setDensity: (state, action) => {
      state.density = action.payload;
      localStorage.setItem(STORAGE_KEYS.density, state.density);
    },
  },
});

export const { toggleThemeMode, setThemeMode, setSystemPrefersDark, setAccentColor, setDensity } = themeSlice.actions;

export const selectEffectiveThemeMode = (state) => resolveEffectiveMode(state.theme.mode, state.theme.systemPrefersDark);

export default themeSlice.reducer;
