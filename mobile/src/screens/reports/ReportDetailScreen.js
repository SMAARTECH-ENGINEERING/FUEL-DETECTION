import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { ActivityIndicator, Button, Dialog, HelperText, List, Portal, Text } from 'react-native-paper';

import * as reportApi from '../../api/reportApi';
import * as vehicleApi from '../../api/vehicleApi';
import useCompanyScope from '../../hooks/useCompanyScope';
import useUnits from '../../hooks/useUnits';
import CompanyPicker from '../../components/CompanyPicker';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import DatePickerField from '../../components/DatePickerField';
import { REPORT_TYPES } from '../../constants/report';

const DAY_MS = 24 * 60 * 60 * 1000;

function BreakdownRow({ label, counts }) {
  return (
    <View style={styles.breakdownRow}>
      <Text variant="bodySmall" style={styles.breakdownLabel}>
        {label}
      </Text>
      <View style={styles.breakdownBadges}>
        {Object.entries(counts).map(([key, value]) => (
          <StatusBadge key={key} label={`${key.replace('_', ' ')}: ${value}`} tone="neutral" />
        ))}
      </View>
    </View>
  );
}

// `columns[].format`, if given, formats the raw value (e.g. useUnits'
// formatDistance/formatVolume) — omit it for unit-agnostic values (counts).
function VehicleBreakdownList({ rows, columns }) {
  if (rows.length === 0) {
    return <Text style={styles.emptyText}>No data for any vehicle in this period.</Text>;
  }
  return rows.map((row) => (
    <List.Item
      key={row.vehicle}
      title={row.registrationNumber || 'Unknown vehicle'}
      description={columns.map((c) => `${c.label}: ${c.format ? c.format(row[c.key]) : row[c.key]}`).join(' · ')}
      left={(props) => <List.Icon {...props} icon="truck-outline" />}
    />
  ));
}

export default function ReportDetailScreen({ route }) {
  const { reportType } = route.params;
  const reportMeta = REPORT_TYPES.find((r) => r.key === reportType);
  const { isSuperAdmin, isReady, companyId, params: companyParams } = useCompanyScope();
  const { formatDistance, formatVolume, formatSpeed } = useUnits();

  const [fromDate, setFromDate] = useState(new Date(Date.now() - 30 * DAY_MS));
  const [toDate, setToDate] = useState(new Date());

  const [vehicleDialogVisible, setVehicleDialogVisible] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [vehiclesStatus, setVehiclesStatus] = useState('idle');
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  const [report, setReport] = useState({ status: 'idle', data: null, error: null });
  const [exportStatus, setExportStatus] = useState('idle'); // idle | loading | error
  const [exportError, setExportError] = useState(null);

  const load = useCallback(() => {
    if (!isReady) return;
    setReport({ status: 'loading', data: null, error: null });
    reportApi
      .getReport(reportType, {
        ...companyParams,
        from: fromDate.toISOString(),
        to: toDate.toISOString(),
        ...(selectedVehicle ? { vehicle: selectedVehicle._id } : {}),
      })
      .then((data) => setReport({ status: 'succeeded', data, error: null }))
      .catch((err) => setReport({ status: 'error', data: null, error: err.message }));
  }, [isReady, reportType, companyParams, fromDate, toDate, selectedVehicle]);

  useEffect(() => {
    load();
  }, [load]);

  const openVehicleDialog = async () => {
    setVehicleDialogVisible(true);
    setVehiclesStatus('loading');
    try {
      const { data } = await vehicleApi.listVehicles({ limit: 100, ...companyParams });
      setVehicles(data);
      setVehiclesStatus('idle');
    } catch {
      setVehiclesStatus('error');
    }
  };

  const exportAndShare = async () => {
    setExportStatus('loading');
    setExportError(null);
    try {
      const csvText = await reportApi.downloadReportCsv(reportType, {
        ...companyParams,
        from: fromDate.toISOString(),
        to: toDate.toISOString(),
        ...(selectedVehicle ? { vehicle: selectedVehicle._id } : {}),
      });
      const fileUri = `${FileSystem.documentDirectory}${reportType}-report-${Date.now()}.csv`;
      await FileSystem.writeAsStringAsync(fileUri, csvText, { encoding: FileSystem.EncodingType.UTF8 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, { mimeType: 'text/csv', dialogTitle: `${reportMeta.label} Report` });
      } else {
        setExportStatus('error');
        setExportError('Sharing is not available on this device.');
        return;
      }
      setExportStatus('idle');
    } catch (err) {
      setExportStatus('error');
      setExportError(err.message);
    }
  };

  if (isSuperAdmin && !isReady) {
    return (
      <View style={styles.centered}>
        <CompanyPicker />
        <Text style={styles.emptyText}>Select a company on the Dashboard first to generate reports.</Text>
      </View>
    );
  }

  const data = report.data;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="titleLarge" style={styles.title}>
        {reportMeta.label} Report
      </Text>

      <View style={styles.filters}>
        <DatePickerField label="From" value={fromDate} onChange={setFromDate} maximumDate={toDate} />
        <DatePickerField label="To" value={toDate} onChange={setToDate} minimumDate={fromDate} maximumDate={new Date()} />
        <Button mode="outlined" compact onPress={openVehicleDialog} style={styles.vehicleButton}>
          {selectedVehicle ? selectedVehicle.registrationNumber : 'All vehicles'}
        </Button>
        {selectedVehicle ? (
          <Button compact onPress={() => setSelectedVehicle(null)}>
            Clear vehicle filter
          </Button>
        ) : null}
      </View>

      <Button
        mode="contained-tonal"
        icon="export-variant"
        onPress={exportAndShare}
        loading={exportStatus === 'loading'}
        disabled={exportStatus === 'loading' || report.status !== 'succeeded'}
        style={styles.exportButton}
      >
        Export &amp; Share CSV
      </Button>
      <HelperText type="error" visible={exportStatus === 'error'}>
        {exportError}
      </HelperText>

      {report.status === 'loading' ? (
        <ActivityIndicator style={styles.loader} />
      ) : report.status === 'error' ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{report.error}</Text>
          <Button mode="contained" onPress={load}>
            Retry
          </Button>
        </View>
      ) : data ? (
        <>
          {reportType === 'fleetSummary' ? (
            <>
              <View style={styles.grid}>
                <StatCard icon="truck-outline" label="Total Vehicles" value={data.vehicles.total} />
                <StatCard icon="map-marker-path" label="Trips" value={data.trips.count} />
                <StatCard icon="road-variant" label="Distance" value={formatDistance(data.trips.totalDistanceKm)} />
                <StatCard icon="gas-station-outline" label="Refueled" value={formatVolume(data.fuel.refuelLiters)} />
                <StatCard icon="alert-decagram-outline" label="Fuel Drop" value={formatVolume(data.fuel.dropLiters)} color="#F9A825" />
                <StatCard icon="shield-alert-outline" label="Theft Alerts" value={data.theft.count} color="#D32F2F" />
                <StatCard icon="wrench-outline" label="Maintenance Done" value={data.maintenance.completedCount} />
                <StatCard icon="wrench-clock-outline" label="Maintenance Due" value={data.maintenance.dueCount} />
                <StatCard icon="bell-alert-outline" label="Total Alerts" value={data.alerts.total} />
              </View>
            </>
          ) : reportType === 'trips' ? (
            <>
              <View style={styles.grid}>
                <StatCard icon="map-marker-path" label="Trips" value={data.summary.tripCount} />
                <StatCard icon="road-variant" label="Distance" value={formatDistance(data.summary.totalDistanceKm)} />
                <StatCard icon="clock-outline" label="Duration (hrs)" value={data.summary.totalDurationHours} />
                <StatCard icon="speedometer" label="Max Speed" value={formatSpeed(data.summary.maxSpeedKmh)} />
              </View>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                By Vehicle
              </Text>
              <VehicleBreakdownList
                rows={data.byVehicle}
                columns={[
                  { key: 'tripCount', label: 'trips' },
                  { key: 'totalDistanceKm', label: 'distance', format: formatDistance },
                  { key: 'totalDurationHours', label: 'hrs' },
                ]}
              />
            </>
          ) : reportType === 'fuel' ? (
            <>
              <View style={styles.grid}>
                <StatCard icon="gas-station-outline" label="Refueled" value={formatVolume(data.summary.refuelLiters)} />
                <StatCard icon="alert-decagram-outline" label="Dropped" value={formatVolume(data.summary.dropLiters)} color="#F9A825" />
                <StatCard icon="swap-vertical" label="Net Change" value={formatVolume(data.summary.netChangeLiters)} />
              </View>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                By Vehicle
              </Text>
              <VehicleBreakdownList
                rows={data.byVehicle}
                columns={[
                  { key: 'refuelLiters', label: 'refueled', format: formatVolume },
                  { key: 'dropLiters', label: 'dropped', format: formatVolume },
                ]}
              />
            </>
          ) : reportType === 'theft' ? (
            <>
              <View style={styles.grid}>
                <StatCard icon="shield-alert-outline" label="Total Alerts" value={data.summary.totalAlerts} color="#D32F2F" />
                <StatCard icon="alert-decagram-outline" label="Fuel Lost" value={formatVolume(data.summary.totalDropLiters)} />
              </View>
              <BreakdownRow label="By Severity" counts={data.summary.bySeverity} />
              <BreakdownRow label="By Status" counts={data.summary.byStatus} />
              <Text variant="titleMedium" style={styles.sectionTitle}>
                By Vehicle
              </Text>
              <VehicleBreakdownList
                rows={data.byVehicle}
                columns={[
                  { key: 'count', label: 'alerts' },
                  { key: 'totalDropLiters', label: 'lost', format: formatVolume },
                ]}
              />
            </>
          ) : reportType === 'maintenance' ? (
            <>
              <View style={styles.grid}>
                <StatCard icon="wrench-outline" label="Completed" value={data.completed.count} />
                <StatCard icon="cash" label="Total Cost" value={data.completed.totalCost} />
                <StatCard icon="wrench-clock-outline" label="Currently Due" value={data.due.count} color="#F9A825" />
              </View>
              <BreakdownRow label="Completed By Type" counts={data.completed.byType} />
              <Text variant="titleMedium" style={styles.sectionTitle}>
                By Vehicle
              </Text>
              <VehicleBreakdownList
                rows={data.byVehicle}
                columns={[
                  { key: 'count', label: 'services' },
                  { key: 'totalCost', label: 'cost' },
                ]}
              />
              {data.due.schedules.length > 0 ? (
                <>
                  <Text variant="titleMedium" style={styles.sectionTitle}>
                    Currently Due
                  </Text>
                  {data.due.schedules.map((s) => (
                    <List.Item
                      key={s._id}
                      title={s.type?.replace(/_/g, ' ')}
                      description={s.nextDueDate ? `Due ${new Date(s.nextDueDate).toLocaleDateString()}` : s.nextDueOdometer ? `Due at ${formatDistance(s.nextDueOdometer)}` : 'Due now'}
                      left={(props) => <List.Icon {...props} icon="wrench-clock-outline" />}
                    />
                  ))}
                </>
              ) : null}
            </>
          ) : reportType === 'alerts' ? (
            <>
              <View style={styles.grid}>
                <StatCard icon="bell-alert-outline" label="Total Alerts" value={data.summary.total} />
              </View>
              <BreakdownRow label="By Type" counts={data.summary.byType} />
              <BreakdownRow label="By Severity" counts={data.summary.bySeverity} />
              <BreakdownRow label="By Status" counts={data.summary.byStatus} />
              <Text variant="titleMedium" style={styles.sectionTitle}>
                By Vehicle
              </Text>
              <VehicleBreakdownList rows={data.byVehicle} columns={[{ key: 'count', label: 'alerts' }]} />
            </>
          ) : null}
        </>
      ) : null}

      <Portal>
        <Dialog visible={vehicleDialogVisible} onDismiss={() => setVehicleDialogVisible(false)}>
          <Dialog.Title>Filter by Vehicle</Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScrollArea}>
            {vehiclesStatus === 'loading' ? (
              <ActivityIndicator style={styles.dialogLoader} />
            ) : vehiclesStatus === 'error' ? (
              <Text style={styles.errorText}>Failed to load vehicles.</Text>
            ) : (
              <ScrollView>
                {vehicles.map((vehicle) => (
                  <List.Item
                    key={vehicle._id}
                    title={vehicle.registrationNumber}
                    description={`${vehicle.make} ${vehicle.model}`}
                    onPress={() => {
                      setSelectedVehicle(vehicle);
                      setVehicleDialogVisible(false);
                    }}
                    left={(props) => <List.Icon {...props} icon="truck-outline" />}
                  />
                ))}
              </ScrollView>
            )}
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setVehicleDialogVisible(false)}>Cancel</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  title: {
    marginBottom: 12,
  },
  filters: {
    gap: 4,
    marginBottom: 8,
  },
  vehicleButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  exportButton: {
    marginVertical: 12,
  },
  loader: {
    marginTop: 32,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyText: {
    opacity: 0.6,
    textAlign: 'center',
  },
  errorText: {
    color: '#D32F2F',
    marginBottom: 12,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 4,
  },
  breakdownRow: {
    marginTop: 12,
  },
  breakdownLabel: {
    opacity: 0.6,
    marginBottom: 6,
  },
  breakdownBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  dialogScrollArea: {
    maxHeight: 320,
  },
  dialogLoader: {
    marginVertical: 24,
  },
});
