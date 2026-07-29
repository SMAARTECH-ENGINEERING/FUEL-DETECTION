import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { TAB_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import DashboardScreen from '../../screens/dashboard/DashboardScreen';
import TrackingScreen from '../../screens/tracking/TrackingScreen';
import AlertsStack from '../stacks/AlertsStack';
import ProfileStack from '../stacks/ProfileStack';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  [TAB_ROUTES.DASHBOARD]: 'view-dashboard-outline',
  [TAB_ROUTES.TRACKING]: 'map-marker-radius-outline',
  [TAB_ROUTES.ALERTS]: 'bell-alert-outline',
  [TAB_ROUTES.PROFILE]: 'account-circle-outline',
};

// Tabs whose component is a real multi-screen Stack.Navigator (and so
// manages its own headers/back buttons/DrawerMenuButton) rather than a
// single screen relying on the Tab.Navigator's own header — same
// SELF_MANAGED_HEADER_ROUTES convention as AppDrawerNavigator.js, one level
// down. Extend this list if another tab (Dashboard, Tracking) ever grows a
// nested stack too.
const SELF_MANAGED_HEADER_TABS = [TAB_ROUTES.ALERTS, TAB_ROUTES.PROFILE];

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => (
          <MaterialCommunityIcons name={TAB_ICONS[route.name]} color={color} size={size} />
        ),
        headerLeft: () => <DrawerMenuButton />,
        headerShown: !SELF_MANAGED_HEADER_TABS.includes(route.name),
      })}
    >
      <Tab.Screen name={TAB_ROUTES.DASHBOARD} component={DashboardScreen} />
      <Tab.Screen name={TAB_ROUTES.TRACKING} component={TrackingScreen} options={{ title: 'Tracking' }} />
      <Tab.Screen name={TAB_ROUTES.ALERTS} component={AlertsStack} />
      <Tab.Screen name={TAB_ROUTES.PROFILE} component={ProfileStack} />
    </Tab.Navigator>
  );
}
