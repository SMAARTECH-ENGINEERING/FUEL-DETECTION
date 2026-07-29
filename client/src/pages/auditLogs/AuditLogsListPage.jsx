import { useCallback, useEffect, useMemo, useState } from 'react';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { Box, MenuItem, Stack, TextField, Typography } from '@mui/material';
import DataTable from '@/components/common/DataTable';
import AuditActionChip from '@/components/auditLogs/AuditActionChip';
import AuditLogDetailDialog from '@/components/auditLogs/AuditLogDetailDialog';
import usePaginatedQuery from '@/hooks/usePaginatedQuery';
import auditLogService from '@/services/auditLogService';
import userService from '@/services/userService';
import { AUDIT_ACTION_VALUES, AUDIT_ACTION_LABELS } from '@/constants/auditLog';

const AuditLogsListPage = () => {
  const [users, setUsers] = useState([]);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);

  useEffect(() => {
    userService.list({ limit: 100 }).then((res) => setUsers(res.data));
  }, []);

  const fetchLogs = useCallback((params) => auditLogService.list(params), []);
  const { rows, meta, loading, params, setParams } = usePaginatedQuery(fetchLogs, {});

  const columns = useMemo(
    () => [
      {
        field: 'user',
        headerName: 'User',
        flex: 1,
        minWidth: 150,
        valueGetter: (value) => value?.name || 'System',
      },
      {
        field: 'action',
        headerName: 'Action',
        width: 130,
        renderCell: ({ value }) => <AuditActionChip action={value} />,
      },
      { field: 'resource', headerName: 'Resource', width: 130 },
      { field: 'method', headerName: 'Method', width: 90 },
      {
        field: 'statusCode',
        headerName: 'Status',
        width: 90,
        renderCell: ({ value }) => (
          <Typography variant="body2" fontWeight={600} color={value >= 400 ? 'error.main' : 'success.main'}>
            {value}
          </Typography>
        ),
      },
      { field: 'path', headerName: 'Path', flex: 1.4, minWidth: 220 },
      {
        field: 'createdAt',
        headerName: 'When',
        flex: 1,
        minWidth: 170,
        valueFormatter: (value) => new Date(value).toLocaleString(),
      },
    ],
    []
  );

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Audit Logs
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Every create/update/delete action and auth event across your company, captured automatically.
        </Typography>
      </Box>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        page={params.page}
        limit={params.limit}
        total={meta.total}
        onPageChange={(page) => setParams({ page })}
        onLimitChange={(limit) => setParams({ limit })}
        onRowClick={(gridRow) => setSelectedEntry(gridRow.row)}
        toolbar={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} flexWrap="wrap" useFlexGap>
            <TextField
              select
              label="User"
              size="small"
              value={params.user || ''}
              onChange={(e) => setParams({ user: e.target.value || undefined })}
              sx={{ minWidth: 170 }}
            >
              <MenuItem value="">All users</MenuItem>
              {users.map((u) => (
                <MenuItem key={u._id} value={u._id}>
                  {u.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Action"
              size="small"
              value={params.action || ''}
              onChange={(e) => setParams({ action: e.target.value || undefined })}
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="">All actions</MenuItem>
              {AUDIT_ACTION_VALUES.map((action) => (
                <MenuItem key={action} value={action}>
                  {AUDIT_ACTION_LABELS[action]}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Resource"
              size="small"
              placeholder="e.g. vehicles"
              value={params.resource || ''}
              onChange={(e) => setParams({ resource: e.target.value || undefined })}
              sx={{ minWidth: 150 }}
            />

            <DatePicker
              label="From"
              value={fromDate}
              onChange={(date) => {
                setFromDate(date);
                setParams({ 'createdAt[gte]': date ? date.toISOString() : undefined });
              }}
              slotProps={{ textField: { size: 'small' } }}
            />
            <DatePicker
              label="To"
              value={toDate}
              onChange={(date) => {
                setToDate(date);
                setParams({ 'createdAt[lte]': date ? date.toISOString() : undefined });
              }}
              slotProps={{ textField: { size: 'small' } }}
            />
          </Stack>
        }
      />

      <AuditLogDetailDialog open={!!selectedEntry} onClose={() => setSelectedEntry(null)} entry={selectedEntry} />
    </Stack>
  );
};

export default AuditLogsListPage;
