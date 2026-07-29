import { useNavigate } from 'react-router-dom';
import { Box, Stack, Typography, Paper, Button } from '@mui/material';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';

/**
 * Catches every unmatched route (AppRouter.jsx's `path="*"`) - previously a
 * silent `<Navigate to="/" replace />` with no explanation at all. Works
 * standalone (no DashboardLayout) since a bad URL can be hit while
 * unauthenticated too, so it can't assume the sidebar/header exist.
 */
const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        bgcolor: 'background.default',
        p: 3,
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
              bgcolor: 'action.hover',
              color: 'text.secondary',
            }}
          >
            <SearchOffRoundedIcon fontSize="large" />
          </Box>
          <Typography variant="overline" color="text.secondary" fontWeight={700}>
            404
          </Typography>
          <Typography variant="h6" fontWeight={700}>
            Page not found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            The page you&apos;re looking for doesn&apos;t exist or may have been moved.
          </Typography>
          <Button variant="contained" startIcon={<HomeRoundedIcon />} onClick={() => navigate('/')}>
            Go to dashboard
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
};

export default NotFoundPage;
