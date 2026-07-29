import { useNavigate } from 'react-router-dom';
import { Box, Stack, Typography, Paper, Button } from '@mui/material';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';

/**
 * Rendered by ProtectedRoute when a role/permission check fails - only ever
 * reached by the per-feature route guards (`<ProtectedRoute permission={...} />`
 * nested inside DashboardLayout in AppRouter.jsx), so the sidebar/header are
 * always still visible around this - it's never a full-screen takeover.
 */
const ForbiddenPage = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
      }}
    >
      <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', maxWidth: 440 }}>
        <Stack spacing={2} alignItems="center">
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'error.main',
              color: 'error.contrastText',
            }}
          >
            <LockRoundedIcon fontSize="large" />
          </Box>
          <Typography variant="overline" color="text.secondary" fontWeight={700}>
            403
          </Typography>
          <Typography variant="h6" fontWeight={700}>
            Access denied
          </Typography>
          <Typography variant="body2" color="text.secondary">
            You don&apos;t have permission to view this page. If you think this is a mistake, contact your
            administrator.
          </Typography>
          <Button variant="contained" startIcon={<HomeRoundedIcon />} onClick={() => navigate('/')}>
            Go to dashboard
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
};

export default ForbiddenPage;
