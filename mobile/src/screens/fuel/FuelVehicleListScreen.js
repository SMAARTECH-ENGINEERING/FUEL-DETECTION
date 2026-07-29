import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Button, Card, Searchbar, Text } from 'react-native-paper';

import { fetchVehicles } from '../../redux/slices/vehicleSlice';
import useCompanyScope from '../../hooks/useCompanyScope';
import CompanyPicker from '../../components/CompanyPicker';
import StatusBadge from '../../components/StatusBadge';
import { FUEL_ROUTES } from '../../navigation/routeNames';

const STATUS_TONE = { active: 'success', maintenance: 'warning', inactive: 'neutral', retired: 'danger' };

// Reuses Module 6's vehicleSlice (same list, no fuel-specific state needed)
// purely as a picker — /fuel has no fleet-wide endpoint, everything is
// per-vehicle, so this screen exists only to get to FuelVehicleDetailScreen.
export default function FuelVehicleListScreen({ navigation }) {
  const dispatch = useDispatch();
  const { isSuperAdmin, isReady, params: companyParams } = useCompanyScope();
  const { items, meta, status, error } = useSelector((state) => state.vehicles);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const buildParams = useCallback(
    (page = 1) => ({
      ...companyParams,
      page,
      limit: 20,
      status: 'active',
      ...(search ? { search } : {}),
    }),
    [companyParams, search]
  );

  const load = useCallback(() => {
    if (!isReady) return;
    dispatch(fetchVehicles({ params: buildParams(1) }));
  }, [dispatch, isReady, buildParams]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const loadMore = () => {
    if (!isReady || status === 'loadingMore' || !meta || meta.page >= meta.totalPages) return;
    dispatch(fetchVehicles({ params: buildParams(meta.page + 1), append: true }));
  };

  if (isSuperAdmin && !isReady) {
    return (
      <View style={styles.centered}>
        <CompanyPicker />
        <Text style={styles.emptyText}>Select a company on the Dashboard first to view fuel monitoring.</Text>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <View style={styles.filters}>
        <Searchbar
          placeholder="Search registration, make, model"
          value={searchInput}
          onChangeText={setSearchInput}
          style={styles.searchbar}
        />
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
                <Text style={styles.emptyText}>No active vehicles found.</Text>
              </View>
            )
          }
          ListFooterComponent={status === 'loadingMore' ? <ActivityIndicator style={styles.footerLoader} /> : null}
          renderItem={({ item }) => (
            <Card
              style={styles.card}
              mode="outlined"
              onPress={() => navigation.navigate(FUEL_ROUTES.DETAIL, { vehicle: item })}
            >
              <Card.Content style={styles.cardContent}>
                <View style={styles.cardText}>
                  <Text variant="titleMedium">{item.registrationNumber}</Text>
                  <Text variant="bodySmall" style={styles.subText}>
                    {item.year} {item.make} {item.model}
                  </Text>
                </View>
                <StatusBadge label={item.status} tone={STATUS_TONE[item.status]} />
              </Card.Content>
            </Card>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  filters: {
    padding: 12,
  },
  searchbar: {
    elevation: 0,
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
    alignItems: 'center',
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
});
