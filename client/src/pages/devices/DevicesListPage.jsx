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
} from '@mui/material';
import { useSnackbar } from 'notistack';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import DirectionsCarFilledRoundedIcon from '@mui/icons-material/DirectionsCarFilledRounded';
import CarCrashRoundedIcon from '@mui/icons-material/CarCrashRounded';
import KeyRoundedIcon from '@mui/icons-material/KeyRounded';
import DataTable from '@/components/common/DataTable';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import DeviceFormDialog from '@/components/devices/DeviceFormDialog';
import InstallDeviceDialog from '@/components/devices/InstallDeviceDialog';
import ApiKeyDialog from '@/components/devices/ApiKeyDialog';
import usePaginatedQuery from '@/hooks/usePaginatedQuery';
import useAuth from '@/hooks/useAuth';
import deviceService from '@/services/deviceService';
import { DEVICE_TYPE_VALUES, DEVICE_TYPE_LABELS } from '@/constants/deviceType';
import { DEVICE_STATUS_VALUES, DEVICE_STATUS_LABELS, DEVICE_STATUS_COLORS, DEVICE_STATUSES } from '@/constants/deviceStatus';

const STATUS_FILTER_OPTIONS = [{ value: '', label: 'All statuses' }, ...DEVICE_STATUS_VALUES.map((s) => ({ value: s, label: DEVICE_STATUS_LABELS[s] }))];
const TYPE_FILTER_OPTIONS = [{ value: '', label: 'All types' }, ...DEVICE_TYPE_VALUES.map((t) => ({ value: t, label: DEVICE_TYPE_LABELS[t] }))];

const DevicesListPage = () => {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const canManage = hasPermission('device:manage');

  const fetchDevices = useCallback((params) => deviceService.list(params), []);
  const { rows, meta, loading, params, setParams, refetch } = usePaginatedQuery(fetchDevices, {});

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
  const [installState, setInstallState] = useState({ open: false, target: null });
  const [apiKeyState, setApiKeyState] = useState({ open: false, key: null });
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
        await deviceService.create(values);
        enqueueSnackbar('Device registered successfully', { variant: 'success' });
      } else {
        await deviceService.update(formState.target._id, values);
        enqueueSnackbar('Device updated successfully', { variant: 'success' });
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
      if (confirmState.action === 'decommission') {
        await deviceService.decommission(confirmState.target._id);
        enqueueSnackbar('Device decommissioned', { variant: 'success' });
      } else if (confirmState.action === 'reactivate') {
        await deviceService.reactivate(confirmState.target._id);
        enqueueSnackbar('Device reactivated', { variant: 'success' });
      } else {
        await deviceService.uninstall(confirmState.target._id);
        enqueueSnackbar('Device uninstalled', { variant: 'success' });
      }
      closeConfirm();
      refetch();
    } catch (err) {
      enqueueSnackbar(err.message || 'Something went wrong', { variant: 'error' });
    } finally {
      setConfirmLoading(false);
    }
  };

  const openInstall = (row) => {
    setInstallState({ open: true, target: row });
    setMenuState({ anchorEl: null, row: null });
  };
  const closeInstall = () => setInstallState({ open: false, target: null });

  const handleInstallSubmit = async (vehicleId) => {
    try {
      await deviceService.install(installState.target._id, vehicleId);
      enqueueSnackbar('Device installed successfully', { variant: 'success' });
      closeInstall();
      refetch();
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not install device', { variant: 'error' });
    }
  };

  const handleGenerateApiKey = async (row) => {
    setMenuState({ anchorEl: null, row: null });
    try {
      const { data } = await deviceService.generateApiKey(row._id);
      setApiKeyState({ open: true, key: data.apiKey });
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not generate API key', { variant: 'error' });
    }
  };

  const columns = useMemo(
    () => [
      {
        field: 'serialNumber',
        headerName: 'Device',
        flex: 1.3,
        minWidth: 190,
        renderCell: (params) => (
          <Stack sx={{ height: '100%' }} justifyContent="center">
            <Typography variant="body2" fontWeight={600}>
              {params.row.serialNumber}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {params.row.manufacturer} {params.row.model}
            </Typography>
          </Stack>
        ),
      },
      {
        field: 'deviceType',
        headerName: 'Type',
        width: 140,
        renderCell: (params) => <Chip label={DEVICE_TYPE_LABELS[params.value] || params.value} size="small" variant="outlined" />,
      },
      {
        field: 'status',
        headerName: 'Status',
        width: 130,
        renderCell: (params) => (
          <Chip
            label={DEVICE_STATUS_LABELS[params.value] || params.value}
            size="small"
            color={DEVICE_STATUS_COLORS[params.value] || 'default'}
            variant={params.value === DEVICE_STATUSES.ACTIVE ? 'filled' : 'outlined'}
          />
        ),
      },
      {
        field: 'vehicle',
        headerName: 'Installed on',
        width: 190,
        renderCell: (params) =>
          params.value ? (
            <Typography variant="body2">{params.value.registrationNumber}</Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Not installed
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
            Devices
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Register and manage GPS trackers, fuel sensors, and other fleet hardware.
          </Typography>
        </Box>
        {canManage && (
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>
            Add device
          </Button>
        )}
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField
          size="small"
          placeholder="Search by serial, IMEI, manufacturer..."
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
          label="Type"
          value={params.deviceType || ''}
          onChange={(e) => setParams({ deviceType: e.target.value || undefined })}
          sx={{ minWidth: 160 }}
        >
          {TYPE_FILTER_OPTIONS.map((opt) => (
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

        {menuState.row?.vehicle ? (
          <MenuItemAction onClick={() => openConfirm(menuState.row, 'uninstall')}>
            <ListItemIcon>
              <CarCrashRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Uninstall" />
          </MenuItemAction>
        ) : (
          <MenuItemAction onClick={() => openInstall(menuState.row)}>
            <ListItemIcon>
              <DirectionsCarFilledRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Install into vehicle" />
          </MenuItemAction>
        )}

        <MenuItemAction onClick={() => handleGenerateApiKey(menuState.row)}>
          <ListItemIcon>
            <KeyRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Generate API key" />
        </MenuItemAction>

        <MenuItemAction
          onClick={() =>
            openConfirm(menuState.row, menuState.row?.status === DEVICE_STATUSES.DECOMMISSIONED ? 'reactivate' : 'decommission')
          }
        >
          <ListItemIcon>
            {menuState.row?.status === DEVICE_STATUSES.DECOMMISSIONED ? (
              <CheckCircleRoundedIcon fontSize="small" color="success" />
            ) : (
              <BlockRoundedIcon fontSize="small" color="error" />
            )}
          </ListItemIcon>
          <ListItemText primary={menuState.row?.status === DEVICE_STATUSES.DECOMMISSIONED ? 'Reactivate' : 'Decommission'} />
        </MenuItemAction>
      </Menu>

      <DeviceFormDialog
        open={formState.open}
        mode={formState.mode}
        initialValues={formState.target || {}}
        onClose={closeForm}
        onSubmit={handleFormSubmit}
      />

      <InstallDeviceDialog
        open={installState.open}
        device={installState.target}
        onClose={closeInstall}
        onSubmit={handleInstallSubmit}
      />

      <ApiKeyDialog open={apiKeyState.open} apiKey={apiKeyState.key} onClose={() => setApiKeyState({ open: false, key: null })} />

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.action === 'decommission'
            ? 'Decommission device?'
            : confirmState.action === 'reactivate'
              ? 'Reactivate device?'
              : 'Uninstall device?'
        }
        description={
          confirmState.action === 'decommission'
            ? `${confirmState.target?.serialNumber} will be marked decommissioned and stop being usable for telemetry.`
            : confirmState.action === 'reactivate'
              ? `${confirmState.target?.serialNumber} will be reactivated.`
              : `${confirmState.target?.serialNumber} will be removed from ${confirmState.target?.vehicle?.registrationNumber}.`
        }
        confirmLabel={confirmState.action === 'decommission' ? 'Decommission' : confirmState.action === 'reactivate' ? 'Reactivate' : 'Uninstall'}
        confirmColor={confirmState.action === 'decommission' ? 'error' : 'primary'}
        loading={confirmLoading}
        onConfirm={handleConfirm}
        onClose={closeConfirm}
      />
    </Stack>
  );
};

export default DevicesListPage;
