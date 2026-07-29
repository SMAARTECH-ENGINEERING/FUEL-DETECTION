import { useEffect, useMemo, useState } from 'react';
import { Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import DataTable from '@/components/common/DataTable';
import AlertSeverityChip from '@/components/alerts/AlertSeverityChip';
import AlertStatusChip from '@/components/alerts/AlertStatusChip';
import AlertDetailDialog from '@/components/alerts/AlertDetailDialog';
import usePaginatedQuery from '@/hooks/usePaginatedQuery';
import alertService from '@/services/alertService';
import vehicleService from '@/services/vehicleService';
import { ALERT_TYPE_VALUES, ALERT_TYPE_LABELS, ALERT_SEVERITY_VALUES, ALERT_SEVERITY_LABELS, ALERT_STATUS_VALUES, ALERT_STATUS_LABELS } from '@/constants/alert';

/**
 * The generic Alert inbox aggregates every alert-producing module (today:
 * fuel theft; future: geofence, maintenance) - this page never knows which
 * source produced a row, it just renders type/severity/status/message the
 * same way for all of them.
 */
const AlertsListPage = () => {
  const { enqueueSnackbar } = useSnackbar();
  const [vehicles, setVehicles] = useState([]);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const { rows, meta, loading, params, setParams, refetch } = usePaginatedQuery(alertService.list, { limit: 10 });

  useEffect(() => {
    vehicleService.list({ limit: 100 }).then((res) => setVehicles(res.data));
  }, []);

  const vehicleLabelById = useMemo(() => {
    const map = new Map(vehicles.map((v) => [v._id, v.registrationNumber]));
    return (id) => map.get(id) || '—';
  }, [vehicles]);

  const columns = useMemo(
    () => [
      {
        field: 'title',
        headerName: 'Alert',
        flex: 1.4,
        minWidth: 220,
        renderCell: ({ row }) => (
          <Typography variant="body2" fontWeight={row.status === 'unread' ? 700 : 400} noWrap>
            {row.title}
          </Typography>
        ),
      },
      {
        field: 'type',
        headerName: 'Type',
        width: 120,
        valueFormatter: (value) => ALERT_TYPE_LABELS[value] || value,
      },
      {
        field: 'vehicle',
        headerName: 'Vehicle',
        width: 140,
        valueFormatter: (value) => (value ? vehicleLabelById(value) : '—'),
      },
      {
        field: 'severity',
        headerName: 'Severity',
        width: 110,
        renderCell: ({ value }) => <AlertSeverityChip severity={value} />,
      },
      {
        field: 'status',
        headerName: 'Status',
        width: 110,
        renderCell: ({ value }) => <AlertStatusChip status={value} />,
      },
      {
        field: 'createdAt',
        headerName: 'Created',
        flex: 1,
        minWidth: 170,
        valueFormatter: (value) => new Date(value).toLocaleString(),
      },
    ],
    [vehicleLabelById]
  );

  const openDetail = async (row) => {
    try {
      const { data } = await alertService.getById(row._id);
      setSelectedAlert(data.alert);
      setDetailOpen(true);
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not load alert', { variant: 'error' });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const { data } = await alertService.markAllAsRead();
      enqueueSnackbar(`Marked ${data.modified} alert(s) as read`, { variant: 'success' });
      refetch();
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not mark all as read', { variant: 'error' });
    }
  };

  // Re-fetches the open alert in place and refreshes the list behind it,
  // rather than closing the dialog - a theft-alert investigation is often
  // acknowledge-then-resolve in one sitting, and closing after every step
  // would force re-opening the row each time.
  const handleDialogChanged = async () => {
    refetch();
    try {
      const { data } = await alertService.getById(selectedAlert._id);
      setSelectedAlert(data.alert);
    } catch {
      setDetailOpen(false);
    }
  };

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" useFlexGap>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Alerts
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Unified inbox for every alert-producing module - fuel theft, geofence, and maintenance.
          </Typography>
        </Box>
        <Button variant="outlined" onClick={handleMarkAllRead}>
          Mark all as read
        </Button>
      </Stack>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        page={params.page}
        limit={params.limit}
        total={meta.total}
        onPageChange={(page) => setParams({ page })}
        onLimitChange={(limit) => setParams({ limit })}
        onRowClick={(gridRow) => openDetail(gridRow.row)}
        toolbar={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              select
              label="Vehicle"
              size="small"
              value={params.vehicle || ''}
              onChange={(e) => setParams({ vehicle: e.target.value || undefined })}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="">All vehicles</MenuItem>
              {vehicles.map((v) => (
                <MenuItem key={v._id} value={v._id}>
                  {v.registrationNumber}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Type"
              size="small"
              value={params.type || ''}
              onChange={(e) => setParams({ type: e.target.value || undefined })}
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="">All types</MenuItem>
              {ALERT_TYPE_VALUES.map((type) => (
                <MenuItem key={type} value={type}>
                  {ALERT_TYPE_LABELS[type]}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Severity"
              size="small"
              value={params.severity || ''}
              onChange={(e) => setParams({ severity: e.target.value || undefined })}
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="">All severities</MenuItem>
              {ALERT_SEVERITY_VALUES.map((severity) => (
                <MenuItem key={severity} value={severity}>
                  {ALERT_SEVERITY_LABELS[severity]}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Status"
              size="small"
              value={params.status || ''}
              onChange={(e) => setParams({ status: e.target.value || undefined })}
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="">All statuses</MenuItem>
              {ALERT_STATUS_VALUES.map((status) => (
                <MenuItem key={status} value={status}>
                  {ALERT_STATUS_LABELS[status]}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        }
      />

      <AlertDetailDialog
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        alert={selectedAlert}
        vehicleLabel={selectedAlert?.vehicle ? vehicleLabelById(selectedAlert.vehicle) : null}
        onChanged={handleDialogChanged}
      />
    </Stack>
  );
};

export default AlertsListPage;
