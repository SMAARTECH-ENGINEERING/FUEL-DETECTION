import { useEffect, useState } from 'react';
import { Box, Stack, Typography, TextField, MenuItem, Alert } from '@mui/material';
import DirectionsCarFilledRoundedIcon from '@mui/icons-material/DirectionsCarFilledRounded';
import AltRouteRoundedIcon from '@mui/icons-material/AltRouteRounded';
import PauseCircleRoundedIcon from '@mui/icons-material/PauseCircleRounded';
import WifiRoundedIcon from '@mui/icons-material/WifiRounded';
import WifiOffRoundedIcon from '@mui/icons-material/WifiOffRounded';
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded';
import ReportRoundedIcon from '@mui/icons-material/ReportRounded';
import BuildRoundedIcon from '@mui/icons-material/BuildRounded';
import SpeedRoundedIcon from '@mui/icons-material/SpeedRounded';
import LocalGasStationRoundedIcon from '@mui/icons-material/LocalGasStationRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import useAuth from '@/hooks/useAuth';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import DashboardStatCard from '@/components/dashboard/DashboardStatCard';
import MiniTrendChart from '@/components/dashboard/MiniTrendChart';
import VehiclesOverviewGrid from '@/components/dashboard/VehiclesOverviewGrid';
import dashboardService from '@/services/dashboardService';

const RANGE_OPTIONS = [
  { value: 7, label: 'Last 7 days' },
  { value: 14, label: 'Last 14 days' },
  { value: 30, label: 'Last 30 days' },
];

// Square, colorful cards - one identity color per KPI, cycling through the
// theme's palette keys so no two adjacent cards share a color.
const CARD_GRID_SX = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
  gap: 2,
};

/**
 * The real fleet dashboard, replacing Module 3's placeholder "Welcome
 * back" card - three sections backed by the three real
 * /dashboard/* endpoints: a live KPI snapshot, a multi-day trend (small
 * multiples - see MiniTrendChart for why never one combined chart), and a
 * live per-vehicle status grid.
 */
const DashboardHomePage = () => {
  const { user } = useAuth();
  const [days, setDays] = useState(7);
  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      dashboardService.getOverview(),
      dashboardService.getTrends({ days }),
      dashboardService.getVehiclesOverview(),
    ])
      .then(([overviewRes, trendsRes, vehiclesRes]) => {
        if (cancelled) return;
        setOverview(overviewRes.data);
        setTrends(trendsRes.data);
        setVehicles(vehiclesRes.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [days]);

  if (loading) return <LoadingSpinner label="Loading dashboard..." />;

  if (error) {
    return <Alert severity="error">Could not load the dashboard: {error.message || 'Something went wrong.'}</Alert>;
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Welcome back, {user?.name?.split(' ')[0]}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Here&apos;s what&apos;s happening across your fleet right now.
        </Typography>
      </Box>

      <Box sx={CARD_GRID_SX}>
        <DashboardStatCard label="Total vehicles" value={overview.vehicles.total} icon={DirectionsCarFilledRoundedIcon} color="primary" />
        <DashboardStatCard label="On trip" value={overview.vehicles.onTrip} icon={AltRouteRoundedIcon} color="info" />
        <DashboardStatCard label="Idle" value={overview.vehicles.idle} icon={PauseCircleRoundedIcon} color="secondary" />
        <DashboardStatCard label="Devices online" value={overview.devices.online} icon={WifiRoundedIcon} color="success" />
        <DashboardStatCard
          label="Devices offline"
          value={overview.devices.offline}
          icon={WifiOffRoundedIcon}
          color={overview.devices.offline > 0 ? 'error' : 'secondary'}
        />
        <DashboardStatCard
          label="Unread alerts"
          value={overview.alerts.unread}
          icon={NotificationsActiveRoundedIcon}
          color={overview.alerts.unread > 0 ? 'warning' : 'secondary'}
        />
        <DashboardStatCard
          label="Open theft alerts"
          value={overview.theft.openCount}
          icon={ReportRoundedIcon}
          color={overview.theft.openCount > 0 ? 'error' : 'secondary'}
        />
        <DashboardStatCard
          label="Maintenance due"
          value={overview.maintenance.dueCount}
          icon={BuildRoundedIcon}
          color={overview.maintenance.dueCount > 0 ? 'warning' : 'secondary'}
        />
      </Box>

      <Box sx={CARD_GRID_SX}>
        <DashboardStatCard label="Trips today" value={overview.today.tripCount} icon={AltRouteRoundedIcon} color="primary" />
        <DashboardStatCard label="Distance today" value={`${overview.today.distanceKm} km`} icon={SpeedRoundedIcon} color="info" />
        <DashboardStatCard label="Refueled today" value={`${overview.today.refuelLiters} L`} icon={LocalGasStationRoundedIcon} color="success" />
        <DashboardStatCard
          label="Fuel dropped today"
          value={`${overview.today.dropLiters} L`}
          icon={WarningAmberRoundedIcon}
          color={overview.today.dropLiters > 0 ? 'error' : 'secondary'}
        />
      </Box>

      <Stack spacing={2}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h6" fontWeight={700}>
            Activity trends
          </Typography>
          <TextField select size="small" label="Range" value={days} onChange={(e) => setDays(Number(e.target.value))} sx={{ minWidth: 160 }}>
            {RANGE_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: 2,
          }}
        >
          <MiniTrendChart title="Trips per day" data={trends.series} dataKey="tripCount" color="#2563eb" />
          <MiniTrendChart title="Distance (km)" data={trends.series} dataKey="distanceKm" color="#0ea5e9" valueFormatter={(v) => `${v} km`} />
          <MiniTrendChart title="Fuel consumed (L)" data={trends.series} dataKey="fuelConsumedLiters" color="#ef4444" valueFormatter={(v) => `${v} L`} />
          <MiniTrendChart title="Alerts per day" data={trends.series} dataKey="alertCount" color="#f59e0b" />
        </Box>
      </Stack>

      <VehiclesOverviewGrid rows={vehicles} loading={false} />
    </Stack>
  );
};

export default DashboardHomePage;
