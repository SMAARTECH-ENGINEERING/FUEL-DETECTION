import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Stack, Typography, Chip } from '@mui/material';
import AuditActionChip from './AuditActionChip';

// `value` is sometimes plain text and sometimes a Chip or another
// Typography (Method, Status code) - rendered in a <div> rather than
// Typography's default <p> for the value line, since a block-level Chip or
// nested <p> inside a <p> is invalid HTML (and React warns about it).
const Stat = ({ label, value }) => (
  <Box>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography variant="body2" fontWeight={600} component="div">
      {value ?? '—'}
    </Typography>
  </Box>
);

const JsonBlock = ({ title, value }) => {
  if (!value || Object.keys(value).length === 0) return null;
  return (
    <Box>
      <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 0.5 }}>
        {title}
      </Typography>
      <Box
        component="pre"
        sx={{
          m: 0,
          p: 1.5,
          borderRadius: 1,
          bgcolor: 'action.hover',
          fontSize: 12,
          overflowX: 'auto',
          fontFamily: 'monospace',
        }}
      >
        {JSON.stringify(value, null, 2)}
      </Box>
    </Box>
  );
};

const AuditLogDetailDialog = ({ open, onClose, entry }) => {
  if (!entry) return null;

  const statusColor = entry.statusCode >= 400 ? 'error.main' : 'success.main';

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack direction="row" spacing={1} alignItems="center">
          <AuditActionChip action={entry.action} />
          <Typography variant="h6" fontWeight={700}>
            {entry.resource}
          </Typography>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
            <Stat label="User" value={entry.user?.name || 'System / unauthenticated'} />
            <Stat label="When" value={new Date(entry.createdAt).toLocaleString()} />
            <Stat label="Resource ID" value={entry.resourceId} />
          </Stack>

          <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
            <Stat label="Method" value={<Chip size="small" label={entry.method} variant="outlined" />} />
            <Stat
              label="Status code"
              value={
                <Typography variant="body2" fontWeight={700} sx={{ color: statusColor }}>
                  {entry.statusCode}
                </Typography>
              }
            />
            <Stat label="IP address" value={entry.ipAddress} />
          </Stack>

          <Stat label="Path" value={entry.path} />
          <Stat label="User agent" value={entry.userAgent} />

          <JsonBlock title="Request body" value={entry.requestBody} />
          <JsonBlock title="Metadata" value={entry.metadata} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default AuditLogDetailDialog;
