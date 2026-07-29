import { Box, Typography, useTheme, alpha } from '@mui/material';

/**
 * Square, colorful KPI tile for the dashboard specifically - distinct from
 * the plain `StatTile` shared with Reports (that one stays neutral since a
 * report can show 10+ stats at once; the dashboard only ever shows a
 * handful of headline numbers, so each can afford its own identity color).
 */
const DashboardStatCard = ({ label, value, icon: Icon, color = 'primary' }) => {
  const theme = useTheme();
  const mainColor = theme.palette[color]?.main || theme.palette.primary.main;

  return (
    <Box
      sx={{
        aspectRatio: '1',
        minWidth: 150,
        flex: '1 1 150px',
        borderRadius: 3,
        p: 2,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        bgcolor: alpha(mainColor, theme.palette.mode === 'dark' ? 0.18 : 0.1),
        border: '1px solid',
        borderColor: alpha(mainColor, theme.palette.mode === 'dark' ? 0.35 : 0.2),
      }}
    >
      {Icon && (
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: mainColor,
            color: theme.palette.getContrastText(mainColor),
          }}
        >
          <Icon fontSize="small" />
        </Box>
      )}
      <Box>
        <Typography variant="h5" fontWeight={700} sx={{ color: mainColor, lineHeight: 1.1 }}>
          {value}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          {label}
        </Typography>
      </Box>
    </Box>
  );
};

export default DashboardStatCard;
