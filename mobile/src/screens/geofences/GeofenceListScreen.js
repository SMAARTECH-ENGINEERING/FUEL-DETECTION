import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Button, Card, FAB, Menu, Searchbar, Text } from 'react-native-paper';

import { fetchGeofences } from '../../redux/slices/geofenceSlice';
import useCompanyScope from '../../hooks/useCompanyScope';
import CompanyPicker from '../../components/CompanyPicker';
import StatusBadge from '../../components/StatusBadge';
import { GEOFENCE_STATUSES, GEOFENCE_TYPE_VALUES } from '../../constants/geofence';
import { GEOFENCE_ROUTES } from '../../navigation/routeNames';

const STATUS_TONE = { active: 'success', inactive: 'neutral' };

const TYPE_FILTER_OPTIONS = [{ label: 'All types', value: null }, ...GEOFENCE_TYPE_VALUES.map((v) => ({ label: v, value: v }))];
const STATUS_FILTER_OPTIONS = [
  { label: 'All statuses', value: null },
  { label: 'Active', value: GEOFENCE_STATUSES.ACTIVE },
  { label: 'Inactive', value: GEOFENCE_STATUSES.INACTIVE },
];

// No pagination here — the /geofences list has no company query param at
// all (not even for super_admin), so a single bounded fetch (limit: 100)
// filtered client-side is simpler and correct than trying to reconcile
// server-side pagination totals with a client-side company filter. Geofence
// counts per company are realistically small (a handful of named zones),
// unlike vehicles/trips/alerts.
export default function GeofenceListScreen({ navigation }) {
  const dispatch = useDispatch();
  const { isSuperAdmin, isReady, companyId } = useCompanyScope();
  const { items, status, error } = useSelector((state) => state.geofences);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState(null);
  const [geofenceStatus, setGeofenceStatus] = useState(null);
  const [typeMenuVisible, setTypeMenuVisible] = useState(false);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const load = useCallback(() => {
    if (!isReady) return;
    dispatch(
      fetchGeofences({
        params: {
          limit: 100,
          ...(search ? { search } : {}),
          ...(type ? { type } : {}),
          ...(geofenceStatus ? { status: geofenceStatus } : {}),
        },
      })
    );
  }, [dispatch, isReady, search, type, geofenceStatus]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (isSuperAdmin && !isReady) {
    return (
      <View style={styles.centered}>
        <CompanyPicker />
        <Text style={styles.emptyText}>Select a company on the Dashboard first to manage its geofences.</Text>
      </View>
    );
  }

  const displayedItems = isSuperAdmin ? items.filter((g) => g.company === companyId) : items;

  return (
    <View style={styles.flex}>
      <View style={styles.filters}>
        <Searchbar placeholder="Search by name" value={searchInput} onChangeText={setSearchInput} style={styles.searchbar} />
        <View style={styles.filterRow}>
          <Menu
            visible={typeMenuVisible}
            onDismiss={() => setTypeMenuVisible(false)}
            anchor={
              <Button mode="outlined" compact onPress={() => setTypeMenuVisible(true)}>
                {TYPE_FILTER_OPTIONS.find((o) => o.value === type)?.label}
              </Button>
            }
          >
            {TYPE_FILTER_OPTIONS.map((option) => (
              <Menu.Item key={String(option.value)} title={option.label} onPress={() => { setType(option.value); setTypeMenuVisible(false); }} />
            ))}
          </Menu>
          <Menu
            visible={statusMenuVisible}
            onDismiss={() => setStatusMenuVisible(false)}
            anchor={
              <Button mode="outlined" compact onPress={() => setStatusMenuVisible(true)}>
                {STATUS_FILTER_OPTIONS.find((o) => o.value === geofenceStatus)?.label}
              </Button>
            }
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <Menu.Item key={String(option.value)} title={option.label} onPress={() => { setGeofenceStatus(option.value); setStatusMenuVisible(false); }} />
            ))}
          </Menu>
        </View>
      </View>

      {status === 'failed' ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <Button mode="contained" onPress={load}>
            Retry
          </Button>
        </View>
      ) : (
        <FlatList
          data={displayedItems}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={status === 'refreshing'} onRefresh={load} />}
          ListEmptyComponent={
            status === 'loading' ? (
              <ActivityIndicator style={styles.loadingIndicator} />
            ) : (
              <View style={styles.centered}>
                <Text style={styles.emptyText}>No geofences found.</Text>
              </View>
            )
          }
          renderItem={({ item }) => (
            <Card style={styles.card} mode="outlined" onPress={() => navigation.navigate(GEOFENCE_ROUTES.DETAIL, { geofence: item })}>
              <Card.Content style={styles.cardContent}>
                <View style={styles.cardText}>
                  <Text variant="titleMedium">{item.name}</Text>
                  <Text variant="bodySmall" style={styles.subText}>
                    {item.appliesTo === 'all_vehicles' ? 'All vehicles' : `${item.vehicles?.length || 0} vehicle(s)`} — alerts on{' '}
                    {item.alertOn}
                  </Text>
                </View>
                <View style={styles.badges}>
                  <StatusBadge label={item.type} tone="info" />
                  <StatusBadge label={item.status} tone={STATUS_TONE[item.status]} />
                </View>
              </Card.Content>
            </Card>
          )}
        />
      )}

      <FAB icon="plus" style={styles.fab} onPress={() => navigation.navigate(GEOFENCE_ROUTES.ADD)} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  filters: {
    padding: 12,
    gap: 8,
  },
  searchbar: {
    elevation: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 96,
    flexGrow: 1,
  },
  card: {
    marginBottom: 8,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardText: {
    flexShrink: 1,
  },
  subText: {
    opacity: 0.6,
    marginTop: 2,
  },
  badges: {
    gap: 6,
    alignItems: 'flex-end',
  },
  centered: {
    flexGrow: 1,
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
  loadingIndicator: {
    marginTop: 32,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
  },
});
