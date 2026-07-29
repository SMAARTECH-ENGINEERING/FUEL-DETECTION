import { ROLES, ALL_ROLES } from '../constants/roles';
import { DRAWER_ROUTES } from './routeNames';
import MainTabNavigator from './tabs/MainTabNavigator';
import UserManagementStack from './stacks/UserManagementStack';
import VehicleManagementStack from './stacks/VehicleManagementStack';
import DriverManagementStack from './stacks/DriverManagementStack';
import DeviceManagementStack from './stacks/DeviceManagementStack';
import FuelMonitoringStack from './stacks/FuelMonitoringStack';
import TripsStack from './stacks/TripsStack';
import GeofencesStack from './stacks/GeofencesStack';
import ReportsStack from './stacks/ReportsStack';
import NotificationListScreen from '../screens/notifications/NotificationListScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';

const { SUPER_ADMIN, COMPANY_ADMIN, FLEET_MANAGER, VIEWER } = ROLES;
const MANAGERS = [SUPER_ADMIN, COMPANY_ADMIN, FLEET_MANAGER];

// Drives both the drawer menu and route registration. `roles` decides who
// sees the item; the actual data returned by each screen is still scoped
// server-side by the API's own permission checks.
export const NAV_ITEMS = [
  {
    route: DRAWER_ROUTES.HOME,
    label: 'Dashboard',
    icon: 'view-dashboard-outline',
    roles: ALL_ROLES,
    component: MainTabNavigator,
  },
  {
    route: DRAWER_ROUTES.VEHICLES,
    label: 'Vehicles',
    icon: 'truck-outline',
    roles: [...MANAGERS, VIEWER],
    component: VehicleManagementStack,
  },
  {
    route: DRAWER_ROUTES.DRIVERS,
    label: 'Drivers',
    icon: 'account-tie-outline',
    roles: [...MANAGERS, VIEWER],
    component: DriverManagementStack,
  },
  {
    route: DRAWER_ROUTES.DEVICES,
    label: 'Devices',
    icon: 'chip',
    roles: MANAGERS,
    component: DeviceManagementStack,
  },
  {
    route: DRAWER_ROUTES.FUEL,
    label: 'Fuel Monitoring',
    icon: 'gas-station-outline',
    roles: [...MANAGERS, VIEWER],
    component: FuelMonitoringStack,
  },
  {
    route: DRAWER_ROUTES.TRIPS,
    label: 'Trips',
    icon: 'map-marker-path',
    roles: ALL_ROLES,
    component: TripsStack,
  },
  {
    route: DRAWER_ROUTES.GEOFENCES,
    label: 'Geofences',
    icon: 'map-marker-radius',
    roles: [...MANAGERS, VIEWER],
    component: GeofencesStack,
  },
  {
    route: DRAWER_ROUTES.REPORTS,
    label: 'Reports',
    icon: 'file-chart-outline',
    roles: [...MANAGERS, VIEWER],
    component: ReportsStack,
  },
  {
    route: DRAWER_ROUTES.NOTIFICATIONS,
    label: 'Notifications',
    icon: 'bell-outline',
    roles: ALL_ROLES,
    component: NotificationListScreen,
  },
  {
    route: DRAWER_ROUTES.USER_MANAGEMENT,
    label: 'User Management',
    icon: 'account-group-outline',
    roles: [SUPER_ADMIN, COMPANY_ADMIN],
    component: UserManagementStack,
  },
  {
    route: DRAWER_ROUTES.SETTINGS,
    label: 'Settings',
    icon: 'cog-outline',
    roles: ALL_ROLES,
    component: SettingsScreen,
  },
];
