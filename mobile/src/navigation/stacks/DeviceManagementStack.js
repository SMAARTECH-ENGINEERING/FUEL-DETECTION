import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { DEVICE_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import DeviceListScreen from '../../screens/devices/DeviceListScreen';
import DeviceDetailScreen from '../../screens/devices/DeviceDetailScreen';
import AddDeviceScreen from '../../screens/devices/AddDeviceScreen';
import EditDeviceScreen from '../../screens/devices/EditDeviceScreen';

const Stack = createNativeStackNavigator();

export default function DeviceManagementStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={DEVICE_ROUTES.LIST}
        component={DeviceListScreen}
        options={{ title: 'Devices', headerLeft: () => <DrawerMenuButton /> }}
      />
      <Stack.Screen name={DEVICE_ROUTES.DETAIL} component={DeviceDetailScreen} options={{ title: 'Device' }} />
      <Stack.Screen name={DEVICE_ROUTES.ADD} component={AddDeviceScreen} options={{ title: 'Register Device' }} />
      <Stack.Screen name={DEVICE_ROUTES.EDIT} component={EditDeviceScreen} options={{ title: 'Edit Device' }} />
    </Stack.Navigator>
  );
}
