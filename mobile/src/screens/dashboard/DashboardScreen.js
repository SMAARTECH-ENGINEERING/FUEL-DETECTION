import { useCallback, useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Text, useTheme } from 'react-native-paper';
import { LineChart } from 'react-native-gifted-charts';

import { fetchDashboard } from '../../redux/slices/dashboardSlice';
import useCompanyScope from '../../hooks/useCompanyScope';
import useUnits from '../../hooks/useUnits';
import CompanyPicker from '../../components/CompanyPicker';
import StatCard from '../../components/StatCard';
import SkeletonBlock from '../../components/SkeletonBlock';
import { TAB_ROUTES, DRAWER_ROUTES } from '../../navigation/routeNames';

export default function DashboardScreen({ navigation }) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { formatDistance, formatVolume, distanceValue, distanceUnitLabel } = useUnits();
  const { isSuperAdmin, isReady, params } = useCompanyScope();
  const { status, error, overview, trends } = useSelector((state) => state.dashboard);

  const load = useCallback(
    (isRefresh = false) => {
      if (!isReady) return;
      dispatch(fetchDashboard({ params, isRefresh }));
    },
    [dispatch, isReady, params]
  );

  // Re-fetches on mount and whenever a super_admin switches company.
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, params.company]);

  if (isSuperAdmin && !isReady) {
    return (
      <ScrollView contentContainerStyle={styles.centered}>
        <CompanyPicker />
        <Text style={styles.emptyStateText}>Select a company to view its dashboard.</Text>
      </ScrollView>
    );
  }

  if (status === 'loading') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        {isSuperAdmin ? <CompanyPicker /> : null}
        <View style={styles.grid}>
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonBlock key={i} style={styles.skeletonCard} />
          ))}
        </View>
      </ScrollView>
    );
  }

  if (status === 'failed') {
    return (
      <ScrollView contentContainerStyle={styles.centered}>
        {isSuperAdmin ? <CompanyPicker /> : null}
        <Text style={styles.errorText}>{error}</Text>
        <Button mode="contained" onPress={() => load()}>
          Retry
        </Button>
      </ScrollView>
    );
  }

  const chartData = (trends?.series || []).map((day) => ({
    value: distanceValue(day.distanceKm),
    label: day.date.slice(5).replace('-', '/'),
  }));

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={status === 'refreshing'} onRefresh={() => load(true)} />}
    >
      {isSuperAdmin ? <CompanyPicker /> : null}

      <Text variant="titleMedium" style={styles.sectionTitle}>
        Fleet Summary
      </Text>
      <View style={styles.grid}>
        <StatCard icon="truck-outline" label="Total Vehicles" value={overview.vehicles.total} />
        <StatCard
          icon="truck-fast-outline"
          label="On Trip"
          value={overview.vehicles.onTrip}
          color={theme.colors.secondary}
        />
        <StatCard icon="truck-check-outline" label="Active" value={overview.vehicles.active} />
        <StatCard icon="truck-alert-outline" label="Maintenance" value={overview.vehicles.maintenance} />
      </View>

      <Text variant="titleMedium" style={styles.sectionTitle}>
        Connectivity
      </Text>
      <View style={styles.grid}>
        <StatCard icon="wifi" label="Devices Online" value={overview.devices.online} color="#2E7D32" />
        <StatCard icon="wifi-off" label="Devices Offline" value={overview.devices.offline} color="#D32F2F" />
      </View>

      <Text variant="titleMedium" style={styles.sectionTitle}>
        Today
      </Text>
      <View style={styles.grid}>
        <StatCard icon="map-marker-path" label="Trips Today" value={overview.today.tripCount} />
        <StatCard icon="road-variant" label="Distance" value={formatDistance(overview.today.distanceKm)} />
        <StatCard icon="gas-station-outline" label="Refueled" value={formatVolume(overview.today.refuelLiters)} />
        <StatCard
          icon="alert-decagram-outline"
          label="Fuel Drop"
          value={formatVolume(overview.today.dropLiters)}
          color="#F9A825"
        />
      </View>

      <Text variant="titleMedium" style={styles.sectionTitle}>
        Alerts &amp; Maintenance
      </Text>
      <View style={styles.grid}>
        <StatCard
          icon="bell-alert-outline"
          label="Unread Alerts"
          value={overview.alerts.unread}
          color={theme.colors.error}
          onPress={() => navigation.navigate(TAB_ROUTES.ALERTS)}
        />
        <StatCard
          icon="shield-alert-outline"
          label="Open Theft Alerts"
          value={overview.theft.openCount}
          color={theme.colors.error}
        />
        <StatCard icon="wrench-outline" label="Maintenance Due" value={overview.maintenance.dueCount} />
      </View>

      {chartData.length > 0 ? (
        <>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Distance ({distanceUnitLabel}) — Last {trends.days} Days
          </Text>
          <View style={styles.chartCard}>
            <LineChart
              data={chartData}
              color={theme.colors.primary}
              thickness={2}
              areaChart
              startFillColor={theme.colors.primary}
              endFillColor={theme.colors.primary}
              startOpacity={0.25}
              endOpacity={0.02}
              yAxisTextStyle={{ color: theme.colors.onSurfaceVariant }}
              xAxisLabelTextStyle={{ color: theme.colors.onSurfaceVariant, fontSize: 10 }}
              noOfSections={4}
              spacing={40}
            />
          </View>
        </>
      ) : null}

      <Text variant="titleMedium" style={styles.sectionTitle}>
        Quick Actions
      </Text>
      <View style={styles.quickActions}>
        <Button mode="contained-tonal" icon="map-marker-radius-outline" onPress={() => navigation.navigate(TAB_ROUTES.TRACKING)}>
          Live Tracking
        </Button>
        <Button mode="contained-tonal" icon="bell-alert-outline" onPress={() => navigation.navigate(TAB_ROUTES.ALERTS)}>
          Alerts
        </Button>
        <Button
          mode="contained-tonal"
          icon="file-chart-outline"
          onPress={() => navigation.getParent()?.navigate(DRAWER_ROUTES.REPORTS)}
        >
          Reports
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  centered: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyStateText: {
    opacity: 0.6,
    marginTop: 8,
    textAlign: 'center',
  },
  errorText: {
    color: '#D32F2F',
    marginBottom: 12,
    textAlign: 'center',
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  skeletonCard: {
    flexBasis: '48%',
    height: 72,
    marginBottom: 12,
  },
  chartCard: {
    paddingVertical: 16,
  },
  quickActions: {
    gap: 8,
  },
});
