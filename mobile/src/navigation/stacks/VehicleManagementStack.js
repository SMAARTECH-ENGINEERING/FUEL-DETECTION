import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { VEHICLE_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import VehicleListScreen from '../../screens/vehicles/VehicleListScreen';
import VehicleDetailScreen from '../../screens/vehicles/VehicleDetailScreen';
import AddVehicleScreen from '../../screens/vehicles/AddVehicleScreen';
import EditVehicleScreen from '../../screens/vehicles/EditVehicleScreen';

const Stack = createNativeStackNavigator();

export default function VehicleManagementStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={VEHICLE_ROUTES.LIST}
        component={VehicleListScreen}
        options={{ title: 'Vehicles', headerLeft: () => <DrawerMenuButton /> }}
      />
      <Stack.Screen name={VEHICLE_ROUTES.DETAIL} component={VehicleDetailScreen} options={{ title: 'Vehicle' }} />
      <Stack.Screen name={VEHICLE_ROUTES.ADD} component={AddVehicleScreen} options={{ title: 'Add Vehicle' }} />
      <Stack.Screen name={VEHICLE_ROUTES.EDIT} component={EditVehicleScreen} options={{ title: 'Edit Vehicle' }} />
    </Stack.Navigator>
  );
}
