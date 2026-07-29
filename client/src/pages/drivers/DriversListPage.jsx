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
  Avatar,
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
import PersonAddRoundedIcon from '@mui/icons-material/PersonAddRounded';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import DataTable from '@/components/common/DataTable';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import DriverFormDialog from '@/components/drivers/DriverFormDialog';
import usePaginatedQuery from '@/hooks/usePaginatedQuery';
import useAuth from '@/hooks/useAuth';
import driverService from '@/services/driverService';
import { DRIVER_STATUS_VALUES, DRIVER_STATUS_LABELS, DRIVER_STATUS_COLORS, DRIVER_STATUSES } from '@/constants/driverStatus';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All statuses' },
  ...DRIVER_STATUS_VALUES.map((s) => ({ value: s, label: DRIVER_STATUS_LABELS[s] })),
];

const DriversListPage = () => {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const canManage = hasPermission('driver:manage');

  const fetchDrivers = useCallback((params) => driverService.list(params), []);
  const { rows, meta, loading, params, setParams, refetch } = usePaginatedQuery(fetchDrivers, {});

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
        await driverService.create(values);
        enqueueSnackbar('Driver profile created successfully', { variant: 'success' });
      } else {
        await driverService.update(formState.target._id, values);
        enqueueSnackbar('Driver profile updated successfully', { variant: 'success' });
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
      if (confirmState.action === 'terminate') {
        await driverService.terminate(confirmState.target._id);
        enqueueSnackbar('Driver terminated', { variant: 'success' });
      } else {
        await driverService.reactivate(confirmState.target._id);
        enqueueSnackbar('Driver reactivated', { variant: 'success' });
      }
      closeConfirm();
      refetch();
    } catch (err) {
      enqueueSnackbar(err.message || 'Something went wrong', { variant: 'error' });
    } finally {
      setConfirmLoading(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        field: 'name',
        headerName: 'Driver',
        flex: 1.4,
        minWidth: 200,
        valueGetter: (_value, row) => row.user?.name || '',
        renderCell: (params) => (
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ height: '100%' }}>
            <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 14 }}>
              {params.row.user?.name?.charAt(0)?.toUpperCase()}
            </Avatar>
            <Stack sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={600} noWrap>
                {params.row.user?.name}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {params.row.user?.email}
              </Typography>
            </Stack>
          </Stack>
        ),
      },
      { field: 'licenseNumber', headerName: 'License #', width: 140 },
      {
        field: 'licenseExpiry',
        headerName: 'License expiry',
        width: 170,
        renderCell: (params) => {
          if (!params.value) return '—';
          const daysLeft = differenceInCalendarDays(new Date(params.value), new Date());
          const label = new Date(params.value).toLocaleDateString();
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
        },
      },
      {
        field: 'status',
        headerName: 'Status',
        width: 130,
        renderCell: (params) => (
          <Chip
            label={DRIVER_STATUS_LABELS[params.value] || params.value}
            size="small"
            color={DRIVER_STATUS_COLORS[params.value] || 'default'}
            variant={params.value === DRIVER_STATUSES.ACTIVE ? 'filled' : 'outlined'}
          />
        ),
      },
      {
        field: 'assignedVehicle',
        headerName: 'Assigned vehicle',
        width: 170,
        valueGetter: (_value, row) => row.assignedVehicle?.registrationNumber || '',
        renderCell: (params) =>
          params.row.assignedVehicle ? (
            <Stack sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={600} noWrap>
                {params.row.assignedVehicle.registrationNumber}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {params.row.assignedVehicle.make} {params.row.assignedVehicle.model}
              </Typography>
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Unassigned
            </Typography>
          ),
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
            Drivers
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage driver license and profile information for your fleet.
          </Typography>
        </Box>
        {canManage && (
          <Button variant="contained" startIcon={<PersonAddRoundedIcon />} onClick={openCreate}>
            Add driver
          </Button>
        )}
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField
          size="small"
          placeholder="Search by license number..."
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
        <MenuItemAction
          onClick={() =>
            openConfirm(menuState.row, menuState.row?.status === DRIVER_STATUSES.TERMINATED ? 'reactivate' : 'terminate')
          }
        >
          <ListItemIcon>
            {menuState.row?.status === DRIVER_STATUSES.TERMINATED ? (
              <CheckCircleRoundedIcon fontSize="small" color="success" />
            ) : (
              <BlockRoundedIcon fontSize="small" color="error" />
            )}
          </ListItemIcon>
          <ListItemText primary={menuState.row?.status === DRIVER_STATUSES.TERMINATED ? 'Reactivate' : 'Terminate'} />
        </MenuItemAction>
      </Menu>

      <DriverFormDialog
        open={formState.open}
        mode={formState.mode}
        initialValues={formState.target || {}}
        onClose={closeForm}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.action === 'terminate' ? 'Terminate driver?' : 'Reactivate driver?'}
        description={
          confirmState.action === 'terminate'
            ? `${confirmState.target?.user?.name} will be marked as terminated and can no longer be assigned to trips or vehicles.`
            : `${confirmState.target?.user?.name} will be reactivated as an active driver.`
        }
        confirmLabel={confirmState.action === 'terminate' ? 'Terminate' : 'Reactivate'}
        confirmColor={confirmState.action === 'terminate' ? 'error' : 'primary'}
        loading={confirmLoading}
        onConfirm={handleConfirm}
        onClose={closeConfirm}
      />
    </Stack>
  );
};

export default DriversListPage;
