import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import MapView, { Circle, Polygon } from 'react-native-maps';
import { ActivityIndicator, Button, Dialog, Divider, HelperText, List, Portal, Text } from 'react-native-paper';

import * as geofenceApi from '../../api/geofenceApi';
import * as vehicleApi from '../../api/vehicleApi';
import useCompanyScope from '../../hooks/useCompanyScope';
import useUnits from '../../hooks/useUnits';
import StatusBadge from '../../components/StatusBadge';
import { GEOFENCE_ROUTES } from '../../navigation/routeNames';

const STATUS_TONE = { active: 'success', inactive: 'neutral' };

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

export default function GeofenceDetailScreen({ route, navigation }) {
  const { params: companyParams } = useCompanyScope();
  const { formatDistance } = useUnits();
  const [geofence, setGeofence] = useState(route.params.geofence);

  const [vehicleNames, setVehicleNames] = useState({}); // id -> registrationNumber
  const [vehiclesStatus, setVehiclesStatus] = useState('idle');

  const [events, setEvents] = useState({ status: 'loading', items: [], error: null });

  const [statusDialogVisible, setStatusDialogVisible] = useState(false);
  const [statusActionStatus, setStatusActionStatus] = useState('idle'); // idle | loading | error
  const [statusActionError, setStatusActionError] = useState(null);

  const isInactive = geofence.status === 'inactive';

  useEffect(() => {
    if (geofence.appliesTo !== 'specific_vehicles' || !geofence.vehicles?.length) return;
    setVehiclesStatus('loading');
    vehicleApi
      .listVehicles({ limit: 100, ...companyParams })
      .then(({ data }) => {
        const map = {};
        data.forEach((v) => {
          map[v._id] = v.registrationNumber;
        });
        setVehicleNames(map);
        setVehiclesStatus('idle');
      })
      .catch(() => setVehiclesStatus('error'));
  }, [geofence.appliesTo, geofence.vehicles, companyParams]);

  useEffect(() => {
    geofenceApi
      .listGeofenceEvents(geofence._id, { limit: 15, sort: '-timestamp' })
      .then((envelope) => setEvents({ status: 'succeeded', items: envelope.data, error: null }))
      .catch((err) => setEvents({ status: 'error', items: [], error: err.message }));
  }, [geofence._id]);

  const toggleStatus = async () => {
    setStatusActionStatus('loading');
    setStatusActionError(null);
    try {
      const updated = isInactive
        ? await geofenceApi.reactivateGeofence(geofence._id)
        : await geofenceApi.deactivateGeofence(geofence._id);
      setGeofence((prev) => ({ ...prev, status: updated.status }));
      setStatusDialogVisible(false);
      setStatusActionStatus('idle');
    } catch (err) {
      setStatusActionStatus('error');
      setStatusActionError(err.message);
    }
  };

  const region =
    geofence.type === 'circle' && geofence.center
      ? { latitude: geofence.center.lat, longitude: geofence.center.lng, latitudeDelta: 0.1, longitudeDelta: 0.1 }
      : geofence.type === 'polygon' && geofence.polygon?.length
      ? { latitude: geofence.polygon[0].lat, longitude: geofence.polygon[0].lng, latitudeDelta: 0.1, longitudeDelta: 0.1 }
      : undefined;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text variant="titleLarge">{geofence.name}</Text>
        <View style={styles.badgeRow}>
          <StatusBadge label={geofence.type} tone="info" />
          <StatusBadge label={geofence.status} tone={STATUS_TONE[geofence.status]} />
        </View>
      </View>

      {region ? (
        <MapView style={styles.map} initialRegion={region} scrollEnabled={false} zoomEnabled={false} pitchEnabled={false} rotateEnabled={false}>
          {geofence.type === 'circle' && geofence.center && geofence.radiusKm ? (
            <Circle
              center={{ latitude: geofence.center.lat, longitude: geofence.center.lng }}
              radius={geofence.radiusKm * 1000}
              strokeColor="#1565C0"
              fillColor="#1565C022"
            />
          ) : geofence.type === 'polygon' && geofence.polygon?.length >= 3 ? (
            <Polygon
              coordinates={geofence.polygon.map((p) => ({ latitude: p.lat, longitude: p.lng }))}
              strokeColor="#1565C0"
              fillColor="#1565C022"
            />
          ) : null}
        </MapView>
      ) : null}

      <Divider style={styles.divider} />

      <DetailRow label="Alerts On" value={geofence.alertOn} />
      {geofence.type === 'circle' ? <DetailRow label="Radius" value={geofence.radiusKm != null ? formatDistance(geofence.radiusKm) : null} /> : null}
      <DetailRow
        label="Applies To"
        value={
          geofence.appliesTo === 'all_vehicles'
            ? 'All vehicles'
            : vehiclesStatus === 'loading'
            ? 'Loading…'
            : (geofence.vehicles || []).map((id) => vehicleNames[id] || id).join(', ') || 'None'
        }
      />

      <View style={styles.actions}>
        <Button mode="contained" icon="pencil-outline" onPress={() => navigation.navigate(GEOFENCE_ROUTES.EDIT, { geofence })}>
          Edit Geofence
        </Button>
        <Button
          mode="outlined"
          icon={isInactive ? 'map-marker-check-outline' : 'map-marker-off-outline'}
          textColor={isInactive ? undefined : '#D32F2F'}
          onPress={() => setStatusDialogVisible(true)}
        >
          {isInactive ? 'Reactivate Geofence' : 'Deactivate Geofence'}
        </Button>
      </View>

      <Divider style={styles.divider} />

      <Text variant="titleMedium" style={styles.sectionTitle}>
        Recent Crossings
      </Text>
      {events.status === 'loading' ? (
        <ActivityIndicator style={styles.inlineLoader} />
      ) : events.status === 'error' ? (
        <Text style={styles.errorText}>{events.error}</Text>
      ) : events.items.length === 0 ? (
        <Text style={styles.emptyText}>No crossings recorded yet.</Text>
      ) : (
        events.items.map((event) => (
          <List.Item
            key={event._id}
            title={`${event.vehicle?.registrationNumber || 'Unknown vehicle'} — ${event.eventType}`}
            description={new Date(event.timestamp).toLocaleString()}
            left={(props) => <List.Icon {...props} icon={event.eventType === 'enter' ? 'location-enter' : 'location-exit'} />}
          />
        ))
      )}

      <Portal>
        <Dialog visible={statusDialogVisible} onDismiss={() => setStatusDialogVisible(false)}>
          <Dialog.Title>{isInactive ? 'Reactivate geofence?' : 'Deactivate geofence?'}</Dialog.Title>
          <Dialog.Content>
            <Text>
              {isInactive
                ? `${geofence.name} will resume detecting crossings.`
                : `${geofence.name} will stop detecting crossings until reactivated.`}
            </Text>
            <HelperText type="error" visible={statusActionStatus === 'error'}>
              {statusActionError}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setStatusDialogVisible(false)}>Cancel</Button>
            <Button onPress={toggleStatus} loading={statusActionStatus === 'loading'}>
              Confirm
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  map: {
    height: 180,
    borderRadius: 8,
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
  actions: {
    marginTop: 12,
    gap: 12,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  inlineLoader: {
    marginVertical: 16,
  },
  emptyText: {
    opacity: 0.6,
  },
  errorText: {
    color: '#D32F2F',
  },
});
