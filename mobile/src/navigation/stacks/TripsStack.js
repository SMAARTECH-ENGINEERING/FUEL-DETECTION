import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { TRIP_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import TripListScreen from '../../screens/trips/TripListScreen';
import TripDetailScreen from '../../screens/trips/TripDetailScreen';

const Stack = createNativeStackNavigator();

export default function TripsStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={TRIP_ROUTES.LIST}
        component={TripListScreen}
        options={{ title: 'Trips', headerLeft: () => <DrawerMenuButton /> }}
      />
      <Stack.Screen name={TRIP_ROUTES.DETAIL} component={TripDetailScreen} options={{ title: 'Trip' }} />
    </Stack.Navigator>
  );
}
