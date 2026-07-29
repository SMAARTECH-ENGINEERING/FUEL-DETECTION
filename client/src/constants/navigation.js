import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import DirectionsCarFilledRoundedIcon from '@mui/icons-material/DirectionsCarFilledRounded';
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import MemoryRoundedIcon from '@mui/icons-material/MemoryRounded';
import MyLocationRoundedIcon from '@mui/icons-material/MyLocationRounded';
import LocalGasStationRoundedIcon from '@mui/icons-material/LocalGasStationRounded';
import AltRouteRoundedIcon from '@mui/icons-material/AltRouteRounded';
import ShareLocationRoundedIcon from '@mui/icons-material/ShareLocationRounded';
import BuildRoundedIcon from '@mui/icons-material/BuildRounded';
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded';
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded';
import GroupRoundedIcon from '@mui/icons-material/GroupRounded';
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';

/**
 * Single source of truth for the sidebar AND route guarding
 * (AppRouter.jsx generates one permission-gated <Route> per item here, so
 * the nav and the actual authorization can never drift apart).
 *
 * `permission` strings mirror server/src/constants/permissions.js exactly
 * (`resource:action`) and are resolved via useAuth().hasPermission, which
 * honors the super_admin wildcard and manage-implies-read, same as the
 * backend. `permission: null` means "any authenticated user".
 */
export const NAV_SECTIONS = [
  {
    title: null,
    items: [{ label: 'Dashboard', path: '/', icon: DashboardRoundedIcon, permission: null, end: true }],
  },
  {
    title: 'Fleet',
    items: [
      { label: 'Vehicles', path: '/vehicles', icon: DirectionsCarFilledRoundedIcon, permission: 'vehicle:read' },
      { label: 'Drivers', path: '/drivers', icon: BadgeRoundedIcon, permission: 'driver:read' },
      { label: 'Devices', path: '/devices', icon: MemoryRoundedIcon, permission: 'device:read' },
    ],
  },
  {
    title: 'Operations',
    items: [
      { label: 'Live Tracking', path: '/live-tracking', icon: MyLocationRoundedIcon, permission: 'gps:read' },
      { label: 'Fuel Monitoring', path: '/fuel-monitoring', icon: LocalGasStationRoundedIcon, permission: 'fuel:read' },
      { label: 'Trips', path: '/trips', icon: AltRouteRoundedIcon, permission: 'trip:read' },
      { label: 'Geofencing', path: '/geofences', icon: ShareLocationRoundedIcon, permission: 'geofence:read' },
      { label: 'Maintenance', path: '/maintenance', icon: BuildRoundedIcon, permission: 'maintenance:read' },
    ],
  },
  {
    title: 'Safety',
    items: [{ label: 'Alerts', path: '/alerts', icon: NotificationsActiveRoundedIcon, permission: 'alert:read' }],
  },
  {
    title: 'Insights',
    items: [{ label: 'Reports', path: '/reports', icon: AssessmentRoundedIcon, permission: 'report:read' }],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Users', path: '/users', icon: GroupRoundedIcon, permission: 'user:read' },
      { label: 'Company', path: '/company', icon: ApartmentRoundedIcon, permission: 'company:read' },
      { label: 'Audit Logs', path: '/audit-logs', icon: HistoryRoundedIcon, permission: 'auditLog:read' },
      { label: 'Settings', path: '/settings', icon: SettingsRoundedIcon, permission: 'setting:manage' },
    ],
  },
];

export const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);
