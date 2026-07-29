import { useMemo } from 'react';
import { Box, Button, Chip, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import DataTable from '@/components/common/DataTable';
import AlertSeverityChip from '@/components/alerts/AlertSeverityChip';
import usePaginatedQuery from '@/hooks/usePaginatedQuery';
import notificationService from '@/services/notificationService';
import { notifyNotificationsChanged } from '@/utils/notificationSync';
import {
  NOTIFICATION_CHANNEL_VALUES,
  NOTIFICATION_CHANNEL_LABELS,
  NOTIFICATION_STATUS_VALUES,
  NOTIFICATION_STATUS_LABELS,
  NOTIFICATION_STATUS_COLORS,
  NOTIFICATION_CHANNELS,
} from '@/constants/notification';

/**
 * The full history behind the header bell's live preview (Module 5) -
 * every alert notification ever sent to this user, across both channels
 * the backend actually fans out to (in-app + email), filterable by
 * channel/delivery status/read state.
 */
const NotificationsPage = () => {
  const { enqueueSnackbar } = useSnackbar();
  const { rows, meta, loading, params, setParams, refetch } = usePaginatedQuery(notificationService.list, { limit: 15 });

  const columns = useMemo(
    () => [
      {
        field: 'alert',
        headerName: 'Alert',
        flex: 1.4,
        minWidth: 220,
        renderCell: ({ row }) => (
          <Stack sx={{ height: '100%' }} justifyContent="center">
            <Typography variant="body2" fontWeight={row.readAt ? 400 : 700} noWrap>
              {row.alert?.title || 'Alert notification'}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {row.alert?.message}
            </Typography>
          </Stack>
        ),
      },
      {
        field: 'severity',
        headerName: 'Severity',
        width: 110,
        renderCell: ({ row }) => (row.alert?.severity ? <AlertSeverityChip severity={row.alert.severity} /> : '—'),
      },
      {
        field: 'channel',
        headerName: 'Channel',
        width: 100,
        valueFormatter: (value) => NOTIFICATION_CHANNEL_LABELS[value] || value,
      },
      {
        field: 'status',
        headerName: 'Delivery',
        width: 110,
        renderCell: ({ value }) => (
          <Chip size="small" label={NOTIFICATION_STATUS_LABELS[value] || value} color={NOTIFICATION_STATUS_COLORS[value] || 'default'} variant="outlined" />
        ),
      },
      {
        field: 'readAt',
        headerName: 'Read',
        width: 90,
        renderCell: ({ value }) => (value ? <Chip size="small" label="Read" variant="outlined" /> : <Chip size="small" label="Unread" color="info" />),
      },
      {
        field: 'createdAt',
        headerName: 'Received',
        flex: 1,
        minWidth: 170,
        valueFormatter: (value) => new Date(value).toLocaleString(),
      },
    ],
    []
  );

  const handleRowClick = async (gridRow) => {
    const notification = gridRow.row;
    if (notification.channel === NOTIFICATION_CHANNELS.IN_APP && !notification.readAt) {
      try {
        await notificationService.markAsRead(notification._id);
        notifyNotificationsChanged();
        refetch();
      } catch (err) {
        enqueueSnackbar(err.message || 'Could not mark notification as read', { variant: 'error' });
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      notifyNotificationsChanged();
      enqueueSnackbar('All notifications marked as read', { variant: 'success' });
      refetch();
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not mark all as read', { variant: 'error' });
    }
  };

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" useFlexGap>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Notifications
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Every alert notification sent to you, across in-app and email.
          </Typography>
        </Box>
        <Button variant="outlined" onClick={handleMarkAllRead}>
          Mark all as read
        </Button>
      </Stack>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        page={params.page}
        limit={params.limit}
        total={meta.total}
        onPageChange={(page) => setParams({ page })}
        onLimitChange={(limit) => setParams({ limit })}
        onRowClick={handleRowClick}
        toolbar={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              select
              label="Channel"
              size="small"
              value={params.channel || ''}
              onChange={(e) => setParams({ channel: e.target.value || undefined })}
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="">All channels</MenuItem>
              {NOTIFICATION_CHANNEL_VALUES.map((channel) => (
                <MenuItem key={channel} value={channel}>
                  {NOTIFICATION_CHANNEL_LABELS[channel]}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Delivery status"
              size="small"
              value={params.status || ''}
              onChange={(e) => setParams({ status: e.target.value || undefined })}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="">All statuses</MenuItem>
              {NOTIFICATION_STATUS_VALUES.map((status) => (
                <MenuItem key={status} value={status}>
                  {NOTIFICATION_STATUS_LABELS[status]}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Read state"
              size="small"
              value={params.read === undefined ? '' : String(params.read)}
              onChange={(e) => setParams({ read: e.target.value === '' ? undefined : e.target.value === 'true' })}
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="true">Read</MenuItem>
              <MenuItem value="false">Unread</MenuItem>
            </TextField>
          </Stack>
        }
      />
    </Stack>
  );
};

export default NotificationsPage;
