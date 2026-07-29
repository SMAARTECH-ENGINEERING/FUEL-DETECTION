import { Table, TableBody, TableRow, TableCell, TableContainer, Paper } from '@mui/material';

/**
 * Replaces the row-of-cards summary layout with a plain metric/value table -
 * each report view passes its own {label, value, color} entries.
 */
const SummaryStatsTable = ({ stats }) => (
  <TableContainer component={Paper} variant="outlined">
    <Table size="small">
      <TableBody>
        {stats.map(({ label, value, color }) => (
          <TableRow key={label} sx={{ '&:last-child td': { borderBottom: 0 } }}>
            <TableCell sx={{ color: 'text.secondary' }}>{label}</TableCell>
            <TableCell align="right" sx={{ fontWeight: 700, color: color || 'text.primary' }}>
              {value}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>
);

export default SummaryStatsTable;
