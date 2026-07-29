import { useEffect } from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useDispatch, useSelector } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { NAV_ITEMS } from './navItems';
import { DRAWER_ROUTES } from './routeNames';
import CustomDrawerContent from './CustomDrawerContent';
import { connectNotificationSocket, disconnectNotificationSocket } from '../services/notificationSocket';
import { fetchUnreadCount } from '../redux/slices/notificationSlice';

const Drawer = createDrawerNavigator();

// Drawer items whose component is a multi-screen Stack.Navigator (and so
// manages its own headers/back buttons/DrawerMenuButton) rather than a
// single screen relying on the Drawer's own header (like Notifications or
// Settings). Extend this list if a single-screen item ever grows into one.
const SELF_MANAGED_HEADER_ROUTES = [
  DRAWER_ROUTES.HOME,
  DRAWER_ROUTES.USER_MANAGEMENT,
  DRAWER_ROUTES.VEHICLES,
  DRAWER_ROUTES.DRIVERS,
  DRAWER_ROUTES.DEVICES,
  DRAWER_ROUTES.FUEL,
  DRAWER_ROUTES.TRIPS,
  DRAWER_ROUTES.GEOFENCES,
  DRAWER_ROUTES.REPORTS,
];

export default function AppDrawerNavigator() {
  const dispatch = useDispatch();
  const role = useSelector((state) => state.auth.role);
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  // Persistent for the whole authenticated session — this component only
  // exists while logged in (RootNavigator swaps it for AuthNavigator
  // otherwise), so its mount/unmount is the right lifecycle for a socket
  // that should stay connected no matter which screen the user is on.
  useEffect(() => {
    connectNotificationSocket();
    dispatch(fetchUnreadCount());
    return () => disconnectNotificationSocket();
  }, [dispatch]);

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} items={visibleItems} />}
      screenOptions={{ headerShown: true }}
    >
      {visibleItems.map((item) => (
        <Drawer.Screen
          key={item.route}
          name={item.route}
          component={item.component}
          options={{
            title: item.label,
            headerShown: !SELF_MANAGED_HEADER_ROUTES.includes(item.route),
            drawerIcon: ({ color, size }) => (
              <MaterialCommunityIcons name={item.icon} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Drawer.Navigator>
  );
}
