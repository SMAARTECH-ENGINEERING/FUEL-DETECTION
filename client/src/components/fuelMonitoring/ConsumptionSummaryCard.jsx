import { Box, Divider, Stack, Typography } from '@mui/material';

const Stat = ({ label, value }) => (
  <Box>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography variant="h6" fontWeight={700}>
      {value}
    </Typography>
  </Box>
);

/**
 * `distanceKm`/`litersPer100Km` come back null from the backend when the
 * vehicle has no odometer data for the range - shown as "—" rather than 0,
 * since 0 would misreport an actual zero-distance trip.
 */
const ConsumptionSummaryCard = ({ consumption }) => {
  if (!consumption) {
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
        <Typography variant="body2" color="text.secondary">
          No consumption data for this range yet.
        </Typography>
      </Box>
    );
  }

  const {
    totalRefueledPercent,
    consumedPercent,
    consumedLiters,
    distanceKm,
    litersPer100Km,
  } = consumption;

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
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
        Consumption summary
      </Typography>

      <Stack spacing={2}>
        <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
          <Stat label="Consumed" value={`${consumedPercent.toFixed(1)}%`} />
          <Stat label="Consumed (L)" value={`${consumedLiters.toFixed(1)} L`} />
          <Stat label="Refueled" value={`${totalRefueledPercent.toFixed(1)}%`} />
        </Stack>

        <Divider />

        <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
          <Stat label="Distance" value={distanceKm != null ? `${distanceKm.toFixed(1)} km` : '—'} />
          <Stat label="Efficiency" value={litersPer100Km != null ? `${litersPer100Km.toFixed(1)} L/100km` : '—'} />
        </Stack>
      </Stack>
    </Box>
  );
};

export default ConsumptionSummaryCard;
