import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { FUEL_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import FuelVehicleListScreen from '../../screens/fuel/FuelVehicleListScreen';
import FuelVehicleDetailScreen from '../../screens/fuel/FuelVehicleDetailScreen';

const Stack = createNativeStackNavigator();

export default function FuelMonitoringStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={FUEL_ROUTES.LIST}
        component={FuelVehicleListScreen}
        options={{ title: 'Fuel Monitoring', headerLeft: () => <DrawerMenuButton /> }}
      />
      <Stack.Screen name={FUEL_ROUTES.DETAIL} component={FuelVehicleDetailScreen} options={{ title: 'Fuel' }} />
    </Stack.Navigator>
  );
}
