import { Box, Stack, Typography, Paper } from '@mui/material';
import ConstructionRoundedIcon from '@mui/icons-material/ConstructionRounded';

/**
 * Placeholder for nav destinations that don't have a real page yet. Each
 * later module replaces the corresponding <Route> in AppRouter.jsx with its
 * real page component - this one just keeps every link in the sidebar live
 * and honest about what's built so far.
 */
const ComingSoonPage = ({ title, icon: Icon = ConstructionRoundedIcon }) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
    }}
  >
    <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', maxWidth: 420 }}>
      <Stack spacing={2} alignItems="center">
        <Box
          sx={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
          }}
        >
          <Icon fontSize="large" />
        </Box>
        <Typography variant="h6" fontWeight={700}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          This section is under construction and will be available in an upcoming module.
        </Typography>
      </Stack>
    </Paper>
  </Box>
);

export default ComingSoonPage;
