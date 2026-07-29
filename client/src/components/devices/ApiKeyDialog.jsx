import { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Stack, Typography, Alert, Button, TextField, InputAdornment, IconButton, Tooltip } from '@mui/material';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';

/**
 * The backend only ever stores a hash of this key (server/src/services/
 * device.service.js's generateApiKey) - this dialog is the only place it's
 * ever visible, so closing it without copying means generating a new one.
 */
const ApiKeyDialog = ({ open, apiKey, onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(apiKey || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Device API key</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Alert severity="warning">
            Store this key securely now - for security, it will never be shown again. If you lose it,
            you&apos;ll need to generate a new one (which invalidates this one).
          </Alert>

          <TextField
            value={apiKey || ''}
            fullWidth
            InputProps={{
              readOnly: true,
              sx: { fontFamily: 'monospace', fontSize: 14 },
              endAdornment: (
                <InputAdornment position="end">
                  <Tooltip title={copied ? 'Copied!' : 'Copy to clipboard'}>
                    <IconButton onClick={handleCopy} edge="end">
                      {copied ? <CheckRoundedIcon color="success" fontSize="small" /> : <ContentCopyRoundedIcon fontSize="small" />}
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ),
            }}
          />

          <Typography variant="caption" color="text.secondary">
            Configure this device to send telemetry with header <code>X-Device-Api-Key</code> set to this
            value.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="contained" onClick={onClose}>
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ApiKeyDialog;
