import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Stack,
  Typography,
  TextField,
  MenuItem,
  Button,
  Chip,
  IconButton,
  Menu,
  MenuItem as MenuItemAction,
  ListItemIcon,
  ListItemText,
} from "@mui/material";
import { useSnackbar } from "notistack";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import DataTable from "@/components/common/DataTable";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import GeofenceFormDialog from "@/components/geofences/GeofenceFormDialog";
import GeofenceEventsDialog from "@/components/geofences/GeofenceEventsDialog";
import GeofenceStatusChip from "@/components/geofences/GeofenceStatusChip";
import usePaginatedQuery from "@/hooks/usePaginatedQuery";
import useAuth from "@/hooks/useAuth";
import geofenceService from "@/services/geofenceService";
import vehicleService from "@/services/vehicleService";
import {
  GEOFENCE_TYPE_VALUES,
  GEOFENCE_TYPE_LABELS,
  GEOFENCE_APPLIES_TO_LABELS,
  GEOFENCE_ALERT_ON_LABELS,
  GEOFENCE_STATUSES,
} from "@/constants/geofence";

const GeofencesListPage = () => {
  const { hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const canManage = hasPermission("geofence:manage");

  const [vehicles, setVehicles] = useState([]);
  useEffect(() => {
    vehicleService.list({ limit: 100 }).then((res) => setVehicles(res.data));
  }, []);

  const fetchGeofences = useCallback(
    (params) => geofenceService.list(params),
    [],
  );
  const { rows, meta, loading, params, setParams, refetch } = usePaginatedQuery(
    fetchGeofences,
    {},
  );

  const [formState, setFormState] = useState({
    open: false,
    mode: "create",
    target: null,
  });
  const [confirmState, setConfirmState] = useState({
    open: false,
    target: null,
    action: null,
  });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [eventsState, setEventsState] = useState({ open: false, target: null });
  const [menuState, setMenuState] = useState({ anchorEl: null, row: null });

  const openCreate = () =>
    setFormState({ open: true, mode: "create", target: null });
  const openEdit = (row) => {
    setFormState({ open: true, mode: "edit", target: row });
    setMenuState({ anchorEl: null, row: null });
  };
  const closeForm = () => setFormState((prev) => ({ ...prev, open: false }));

  const handleFormSubmit = async (values) => {
    try {
      if (formState.mode === "create") {
        await geofenceService.create(values);
        enqueueSnackbar("Geofence created", { variant: "success" });
      } else {
        await geofenceService.update(formState.target._id, values);
        enqueueSnackbar("Geofence updated", { variant: "success" });
      }
      closeForm();
      refetch();
    } catch (err) {
      enqueueSnackbar(err.message || "Something went wrong", {
        variant: "error",
      });
    }
  };

  const openConfirm = (row, action) => {
    setConfirmState({ open: true, target: row, action });
    setMenuState({ anchorEl: null, row: null });
  };
  const closeConfirm = () =>
    setConfirmState({ open: false, target: null, action: null });

  const handleConfirm = async () => {
    setConfirmLoading(true);
    try {
      if (confirmState.action === "deactivate") {
        await geofenceService.deactivate(confirmState.target._id);
        enqueueSnackbar("Geofence deactivated", { variant: "success" });
      } else {
        await geofenceService.reactivate(confirmState.target._id);
        enqueueSnackbar("Geofence reactivated", { variant: "success" });
      }
      closeConfirm();
      refetch();
    } catch (err) {
      enqueueSnackbar(err.message || "Something went wrong", {
        variant: "error",
      });
    } finally {
      setConfirmLoading(false);
    }
  };

  const openEvents = (row) => {
    setEventsState({ open: true, target: row });
    setMenuState({ anchorEl: null, row: null });
  };
  const closeEvents = () =>
    setEventsState((prev) => ({ ...prev, open: false }));

  const columns = useMemo(
    () => [
      { field: "name", headerName: "Zone", flex: 1.2, minWidth: 160 },
      {
        field: "type",
        headerName: "Shape",
        width: 110,
        renderCell: ({ value }) => (
          <Chip
            size="small"
            label={GEOFENCE_TYPE_LABELS[value] || value}
            variant="outlined"
          />
        ),
      },
      {
        field: "appliesTo",
        headerName: "Applies to",
        flex: 1,
        minWidth: 150,
        valueFormatter: (value) => GEOFENCE_APPLIES_TO_LABELS[value] || value,
      },
      {
        field: "alertOn",
        headerName: "Alert on",
        width: 140,
        valueFormatter: (value) => GEOFENCE_ALERT_ON_LABELS[value] || value,
      },
      {
        field: "status",
        headerName: "Status",
        width: 110,
        renderCell: ({ value }) => <GeofenceStatusChip status={value} />,
      },
      {
        field: "actions",
        headerName: "",
        width: 60,
        sortable: false,
        renderCell: (cellParams) => {
          if (!canManage) return null;
          return (
            <IconButton
              size="small"
              onClick={(e) =>
                setMenuState({ anchorEl: e.currentTarget, row: cellParams.row })
              }
            >
              <MoreVertRoundedIcon fontSize="small" />
            </IconButton>
          );
        },
      },
    ],
    [canManage],
  );

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ sm: "center" }}
        spacing={2}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Geofencing
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Define zones and get alerted when vehicles cross them.
          </Typography>
        </Box>
        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={openCreate}
          >
            Create zone
          </Button>
        )}
      </Stack>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <TextField
          select
          size="small"
          label="Shape"
          value={params.type || ""}
          onChange={(e) => setParams({ type: e.target.value || undefined })}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">All shapes</MenuItem>
          {GEOFENCE_TYPE_VALUES.map((type) => (
            <MenuItem key={type} value={type}>
              {GEOFENCE_TYPE_LABELS[type]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Status"
          value={params.status || ""}
          onChange={(e) => setParams({ status: e.target.value || undefined })}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">All statuses</MenuItem>
          <MenuItem value={GEOFENCE_STATUSES.ACTIVE}>Active</MenuItem>
          <MenuItem value={GEOFENCE_STATUSES.INACTIVE}>Inactive</MenuItem>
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

      <Menu
        anchorEl={menuState.anchorEl}
        open={Boolean(menuState.anchorEl)}
        onClose={() => setMenuState({ anchorEl: null, row: null })}
      >
        <MenuItemAction onClick={() => openEvents(menuState.row)}>
          <ListItemIcon>
            <HistoryRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="View crossing history" />
        </MenuItemAction>
        <MenuItemAction onClick={() => openEdit(menuState.row)}>
          <ListItemIcon>
            <EditRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Edit" />
        </MenuItemAction>
        <MenuItemAction
          onClick={() =>
            openConfirm(
              menuState.row,
              menuState.row?.status === GEOFENCE_STATUSES.ACTIVE
                ? "deactivate"
                : "reactivate",
            )
          }
        >
          <ListItemIcon>
            {menuState.row?.status === GEOFENCE_STATUSES.ACTIVE ? (
              <BlockRoundedIcon fontSize="small" color="error" />
            ) : (
              <CheckCircleRoundedIcon fontSize="small" color="success" />
            )}
          </ListItemIcon>
          <ListItemText
            primary={
              menuState.row?.status === GEOFENCE_STATUSES.ACTIVE
                ? "Deactivate"
                : "Reactivate"
            }
          />
        </MenuItemAction>
      </Menu>

      <GeofenceFormDialog
        open={formState.open}
        mode={formState.mode}
        initialValues={formState.target || {}}
        vehicles={vehicles}
        onClose={closeForm}
        onSubmit={handleFormSubmit}
      />

      {eventsState.target && (
        // key forces a fresh usePaginatedQuery instance per geofence - without it,
        // switching from one geofence's events to another's would keep the first
        // fetch closure alive (usePaginatedQuery only refetches when its params
        // change, not when the fetchFn identity does).
        <GeofenceEventsDialog
          key={eventsState.target._id}
          open={eventsState.open}
          geofence={eventsState.target}
          onClose={closeEvents}
        />
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.action === "deactivate"
            ? "Deactivate geofence?"
            : "Reactivate geofence?"
        }
        description={
          confirmState.action === "deactivate"
            ? `"${confirmState.target?.name}" will stop detecting crossings until reactivated.`
            : `"${confirmState.target?.name}" will resume detecting crossings.`
        }
        confirmLabel={
          confirmState.action === "deactivate" ? "Deactivate" : "Reactivate"
        }
        confirmColor={
          confirmState.action === "deactivate" ? "error" : "primary"
        }
        loading={confirmLoading}
        onConfirm={handleConfirm}
        onClose={closeConfirm}
      />
    </Stack>
  );
};

export default GeofencesListPage;
