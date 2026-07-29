import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import PublicOnlyRoute from './PublicOnlyRoute';
import DashboardLayout from '@/layouts/DashboardLayout';
import ComingSoonPage from '@/components/common/ComingSoonPage';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { NAV_ITEMS } from '@/constants/navigation';

// Every page is loaded lazily - Module 25's one real structural change.
// Before this, AppRouter imported all 24 modules' pages eagerly at the top
// of this file, so the *login screen* shipped the same single ~2MB bundle
// (Leaflet, Recharts, MUI X DataGrid/DatePicker, every feature page) as the
// fully-loaded dashboard. Splitting per-route means the auth pages - the
// very first thing an unauthenticated visitor downloads - only pull in
// what they actually use.
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'));
const DashboardHomePage = lazy(() => import('@/pages/dashboard/DashboardHomePage'));
const UsersListPage = lazy(() => import('@/pages/users/UsersListPage'));
const CompanyPage = lazy(() => import('@/pages/company/CompanyPage'));
const DriversListPage = lazy(() => import('@/pages/drivers/DriversListPage'));
const VehiclesListPage = lazy(() => import('@/pages/vehicles/VehiclesListPage'));
const DevicesListPage = lazy(() => import('@/pages/devices/DevicesListPage'));
const LiveTrackingPage = lazy(() => import('@/pages/liveTracking/LiveTrackingPage'));
const FuelMonitoringPage = lazy(() => import('@/pages/fuelMonitoring/FuelMonitoringPage'));
const TripsListPage = lazy(() => import('@/pages/trips/TripsListPage'));
const AlertsListPage = lazy(() => import('@/pages/alerts/AlertsListPage'));
const GeofencesListPage = lazy(() => import('@/pages/geofences/GeofencesListPage'));
const MaintenancePage = lazy(() => import('@/pages/maintenance/MaintenancePage'));
const ReportsPage = lazy(() => import('@/pages/reports/ReportsPage'));
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage'));
const ProfilePage = lazy(() => import('@/pages/profile/ProfilePage'));
const NotificationsPage = lazy(() => import('@/pages/notifications/NotificationsPage'));
const AuditLogsListPage = lazy(() => import('@/pages/auditLogs/AuditLogsListPage'));
const NotFoundPage = lazy(() => import('@/pages/errors/NotFoundPage'));

// As each module ships a real page, it's added here - the route/permission
// wiring below never has to change, only this map does.
const REAL_PAGES = {
  '/users': UsersListPage,
  '/company': CompanyPage,
  '/drivers': DriversListPage,
  '/vehicles': VehiclesListPage,
  '/devices': DevicesListPage,
  '/live-tracking': LiveTrackingPage,
  '/fuel-monitoring': FuelMonitoringPage,
  '/trips': TripsListPage,
  '/alerts': AlertsListPage,
  '/geofences': GeofencesListPage,
  '/maintenance': MaintenancePage,
  '/reports': ReportsPage,
  '/settings': SettingsPage,
  '/audit-logs': AuditLogsListPage,
};

// Every nav item without a real page yet gets ComingSoonPage. The permission
// gate comes from the same config the sidebar filters on, so a route can
// never be reachable without also being visible in the nav.
const featureRoutes = NAV_ITEMS.filter((item) => item.path !== '/');

/**
 * Every protected feature page from Module 6 onward is added as a sibling
 * <Route> under the single <DashboardLayout /> element below - the layout
 * itself never needs to change.
 */
const AppRouter = () => (
  <Suspense fallback={<LoadingSpinner fullScreen label="Loading..." />}>
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<DashboardHomePage />} />

          {/* Header-driven destinations (profile menu, notification bell) - not
              in the sidebar nav config since every authenticated user reaches
              them the same way regardless of role, so there's no permission to filter on. */}
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          {featureRoutes.map((item) => {
            const RealPage = REAL_PAGES[item.path];
            return (
              <Route key={item.path} element={<ProtectedRoute permission={item.permission} />}>
                <Route
                  path={item.path}
                  element={RealPage ? <RealPage /> : <ComingSoonPage title={item.label} icon={item.icon} />}
                />
              </Route>
            );
          })}
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </Suspense>
);

export default AppRouter;
