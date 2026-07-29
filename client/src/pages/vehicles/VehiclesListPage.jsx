import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Box,
  Stack,
  Typography,
  TextField,
  MenuItem,
  InputAdornment,
  Button,
  Chip,
  IconButton,
  Menu,
  MenuItem as MenuItemAction,
  ListItemIcon,
  ListItemText,
  Tooltip,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { differenceInCalendarDays } from 'date-fns';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import PersonAddRoundedIcon from '@mui/icons-material/PersonAddRounded';
import PersonRemoveRoundedIcon from '@mui/icons-material/PersonRemoveRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import DataTable from '@/components/common/DataTable';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import VehicleFormDialog from '@/components/vehicles/VehicleFormDialog';
import AssignDriverDialog from '@/components/vehicles/AssignDriverDialog';
import usePaginatedQuery from '@/hooks/usePaginatedQuery';
import useAuth from '@/hooks/useAuth';
import vehicleService from '@/services/vehicleService';
import { FUEL_TYPE_VALUES, FUEL_TYPE_LABELS } from '@/constants/fuelType';
import { VEHICLE_STATUS_VALUES, VEHICLE_STATUS_LABELS, VEHICLE_STATUS_COLORS, VEHICLE_STATUSES } from '@/constants/vehicleStatus';

const STATUS_FILTER_OPTIONS = [{ value: '', label: 'All statuses' }, ...VEHICLE_STATUS_VALUES.map((s) => ({ value: s, label: VEHICLE_STATUS_LABELS[s] }))];
const FUEL_FILTER_OPTIONS = [{ value: '', label: 'All fuel types' }, ...FUEL_TYPE_VALUES.map((f) => ({ value: f, label: FUEL_TYPE_LABELS[f] }))];

const ExpiryCell = ({ value }) => {
  if (!value) return '—';
  const daysLeft = differenceInCalendarDays(new Date(value), new Date());
  const label = new Date(value).toLocaleDateString();
  if (daysLeft < 0) {
    return (
      <Tooltip title="Expired">
        <Chip icon={<WarningAmberRoundedIcon />} label={label} size="small" color="error" variant="outlined" />
      </Tooltip>
    );
  }
  if (daysLeft <= 30) {
    return (
      <Tooltip title={`Expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`}>
        <Chip icon={<WarningAmberRoundedIcon />} label={label} size="small" color="warning" variant="outlined" />
      </Tooltip>
    );
  }
  return <Typography variant="body2">{label}</Typography>;
};

const VehiclesListPage = () => {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const canManage = hasPermission('vehicle:manage');

  const fetchVehicles = useCallback((params) => vehicleService.list(params), []);
  const { rows, meta, loading, params, setParams, refetch } = usePaginatedQuery(fetchVehicles, {});

  const [searchInput, setSearchInput] = useState('');
  const searchDebounce = useRef(null);
  const handleSearchChange = (value) => {
    setSearchInput(value);
    clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => setParams({ search: value || undefined }), 400);
  };

  const [formState, setFormState] = useState({ open: false, mode: 'create', target: null });
  const [confirmState, setConfirmState] = useState({ open: false, target: null, action: null });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [assignState, setAssignState] = useState({ open: false, target: null });
  const [menuState, setMenuState] = useState({ anchorEl: null, row: null });

  const openCreate = () => setFormState({ open: true, mode: 'create', target: null });
  const openEdit = (row) => {
    setFormState({ open: true, mode: 'edit', target: row });
    setMenuState({ anchorEl: null, row: null });
  };
  const closeForm = () => setFormState((prev) => ({ ...prev, open: false }));

  const handleFormSubmit = async (values) => {
    try {
      if (formState.mode === 'create') {
        await vehicleService.create(values);
        enqueueSnackbar('Vehicle created successfully', { variant: 'success' });
      } else {
        await vehicleService.update(formState.target._id, values);
        enqueueSnackbar('Vehicle updated successfully', { variant: 'success' });
      }
      closeForm();
      refetch();
    } catch (err) {
      enqueueSnackbar(err.message || 'Something went wrong', { variant: 'error' });
    }
  };

  const openConfirm = (row, action) => {
    setConfirmState({ open: true, target: row, action });
    setMenuState({ anchorEl: null, row: null });
  };
  const closeConfirm = () => setConfirmState({ open: false, target: null, action: null });

  const handleConfirm = async () => {
    setConfirmLoading(true);
    try {
      if (confirmState.action === 'retire') {
        await vehicleService.retire(confirmState.target._id);
        enqueueSnackbar('Vehicle retired', { variant: 'success' });
      } else if (confirmState.action === 'reactivate') {
        await vehicleService.reactivate(confirmState.target._id);
        enqueueSnackbar('Vehicle reactivated', { variant: 'success' });
      } else {
        await vehicleService.unassignDriver(confirmState.target._id);
        enqueueSnackbar('Driver unassigned', { variant: 'success' });
      }
      closeConfirm();
      refetch();
    } catch (err) {
      enqueueSnackbar(err.message || 'Something went wrong', { variant: 'error' });
    } finally {
      setConfirmLoading(false);
    }
  };

  const openAssign = (row) => {
    setAssignState({ open: true, target: row });
    setMenuState({ anchorEl: null, row: null });
  };
  const closeAssign = () => setAssignState({ open: false, target: null });

  const handleAssignSubmit = async (driverId) => {
    try {
      await vehicleService.assignDriver(assignState.target._id, driverId);
      enqueueSnackbar('Driver assigned successfully', { variant: 'success' });
      closeAssign();
      refetch();
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not assign driver', { variant: 'error' });
    }
  };

  const columns = useMemo(
    () => [
      {
        field: 'registrationNumber',
        headerName: 'Vehicle',
        flex: 1.3,
        minWidth: 190,
        renderCell: (params) => (
          <Stack sx={{ height: '100%' }} justifyContent="center">
            <Typography variant="body2" fontWeight={600}>
              {params.row.registrationNumber}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {params.row.year} {params.row.make} {params.row.model}
            </Typography>
          </Stack>
        ),
      },
      {
        field: 'fuelType',
        headerName: 'Fuel',
        width: 110,
        renderCell: (params) => <Chip label={FUEL_TYPE_LABELS[params.value] || params.value} size="small" variant="outlined" />,
      },
      {
        field: 'status',
        headerName: 'Status',
        width: 130,
        renderCell: (params) => (
          <Chip
            label={VEHICLE_STATUS_LABELS[params.value] || params.value}
            size="small"
            color={VEHICLE_STATUS_COLORS[params.value] || 'default'}
            variant={params.value === VEHICLE_STATUSES.ACTIVE ? 'filled' : 'outlined'}
          />
        ),
      },
      {
        field: 'assignedDriver',
        headerName: 'Driver',
        width: 170,
        renderCell: (params) =>
          params.value?.user ? (
            <Typography variant="body2">{params.value.user.name}</Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Unassigned
            </Typography>
          ),
      },
      {
        field: 'insuranceExpiry',
        headerName: 'Insurance expiry',
        width: 170,
        renderCell: (params) => <ExpiryCell value={params.value} />,
      },
      {
        field: 'registrationExpiry',
        headerName: 'Registration expiry',
        width: 180,
        renderCell: (params) => <ExpiryCell value={params.value} />,
      },
      {
        field: 'actions',
        headerName: '',
        width: 60,
        sortable: false,
        renderCell: (params) => {
          if (!canManage) return null;
          return (
            <IconButton size="small" onClick={(e) => setMenuState({ anchorEl: e.currentTarget, row: params.row })}>
              <MoreVertRoundedIcon fontSize="small" />
            </IconButton>
          );
        },
      },
    ],
    [canManage]
  );

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Vehicles
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your fleet&apos;s vehicles, specs, and driver assignments.
          </Typography>
        </Box>
        {canManage && (
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>
            Add vehicle
          </Button>
        )}
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField
          size="small"
          placeholder="Search by registration, make, model, VIN..."
          value={searchInput}
          onChange={(e) => handleSearchChange(e.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <TextField
          select
          size="small"
          label="Status"
          value={params.status || ''}
          onChange={(e) => setParams({ status: e.target.value || undefined })}
          sx={{ minWidth: 160 }}
        >
          {STATUS_FILTER_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Fuel type"
          value={params.fuelType || ''}
          onChange={(e) => setParams({ fuelType: e.target.value || undefined })}
          sx={{ minWidth: 160 }}
        >
          {FUEL_FILTER_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        page={meta.page}
        limit={meta.limit}
        total={meta.total}
        onPageChange={(page) => setParams({ page })}
        onLimitChange={(limit) => setParams({ limit, page: 1 })}
      />

      <Menu anchorEl={menuState.anchorEl} open={Boolean(menuState.anchorEl)} onClose={() => setMenuState({ anchorEl: null, row: null })}>
        <MenuItemAction onClick={() => openEdit(menuState.row)}>
          <ListItemIcon>
            <EditRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Edit" />
        </MenuItemAction>

        {menuState.row?.assignedDriver ? (
          <MenuItemAction onClick={() => openConfirm(menuState.row, 'unassign')}>
            <ListItemIcon>
              <PersonRemoveRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Unassign driver" />
          </MenuItemAction>
        ) : (
          <MenuItemAction onClick={() => openAssign(menuState.row)}>
            <ListItemIcon>
              <PersonAddRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Assign driver" />
          </MenuItemAction>
        )}

        <MenuItemAction
          onClick={() => openConfirm(menuState.row, menuState.row?.status === VEHICLE_STATUSES.RETIRED ? 'reactivate' : 'retire')}
        >
          <ListItemIcon>
            {menuState.row?.status === VEHICLE_STATUSES.RETIRED ? (
              <CheckCircleRoundedIcon fontSize="small" color="success" />
            ) : (
              <BlockRoundedIcon fontSize="small" color="error" />
            )}
          </ListItemIcon>
          <ListItemText primary={menuState.row?.status === VEHICLE_STATUSES.RETIRED ? 'Reactivate' : 'Retire'} />
        </MenuItemAction>
      </Menu>

      <VehicleFormDialog
        open={formState.open}
        mode={formState.mode}
        initialValues={formState.target || {}}
        onClose={closeForm}
        onSubmit={handleFormSubmit}
      />

      <AssignDriverDialog open={assignState.open} vehicle={assignState.target} onClose={closeAssign} onSubmit={handleAssignSubmit} />

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.action === 'retire'
            ? 'Retire vehicle?'
            : confirmState.action === 'reactivate'
              ? 'Reactivate vehicle?'
              : 'Unassign driver?'
        }
        description={
          confirmState.action === 'retire'
            ? `${confirmState.target?.registrationNumber} will be marked retired and removed from active fleet views.`
            : confirmState.action === 'reactivate'
              ? `${confirmState.target?.registrationNumber} will be reactivated as an active vehicle.`
              : `${confirmState.target?.assignedDriver?.user?.name || 'The current driver'} will be unassigned from ${confirmState.target?.registrationNumber}.`
        }
        confirmLabel={confirmState.action === 'retire' ? 'Retire' : confirmState.action === 'reactivate' ? 'Reactivate' : 'Unassign'}
        confirmColor={confirmState.action === 'retire' ? 'error' : 'primary'}
        loading={confirmLoading}
        onConfirm={handleConfirm}
        onClose={closeConfirm}
      />
    </Stack>
  );
};

export default VehiclesListPage;
