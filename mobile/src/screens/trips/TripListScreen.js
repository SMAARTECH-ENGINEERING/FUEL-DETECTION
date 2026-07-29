import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Button, Card, Dialog, List, Menu, Portal, Text } from 'react-native-paper';

import { fetchTrips } from '../../redux/slices/tripSlice';
import * as vehicleApi from '../../api/vehicleApi';
import useCompanyScope from '../../hooks/useCompanyScope';
import useUnits from '../../hooks/useUnits';
import CompanyPicker from '../../components/CompanyPicker';
import StatusBadge from '../../components/StatusBadge';
import { ROLES } from '../../constants/roles';
import { TRIP_STATUS_VALUES } from '../../constants/trip';
import { TRIP_ROUTES } from '../../navigation/routeNames';

const STATUS_TONE = { in_progress: 'warning', completed: 'success' };

const STATUS_FILTER_OPTIONS = [
  { label: 'All statuses', value: null },
  ...TRIP_STATUS_VALUES.map((v) => ({ label: v.replace('_', ' '), value: v })),
];

export default function TripListScreen({ navigation }) {
  const dispatch = useDispatch();
  const { isSuperAdmin, isReady, params: companyParams } = useCompanyScope();
  const { formatDistance } = useUnits();
  const role = useSelector((state) => state.auth.role);
  const { items, meta, status, error } = useSelector((state) => state.trips);

  const [tripStatus, setTripStatus] = useState(null);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);

  const [vehicleDialogVisible, setVehicleDialogVisible] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [vehiclesStatus, setVehiclesStatus] = useState('idle'); // idle | loading | error
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  const isDriver = role === ROLES.DRIVER;

  const buildParams = useCallback(
    (page = 1) => ({
      ...companyParams,
      page,
      limit: 20,
      ...(tripStatus ? { status: tripStatus } : {}),
      ...(selectedVehicle ? { vehicle: selectedVehicle._id } : {}),
    }),
    [companyParams, tripStatus, selectedVehicle]
  );

  const load = useCallback(() => {
    if (!isReady) return;
    dispatch(fetchTrips({ params: buildParams(1) }));
  }, [dispatch, isReady, buildParams]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const loadMore = () => {
    if (!isReady || status === 'loadingMore' || !meta || meta.page >= meta.totalPages) return;
    dispatch(fetchTrips({ params: buildParams(meta.page + 1), append: true }));
  };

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

  if (isSuperAdmin && !isReady) {
    return (
      <View style={styles.centered}>
        <CompanyPicker />
        <Text style={styles.emptyText}>Select a company on the Dashboard first to view trips.</Text>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <View style={styles.filters}>
        <Menu
          visible={statusMenuVisible}
          onDismiss={() => setStatusMenuVisible(false)}
          anchor={
            <Button mode="outlined" compact onPress={() => setStatusMenuVisible(true)}>
              {STATUS_FILTER_OPTIONS.find((o) => o.value === tripStatus)?.label}
            </Button>
          }
        >
          {STATUS_FILTER_OPTIONS.map((option) => (
            <Menu.Item
              key={String(option.value)}
              title={option.label}
              onPress={() => {
                setTripStatus(option.value);
                setStatusMenuVisible(false);
              }}
            />
          ))}
        </Menu>
        {isDriver ? null : (
          <Button mode="outlined" compact onPress={openVehicleDialog}>
            {selectedVehicle ? selectedVehicle.registrationNumber : 'All vehicles'}
          </Button>
        )}
        {selectedVehicle ? (
          <Button compact onPress={() => setSelectedVehicle(null)}>
            Clear
          </Button>
        ) : null}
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
                <Text style={styles.emptyText}>No trips found.</Text>
              </View>
            )
          }
          ListFooterComponent={status === 'loadingMore' ? <ActivityIndicator style={styles.footerLoader} /> : null}
          renderItem={({ item }) => (
            <Card
              style={styles.card}
              mode="outlined"
              onPress={() => navigation.navigate(TRIP_ROUTES.DETAIL, { trip: item })}
            >
              <Card.Content style={styles.cardContent}>
                <View style={styles.cardText}>
                  <Text variant="titleMedium">{item.vehicle?.registrationNumber || 'Unknown vehicle'}</Text>
                  <Text variant="bodySmall" style={styles.subText}>
                    {item.driver?.user?.name || 'No driver'} — {new Date(item.startTime).toLocaleString()}
                  </Text>
                  {item.status === 'completed' ? (
                    <Text variant="bodySmall" style={styles.subText}>
                      {item.distanceKm != null ? formatDistance(item.distanceKm) : '—'} ·{' '}
                      {item.durationSeconds != null ? `${Math.round(item.durationSeconds / 60)} min` : '—'}
                    </Text>
                  ) : null}
                </View>
                <StatusBadge label={item.status.replace('_', ' ')} tone={STATUS_TONE[item.status]} />
              </Card.Content>
            </Card>
          )}
        />
      )}

      <Portal>
        <Dialog visible={vehicleDialogVisible} onDismiss={() => setVehicleDialogVisible(false)}>
          <Dialog.Title>Filter by Vehicle</Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScrollArea}>
            {vehiclesStatus === 'loading' ? (
              <ActivityIndicator style={styles.dialogLoader} />
            ) : vehiclesStatus === 'error' ? (
              <Text style={styles.dialogErrorText}>Failed to load vehicles.</Text>
            ) : (
              <FlatList
                data={vehicles}
                keyExtractor={(v) => v._id}
                renderItem={({ item }) => (
                  <List.Item
                    title={item.registrationNumber}
                    description={`${item.make} ${item.model}`}
                    onPress={() => {
                      setSelectedVehicle(item);
                      setVehicleDialogVisible(false);
                    }}
                    left={(props) => <List.Icon {...props} icon="truck-outline" />}
                  />
                )}
              />
            )}
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setVehicleDialogVisible(false)}>Cancel</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  filters: {
    padding: 12,
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 24,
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
  footerLoader: {
    marginVertical: 16,
  },
  dialogScrollArea: {
    maxHeight: 320,
  },
  dialogLoader: {
    marginVertical: 24,
  },
  dialogErrorText: {
    color: '#D32F2F',
    textAlign: 'center',
    marginVertical: 12,
  },
});
