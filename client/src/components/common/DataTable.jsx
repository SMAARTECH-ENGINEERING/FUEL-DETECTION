import { useSelector } from 'react-redux';
import { Box, Paper } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';

/**
 * Thin wrapper around MUI X DataGrid, wired for the backend's shared
 * pagination contract (1-indexed `page`, `limit`, `total`) instead of
 * DataGrid's own 0-indexed `paginationModel` - every list module (Users,
 * Drivers, Vehicles, ...) pairs this with `usePaginatedQuery` and never has
 * to deal with that mismatch itself.
 *
 * Density (Module 24) is read here, once, rather than threaded through
 * every list page's own props - the personal preference applies to every
 * table in the app automatically because they all render through this one
 * component.
 */
const DataTable = ({
  columns,
  rows,
  loading,
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  getRowId = (row) => row._id,
  toolbar,
  pageSizeOptions = [10, 25, 50],
  ...gridProps
}) => {
  const density = useSelector((state) => state.theme.density);

  return (
    <Paper variant="outlined">
      {toolbar && <Box sx={{ p: 2 }}>{toolbar}</Box>}
      <DataGrid
        autoHeight
        rows={rows}
        columns={columns}
        getRowId={getRowId}
        loading={loading}
        disableRowSelectionOnClick
        disableColumnMenu
        density={density === 'compact' ? 'compact' : 'standard'}
        paginationMode="server"
        rowCount={total}
        pageSizeOptions={pageSizeOptions}
        paginationModel={{ page: page - 1, pageSize: limit }}
        onPaginationModelChange={(model) => {
          if (model.pageSize !== limit) {
            onLimitChange(model.pageSize);
          } else if (model.page !== page - 1) {
            onPageChange(model.page + 1);
          }
        }}
        sx={{
          border: 'none',
          '--DataGrid-overlayHeight': '200px',
          '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' },
        }}
        {...gridProps}
      />
    </Paper>
  );
};

export default DataTable;
