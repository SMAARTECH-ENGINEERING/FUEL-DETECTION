import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import MapView, { Circle, Marker, Polygon } from 'react-native-maps';
import { ActivityIndicator, Button, Card, IconButton, Text } from 'react-native-paper';

import * as dashboardApi from '../../api/dashboardApi';
import * as geofenceApi from '../../api/geofenceApi';
import { connectGpsSocket, disconnectGpsSocket } from '../../services/gpsSocket';
import useCompanyScope from '../../hooks/useCompanyScope';
import useUnits from '../../hooks/useUnits';
import CompanyPicker from '../../components/CompanyPicker';
import StatusBadge from '../../components/StatusBadge';
import RoutePlaybackSheet from '../../components/RoutePlaybackSheet';

const ONLINE_THRESHOLD_MS = 15 * 60 * 1000;
const SOCKET_LABEL = { connected: 'Live', connecting: 'Connecting…', error: 'Reconnecting…', disconnected: 'Offline' };
const SOCKET_TONE = { connected: 'success', connecting: 'warning', error: 'danger', disconnected: 'neutral' };

export default function TrackingScreen() {
  const { isSuperAdmin, isReady, companyId, params } = useCompanyScope();
  const { formatSpeed } = useUnits();
  const locationsByVehicle = useSelector((state) => state.tracking.locationsByVehicle);
  const socketStatus = useSelector((state) => state.tracking.socketStatus);

  const [vehicles, setVehicles] = useState([]);
  const [vehiclesStatus, setVehiclesStatus] = useState('idle'); // idle|loading|succeeded|error|forbidden
  const [vehiclesError, setVehiclesError] = useState(null);

  const [geofences, setGeofences] = useState([]);
  const [showGeofences, setShowGeofences] = useState(true);

  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [playbackVehicle, setPlaybackVehicle] = useState(null);

  const loadVehicles = useCallback(async () => {
    if (!isReady) return;
    setVehiclesStatus('loading');
    setVehiclesError(null);
    try {
      const data = await dashboardApi.getVehiclesOverview(params);
      setVehicles(data);
      setVehiclesStatus('succeeded');
    } catch (err) {
      setVehiclesStatus(err.statusCode === 403 ? 'forbidden' : 'error');
      setVehiclesError(err.message);
    }
  }, [isReady, params]);

  const loadGeofences = useCallback(async () => {
    try {
      const { data } = await geofenceApi.listGeofences({ status: 'active', limit: 100 });
      setGeofences(isSuperAdmin ? data.filter((g) => g.company === companyId) : data);
    } catch {
      setGeofences([]);
    }
  }, [isSuperAdmin, companyId]);

  useEffect(() => {
    loadVehicles();
    loadGeofences();
  }, [loadVehicles, loadGeofences]);

  useFocusEffect(
    useCallback(() => {
      if (!isReady) return undefined;
      connectGpsSocket({ companyId });
      return () => disconnectGpsSocket();
    }, [isReady, companyId])
  );

  if (isSuperAdmin && !isReady) {
    return (
      <View style={styles.centered}>
        <CompanyPicker />
        <Text style={styles.emptyText}>Select a company on the Dashboard first to view live tracking.</Text>
      </View>
    );
  }

  if (vehiclesStatus === 'forbidden') {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>You don't have permission to view live tracking.</Text>
      </View>
    );
  }

  if (vehiclesStatus === 'loading' && vehicles.length === 0) {
    return <ActivityIndicator style={styles.loader} />;
  }

  if (vehiclesStatus === 'error') {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{vehiclesError}</Text>
        <Button mode="contained" onPress={loadVehicles}>
          Retry
        </Button>
      </View>
    );
  }

  const markers = vehicles
    .map((v) => {
      const live = locationsByVehicle[v.vehicle];
      const location = live?.location || v.location;
      if (!location) return null;
      return {
        ...v,
        location,
        speed: live?.speed,
        heading: live?.heading,
        lastUpdate: live?.timestamp || v.lastReadingAt,
      };
    })
    .filter(Boolean);

  const selected = markers.find((m) => m.vehicle === selectedVehicleId);

  const initialRegion = markers.length
    ? { latitude: markers[0].location.lat, longitude: markers[0].location.lng, latitudeDelta: 0.5, longitudeDelta: 0.5 }
    : { latitude: 20, longitude: 0, latitudeDelta: 60, longitudeDelta: 60 };

  return (
    <View style={styles.flex}>
      <MapView style={styles.map} initialRegion={initialRegion}>
        {markers.map((m) => {
          const isOnline = m.lastUpdate && Date.now() - new Date(m.lastUpdate).getTime() < ONLINE_THRESHOLD_MS;
          return (
            <Marker
              key={m.vehicle}
              coordinate={{ latitude: m.location.lat, longitude: m.location.lng }}
              title={m.registrationNumber}
              description={`${m.make} ${m.model}`}
              pinColor={isOnline ? '#2E7D32' : '#9E9E9E'}
              onPress={() => setSelectedVehicleId(m.vehicle)}
            />
          );
        })}

        {showGeofences
          ? geofences.map((g) =>
              g.type === 'circle' && g.center && g.radiusKm ? (
                <Circle
                  key={g._id}
                  center={{ latitude: g.center.lat, longitude: g.center.lng }}
                  radius={g.radiusKm * 1000}
                  strokeColor="#1565C0"
                  fillColor="#1565C022"
                />
              ) : g.type === 'polygon' && g.polygon?.length ? (
                <Polygon
                  key={g._id}
                  coordinates={g.polygon.map((p) => ({ latitude: p.lat, longitude: p.lng }))}
                  strokeColor="#1565C0"
                  fillColor="#1565C022"
                />
              ) : null
            )
          : null}
      </MapView>

      <View style={styles.topBar}>
        <StatusBadge label={SOCKET_LABEL[socketStatus] || socketStatus} tone={SOCKET_TONE[socketStatus] || 'neutral'} />
        <IconButton
          icon={showGeofences ? 'map-marker-radius' : 'map-marker-radius-outline'}
          mode="contained"
          onPress={() => setShowGeofences((v) => !v)}
        />
      </View>

      {isSuperAdmin ? (
        <View style={styles.companyPickerWrap}>
          <CompanyPicker />
        </View>
      ) : null}

      {vehicles.length > 0 && markers.length === 0 ? (
        <View pointerEvents="none" style={styles.noDataBanner}>
          <Text style={styles.noDataText}>No vehicles have reported a GPS location yet.</Text>
        </View>
      ) : null}

      {selected ? (
        <Card style={styles.detailCard} mode="elevated">
          <Card.Content>
            <View style={styles.detailHeader}>
              <View style={styles.detailHeaderText}>
                <Text variant="titleMedium">{selected.registrationNumber}</Text>
                <Text variant="bodySmall" style={styles.subText}>
                  {selected.make} {selected.model}
                </Text>
              </View>
              <IconButton icon="close" size={18} onPress={() => setSelectedVehicleId(null)} />
            </View>
            <View style={styles.detailStats}>
              <Text variant="bodySmall">Speed: {formatSpeed(selected.speed)}</Text>
              <Text variant="bodySmall">Fuel: {selected.fuelLevel != null ? `${selected.fuelLevel}%` : '—'}</Text>
              <Text variant="bodySmall">
                Updated: {selected.lastUpdate ? new Date(selected.lastUpdate).toLocaleTimeString() : '—'}
              </Text>
            </View>
            <Button mode="contained-tonal" icon="map-marker-path" onPress={() => setPlaybackVehicle(selected)} style={styles.historyButton}>
              View Route History
            </Button>
          </Card.Content>
        </Card>
      ) : null}

      <RoutePlaybackSheet visible={!!playbackVehicle} vehicle={playbackVehicle} onDismiss={() => setPlaybackVehicle(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyText: {
    opacity: 0.6,
    textAlign: 'center',
    marginTop: 8,
  },
  errorText: {
    color: '#D32F2F',
    marginBottom: 12,
    textAlign: 'center',
  },
  loader: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  companyPickerWrap: {
    position: 'absolute',
    top: 60,
    left: 12,
  },
  noDataBanner: {
    position: 'absolute',
    top: 110,
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  noDataText: {
    backgroundColor: '#FFFFFFDD',
    padding: 8,
    borderRadius: 8,
    opacity: 0.8,
  },
  detailCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  detailHeaderText: {
    flex: 1,
  },
  subText: {
    opacity: 0.6,
  },
  detailStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  historyButton: {
    marginTop: 12,
  },
});
