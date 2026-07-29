import { useEffect, useMemo, useState } from 'react';
import { subDays } from 'date-fns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { Box, Stack, Typography, TextField, MenuItem, Button, Alert } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { useSnackbar } from 'notistack';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SummaryStatsTable from '@/components/reports/SummaryStatsTable';
import CategoryBreakdownBars from '@/components/reports/CategoryBreakdownBars';
import reportService from '@/services/reportService';
import vehicleService from '@/services/vehicleService';
import { MAINTENANCE_TYPE_LABELS } from '@/constants/maintenance';
import { ALERT_TYPE_LABELS } from '@/constants/alert';

const REPORT_TYPES = [
  { value: 'fleet-summary', label: 'Fleet summary' },
  { value: 'trips', label: 'Trips' },
  { value: 'fuel', label: 'Fuel' },
  { value: 'theft', label: 'Theft' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'alerts', label: 'Alerts' },
];

const SEVERITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' };
const SEVERITY_COLORS = { low: 'text.disabled', medium: 'warning.main', high: 'error.main' };
const THEFT_STATUS_LABELS = { open: 'Open', acknowledged: 'Acknowledged', resolved: 'Resolved', false_positive: 'False positive' };
const THEFT_STATUS_COLORS = { open: 'error.main', acknowledged: 'warning.main', resolved: 'success.main', false_positive: 'text.disabled' };
const ALERT_STATUS_LABELS = { unread: 'Unread', read: 'Read', dismissed: 'Dismissed' };
const ALERT_STATUS_COLORS = { unread: 'info.main', read: 'text.disabled', dismissed: 'text.disabled' };

const REPORT_FETCHERS = {
  'fleet-summary': reportService.getFleetSummary,
  trips: reportService.getTripsReport,
  fuel: reportService.getFuelReport,
  theft: reportService.getTheftReport,
  maintenance: reportService.getMaintenanceReport,
  alerts: reportService.getAlertsReport,
};

const vehicleColumn = { field: 'registrationNumber', headerName: 'Vehicle', flex: 1, minWidth: 140 };

const FleetSummaryView = ({ report }) => (
  <Stack spacing={2.5}>
    <SummaryStatsTable
      stats={[
        { label: 'Total vehicles', value: report.vehicles.total },
        { label: 'Active', value: report.vehicles.active, color: 'success.main' },
        { label: 'Maintenance', value: report.vehicles.maintenance, color: 'warning.main' },
        { label: 'Retired', value: report.vehicles.retired },
        { label: 'Trips', value: report.trips.count },
        { label: 'Distance', value: `${report.trips.totalDistanceKm} km` },
        { label: 'Refueled', value: `${report.fuel.refuelLiters} L`, color: 'success.main' },
        { label: 'Fuel dropped', value: `${report.fuel.dropLiters} L`, color: 'error.main' },
        { label: 'Theft alerts', value: report.theft.count, color: 'error.main' },
        { label: 'Maintenance due', value: report.maintenance.dueCount, color: 'warning.main' },
        { label: 'Open alerts', value: report.alerts.unread, color: 'info.main' },
      ]}
    />
  </Stack>
);

const TripsReportView = ({ report }) => (
  <Stack spacing={2.5}>
    <SummaryStatsTable
      stats={[
        { label: 'Trip count', value: report.summary.tripCount },
        { label: 'Total distance', value: `${report.summary.totalDistanceKm} km` },
        { label: 'Total duration', value: `${report.summary.totalDurationHours} h` },
        { label: 'Max speed', value: `${report.summary.maxSpeedKmh} km/h` },
      ]}
    />
    <DataGrid
      autoHeight
      rows={report.byVehicle}
      getRowId={(row) => row.vehicle}
      columns={[
        vehicleColumn,
        { field: 'tripCount', headerName: 'Trips', width: 100 },
        { field: 'totalDistanceKm', headerName: 'Distance (km)', width: 140 },
        { field: 'totalDurationHours', headerName: 'Duration (h)', width: 130 },
      ]}
      disableRowSelectionOnClick
      disableColumnMenu
      hideFooter={report.byVehicle.length <= 10}
      sx={{ border: 'none', '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' } }}
    />
  </Stack>
);

const FuelReportView = ({ report }) => (
  <Stack spacing={2.5}>
    <SummaryStatsTable
      stats={[
        { label: 'Refuel events', value: report.summary.refuelCount },
        { label: 'Refueled', value: `${report.summary.refuelLiters} L`, color: 'success.main' },
        { label: 'Drop events', value: report.summary.dropCount },
        { label: 'Dropped', value: `${report.summary.dropLiters} L`, color: 'error.main' },
        { label: 'Net change', value: `${report.summary.netChangeLiters} L` },
      ]}
    />
    <DataGrid
      autoHeight
      rows={report.byVehicle}
      getRowId={(row) => row.vehicle}
      columns={[
        vehicleColumn,
        { field: 'refuelCount', headerName: 'Refuels', width: 100 },
        { field: 'refuelLiters', headerName: 'Refueled (L)', width: 130 },
        { field: 'dropCount', headerName: 'Drops', width: 100 },
        { field: 'dropLiters', headerName: 'Dropped (L)', width: 130 },
      ]}
      disableRowSelectionOnClick
      disableColumnMenu
      hideFooter={report.byVehicle.length <= 10}
      sx={{ border: 'none', '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' } }}
    />
  </Stack>
);

const TheftReportView = ({ report }) => (
  <Stack spacing={2.5}>
    <SummaryStatsTable
      stats={[
        { label: 'Total alerts', value: report.summary.totalAlerts, color: 'error.main' },
        { label: 'Liters lost', value: `${report.summary.totalDropLiters} L`, color: 'error.main' },
      ]}
    />
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={4}>
      <CategoryBreakdownBars title="By severity" data={report.summary.bySeverity} labelFor={(k) => SEVERITY_LABELS[k]} colorFor={(k) => SEVERITY_COLORS[k]} />
      <CategoryBreakdownBars title="By status" data={report.summary.byStatus} labelFor={(k) => THEFT_STATUS_LABELS[k]} colorFor={(k) => THEFT_STATUS_COLORS[k]} />
    </Stack>
    <DataGrid
      autoHeight
      rows={report.byVehicle}
      getRowId={(row) => row.vehicle}
      columns={[vehicleColumn, { field: 'count', headerName: 'Alerts', width: 100 }, { field: 'totalDropLiters', headerName: 'Liters lost', width: 130 }]}
      disableRowSelectionOnClick
      disableColumnMenu
      hideFooter={report.byVehicle.length <= 10}
      sx={{ border: 'none', '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' } }}
    />
  </Stack>
);

const MaintenanceReportView = ({ report }) => (
  <Stack spacing={2.5}>
    <SummaryStatsTable
      stats={[
        { label: 'Completed services', value: report.completed.count },
        { label: 'Total cost', value: `$${report.completed.totalCost}` },
        { label: 'Currently due', value: report.due.count, color: 'warning.main' },
      ]}
    />
    <CategoryBreakdownBars title="Completed by type" data={report.completed.byType} labelFor={(k) => MAINTENANCE_TYPE_LABELS[k] || k} />
    <DataGrid
      autoHeight
      rows={report.byVehicle}
      getRowId={(row) => row.vehicle}
      columns={[vehicleColumn, { field: 'count', headerName: 'Services', width: 100 }, { field: 'totalCost', headerName: 'Cost', width: 100 }]}
      disableRowSelectionOnClick
      disableColumnMenu
      hideFooter={report.byVehicle.length <= 10}
      sx={{ border: 'none', '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' } }}
    />
  </Stack>
);

const AlertsReportView = ({ report }) => (
  <Stack spacing={2.5}>
    <SummaryStatsTable stats={[{ label: 'Total alerts', value: report.summary.total }]} />
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={4}>
      <CategoryBreakdownBars title="By type" data={report.summary.byType} labelFor={(k) => ALERT_TYPE_LABELS[k] || k} />
      <CategoryBreakdownBars title="By severity" data={report.summary.bySeverity} labelFor={(k) => SEVERITY_LABELS[k]} colorFor={(k) => SEVERITY_COLORS[k]} />
      <CategoryBreakdownBars title="By status" data={report.summary.byStatus} labelFor={(k) => ALERT_STATUS_LABELS[k]} colorFor={(k) => ALERT_STATUS_COLORS[k]} />
    </Stack>
    <DataGrid
      autoHeight
      rows={report.byVehicle}
      getRowId={(row) => row.vehicle}
      columns={[vehicleColumn, { field: 'count', headerName: 'Alerts', width: 100 }]}
      disableRowSelectionOnClick
      disableColumnMenu
      hideFooter={report.byVehicle.length <= 10}
      sx={{ border: 'none', '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' } }}
    />
  </Stack>
);

const VIEWS = {
  'fleet-summary': FleetSummaryView,
  trips: TripsReportView,
  fuel: FuelReportView,
  theft: TheftReportView,
  maintenance: MaintenanceReportView,
  alerts: AlertsReportView,
};

const ReportsPage = () => {
  const { enqueueSnackbar } = useSnackbar();
  const [reportType, setReportType] = useState('fleet-summary');
  const [vehicleId, setVehicleId] = useState('');
  const [from, setFrom] = useState(subDays(new Date(), 30));
  const [to, setTo] = useState(new Date());
  const [vehicles, setVehicles] = useState([]);
  const [report, setReport] = useState(null);
  // Tracks which report type `report` actually belongs to - reportType
  // updates on selection before the new fetch resolves, so without this a
  // stale report (the previous type's shape) would render for one frame
  // under the new type's view and crash (e.g. Trips reading `.summary` off
  // a Fleet Summary shaped object).
  const [loadedType, setLoadedType] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    vehicleService.list({ limit: 100 }).then((res) => setVehicles(res.data));
  }, []);

  const params = useMemo(
    () => ({
      vehicle: vehicleId || undefined,
      from: from ? from.toISOString() : undefined,
      to: to ? to.toISOString() : undefined,
    }),
    [vehicleId, from, to]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    REPORT_FETCHERS[reportType](params)
      .then((res) => {
        if (!cancelled) {
          setReport(res.data);
          setLoadedType(reportType);
        }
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
  }, [reportType, params]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await reportService.downloadReportCsv(reportType, params);
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not export report', { variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const View = VIEWS[reportType];

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Reports
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Fleet-wide reporting across trips, fuel, theft, maintenance, and alerts.
          </Typography>
        </Box>
        <Button variant="outlined" startIcon={<DownloadRoundedIcon />} onClick={handleExport} disabled={exporting || loading}>
          Export CSV
        </Button>
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField select label="Report" size="small" value={reportType} onChange={(e) => setReportType(e.target.value)} sx={{ minWidth: 180 }}>
          {REPORT_TYPES.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField select label="Vehicle" size="small" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} sx={{ minWidth: 180 }}>
          <MenuItem value="">All vehicles</MenuItem>
          {vehicles.map((v) => (
            <MenuItem key={v._id} value={v._id}>
              {v.registrationNumber}
            </MenuItem>
          ))}
        </TextField>
        <DatePicker label="From" value={from} onChange={setFrom} slotProps={{ textField: { size: 'small' } }} />
        <DatePicker label="To" value={to} onChange={setTo} slotProps={{ textField: { size: 'small' } }} />
      </Stack>

      {error && <Alert severity="error">Could not load report: {error.message || 'Something went wrong.'}</Alert>}

      {loading ? (
        <LoadingSpinner label="Loading report..." />
      ) : (
        report && View && loadedType === reportType && <View report={report} />
      )}
    </Stack>
  );
};

export default ReportsPage;
