import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Divider, Text } from 'react-native-paper';

import * as fuelApi from '../../api/fuelApi';
import StatusBadge from '../../components/StatusBadge';
import RoutePlaybackSheet from '../../components/RoutePlaybackSheet';
import useUnits from '../../hooks/useUnits';

const STATUS_TONE = { in_progress: 'warning', completed: 'success' };

function DetailRow({ label, value }) {
  return (
    <View style={styles.row}>
      <Text variant="bodySmall" style={styles.rowLabel}>
        {label}
      </Text>
      <Text variant="bodyMedium">{value ?? '—'}</Text>
    </View>
  );
}

export default function TripDetailScreen({ route }) {
  const { trip } = route.params;
  const { formatDistance, formatSpeed, formatVolume } = useUnits();
  const [fuelUsed, setFuelUsed] = useState({ status: trip.status === 'completed' ? 'loading' : 'unavailable', data: null });
  const [playbackVisible, setPlaybackVisible] = useState(false);

  useEffect(() => {
    if (trip.status !== 'completed' || !trip.endTime) return;
    fuelApi
      .getConsumption(trip.vehicle._id, {
        'timestamp[gte]': trip.startTime,
        'timestamp[lte]': trip.endTime,
      })
      .then((data) => setFuelUsed({ status: 'succeeded', data }))
      .catch((err) => setFuelUsed({ status: err.statusCode === 404 ? 'empty' : 'error', data: null, error: err.message }));
  }, [trip]);

  const durationLabel =
    trip.durationSeconds != null
      ? `${Math.floor(trip.durationSeconds / 3600)}h ${Math.round((trip.durationSeconds % 3600) / 60)}m`
      : null;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text variant="titleLarge">{trip.vehicle?.registrationNumber || 'Unknown vehicle'}</Text>
        <Text variant="bodySmall" style={styles.subText}>
          {trip.vehicle?.make} {trip.vehicle?.model}
        </Text>
        <View style={styles.badgeRow}>
          <StatusBadge label={trip.status.replace('_', ' ')} tone={STATUS_TONE[trip.status]} />
        </View>
      </View>

      <Divider style={styles.divider} />

      <DetailRow label="Driver" value={trip.driver?.user?.name} />
      <DetailRow label="Started" value={new Date(trip.startTime).toLocaleString()} />
      <DetailRow label="Ended" value={trip.endTime ? new Date(trip.endTime).toLocaleString() : 'Still in progress'} />
      <DetailRow label="Duration" value={durationLabel} />
      <DetailRow label="Distance" value={trip.distanceKm != null ? formatDistance(trip.distanceKm) : null} />
      <DetailRow label="Avg Speed" value={trip.avgSpeed != null ? formatSpeed(trip.avgSpeed) : null} />
      <DetailRow label="Max Speed" value={trip.maxSpeed != null ? formatSpeed(trip.maxSpeed) : null} />
      <DetailRow
        label="Odometer"
        value={
          trip.startOdometer != null && trip.endOdometer != null
            ? `${formatDistance(trip.startOdometer)} → ${formatDistance(trip.endOdometer)}`
            : null
        }
      />

      <View style={styles.row}>
        <Text variant="bodySmall" style={styles.rowLabel}>
          Fuel Used
        </Text>
        {fuelUsed.status === 'loading' ? (
          <ActivityIndicator size="small" style={styles.fuelLoader} />
        ) : (
          <Text variant="bodyMedium">
            {fuelUsed.status === 'succeeded'
              ? formatVolume(fuelUsed.data.consumedLiters)
              : fuelUsed.status === 'empty'
              ? 'No fuel data for this trip'
              : fuelUsed.status === 'unavailable'
              ? 'Available once the trip completes'
              : 'Failed to load'}
          </Text>
        )}
      </View>

      <Button
        mode="contained-tonal"
        icon="map-marker-path"
        style={styles.routeButton}
        onPress={() => setPlaybackVisible(true)}
      >
        View Route
      </Button>

      <RoutePlaybackSheet
        visible={playbackVisible}
        vehicle={trip.vehicle ? { vehicle: trip.vehicle._id, registrationNumber: trip.vehicle.registrationNumber } : null}
        fixedRange={{ since: new Date(trip.startTime), until: trip.endTime ? new Date(trip.endTime) : new Date() }}
        onDismiss={() => setPlaybackVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
  },
  subText: {
    opacity: 0.6,
  },
  badgeRow: {
    marginTop: 8,
  },
  divider: {
    marginVertical: 20,
  },
  row: {
    marginBottom: 16,
  },
  rowLabel: {
    opacity: 0.6,
    marginBottom: 2,
  },
  fuelLoader: {
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  routeButton: {
    marginTop: 12,
  },
});
