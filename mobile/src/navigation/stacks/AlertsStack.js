import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ALERT_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import AlertListScreen from '../../screens/alerts/AlertListScreen';
import AlertDetailScreen from '../../screens/alerts/AlertDetailScreen';

const Stack = createNativeStackNavigator();

export default function AlertsStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={ALERT_ROUTES.LIST}
        component={AlertListScreen}
        options={{ title: 'Alerts', headerLeft: () => <DrawerMenuButton /> }}
      />
      <Stack.Screen name={ALERT_ROUTES.DETAIL} component={AlertDetailScreen} options={{ title: 'Alert' }} />
    </Stack.Navigator>
  );
}
