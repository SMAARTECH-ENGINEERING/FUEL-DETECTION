import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { ActivityIndicator, Button, IconButton, Menu, Modal, Portal, Text } from 'react-native-paper';

import * as gpsApi from '../api/gpsApi';
import useUnits from '../hooks/useUnits';

const RANGE_OPTIONS = [
  { label: 'Last 1 hour', hours: 1 },
  { label: 'Last 6 hours', hours: 6 },
  { label: 'Last 24 hours', hours: 24 },
  { label: 'Last 7 days', hours: 24 * 7 },
];

// `fixedRange` (e.g. { since, until }: Date) is for callers with an inherent
// time window that shouldn't be user-adjustable — Trips passes a trip's own
// start/end here instead of showing the preset menu. Omit it (Live
// Tracking's usage) to get the adjustable 1h/6h/24h/7d picker.
export default function RoutePlaybackSheet({ visible, vehicle, onDismiss, fixedRange }) {
  const { formatSpeed } = useUnits();
  const [rangeHours, setRangeHours] = useState(24);
  const [rangeMenuVisible, setRangeMenuVisible] = useState(false);
  const [points, setPoints] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | error | succeeded
  const [error, setError] = useState(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!visible || !vehicle) return;
    let cancelled = false;
    setStatus('loading');
    setError(null);
    setPlaying(false);
    setIndex(0);

    const params = fixedRange
      ? { 'timestamp[gte]': fixedRange.since.toISOString(), 'timestamp[lte]': fixedRange.until.toISOString() }
      : { 'timestamp[gte]': new Date(Date.now() - rangeHours * 60 * 60 * 1000).toISOString() };

    gpsApi
      .getHistory(vehicle.vehicle, { ...params, limit: 100, sort: 'timestamp' })
      .then((envelope) => {
        if (cancelled) return;
        setPoints(envelope.data);
        setStatus('succeeded');
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [visible, vehicle, rangeHours, fixedRange]);

  useEffect(() => {
    if (playing && points.length > 0) {
      intervalRef.current = setInterval(() => {
        setIndex((i) => {
          if (i >= points.length - 1) {
            setPlaying(false);
            return i;
          }
          return i + 1;
        });
      }, 700);
    }
    return () => clearInterval(intervalRef.current);
  }, [playing, points.length]);

  if (!visible || !vehicle) return null;

  const current = points[index];
  const coordinates = points.map((p) => ({ latitude: p.location.lat, longitude: p.location.lng }));
  const initialRegion = current
    ? { latitude: current.location.lat, longitude: current.location.lng, latitudeDelta: 0.2, longitudeDelta: 0.2 }
    : undefined;

  return (
    <Portal>
      <Modal visible={visible} onDismiss={onDismiss} contentContainerStyle={styles.modal}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text variant="titleMedium">{vehicle.registrationNumber}</Text>
            <Text variant="bodySmall" style={styles.subText}>
              Route History
            </Text>
          </View>
          {fixedRange ? null : (
            <Menu
              visible={rangeMenuVisible}
              onDismiss={() => setRangeMenuVisible(false)}
              anchor={
                <Button mode="outlined" compact onPress={() => setRangeMenuVisible(true)}>
                  {RANGE_OPTIONS.find((r) => r.hours === rangeHours)?.label}
                </Button>
              }
            >
              {RANGE_OPTIONS.map((option) => (
                <Menu.Item
                  key={option.hours}
                  title={option.label}
                  onPress={() => {
                    setRangeHours(option.hours);
                    setRangeMenuVisible(false);
                  }}
                />
              ))}
            </Menu>
          )}
          <IconButton icon="close" onPress={onDismiss} />
        </View>

        {status === 'loading' ? (
          <ActivityIndicator style={styles.loader} />
        ) : status === 'error' ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : points.length === 0 ? (
          <View style={styles.centered}>
            <Text style={styles.emptyText}>No location history in this time range.</Text>
          </View>
        ) : (
          <>
            <MapView style={styles.map} initialRegion={initialRegion}>
              <Polyline coordinates={coordinates} strokeColor="#1565C0" strokeWidth={3} />
              {current ? (
                <Marker coordinate={{ latitude: current.location.lat, longitude: current.location.lng }} pinColor="#1565C0" />
              ) : null}
            </MapView>

            <View style={styles.playbackInfo}>
              <Text variant="bodySmall">
                Point {index + 1} of {points.length} — {new Date(current.timestamp).toLocaleString()}
              </Text>
              <Text variant="bodySmall" style={styles.subText}>
                Speed: {formatSpeed(current.speed)}
              </Text>
            </View>

            <View style={styles.controls}>
              <IconButton icon="skip-previous" disabled={index === 0} onPress={() => setIndex((i) => Math.max(i - 1, 0))} />
              <IconButton
                icon={playing ? 'pause' : 'play'}
                mode="contained"
                disabled={index >= points.length - 1 && !playing}
                onPress={() => setPlaying((p) => !p)}
              />
              <IconButton
                icon="skip-next"
                disabled={index >= points.length - 1}
                onPress={() => setIndex((i) => Math.min(i + 1, points.length - 1))}
              />
            </View>
          </>
        )}
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modal: {
    flex: 1,
    backgroundColor: 'white',
    margin: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
  },
  headerText: {
    flex: 1,
  },
  subText: {
    opacity: 0.6,
  },
  map: {
    flex: 1,
  },
  loader: {
    marginTop: 48,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    color: '#D32F2F',
    textAlign: 'center',
  },
  emptyText: {
    opacity: 0.6,
    textAlign: 'center',
  },
  playbackInfo: {
    padding: 12,
    alignItems: 'center',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 16,
  },
});
