import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { ActivityIndicator, Button, Card, Menu, Text, useTheme } from 'react-native-paper';

import * as fuelApi from '../../api/fuelApi';
import * as theftAlertApi from '../../api/theftAlertApi';
import StatusBadge from '../../components/StatusBadge';
import useUnits from '../../hooks/useUnits';

const RANGE_OPTIONS = [
  { label: 'Last 24 hours', hours: 24 },
  { label: 'Last 7 days', hours: 24 * 7 },
  { label: 'Last 30 days', hours: 24 * 30 },
];

const EVENT_TYPE_TONE = { refuel: 'success', drop: 'danger' };
const SEVERITY_TONE = { low: 'neutral', medium: 'warning', high: 'danger' };
const ALERT_STATUS_TONE = { open: 'danger', acknowledged: 'warning', resolved: 'success', false_positive: 'neutral' };

function SectionCard({ title, children }) {
  return (
    <Card style={styles.card} mode="outlined">
      <Card.Content>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          {title}
        </Text>
        {children}
      </Card.Content>
    </Card>
  );
}

export default function FuelVehicleDetailScreen({ route }) {
  const { vehicle } = route.params;
  const theme = useTheme();
  const { formatVolume, formatEfficiency } = useUnits();

  const [rangeHours, setRangeHours] = useState(24);
  const [rangeMenuVisible, setRangeMenuVisible] = useState(false);

  const [current, setCurrent] = useState({ status: 'loading', data: null, error: null });
  const [history, setHistory] = useState({ status: 'loading', data: [], error: null });
  const [consumption, setConsumption] = useState({ status: 'loading', data: null, error: null });
  const [events, setEvents] = useState({ status: 'loading', items: [], error: null });
  const [theftAlerts, setTheftAlerts] = useState({ status: 'loading', items: [], error: null });

  const loadCurrent = useCallback(async () => {
    setCurrent({ status: 'loading', data: null, error: null });
    try {
      const data = await fuelApi.getCurrentLevel(vehicle._id);
      setCurrent({ status: 'succeeded', data, error: null });
    } catch (err) {
      setCurrent({ status: err.statusCode === 404 ? 'empty' : 'error', data: null, error: err.message });
    }
  }, [vehicle._id]);

  const loadRangeData = useCallback(async () => {
    const since = new Date(Date.now() - rangeHours * 60 * 60 * 1000);
    const rangeParam = { 'timestamp[gte]': since.toISOString() };

    setHistory({ status: 'loading', data: [], error: null });
    setConsumption({ status: 'loading', data: null, error: null });
    setEvents({ status: 'loading', items: [], error: null });

    fuelApi
      .getHistory(vehicle._id, { ...rangeParam, limit: 100, sort: 'timestamp' })
      .then((envelope) => setHistory({ status: 'succeeded', data: envelope.data, error: null }))
      .catch((err) => setHistory({ status: 'error', data: [], error: err.message }));

    fuelApi
      .getConsumption(vehicle._id, rangeParam)
      .then((data) => setConsumption({ status: 'succeeded', data, error: null }))
      .catch((err) => setConsumption({ status: err.statusCode === 404 ? 'empty' : 'error', data: null, error: err.message }));

    fuelApi
      .getEvents(vehicle._id, { 'currentTimestamp[gte]': since.toISOString(), limit: 20, sort: '-currentTimestamp' })
      .then((envelope) => setEvents({ status: 'succeeded', items: envelope.data, error: null }))
      .catch((err) => setEvents({ status: 'error', items: [], error: err.message }));
  }, [vehicle._id, rangeHours]);

  const loadTheftAlerts = useCallback(async () => {
    setTheftAlerts({ status: 'loading', items: [], error: null });
    try {
      const envelope = await theftAlertApi.listTheftAlerts({ vehicle: vehicle._id, limit: 10, sort: '-detectedAt' });
      setTheftAlerts({ status: 'succeeded', items: envelope.data, error: null });
    } catch (err) {
      setTheftAlerts({ status: 'error', items: [], error: err.message });
    }
  }, [vehicle._id]);

  useEffect(() => {
    loadCurrent();
    loadTheftAlerts();
  }, [loadCurrent, loadTheftAlerts]);

  useEffect(() => {
    loadRangeData();
  }, [loadRangeData]);

  const chartData = history.data.map((point) => ({
    value: point.fuelLevelPercent,
    label: new Date(point.timestamp).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' }),
  }));

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text variant="titleLarge">{vehicle.registrationNumber}</Text>
          <Text variant="bodySmall" style={styles.subText}>
            {vehicle.make} {vehicle.model} — Tank {formatVolume(vehicle.fuelTankCapacity)}
          </Text>
        </View>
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
      </View>

      <SectionCard title="Current Fuel Level">
        {current.status === 'loading' ? (
          <ActivityIndicator style={styles.inlineLoader} />
        ) : current.status === 'empty' ? (
          <Text style={styles.emptyText}>No fuel level reading yet for this vehicle.</Text>
        ) : current.status === 'error' ? (
          <Text style={styles.errorText}>{current.error}</Text>
        ) : (
          <View style={styles.currentRow}>
            <Text variant="displaySmall">{Math.round(current.data.fuelLevelPercent)}%</Text>
            <View>
              <Text variant="bodyMedium">{formatVolume(current.data.fuelLevelLiters)}</Text>
              <Text variant="bodySmall" style={styles.subText}>
                as of {new Date(current.data.timestamp).toLocaleString()}
              </Text>
            </View>
          </View>
        )}
      </SectionCard>

      <SectionCard title={`Level History — ${RANGE_OPTIONS.find((r) => r.hours === rangeHours)?.label}`}>
        {history.status === 'loading' ? (
          <ActivityIndicator style={styles.inlineLoader} />
        ) : history.status === 'error' ? (
          <Text style={styles.errorText}>{history.error}</Text>
        ) : chartData.length === 0 ? (
          <Text style={styles.emptyText}>No readings in this time range.</Text>
        ) : (
          <LineChart
            data={chartData}
            color={theme.colors.primary}
            thickness={2}
            areaChart
            startFillColor={theme.colors.primary}
            endFillColor={theme.colors.primary}
            startOpacity={0.25}
            endOpacity={0.02}
            maxValue={100}
            noOfSections={4}
            spacing={36}
            yAxisTextStyle={{ color: theme.colors.onSurfaceVariant }}
            xAxisLabelTextStyle={{ color: theme.colors.onSurfaceVariant, fontSize: 10 }}
          />
        )}
      </SectionCard>

      <SectionCard title="Consumption Summary">
        {consumption.status === 'loading' ? (
          <ActivityIndicator style={styles.inlineLoader} />
        ) : consumption.status === 'empty' ? (
          <Text style={styles.emptyText}>No fuel data in this time range.</Text>
        ) : consumption.status === 'error' ? (
          <Text style={styles.errorText}>{consumption.error}</Text>
        ) : (
          <View style={styles.statsGrid}>
            <Text variant="bodyMedium">Consumed: {formatVolume(consumption.data.consumedLiters)}</Text>
            <Text variant="bodyMedium">Refueled: {consumption.data.totalRefueledPercent.toFixed(1)}%</Text>
            <Text variant="bodyMedium">
              Efficiency: {consumption.data.litersPer100Km != null ? formatEfficiency(consumption.data.litersPer100Km) : '— (no odometer data)'}
            </Text>
            <Text variant="bodyMedium">
              {consumption.data.startLevelPercent.toFixed(0)}% → {consumption.data.endLevelPercent.toFixed(0)}%
            </Text>
          </View>
        )}
      </SectionCard>

      <SectionCard title="Refuel / Drop Events">
        {events.status === 'loading' ? (
          <ActivityIndicator style={styles.inlineLoader} />
        ) : events.status === 'error' ? (
          <Text style={styles.errorText}>{events.error}</Text>
        ) : events.items.length === 0 ? (
          <Text style={styles.emptyText}>No refuel or drop events in this time range.</Text>
        ) : (
          events.items.map((event) => (
            <View key={event._id} style={styles.listRow}>
              <View style={styles.listRowText}>
                <Text variant="bodyMedium">
                  {event.type === 'refuel' ? '+' : ''}
                  {event.changePercent.toFixed(1)}% ({formatVolume(event.changeLiters)})
                </Text>
                <Text variant="bodySmall" style={styles.subText}>
                  {new Date(event.currentTimestamp).toLocaleString()}
                </Text>
              </View>
              <StatusBadge label={event.type} tone={EVENT_TYPE_TONE[event.type]} />
            </View>
          ))
        )}
      </SectionCard>

      <SectionCard title="Theft Alerts">
        {theftAlerts.status === 'loading' ? (
          <ActivityIndicator style={styles.inlineLoader} />
        ) : theftAlerts.status === 'error' ? (
          <Text style={styles.errorText}>{theftAlerts.error}</Text>
        ) : theftAlerts.items.length === 0 ? (
          <Text style={styles.emptyText}>No theft alerts for this vehicle.</Text>
        ) : (
          <>
            {theftAlerts.items.map((alert) => (
              <View key={alert._id} style={styles.listRow}>
                <View style={styles.listRowText}>
                  <Text variant="bodyMedium">
                    -{alert.dropPercent.toFixed(1)}% ({formatVolume(alert.dropLiters)})
                    {alert.wasStationary === false ? ' while moving' : ''}
                  </Text>
                  <Text variant="bodySmall" style={styles.subText}>
                    {new Date(alert.detectedAt).toLocaleString()}
                  </Text>
                </View>
                <View style={styles.badgeStack}>
                  <StatusBadge label={alert.severity} tone={SEVERITY_TONE[alert.severity]} />
                  <StatusBadge label={alert.status.replace('_', ' ')} tone={ALERT_STATUS_TONE[alert.status]} />
                </View>
              </View>
            ))}
            <Text style={styles.hint}>Acknowledge or resolve alerts from the Alerts screen.</Text>
          </>
        )}
      </SectionCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  subText: {
    opacity: 0.6,
  },
  card: {
    marginBottom: 12,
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
  currentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  statsGrid: {
    gap: 6,
  },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#00000022',
  },
  listRowText: {
    flexShrink: 1,
  },
  badgeStack: {
    gap: 4,
    alignItems: 'flex-end',
  },
  hint: {
    opacity: 0.6,
    marginTop: 8,
    fontStyle: 'italic',
  },
});
