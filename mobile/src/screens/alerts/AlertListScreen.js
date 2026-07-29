import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Button, Card, Menu, Searchbar, Text } from 'react-native-paper';

import { fetchAlerts } from '../../redux/slices/alertSlice';
import * as alertApi from '../../api/alertApi';
import useCompanyScope from '../../hooks/useCompanyScope';
import CompanyPicker from '../../components/CompanyPicker';
import StatusBadge from '../../components/StatusBadge';
import { ROLES } from '../../constants/roles';
import { ALERT_SEVERITY_VALUES, ALERT_STATUS_VALUES, ALERT_TYPE_VALUES } from '../../constants/alert';
import { ALERT_ROUTES } from '../../navigation/routeNames';

const SEVERITY_TONE = { low: 'neutral', medium: 'warning', high: 'danger' };
const ALERT_STATUS_TONE = { unread: 'danger', read: 'neutral', dismissed: 'neutral' };

const TYPE_FILTER_OPTIONS = [{ label: 'All types', value: null }, ...ALERT_TYPE_VALUES.map((v) => ({ label: v, value: v }))];
const SEVERITY_FILTER_OPTIONS = [
  { label: 'All severities', value: null },
  ...ALERT_SEVERITY_VALUES.map((v) => ({ label: v, value: v })),
];
const STATUS_FILTER_OPTIONS = [
  { label: 'All statuses', value: null },
  ...ALERT_STATUS_VALUES.map((v) => ({ label: v, value: v })),
];

export default function AlertListScreen({ navigation }) {
  const dispatch = useDispatch();
  const { isSuperAdmin, isReady, params: companyParams } = useCompanyScope();
  const role = useSelector((state) => state.auth.role);
  const { items, meta, status, error } = useSelector((state) => state.alerts);

  const canManage = [ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.FLEET_MANAGER].includes(role);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState(null);
  const [severity, setSeverity] = useState(null);
  const [alertStatus, setAlertStatus] = useState(null);
  const [typeMenuVisible, setTypeMenuVisible] = useState(false);
  const [severityMenuVisible, setSeverityMenuVisible] = useState(false);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);
  const [markAllStatus, setMarkAllStatus] = useState('idle'); // idle | loading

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
      ...(type ? { type } : {}),
      ...(severity ? { severity } : {}),
      ...(alertStatus ? { status: alertStatus } : {}),
    }),
    [companyParams, search, type, severity, alertStatus]
  );

  const load = useCallback(() => {
    if (!isReady) return;
    dispatch(fetchAlerts({ params: buildParams(1) }));
  }, [dispatch, isReady, buildParams]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const loadMore = () => {
    if (!isReady || status === 'loadingMore' || !meta || meta.page >= meta.totalPages) return;
    dispatch(fetchAlerts({ params: buildParams(meta.page + 1), append: true }));
  };

  const markAllRead = async () => {
    setMarkAllStatus('loading');
    try {
      await alertApi.markAllAsRead();
      load();
    } finally {
      setMarkAllStatus('idle');
    }
  };

  if (isSuperAdmin && !isReady) {
    return (
      <View style={styles.centered}>
        <CompanyPicker />
        <Text style={styles.emptyText}>Select a company on the Dashboard first to view alerts.</Text>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <View style={styles.filters}>
        <Searchbar placeholder="Search title or message" value={searchInput} onChangeText={setSearchInput} style={styles.searchbar} />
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
            visible={severityMenuVisible}
            onDismiss={() => setSeverityMenuVisible(false)}
            anchor={
              <Button mode="outlined" compact onPress={() => setSeverityMenuVisible(true)}>
                {SEVERITY_FILTER_OPTIONS.find((o) => o.value === severity)?.label}
              </Button>
            }
          >
            {SEVERITY_FILTER_OPTIONS.map((option) => (
              <Menu.Item key={String(option.value)} title={option.label} onPress={() => { setSeverity(option.value); setSeverityMenuVisible(false); }} />
            ))}
          </Menu>
          <Menu
            visible={statusMenuVisible}
            onDismiss={() => setStatusMenuVisible(false)}
            anchor={
              <Button mode="outlined" compact onPress={() => setStatusMenuVisible(true)}>
                {STATUS_FILTER_OPTIONS.find((o) => o.value === alertStatus)?.label}
              </Button>
            }
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <Menu.Item key={String(option.value)} title={option.label} onPress={() => { setAlertStatus(option.value); setStatusMenuVisible(false); }} />
            ))}
          </Menu>
        </View>
        {canManage ? (
          <Button mode="text" compact onPress={markAllRead} loading={markAllStatus === 'loading'} style={styles.markAllButton}>
            Mark all as read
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
                <Text style={styles.emptyText}>No alerts found.</Text>
              </View>
            )
          }
          ListFooterComponent={status === 'loadingMore' ? <ActivityIndicator style={styles.footerLoader} /> : null}
          renderItem={({ item }) => (
            <Card
              style={[styles.card, item.status === 'unread' ? styles.unreadCard : null]}
              mode="outlined"
              onPress={() => navigation.navigate(ALERT_ROUTES.DETAIL, { alertId: item._id })}
            >
              <Card.Content>
                <View style={styles.cardHeader}>
                  <Text variant="titleMedium" style={styles.cardText} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <StatusBadge label={item.severity} tone={SEVERITY_TONE[item.severity]} />
                </View>
                <Text variant="bodySmall" style={styles.message} numberOfLines={2}>
                  {item.message}
                </Text>
                <View style={styles.cardFooter}>
                  <Text variant="bodySmall" style={styles.subText}>
                    {item.type} — {new Date(item.createdAt).toLocaleString()}
                  </Text>
                  <StatusBadge label={item.status} tone={ALERT_STATUS_TONE[item.status]} />
                </View>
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
    gap: 8,
  },
  searchbar: {
    elevation: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  markAllButton: {
    alignSelf: 'flex-start',
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 24,
    flexGrow: 1,
  },
  card: {
    marginBottom: 8,
  },
  unreadCard: {
    borderColor: '#1565C0',
    borderWidth: 1.5,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardText: {
    flexShrink: 1,
  },
  message: {
    opacity: 0.7,
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  subText: {
    opacity: 0.6,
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
