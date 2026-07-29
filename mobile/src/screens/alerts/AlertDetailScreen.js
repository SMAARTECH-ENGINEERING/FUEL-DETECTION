import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSelector } from 'react-redux';
import { ActivityIndicator, Button, Divider, HelperText, Text, TextInput } from 'react-native-paper';

import * as alertApi from '../../api/alertApi';
import * as theftAlertApi from '../../api/theftAlertApi';
import StatusBadge from '../../components/StatusBadge';
import useUnits from '../../hooks/useUnits';
import { ROLES } from '../../constants/roles';

const SEVERITY_TONE = { low: 'neutral', medium: 'warning', high: 'danger' };
const ALERT_STATUS_TONE = { unread: 'danger', read: 'neutral', dismissed: 'neutral' };
const THEFT_STATUS_TONE = { open: 'danger', acknowledged: 'warning', resolved: 'success', false_positive: 'neutral' };

// Mirrors server/src/services/theftAlert.service.js's ALLOWED_TRANSITIONS —
// avoids offering an action the backend would reject with a 400.
const THEFT_ALLOWED_TRANSITIONS = {
  open: ['acknowledged', 'resolved', 'false_positive'],
  acknowledged: ['resolved', 'false_positive'],
  resolved: [],
  false_positive: [],
};

const THEFT_ACTION_LABELS = {
  acknowledged: 'Acknowledge',
  resolved: 'Mark Resolved',
  false_positive: 'Mark False Positive',
};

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

export default function AlertDetailScreen({ route }) {
  const { alertId } = route.params;
  const role = useSelector((state) => state.auth.role);
  const canManage = [ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.FLEET_MANAGER].includes(role);
  const { formatVolume, formatDistance } = useUnits();

  const [alert, setAlert] = useState({ status: 'loading', data: null, error: null });
  const [actionStatus, setActionStatus] = useState('idle'); // idle | loading | error
  const [actionError, setActionError] = useState(null);

  const [resolutionNotes, setResolutionNotes] = useState('');
  const [theftActionStatus, setTheftActionStatus] = useState('idle'); // idle | loading | error
  const [theftActionError, setTheftActionError] = useState(null);

  const load = useCallback(async () => {
    setAlert({ status: 'loading', data: null, error: null });
    try {
      const data = await alertApi.getAlertById(alertId);
      setAlert({ status: 'succeeded', data, error: null });
    } catch (err) {
      setAlert({ status: 'error', data: null, error: err.message });
    }
  }, [alertId]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (fn) => {
    setActionStatus('loading');
    setActionError(null);
    try {
      const updated = await fn();
      setAlert((prev) => ({
        ...prev,
        data: { ...prev.data, status: updated.status, readAt: updated.readAt, readBy: updated.readBy, dismissedAt: updated.dismissedAt, dismissedBy: updated.dismissedBy },
      }));
      setActionStatus('idle');
    } catch (err) {
      setActionStatus('error');
      setActionError(err.message);
    }
  };

  const runTheftAction = async (status) => {
    setTheftActionStatus('loading');
    setTheftActionError(null);
    try {
      const updated = await theftAlertApi.updateTheftAlertStatus(alert.data.sourceId._id, { status, resolutionNotes: resolutionNotes || undefined });
      setAlert((prev) => ({ ...prev, data: { ...prev.data, sourceId: updated } }));
      setTheftActionStatus('idle');
      setResolutionNotes('');
    } catch (err) {
      setTheftActionStatus('error');
      setTheftActionError(err.message);
    }
  };

  if (alert.status === 'loading') {
    return <ActivityIndicator style={styles.loader} />;
  }

  if (alert.status === 'error') {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{alert.error}</Text>
        <Button mode="contained" onPress={load}>
          Retry
        </Button>
      </View>
    );
  }

  const data = alert.data;
  const source = data.sourceId;
  const isDismissed = data.status === 'dismissed';

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text variant="titleLarge">{data.title}</Text>
        <View style={styles.badgeRow}>
          <StatusBadge label={data.severity} tone={SEVERITY_TONE[data.severity]} />
          <StatusBadge label={data.status} tone={ALERT_STATUS_TONE[data.status]} />
        </View>
      </View>

      <Text variant="bodyMedium" style={styles.message}>
        {data.message}
      </Text>

      <DetailRow label="Type" value={data.type} />
      <DetailRow label="Created" value={new Date(data.createdAt).toLocaleString()} />
      {data.readAt ? <DetailRow label="Read" value={new Date(data.readAt).toLocaleString()} /> : null}
      {data.dismissedAt ? <DetailRow label="Dismissed" value={new Date(data.dismissedAt).toLocaleString()} /> : null}

      {canManage ? (
        <View style={styles.actions}>
          {data.status === 'unread' ? (
            <Button mode="outlined" icon="email-open-outline" onPress={() => runAction(() => alertApi.markAsRead(data._id))} loading={actionStatus === 'loading'}>
              Mark as Read
            </Button>
          ) : data.status === 'read' ? (
            <Button mode="outlined" icon="email-outline" onPress={() => runAction(() => alertApi.markAsUnread(data._id))} loading={actionStatus === 'loading'}>
              Mark as Unread
            </Button>
          ) : null}
          {!isDismissed ? (
            <Button mode="outlined" icon="close-circle-outline" textColor="#D32F2F" onPress={() => runAction(() => alertApi.dismissAlert(data._id))} loading={actionStatus === 'loading'}>
              Dismiss
            </Button>
          ) : null}
          <HelperText type="error" visible={actionStatus === 'error'}>
            {actionError}
          </HelperText>
        </View>
      ) : null}

      <Divider style={styles.divider} />

      {data.type === 'theft' && source ? (
        <>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Theft Investigation
          </Text>
          <View style={styles.row}>
            <Text variant="bodySmall" style={styles.rowLabel}>
              Status
            </Text>
            <StatusBadge label={source.status.replace('_', ' ')} tone={THEFT_STATUS_TONE[source.status]} />
          </View>
          <DetailRow label="Fuel Drop" value={`${source.dropPercent}% (${formatVolume(source.dropLiters)})`} />
          <DetailRow label="Vehicle Moving" value={source.wasStationary == null ? 'Unknown' : source.wasStationary ? 'No (stationary)' : 'Yes'} />
          {source.distanceKm != null ? <DetailRow label="Distance Traveled" value={formatDistance(source.distanceKm)} /> : null}
          <DetailRow label="Window" value={`${new Date(source.windowStart).toLocaleString()} — ${new Date(source.windowEnd).toLocaleString()}`} />
          {source.resolutionNotes ? <DetailRow label="Resolution Notes" value={source.resolutionNotes} /> : null}

          {canManage && THEFT_ALLOWED_TRANSITIONS[source.status]?.length > 0 ? (
            <View style={styles.actions}>
              <TextInput
                label="Resolution notes (optional)"
                value={resolutionNotes}
                onChangeText={setResolutionNotes}
                multiline
                style={styles.notesInput}
              />
              {THEFT_ALLOWED_TRANSITIONS[source.status].map((next) => (
                <Button key={next} mode="outlined" onPress={() => runTheftAction(next)} loading={theftActionStatus === 'loading'}>
                  {THEFT_ACTION_LABELS[next]}
                </Button>
              ))}
              <HelperText type="error" visible={theftActionStatus === 'error'}>
                {theftActionError}
              </HelperText>
            </View>
          ) : null}
        </>
      ) : data.type === 'geofence' && source ? (
        <>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Geofence Event
          </Text>
          <DetailRow label="Event" value={source.eventType} />
          <DetailRow label="Time" value={new Date(source.timestamp).toLocaleString()} />
        </>
      ) : data.type === 'maintenance' && source ? (
        <>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Maintenance Schedule
          </Text>
          <DetailRow label="Type" value={source.type?.replace(/_/g, ' ')} />
          <DetailRow label="Next Due Odometer" value={source.nextDueOdometer != null ? formatDistance(source.nextDueOdometer) : null} />
          <DetailRow label="Next Due Date" value={source.nextDueDate ? new Date(source.nextDueDate).toLocaleDateString() : null} />
          <DetailRow label="Last Service Date" value={source.lastServiceDate ? new Date(source.lastServiceDate).toLocaleDateString() : null} />
          {source.notes ? <DetailRow label="Notes" value={source.notes} /> : null}
        </>
      ) : null}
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
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  message: {
    marginTop: 16,
    marginBottom: 16,
    textAlign: 'center',
    opacity: 0.8,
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
  notesInput: {
    marginBottom: 4,
  },
  divider: {
    marginVertical: 20,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  loader: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    color: '#D32F2F',
    marginBottom: 12,
    textAlign: 'center',
  },
});
