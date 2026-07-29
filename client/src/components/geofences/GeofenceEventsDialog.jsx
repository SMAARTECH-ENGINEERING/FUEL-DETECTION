import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Chip, Stack, Typography } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import usePaginatedQuery from '@/hooks/usePaginatedQuery';
import geofenceService from '@/services/geofenceService';
import { GEOFENCE_EVENT_TYPE_LABELS, GEOFENCE_EVENT_TYPE_COLORS } from '@/constants/geofence';

const columns = [
  {
    field: 'vehicle',
    headerName: 'Vehicle',
    flex: 1,
    minWidth: 140,
    valueGetter: (value) => value?.registrationNumber || '—',
  },
  {
    field: 'eventType',
    headerName: 'Event',
    width: 110,
    renderCell: ({ value }) => (
      <Chip size="small" label={GEOFENCE_EVENT_TYPE_LABELS[value] || value} color={GEOFENCE_EVENT_TYPE_COLORS[value] || 'default'} />
    ),
  },
  {
    field: 'timestamp',
    headerName: 'Time',
    flex: 1,
    minWidth: 170,
    valueFormatter: (value) => new Date(value).toLocaleString(),
  },
  {
    field: 'location',
    headerName: 'Location',
    flex: 1,
    minWidth: 170,
    valueGetter: (value) => (value ? `${value.lat.toFixed(4)}, ${value.lng.toFixed(4)}` : '—'),
  },
];

/**
 * Crossing history for a single geofence - a lightweight dialog rather than
 * its own route, since it only ever makes sense in the context of a
 * specific zone from the list page.
 */
const GeofenceEventsDialog = ({ open, onClose, geofence }) => {
  const fetchEvents = (params) => geofenceService.listEvents(geofence._id, params);
  const { rows, meta, loading, params, setParams } = usePaginatedQuery(fetchEvents, { limit: 10 });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Stack>
          <Typography variant="h6" fontWeight={700}>
            Crossing history
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {geofence?.name}
          </Typography>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        <DataGrid
          autoHeight
          rows={rows}
          columns={columns}
          getRowId={(row) => row._id}
          loading={loading}
          disableRowSelectionOnClick
          disableColumnMenu
          paginationMode="server"
          rowCount={meta.total}
          pageSizeOptions={[10, 25, 50]}
          paginationModel={{ page: params.page - 1, pageSize: params.limit }}
          onPaginationModelChange={(model) => {
            if (model.pageSize !== params.limit) setParams({ limit: model.pageSize });
            else if (model.page !== params.page - 1) setParams({ page: model.page + 1 });
          }}
          sx={{ border: 'none', '--DataGrid-overlayHeight': '160px', '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' } }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default GeofenceEventsDialog;
