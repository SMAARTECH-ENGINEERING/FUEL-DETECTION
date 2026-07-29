import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Stack,
  Typography,
  Tabs,
  Tab,
  Button,
  Chip,
  Alert,
  IconButton,
  Menu,
  MenuItem as MenuItemAction,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import BuildRoundedIcon from '@mui/icons-material/BuildRounded';
import DataTable from '@/components/common/DataTable';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ScheduleFormDialog from '@/components/maintenance/ScheduleFormDialog';
import RecordFormDialog from '@/components/maintenance/RecordFormDialog';
import MaintenanceStatusChip from '@/components/maintenance/MaintenanceStatusChip';
import usePaginatedQuery from '@/hooks/usePaginatedQuery';
import useAuth from '@/hooks/useAuth';
import maintenanceService from '@/services/maintenanceService';
import vehicleService from '@/services/vehicleService';
import { MAINTENANCE_TYPE_LABELS, MAINTENANCE_SCHEDULE_STATUSES } from '@/constants/maintenance';

const scheduleColumns = [
  { field: 'vehicle', headerName: 'Vehicle', flex: 1, minWidth: 140, valueGetter: (value) => value?.registrationNumber || '—' },
  { field: 'type', headerName: 'Service', flex: 1, minWidth: 150, valueFormatter: (value) => MAINTENANCE_TYPE_LABELS[value] || value },
  {
    field: 'intervalKm',
    headerName: 'Interval (km)',
    width: 130,
    valueFormatter: (value) => (value != null ? `${value} km` : '—'),
  },
  {
    field: 'intervalDays',
    headerName: 'Interval (days)',
    width: 130,
    valueFormatter: (value) => (value != null ? `${value} d` : '—'),
  },
  {
    field: 'nextDueOdometer',
    headerName: 'Next due (km)',
    width: 130,
    valueFormatter: (value) => (value != null ? `${value} km` : '—'),
  },
  {
    field: 'nextDueDate',
    headerName: 'Next due (date)',
    width: 150,
    valueFormatter: (value) => (value ? new Date(value).toLocaleDateString() : '—'),
  },
  { field: 'status', headerName: 'Status', width: 110, renderCell: ({ value }) => <MaintenanceStatusChip status={value} /> },
];

const recordColumns = [
  { field: 'vehicle', headerName: 'Vehicle', flex: 1, minWidth: 140, valueGetter: (value) => value?.registrationNumber || '—' },
  { field: 'type', headerName: 'Service', flex: 1, minWidth: 150, valueFormatter: (value) => MAINTENANCE_TYPE_LABELS[value] || value },
  { field: 'serviceDate', headerName: 'Date', width: 140, valueFormatter: (value) => new Date(value).toLocaleDateString() },
  { field: 'odometerAtService', headerName: 'Odometer', width: 120, valueFormatter: (value) => `${value} km` },
  { field: 'cost', headerName: 'Cost', width: 100, valueFormatter: (value) => (value != null ? `$${value}` : '—') },
  { field: 'vendor', headerName: 'Vendor', flex: 1, minWidth: 140, valueFormatter: (value) => value || '—' },
];

const MaintenancePage = () => {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const canManage = hasPermission('maintenance:manage');

  const [tab, setTab] = useState(0);
  const [vehicles, setVehicles] = useState([]);
  const [dueSchedules, setDueSchedules] = useState([]);

  useEffect(() => {
    vehicleService.list({ limit: 100 }).then((res) => setVehicles(res.data));
  }, []);

  const loadDue = useCallback(() => {
    maintenanceService.listDueSchedules().then((res) => setDueSchedules(res.data.schedules));
  }, []);
  useEffect(() => {
    loadDue();
  }, [loadDue]);

  const fetchSchedules = useCallback((params) => maintenanceService.listSchedules(params), []);
  const scheduleQuery = usePaginatedQuery(fetchSchedules, {});

  const fetchRecords = useCallback((params) => maintenanceService.listRecords(params), []);
  const recordQuery = usePaginatedQuery(fetchRecords, {});

  const [formState, setFormState] = useState({ open: false, mode: 'create', target: null });
  const [recordFormOpen, setRecordFormOpen] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, target: null, action: null });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [menuState, setMenuState] = useState({ anchorEl: null, row: null });

  const openCreate = () => setFormState({ open: true, mode: 'create', target: null });
  const openEdit = (row) => {
    setFormState({ open: true, mode: 'edit', target: row });
    setMenuState({ anchorEl: null, row: null });
  };
  const closeForm = () => setFormState((prev) => ({ ...prev, open: false }));

  const refreshAll = () => {
    scheduleQuery.refetch();
    recordQuery.refetch();
    loadDue();
  };

  const handleFormSubmit = async (values) => {
    try {
      if (formState.mode === 'create') {
        await maintenanceService.createSchedule(values);
        enqueueSnackbar('Maintenance schedule created', { variant: 'success' });
      } else {
        await maintenanceService.updateSchedule(formState.target._id, values);
        enqueueSnackbar('Maintenance schedule updated', { variant: 'success' });
      }
      closeForm();
      refreshAll();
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
      if (confirmState.action === 'deactivate') {
        await maintenanceService.deactivateSchedule(confirmState.target._id);
        enqueueSnackbar('Schedule deactivated', { variant: 'success' });
      } else {
        await maintenanceService.reactivateSchedule(confirmState.target._id);
        enqueueSnackbar('Schedule reactivated', { variant: 'success' });
      }
      closeConfirm();
      refreshAll();
    } catch (err) {
      enqueueSnackbar(err.message || 'Something went wrong', { variant: 'error' });
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleRecordSubmit = async (values) => {
    try {
      await maintenanceService.createRecord(values);
      enqueueSnackbar('Service logged', { variant: 'success' });
      setRecordFormOpen(false);
      refreshAll();
    } catch (err) {
      enqueueSnackbar(err.message || 'Something went wrong', { variant: 'error' });
    }
  };

  const scheduleColumnsWithActions = useMemo(
    () => [
      ...scheduleColumns,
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
            Maintenance
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Recurring service schedules and completed-service history per vehicle.
          </Typography>
        </Box>
        {canManage && tab === 0 && (
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>
            Create schedule
          </Button>
        )}
        {canManage && tab === 1 && (
          <Button variant="contained" startIcon={<BuildRoundedIcon />} onClick={() => setRecordFormOpen(true)}>
            Log service
          </Button>
        )}
      </Stack>

      {dueSchedules.length > 0 && (
        <Alert severity="warning">
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
            <Typography variant="body2" fontWeight={600}>
              Due for maintenance:
            </Typography>
            {dueSchedules.map((s) => (
              <Chip key={s._id} size="small" label={`${s.vehicle?.registrationNumber || 'Vehicle'} - ${MAINTENANCE_TYPE_LABELS[s.type]}`} />
            ))}
          </Stack>
        </Alert>
      )}

      <Tabs value={tab} onChange={(_e, value) => setTab(value)}>
        <Tab label="Schedules" />
        <Tab label="Service records" />
      </Tabs>

      {tab === 0 && (
        <DataTable
          columns={scheduleColumnsWithActions}
          rows={scheduleQuery.rows}
          loading={scheduleQuery.loading}
          page={scheduleQuery.meta.page}
          limit={scheduleQuery.meta.limit}
          total={scheduleQuery.meta.total}
          onPageChange={(page) => scheduleQuery.setParams({ page })}
          onLimitChange={(limit) => scheduleQuery.setParams({ limit, page: 1 })}
        />
      )}

      {tab === 1 && (
        <DataTable
          columns={recordColumns}
          rows={recordQuery.rows}
          loading={recordQuery.loading}
          page={recordQuery.meta.page}
          limit={recordQuery.meta.limit}
          total={recordQuery.meta.total}
          onPageChange={(page) => recordQuery.setParams({ page })}
          onLimitChange={(limit) => recordQuery.setParams({ limit, page: 1 })}
        />
      )}

      <Menu anchorEl={menuState.anchorEl} open={Boolean(menuState.anchorEl)} onClose={() => setMenuState({ anchorEl: null, row: null })}>
        <MenuItemAction onClick={() => openEdit(menuState.row)}>
          <ListItemIcon>
            <EditRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Edit" />
        </MenuItemAction>
        <MenuItemAction
          onClick={() =>
            openConfirm(menuState.row, menuState.row?.status === MAINTENANCE_SCHEDULE_STATUSES.ACTIVE ? 'deactivate' : 'reactivate')
          }
        >
          <ListItemIcon>
            {menuState.row?.status === MAINTENANCE_SCHEDULE_STATUSES.ACTIVE ? (
              <BlockRoundedIcon fontSize="small" color="error" />
            ) : (
              <CheckCircleRoundedIcon fontSize="small" color="success" />
            )}
          </ListItemIcon>
          <ListItemText primary={menuState.row?.status === MAINTENANCE_SCHEDULE_STATUSES.ACTIVE ? 'Deactivate' : 'Reactivate'} />
        </MenuItemAction>
      </Menu>

      <ScheduleFormDialog
        open={formState.open}
        mode={formState.mode}
        initialValues={formState.target || {}}
        vehicles={vehicles}
        onClose={closeForm}
        onSubmit={handleFormSubmit}
      />

      <RecordFormDialog
        open={recordFormOpen}
        vehicles={vehicles}
        schedules={scheduleQuery.rows}
        onClose={() => setRecordFormOpen(false)}
        onSubmit={handleRecordSubmit}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.action === 'deactivate' ? 'Deactivate schedule?' : 'Reactivate schedule?'}
        description={
          confirmState.action === 'deactivate'
            ? 'This schedule will stop being evaluated for due-detection until reactivated.'
            : 'This schedule will resume being evaluated for due-detection.'
        }
        confirmLabel={confirmState.action === 'deactivate' ? 'Deactivate' : 'Reactivate'}
        confirmColor={confirmState.action === 'deactivate' ? 'error' : 'primary'}
        loading={confirmLoading}
        onConfirm={handleConfirm}
        onClose={closeConfirm}
      />
    </Stack>
  );
};

export default MaintenancePage;
