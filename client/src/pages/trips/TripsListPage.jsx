import { useEffect, useState } from 'react';
import { Box, MenuItem, Stack, TextField, Typography } from '@mui/material';
import DataTable from '@/components/common/DataTable';
import TripStatusChip from '@/components/trips/TripStatusChip';
import TripDetailDialog from '@/components/trips/TripDetailDialog';
import usePaginatedQuery from '@/hooks/usePaginatedQuery';
import tripService from '@/services/tripService';
import vehicleService from '@/services/vehicleService';
import driverService from '@/services/driverService';
import { TRIP_STATUS_VALUES, TRIP_STATUS_LABELS } from '@/constants/tripManagement';

const columns = [
  {
    field: 'vehicle',
    headerName: 'Vehicle',
    flex: 1,
    minWidth: 140,
    valueGetter: (value) => value?.registrationNumber || '—',
  },
  {
    field: 'driver',
    headerName: 'Driver',
    flex: 1,
    minWidth: 150,
    valueGetter: (value) => value?.user?.name || 'Unassigned',
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 130,
    renderCell: ({ value }) => <TripStatusChip status={value} />,
  },
  {
    field: 'startTime',
    headerName: 'Started',
    flex: 1,
    minWidth: 170,
    valueFormatter: (value) => new Date(value).toLocaleString(),
  },
  {
    field: 'distanceKm',
    headerName: 'Distance',
    width: 110,
    valueFormatter: (value) => (value != null ? `${value.toFixed(1)} km` : '—'),
  },
  {
    field: 'durationSeconds',
    headerName: 'Duration',
    width: 100,
    valueFormatter: (value) => (value != null ? `${Math.round(value / 60)} min` : '—'),
  },
];

/**
 * Trips are read-only history detected server-side from telemetry (Module
 * 12's fuel events and this module's trips both feed off the same GPS
 * stream) - this page never creates/edits, only lists + inspects.
 */
const TripsListPage = () => {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);

  const { rows, meta, loading, params, setParams } = usePaginatedQuery(tripService.list, { limit: 10 });

  useEffect(() => {
    vehicleService.list({ limit: 100 }).then((res) => setVehicles(res.data));
    driverService.list({ limit: 100 }).then((res) => setDrivers(res.data));
  }, []);

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Trips
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Trip history detected automatically from vehicle GPS activity.
        </Typography>
      </Box>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        page={params.page}
        limit={params.limit}
        total={meta.total}
        onPageChange={(page) => setParams({ page })}
        onLimitChange={(limit) => setParams({ limit })}
        onRowClick={(gridRow) => setSelectedTrip(gridRow.row)}
        toolbar={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              select
              label="Vehicle"
              size="small"
              value={params.vehicle || ''}
              onChange={(e) => setParams({ vehicle: e.target.value || undefined })}
              sx={{ minWidth: 200 }}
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
              label="Driver"
              size="small"
              value={params.driver || ''}
              onChange={(e) => setParams({ driver: e.target.value || undefined })}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="">All drivers</MenuItem>
              {drivers.map((d) => (
                <MenuItem key={d._id} value={d._id}>
                  {d.user?.name || d._id}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Status"
              size="small"
              value={params.status || ''}
              onChange={(e) => setParams({ status: e.target.value || undefined })}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="">All statuses</MenuItem>
              {TRIP_STATUS_VALUES.map((status) => (
                <MenuItem key={status} value={status}>
                  {TRIP_STATUS_LABELS[status]}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        }
      />

      <TripDetailDialog open={!!selectedTrip} onClose={() => setSelectedTrip(null)} trip={selectedTrip} />
    </Stack>
  );
};

export default TripsListPage;
