import { NavigationContainer } from '@react-navigation/native';
import { useSelector } from 'react-redux';

import AuthNavigator from './AuthNavigator';
import AppDrawerNavigator from './AppDrawerNavigator';

export default function RootNavigator() {
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

  return (
    <NavigationContainer>
      {isAuthenticated ? <AppDrawerNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
