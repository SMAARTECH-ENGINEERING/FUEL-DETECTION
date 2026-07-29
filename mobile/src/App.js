import { useCallback, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import { Provider as ReduxProvider, useDispatch, useSelector } from 'react-redux';
import { StatusBar } from 'expo-status-bar';

import { store } from './redux/store';
import { setBootstrapped } from './redux/slices/appSlice';
import { bootstrapSession } from './redux/slices/authSlice';
import { bootstrapPreferences } from './redux/slices/settingsSlice';
import { initAuthSession } from './services/authSession';
import { darkTheme, lightTheme } from './theme/theme';
import RootNavigator from './navigation/RootNavigator';
import SplashScreen from './screens/SplashScreen';

// Registers the axios <-> redux wiring once, before any screen can fire a
// request (including the bootstrap call below).
initAuthSession();

function Bootstrapper({ children }) {
  const dispatch = useDispatch();
  const [isReady, setIsReady] = useState(false);

  const bootstrap = useCallback(async () => {
    await Promise.all([dispatch(bootstrapSession()), dispatch(bootstrapPreferences())]);
    setIsReady(true);
    dispatch(setBootstrapped(true));
  }, [dispatch]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  if (!isReady) {
    return <SplashScreen />;
  }

  return children;
}

// Needs to be inside ReduxProvider (unlike App() itself) since the theme
// preference from Settings (Module 17) lives in redux — 'system' defers to
// the OS scheme via useColorScheme, 'light'/'dark' overrides it.
function ThemedApp() {
  const colorScheme = useColorScheme();
  const themePreference = useSelector((state) => state.settings.theme);
  const effectiveScheme = themePreference === 'system' ? colorScheme : themePreference;
  const theme = effectiveScheme === 'dark' ? darkTheme : lightTheme;

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <Bootstrapper>
          <RootNavigator />
        </Bootstrapper>
        <StatusBar style={effectiveScheme === 'dark' ? 'light' : 'dark'} />
      </PaperProvider>
    </SafeAreaProvider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ReduxProvider store={store}>
        <ThemedApp />
      </ReduxProvider>
    </GestureHandlerRootView>
  );
}
