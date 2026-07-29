import { useCallback, useMemo, useRef, useState } from "react";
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
  Alert,
} from "@mui/material";
import { useSnackbar } from "notistack";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import PersonAddRoundedIcon from "@mui/icons-material/PersonAddRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DataTable from "@/components/common/DataTable";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import UserFormDialog from "@/components/users/UserFormDialog";
import { MANAGEABLE_ROLES } from "@/components/users/userSchemas";
import usePaginatedQuery from "@/hooks/usePaginatedQuery";
import useAuth from "@/hooks/useAuth";
import userService from "@/services/userService";
import { ROLE_LABELS } from "@/constants/roles";

const ROLE_FILTER_OPTIONS = [
  { value: "", label: "All roles" },
  ...MANAGEABLE_ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] })),
];
const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "true", label: "Active" },
  { value: "false", label: "Deactivated" },
];

const UsersListPage = () => {
  const { user: currentUser, hasPermission } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const canManage = hasPermission("user:manage");

  const fetchUsers = useCallback((params) => userService.list(params), []);
  const { rows, meta, loading, params, setParams, refetch } = usePaginatedQuery(
    fetchUsers,
    {},
  );

  const [searchInput, setSearchInput] = useState("");
  const searchDebounce = useRef(null);
  const handleSearchChange = (value) => {
    setSearchInput(value);
    clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(
      () => setParams({ search: value || undefined }),
      400,
    );
  };

  const [formState, setFormState] = useState({
    open: false,
    mode: "invite",
    target: null,
  });
  const [confirmState, setConfirmState] = useState({
    open: false,
    target: null,
    action: null,
  });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [menuState, setMenuState] = useState({ anchorEl: null, row: null });

  const openInvite = () =>
    setFormState({ open: true, mode: "invite", target: null });
  const openEdit = (row) => {
    const isSelf = row._id === currentUser._id;
    setFormState({
      open: true,
      mode: isSelf ? "edit-self" : "edit-admin",
      target: row,
    });
    setMenuState({ anchorEl: null, row: null });
  };
  const closeForm = () => setFormState((prev) => ({ ...prev, open: false }));

  const handleFormSubmit = async (values) => {
    try {
      if (formState.mode === "invite") {
        await userService.create(values);
        enqueueSnackbar("Invitation sent successfully", { variant: "success" });
      } else {
        await userService.update(formState.target._id, values);
        enqueueSnackbar("User updated successfully", { variant: "success" });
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
        await userService.deactivate(confirmState.target._id);
        enqueueSnackbar("User deactivated", { variant: "success" });
      } else {
        await userService.reactivate(confirmState.target._id);
        enqueueSnackbar("User reactivated", { variant: "success" });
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

  const columns = useMemo(
    () => [
      {
        field: "name",
        headerName: "Name",
        flex: 1.4,
        minWidth: 200,
        renderCell: (params) => (
          <Stack
            direction="row"
            spacing={1.5}
            alignItems="center"
            sx={{ height: "100%" }}
          >
            <Avatar
              sx={{
                width: 32,
                height: 32,
                bgcolor: "primary.main",
                fontSize: 14,
              }}
            >
              {params.row.name?.charAt(0)?.toUpperCase()}
            </Avatar>
            <Stack sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={600} noWrap>
                {params.row.name}
                {params.row._id === currentUser._id && (
                  <Typography
                    component="span"
                    variant="caption"
                    color="text.secondary"
                  >
                    {" "}
                    (you)
                  </Typography>
                )}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {params.row.email}
              </Typography>
            </Stack>
          </Stack>
        ),
      },
      {
        field: "role",
        headerName: "Role",
        width: 150,
        renderCell: (params) => (
          <Chip
            label={ROLE_LABELS[params.value] || params.value}
            size="small"
            variant="outlined"
          />
        ),
      },
      {
        field: "isActive",
        headerName: "Status",
        width: 130,
        renderCell: (params) => (
          <Chip
            label={params.value ? "Active" : "Deactivated"}
            size="small"
            color={params.value ? "success" : "default"}
            variant={params.value ? "filled" : "outlined"}
          />
        ),
      },
      {
        field: "lastLoginAt",
        headerName: "Last login",
        width: 160,
        valueGetter: (value) =>
          value ? new Date(value).toLocaleString() : "Never",
      },
      {
        field: "actions",
        headerName: "",
        width: 60,
        sortable: false,
        renderCell: (params) => {
          const isSelf = params.row._id === currentUser._id;
          const isAdminRole = !MANAGEABLE_ROLES.includes(params.row.role);
          if (!isSelf && (isAdminRole || !canManage)) return null;

          return (
            <IconButton
              size="small"
              onClick={(e) =>
                setMenuState({ anchorEl: e.currentTarget, row: params.row })
              }
            >
              <MoreVertRoundedIcon fontSize="small" />
            </IconButton>
          );
        },
      },
    ],
    [currentUser._id, canManage],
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
            Users
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your company&apos;s team members and their access.
          </Typography>
        </Box>
        {canManage && (
          <Button
            variant="contained"
            startIcon={<PersonAddRoundedIcon />}
            onClick={openInvite}
          >
            Invite user
          </Button>
        )}
      </Stack>

      {canManage && !currentUser.company && (
        <Alert severity="info">
          Your account doesn&apos;t have a company set up yet. Company setup is
          coming in an upcoming module - you&apos;ll need to complete it before
          you can invite teammates.
        </Alert>
      )}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <TextField
          size="small"
          placeholder="Search by name or email..."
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
          label="Role"
          value={params.role || ""}
          onChange={(e) => setParams({ role: e.target.value || undefined })}
          sx={{ minWidth: 160 }}
        >
          {ROLE_FILTER_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Status"
          value={params.isActive ?? ""}
          onChange={(e) => setParams({ isActive: e.target.value || undefined })}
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

      <Menu
        anchorEl={menuState.anchorEl}
        open={Boolean(menuState.anchorEl)}
        onClose={() => setMenuState({ anchorEl: null, row: null })}
      >
        <MenuItemAction onClick={() => openEdit(menuState.row)}>
          <ListItemIcon>
            <EditRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Edit" />
        </MenuItemAction>
        {menuState.row?._id !== currentUser._id && canManage && (
          <MenuItemAction
            onClick={() =>
              openConfirm(
                menuState.row,
                menuState.row.isActive ? "deactivate" : "reactivate",
              )
            }
          >
            <ListItemIcon>
              {menuState.row?.isActive ? (
                <BlockRoundedIcon fontSize="small" color="error" />
              ) : (
                <CheckCircleRoundedIcon fontSize="small" color="success" />
              )}
            </ListItemIcon>
            <ListItemText
              primary={menuState.row?.isActive ? "Deactivate" : "Reactivate"}
            />
          </MenuItemAction>
        )}
      </Menu>

      <UserFormDialog
        open={formState.open}
        mode={formState.mode}
        initialValues={formState.target || {}}
        onClose={closeForm}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.action === "deactivate"
            ? "Deactivate user?"
            : "Reactivate user?"
        }
        description={
          confirmState.action === "deactivate"
            ? `${confirmState.target?.name} will lose access immediately and all of their active sessions will be revoked.`
            : `${confirmState.target?.name} will regain access to the platform.`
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

export default UsersListPage;
