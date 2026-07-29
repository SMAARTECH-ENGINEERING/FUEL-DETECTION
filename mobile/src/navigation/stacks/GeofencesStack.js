import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { GEOFENCE_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import GeofenceListScreen from '../../screens/geofences/GeofenceListScreen';
import GeofenceDetailScreen from '../../screens/geofences/GeofenceDetailScreen';
import AddGeofenceScreen from '../../screens/geofences/AddGeofenceScreen';
import EditGeofenceScreen from '../../screens/geofences/EditGeofenceScreen';

const Stack = createNativeStackNavigator();

export default function GeofencesStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={GEOFENCE_ROUTES.LIST}
        component={GeofenceListScreen}
        options={{ title: 'Geofences', headerLeft: () => <DrawerMenuButton /> }}
      />
      <Stack.Screen name={GEOFENCE_ROUTES.DETAIL} component={GeofenceDetailScreen} options={{ title: 'Geofence' }} />
      <Stack.Screen name={GEOFENCE_ROUTES.ADD} component={AddGeofenceScreen} options={{ title: 'Add Geofence' }} />
      <Stack.Screen name={GEOFENCE_ROUTES.EDIT} component={EditGeofenceScreen} options={{ title: 'Edit Geofence' }} />
    </Stack.Navigator>
  );
}
