import { Box, Typography, useTheme } from '@mui/material';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

/**
 * One metric per small chart rather than four series on one axis - trips,
 * distance, fuel, and alerts have wildly different scales, and a
 * dual-axis chart is the one thing the project's data-viz rules never
 * allow. Small multiples instead: same visual language, one series each,
 * so no legend box is needed on any of them.
 */
const MiniTrendChart = ({ title, data, dataKey, color, valueFormatter = (v) => v }) => {
  const theme = useTheme();

  return (
    <Box sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
      <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <ResponsiveContainer width="100%" height={140}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={theme.palette.divider} vertical={false} strokeDasharray="0" />
          <XAxis
            dataKey="date"
            tickFormatter={(d) => format(new Date(d), 'MMM d')}
            stroke={theme.palette.text.secondary}
            tick={{ fontSize: 11 }}
            axisLine={{ stroke: theme.palette.divider }}
            tickLine={false}
            minTickGap={30}
          />
          <YAxis stroke={theme.palette.text.secondary} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={36} allowDecimals={false} />
          <Tooltip
            formatter={(value) => valueFormatter(value)}
            labelFormatter={(d) => format(new Date(d), 'MMM d, yyyy')}
            contentStyle={{ backgroundColor: theme.palette.background.paper, border: `1px solid ${theme.palette.divider}`, borderRadius: 8 }}
          />
          <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};

export default MiniTrendChart;
