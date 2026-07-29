import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { formatDistanceToNow } from 'date-fns';
import { VEHICLE_STATUS_LABELS, VEHICLE_STATUS_COLORS } from '@/constants/vehicleStatus';

const columns = [
  {
    field: 'registrationNumber',
    headerName: 'Vehicle',
    flex: 1,
    minWidth: 150,
    renderCell: ({ row }) => (
      <Stack sx={{ height: '100%' }} justifyContent="center">
        <Typography variant="body2" fontWeight={600}>
          {row.registrationNumber}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {row.make} {row.model}
        </Typography>
      </Stack>
    ),
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 120,
    renderCell: ({ value }) => (
      <Chip size="small" label={VEHICLE_STATUS_LABELS[value] || value} color={VEHICLE_STATUS_COLORS[value] || 'default'} variant="outlined" />
    ),
  },
  {
    field: 'onTrip',
    headerName: 'Trip',
    width: 100,
    renderCell: ({ value }) => (value ? <Chip size="small" label="On trip" color="info" /> : <Typography variant="body2" color="text.secondary">Idle</Typography>),
  },
  {
    field: 'fuelLevel',
    headerName: 'Fuel',
    width: 90,
    valueFormatter: (value) => (value != null ? `${value.toFixed(0)}%` : '—'),
  },
  {
    field: 'maintenanceDue',
    headerName: 'Maintenance',
    width: 130,
    renderCell: ({ value }) => (value ? <Chip size="small" label="Due" color="warning" /> : <Typography variant="body2" color="text.secondary">OK</Typography>),
  },
  {
    field: 'online',
    headerName: 'Connectivity',
    width: 130,
    renderCell: ({ value }) => <Chip size="small" label={value ? 'Online' : 'Offline'} color={value ? 'success' : 'default'} variant={value ? 'filled' : 'outlined'} />,
  },
  {
    field: 'lastReadingAt',
    headerName: 'Last reading',
    flex: 1,
    minWidth: 140,
    valueFormatter: (value) => (value ? formatDistanceToNow(new Date(value), { addSuffix: true }) : '—'),
  },
];

const VehiclesOverviewGrid = ({ rows, loading }) => (
  <Paper variant="outlined">
    <Box sx={{ p: 2 }}>
      <Typography variant="subtitle1" fontWeight={700}>
        Fleet status
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Live per-vehicle location, fuel, trip, and maintenance state.
      </Typography>
    </Box>
    <DataGrid
      autoHeight
      rows={rows}
      columns={columns}
      getRowId={(row) => row.vehicle}
      loading={loading}
      disableRowSelectionOnClick
      disableColumnMenu
      hideFooter={rows.length <= 10}
      pageSizeOptions={[10, 25, 50]}
      initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
      sx={{ border: 'none', '--DataGrid-overlayHeight': '160px', '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' } }}
    />
  </Paper>
);

export default VehiclesOverviewGrid;
