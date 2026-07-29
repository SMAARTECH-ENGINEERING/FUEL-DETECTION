import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';

const columns = [
  {
    field: 'currentTimestamp',
    headerName: 'Detected at',
    flex: 1.2,
    minWidth: 170,
    valueFormatter: (value) => new Date(value).toLocaleString(),
  },
  {
    field: 'type',
    headerName: 'Type',
    width: 120,
    renderCell: ({ value }) => (
      <Chip
        label={value === 'refuel' ? 'Refuel' : 'Drop'}
        size="small"
        color={value === 'refuel' ? 'success' : 'error'}
        variant="outlined"
      />
    ),
  },
  {
    field: 'changePercent',
    headerName: 'Change',
    width: 110,
    valueFormatter: (value) => `${value > 0 ? '+' : ''}${value.toFixed(1)}%`,
  },
  {
    field: 'changeLiters',
    headerName: 'Change (L)',
    width: 120,
    valueFormatter: (value) => `${value > 0 ? '+' : ''}${value.toFixed(1)} L`,
  },
  {
    field: 'previousLevel',
    headerName: 'Before',
    width: 100,
    valueFormatter: (value) => `${value.toFixed(1)}%`,
  },
  {
    field: 'currentLevel',
    headerName: 'After',
    width: 100,
    valueFormatter: (value) => `${value.toFixed(1)}%`,
  },
];

/**
 * Read-only, client-side-paginated (events for a single vehicle/range never
 * approach DataGrid's practical row limits the way fleet-wide lists do) -
 * unlike other list modules this skips usePaginatedQuery/server pagination
 * since useFuelData already fetches the full range in one call.
 */
const FuelEventsTable = ({ events, loading }) => (
  <Paper variant="outlined">
    <Box sx={{ p: 2 }}>
      <Typography variant="subtitle1" fontWeight={700}>
        Fuel events
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Refuels and sudden drops detected in the selected range.
      </Typography>
    </Box>
    <DataGrid
      autoHeight
      rows={events}
      columns={columns}
      getRowId={(row) => row._id}
      loading={loading}
      disableRowSelectionOnClick
      disableColumnMenu
      hideFooter={events.length <= 10}
      pageSizeOptions={[10, 25, 50]}
      initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
      sx={{
        border: 'none',
        '--DataGrid-overlayHeight': '160px',
        '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' },
      }}
      slots={{
        noRowsOverlay: () => (
          <Stack alignItems="center" justifyContent="center" sx={{ height: '100%' }}>
            <Typography variant="body2" color="text.secondary">
              No fuel events in this range.
            </Typography>
          </Stack>
        ),
      }}
    />
  </Paper>
);

export default FuelEventsTable;
