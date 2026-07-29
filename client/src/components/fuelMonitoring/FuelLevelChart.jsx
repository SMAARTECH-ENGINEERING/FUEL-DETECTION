import { useMemo } from 'react';
import { Box, Stack, Typography, useTheme } from '@mui/material';
import {
  ComposedChart,
  Line,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { format } from 'date-fns';

const EVENT_LABELS = { refuel: 'Refuel', drop: 'Drop' };

/**
 * Fuel-level line (2px, single series - no legend box needed since the
 * title/axis already say what's plotted) with refuel/drop events overlaid as
 * status-colored dots (>=8px, surface ring) rather than a second line, since
 * events are discrete moments, not a continuous series.
 */
const FuelLevelChart = ({ history, events }) => {
  const theme = useTheme();

  const lineData = useMemo(
    () => history.map((point) => ({ t: new Date(point.timestamp).getTime(), level: point.fuelLevelPercent })),
    [history]
  );

  const eventPoints = useMemo(
    () =>
      events.map((evt) => ({
        t: new Date(evt.currentTimestamp).getTime(),
        level: evt.currentLevel,
        type: evt.type,
        changePercent: evt.changePercent,
      })),
    [events]
  );

  const eventColor = (type) => (type === 'refuel' ? theme.palette.success.main : theme.palette.error.main);

  const renderEventDot = (props) => {
    const { cx, cy, payload } = props;
    if (cx == null || cy == null) return null;
    return (
      <g key={`evt-${payload.t}`}>
        <circle cx={cx} cy={cy} r={6} fill={theme.palette.background.paper} />
        <circle cx={cx} cy={cy} r={4} fill={eventColor(payload.type)} />
      </g>
    );
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const point = payload[0].payload;
    return (
      <Box
        sx={{
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1,
          p: 1.25,
          boxShadow: 2,
        }}
      >
        <Typography variant="caption" color="text.secondary" display="block">
          {format(new Date(label), 'MMM d, HH:mm')}
        </Typography>
        <Typography variant="body2" fontWeight={600}>
          {point.level != null ? `${point.level.toFixed(1)}%` : '—'}
        </Typography>
        {point.type && (
          <Typography variant="caption" sx={{ color: eventColor(point.type), fontWeight: 600 }}>
            {EVENT_LABELS[point.type]} ({point.changePercent > 0 ? '+' : ''}
            {point.changePercent.toFixed(1)}%)
          </Typography>
        )}
      </Box>
    );
  };

  if (lineData.length === 0) {
    return (
      <Box sx={{ height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          No fuel history in this range yet.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={lineData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid stroke={theme.palette.divider} vertical={false} strokeDasharray="0" />
          <XAxis
            dataKey="t"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(t) => format(new Date(t), 'MMM d')}
            stroke={theme.palette.text.secondary}
            tick={{ fontSize: 12 }}
            axisLine={{ stroke: theme.palette.divider }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tickFormatter={(v) => `${v}%`}
            stroke={theme.palette.text.secondary}
            tick={{ fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip content={<CustomTooltip />} />
          <Line
            type="monotone"
            dataKey="level"
            stroke={theme.palette.primary.main}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
          <Scatter data={eventPoints} dataKey="level" shape={renderEventDot} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>

      <Stack direction="row" spacing={2.5} sx={{ mt: 0.5, pl: 1 }}>
        <Stack direction="row" alignItems="center" spacing={0.75}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'success.main' }} />
          <Typography variant="caption" color="text.secondary">
            Refuel
          </Typography>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={0.75}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'error.main' }} />
          <Typography variant="caption" color="text.secondary">
            Drop
          </Typography>
        </Stack>
      </Stack>
    </Box>
  );
};

export default FuelLevelChart;
