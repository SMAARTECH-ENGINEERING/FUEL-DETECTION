import { Box, CircularProgress, Typography } from '@mui/material';

const LoadingSpinner = ({ size = 40, label, fullScreen = false }) => (
  <Box
    sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 1.5,
      ...(fullScreen
        ? { minHeight: '100vh' }
        : { minHeight: 160, width: '100%' }),
    }}
  >
    <CircularProgress size={size} />
    {label && (
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
    )}
  </Box>
);

export default LoadingSpinner;
