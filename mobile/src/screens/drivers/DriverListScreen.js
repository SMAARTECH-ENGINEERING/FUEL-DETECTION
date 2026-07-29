import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Button, Card, FAB, Menu, Searchbar, Text } from 'react-native-paper';

import { fetchDrivers } from '../../redux/slices/driverSlice';
import useCompanyScope from '../../hooks/useCompanyScope';
import StatusBadge from '../../components/StatusBadge';
import { DRIVER_STATUS_VALUES } from '../../constants/driver';
import { DRIVER_ROUTES } from '../../navigation/routeNames';

const STATUS_TONE = { active: 'success', on_leave: 'warning', suspended: 'danger', terminated: 'neutral' };

const STATUS_FILTER_OPTIONS = [
  { label: 'All statuses', value: null },
  ...DRIVER_STATUS_VALUES.map((v) => ({ label: v.replace('_', ' '), value: v })),
];

export default function DriverListScreen({ navigation }) {
  const dispatch = useDispatch();
  const { isSuperAdmin, isReady, params: companyParams } = useCompanyScope();
  const { items, meta, status, error } = useSelector((state) => state.drivers);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [driverStatus, setDriverStatus] = useState(null);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const buildParams = useCallback(
    (page = 1) => ({
      ...companyParams,
      page,
      limit: 20,
      ...(search ? { search } : {}),
      ...(driverStatus ? { status: driverStatus } : {}),
    }),
    [companyParams, search, driverStatus]
  );

  const load = useCallback(() => {
    if (!isReady) return;
    dispatch(fetchDrivers({ params: buildParams(1) }));
  }, [dispatch, isReady, buildParams]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const loadMore = () => {
    if (!isReady || status === 'loadingMore' || !meta || meta.page >= meta.totalPages) return;
    dispatch(fetchDrivers({ params: buildParams(meta.page + 1), append: true }));
  };

  if (isSuperAdmin && !isReady) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Select a company on the Dashboard first to manage its drivers.</Text>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <View style={styles.filters}>
        <Searchbar
          placeholder="Search by license number"
          value={searchInput}
          onChangeText={setSearchInput}
          style={styles.searchbar}
        />
        <Menu
          visible={statusMenuVisible}
          onDismiss={() => setStatusMenuVisible(false)}
          anchor={
            <Button mode="outlined" onPress={() => setStatusMenuVisible(true)} compact style={styles.filterButton}>
              {STATUS_FILTER_OPTIONS.find((o) => o.value === driverStatus)?.label}
            </Button>
          }
        >
          {STATUS_FILTER_OPTIONS.map((option) => (
            <Menu.Item
              key={String(option.value)}
              title={option.label}
              onPress={() => {
                setDriverStatus(option.value);
                setStatusMenuVisible(false);
              }}
            />
          ))}
        </Menu>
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
          data={items}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={status === 'refreshing'} onRefresh={load} />}
          onEndReachedThreshold={0.4}
          onEndReached={loadMore}
          ListEmptyComponent={
            status === 'loading' ? (
              <ActivityIndicator style={styles.loadingIndicator} />
            ) : (
              <View style={styles.centered}>
                <Text style={styles.emptyText}>No drivers found.</Text>
              </View>
            )
          }
          ListFooterComponent={status === 'loadingMore' ? <ActivityIndicator style={styles.footerLoader} /> : null}
          renderItem={({ item }) => (
            <Card
              style={styles.card}
              mode="outlined"
              onPress={() => navigation.navigate(DRIVER_ROUTES.DETAIL, { driver: item })}
            >
              <Card.Content style={styles.cardContent}>
                <View style={styles.cardText}>
                  <Text variant="titleMedium">{item.user?.name || 'Driver'}</Text>
                  <Text variant="bodySmall" style={styles.subText}>
                    License: {item.licenseNumber}
                  </Text>
                  <Text variant="bodySmall" style={styles.subText}>
                    {item.assignedVehicle?.registrationNumber || 'No vehicle assigned'}
                  </Text>
                </View>
                <StatusBadge label={item.status.replace('_', ' ')} tone={STATUS_TONE[item.status]} />
              </Card.Content>
            </Card>
          )}
        />
      )}

      <FAB icon="account-plus" style={styles.fab} onPress={() => navigation.navigate(DRIVER_ROUTES.ADD)} />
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
  filterButton: {
    alignSelf: 'flex-start',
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
  centered: {
    flexGrow: 1,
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
  loadingIndicator: {
    marginTop: 32,
  },
  footerLoader: {
    marginVertical: 16,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
  },
});
