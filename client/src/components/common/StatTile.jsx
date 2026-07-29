import { Box, Typography } from '@mui/material';

/**
 * Sentence-case label, semibold auto-compact value, no trailing colon -
 * the stat-tile contract from the project's data-viz procedure. Shared by
 * Reports and the Dashboard, since both compose the same kind of KPI grid.
 */
const StatTile = ({ label, value, color }) => (
  <Box sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', minWidth: 140 }}>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography variant="h6" fontWeight={700} sx={{ color: color || 'text.primary' }}>
      {value}
    </Typography>
  </Box>
);

export default StatTile;
