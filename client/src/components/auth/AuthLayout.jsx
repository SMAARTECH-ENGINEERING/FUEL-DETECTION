import { Box, Paper, Stack, Typography } from '@mui/material';
import logo from '@/assets/logo.jpeg';
import { APP_NAME } from '@/constants/config';

/**
 * Shared shell for every auth screen: branding panel on desktop/tablet,
 * single centered card on mobile.
 */
const AuthLayout = ({ title, subtitle, children }) => (
  <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: 'background.default' }}>
    <Box
      className="hidden md:flex"
      sx={{
        width: { md: '38%' },
        bgcolor: 'primary.dark',
        color: 'common.white',
        p: 6,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box component="img" src={logo} alt={APP_NAME} sx={{ height: 40, width: 40, objectFit: 'contain', borderRadius: 1, bgcolor: 'common.white' }} />
        <Typography variant="h6" fontWeight={700}>
          {APP_NAME}
        </Typography>
      </Stack>

      <Stack spacing={2}>
        <Typography variant="h4" fontWeight={700}>
          Stop fuel theft before it drains your margins.
        </Typography>
        <Typography variant="body1" sx={{ opacity: 0.85 }}>
          Real-time fleet tracking, fuel-level monitoring, and instant theft alerts across your
          entire fleet.
        </Typography>
      </Stack>

      <Typography variant="caption" sx={{ opacity: 0.6 }}>
        © {new Date().getFullYear()} {APP_NAME}
      </Typography>
    </Box>

    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: { xs: 2, sm: 4 } }}>
      <Paper
        variant="outlined"
        sx={{ width: '100%', maxWidth: 440, p: { xs: 3, sm: 4 } }}
      >
        <Stack spacing={3}>
          <Stack spacing={0.5}>
            <Typography variant="h5" fontWeight={700}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Stack>
          {children}
        </Stack>
      </Paper>
    </Box>
  </Box>
);

export default AuthLayout;
