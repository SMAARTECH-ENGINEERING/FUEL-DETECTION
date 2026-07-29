import { useEffect } from 'react';
import { Provider as ReduxProvider, useDispatch, useSelector } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFnsV3';
import { SnackbarProvider } from 'notistack';
import { store } from '@/redux/store';
import { bootstrapSession } from '@/redux/slices/authSlice';
import { selectEffectiveThemeMode, setSystemPrefersDark } from '@/redux/slices/themeSlice';
import { getAppTheme } from '@/theme';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import AppRouter from '@/routes/AppRouter';

const ThemedApp = () => {
  const dispatch = useDispatch();
  const effectiveMode = useSelector(selectEffectiveThemeMode);
  const accentColor = useSelector((state) => state.theme.accentColor);
  const theme = getAppTheme(effectiveMode, accentColor);

  // Runs once: the access token is memory-only, so every hard reload needs
  // to attempt a silent refresh to find out whether a session still exists.
  useEffect(() => {
    dispatch(bootstrapSession());
  }, [dispatch]);

  // Makes 'system' mode (Module 24) genuinely live - without this listener
  // it would only ever be resolved once, at load, same as the old
  // system-preference fallback it replaces.
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => dispatch(setSystemPrefersDark(e.matches));
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, [dispatch]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <SnackbarProvider
          maxSnack={3}
          // Bottom-right, not top-right: Module 5 wired real-time alert toasts
          // (useNotifications), and a top-right anchor sits directly over the
          // header's search/notifications/avatar icons - a live toast would
          // visually and functionally block clicking them for its whole
          // duration. Confirmed by triggering a real theft alert end-to-end.
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          autoHideDuration={4000}
        >
          <BrowserRouter>
            <AppRouter />
          </BrowserRouter>
        </SnackbarProvider>
      </LocalizationProvider>
    </ThemeProvider>
  );
};

const App = () => (
  <ErrorBoundary>
    <ReduxProvider store={store}>
      <ThemedApp />
    </ReduxProvider>
  </ErrorBoundary>
);

export default App;
