import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Button, Card, FAB, Menu, Searchbar, Text } from 'react-native-paper';

import { fetchDevices } from '../../redux/slices/deviceSlice';
import useCompanyScope from '../../hooks/useCompanyScope';
import StatusBadge from '../../components/StatusBadge';
import { DEVICE_STATUS_VALUES, DEVICE_TYPE_VALUES } from '../../constants/device';
import { DEVICE_ROUTES } from '../../navigation/routeNames';

const STATUS_TONE = { active: 'success', inactive: 'neutral', maintenance: 'warning', faulty: 'danger', decommissioned: 'neutral' };

const STATUS_FILTER_OPTIONS = [
  { label: 'All statuses', value: null },
  ...DEVICE_STATUS_VALUES.map((v) => ({ label: v.charAt(0).toUpperCase() + v.slice(1), value: v })),
];

const TYPE_FILTER_OPTIONS = [
  { label: 'All types', value: null },
  ...DEVICE_TYPE_VALUES.map((v) => ({ label: v.replace('_', ' '), value: v })),
];

export default function DeviceListScreen({ navigation }) {
  const dispatch = useDispatch();
  const { isSuperAdmin, isReady, params: companyParams } = useCompanyScope();
  const { items, meta, status, error } = useSelector((state) => state.devices);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [deviceStatus, setDeviceStatus] = useState(null);
  const [deviceType, setDeviceType] = useState(null);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);
  const [typeMenuVisible, setTypeMenuVisible] = useState(false);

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
      ...(deviceStatus ? { status: deviceStatus } : {}),
      ...(deviceType ? { deviceType } : {}),
    }),
    [companyParams, search, deviceStatus, deviceType]
  );

  const load = useCallback(() => {
    if (!isReady) return;
    dispatch(fetchDevices({ params: buildParams(1) }));
  }, [dispatch, isReady, buildParams]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const loadMore = () => {
    if (!isReady || status === 'loadingMore' || !meta || meta.page >= meta.totalPages) return;
    dispatch(fetchDevices({ params: buildParams(meta.page + 1), append: true }));
  };

  if (isSuperAdmin && !isReady) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Select a company on the Dashboard first to manage its devices.</Text>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <View style={styles.filters}>
        <Searchbar
          placeholder="Search serial, IMEI, manufacturer, model"
          value={searchInput}
          onChangeText={setSearchInput}
          style={styles.searchbar}
        />
        <View style={styles.filterRow}>
          <Menu
            visible={statusMenuVisible}
            onDismiss={() => setStatusMenuVisible(false)}
            anchor={
              <Button mode="outlined" onPress={() => setStatusMenuVisible(true)} compact>
                {STATUS_FILTER_OPTIONS.find((o) => o.value === deviceStatus)?.label}
              </Button>
            }
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <Menu.Item
                key={String(option.value)}
                title={option.label}
                onPress={() => {
                  setDeviceStatus(option.value);
                  setStatusMenuVisible(false);
                }}
              />
            ))}
          </Menu>
          <Menu
            visible={typeMenuVisible}
            onDismiss={() => setTypeMenuVisible(false)}
            anchor={
              <Button mode="outlined" onPress={() => setTypeMenuVisible(true)} compact>
                {TYPE_FILTER_OPTIONS.find((o) => o.value === deviceType)?.label}
              </Button>
            }
          >
            {TYPE_FILTER_OPTIONS.map((option) => (
              <Menu.Item
                key={String(option.value)}
                title={option.label}
                onPress={() => {
                  setDeviceType(option.value);
                  setTypeMenuVisible(false);
                }}
              />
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
                <Text style={styles.emptyText}>No devices found.</Text>
              </View>
            )
          }
          ListFooterComponent={status === 'loadingMore' ? <ActivityIndicator style={styles.footerLoader} /> : null}
          renderItem={({ item }) => (
            <Card
              style={styles.card}
              mode="outlined"
              onPress={() => navigation.navigate(DEVICE_ROUTES.DETAIL, { device: item })}
            >
              <Card.Content style={styles.cardContent}>
                <View style={styles.cardText}>
                  <Text variant="titleMedium">{item.serialNumber}</Text>
                  <Text variant="bodySmall" style={styles.subText}>
                    {item.deviceType.replace('_', ' ')}
                  </Text>
                  <Text variant="bodySmall" style={styles.subText}>
                    {item.vehicle?.registrationNumber || 'Not installed'}
                  </Text>
                </View>
                <StatusBadge label={item.status} tone={STATUS_TONE[item.status]} />
              </Card.Content>
            </Card>
          )}
        />
      )}

      <FAB icon="plus" style={styles.fab} onPress={() => navigation.navigate(DEVICE_ROUTES.ADD)} />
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
    textTransform: 'capitalize',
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
