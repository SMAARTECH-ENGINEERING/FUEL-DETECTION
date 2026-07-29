import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { DRIVER_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import DriverListScreen from '../../screens/drivers/DriverListScreen';
import DriverDetailScreen from '../../screens/drivers/DriverDetailScreen';
import AddDriverScreen from '../../screens/drivers/AddDriverScreen';
import EditDriverScreen from '../../screens/drivers/EditDriverScreen';

const Stack = createNativeStackNavigator();

export default function DriverManagementStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={DRIVER_ROUTES.LIST}
        component={DriverListScreen}
        options={{ title: 'Drivers', headerLeft: () => <DrawerMenuButton /> }}
      />
      <Stack.Screen name={DRIVER_ROUTES.DETAIL} component={DriverDetailScreen} options={{ title: 'Driver' }} />
      <Stack.Screen name={DRIVER_ROUTES.ADD} component={AddDriverScreen} options={{ title: 'Add Driver' }} />
      <Stack.Screen name={DRIVER_ROUTES.EDIT} component={EditDriverScreen} options={{ title: 'Edit Driver' }} />
    </Stack.Navigator>
  );
}
