import { Box, Stack, Typography, alpha } from '@mui/material';
import LocalGasStationRoundedIcon from '@mui/icons-material/LocalGasStationRounded';

const severityOf = (percent, theme) => {
  if (percent == null) return theme.palette.text.disabled;
  if (percent >= 50) return theme.palette.success.main;
  if (percent >= 20) return theme.palette.warning.main;
  return theme.palette.error.main;
};

/**
 * Hero figure (the current fuel %) plus a meter bar whose fill color carries
 * severity - the unfilled track is a faint tint of that same color so the
 * state still reads even where the fill is short.
 */
const FuelLevelMeter = ({ current }) => {
  const percent = current?.fuelLevelPercent ?? null;
  const liters = current?.fuelLevelLiters ?? null;

  return (
    <Box
      sx={{
        p: 2.5,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
        <LocalGasStationRoundedIcon fontSize="small" color="action" />
        <Typography variant="body2" color="text.secondary">
          Current fuel level
        </Typography>
      </Stack>

      <Typography
        sx={(theme) => ({
          fontSize: 48,
          fontWeight: 700,
          lineHeight: 1,
          color: severityOf(percent, theme),
          fontVariantNumeric: 'proportional-nums',
        })}
      >
        {percent != null ? `${percent.toFixed(1)}%` : '—'}
      </Typography>

      {liters != null && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {liters.toFixed(1)} L
        </Typography>
      )}

      <Box
        sx={(theme) => ({
          mt: 2,
          height: 10,
          borderRadius: 5,
          bgcolor: alpha(severityOf(percent, theme), 0.15),
          overflow: 'hidden',
        })}
      >
        <Box
          sx={(theme) => ({
            height: '100%',
            width: `${percent ?? 0}%`,
            bgcolor: severityOf(percent, theme),
            borderRadius: 5,
            transition: 'width 300ms ease',
          })}
        />
      </Box>

      {current?.timestamp && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
          Last reported {new Date(current.timestamp).toLocaleString()}
        </Typography>
      )}

      {!current && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
          No fuel reading yet for this vehicle.
        </Typography>
      )}
    </Box>
  );
};

export default FuelLevelMeter;
