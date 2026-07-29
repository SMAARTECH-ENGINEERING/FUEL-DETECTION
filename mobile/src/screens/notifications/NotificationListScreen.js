import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Button, Card, Menu, Text } from 'react-native-paper';

import { fetchNotifications, fetchUnreadCount } from '../../redux/slices/notificationSlice';
import * as notificationApi from '../../api/notificationApi';
import StatusBadge from '../../components/StatusBadge';
import { NOTIFICATION_CHANNEL_VALUES, NOTIFICATION_STATUS_VALUES } from '../../constants/notification';
import { DRAWER_ROUTES, TAB_ROUTES, ALERT_ROUTES } from '../../navigation/routeNames';

const SEVERITY_TONE = { low: 'neutral', medium: 'warning', high: 'danger' };
const STATUS_TONE = { pending: 'warning', sent: 'success', failed: 'danger' };

const CHANNEL_FILTER_OPTIONS = [
  { label: 'All channels', value: null },
  ...NOTIFICATION_CHANNEL_VALUES.map((v) => ({ label: v.replace('_', ' '), value: v })),
];
const STATUS_FILTER_OPTIONS = [
  { label: 'All statuses', value: null },
  ...NOTIFICATION_STATUS_VALUES.map((v) => ({ label: v, value: v })),
];
const READ_FILTER_OPTIONS = [
  { label: 'All', value: null },
  { label: 'Unread', value: false },
  { label: 'Read', value: true },
];

export default function NotificationListScreen({ navigation }) {
  const dispatch = useDispatch();
  const { items, meta, status, error, unreadCount } = useSelector((state) => state.notifications);

  const [channel, setChannel] = useState(null);
  const [notifStatus, setNotifStatus] = useState(null);
  const [read, setRead] = useState(null);
  const [channelMenuVisible, setChannelMenuVisible] = useState(false);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);
  const [readMenuVisible, setReadMenuVisible] = useState(false);
  const [markAllStatus, setMarkAllStatus] = useState('idle'); // idle | loading

  const buildParams = useCallback(
    (page = 1) => ({
      page,
      limit: 20,
      ...(channel ? { channel } : {}),
      ...(notifStatus ? { status: notifStatus } : {}),
      ...(read !== null ? { read } : {}),
    }),
    [channel, notifStatus, read]
  );

  const load = useCallback(() => {
    dispatch(fetchNotifications({ params: buildParams(1) }));
  }, [dispatch, buildParams]);

  useFocusEffect(
    useCallback(() => {
      load();
      dispatch(fetchUnreadCount());
    }, [load, dispatch])
  );

  const loadMore = () => {
    if (status === 'loadingMore' || !meta || meta.page >= meta.totalPages) return;
    dispatch(fetchNotifications({ params: buildParams(meta.page + 1), append: true }));
  };

  const markAllRead = async () => {
    setMarkAllStatus('loading');
    try {
      await notificationApi.markAllAsRead();
      load();
      dispatch(fetchUnreadCount());
    } finally {
      setMarkAllStatus('idle');
    }
  };

  const openNotification = async (notification) => {
    if (!notification.readAt) {
      try {
        await notificationApi.markAsRead(notification._id);
        dispatch(fetchUnreadCount());
        load();
      } catch {
        // Navigate regardless — a failed read-mark shouldn't block viewing the alert.
      }
    }
    // Crosses from this Drawer screen into the Alerts *tab*'s nested stack
    // (Drawer -> Home -> Tabs -> AlertsStack) — React Navigation resolves
    // route names it doesn't recognize locally by bubbling up to the parent
    // navigator, so this works even though Notifications and Alerts live in
    // entirely different branches of the navigation tree.
    navigation.navigate(DRAWER_ROUTES.HOME, {
      screen: TAB_ROUTES.ALERTS,
      params: { screen: ALERT_ROUTES.DETAIL, params: { alertId: notification.alert._id } },
    });
  };

  return (
    <View style={styles.flex}>
      <View style={styles.filters}>
        <View style={styles.filterRow}>
          <Menu
            visible={channelMenuVisible}
            onDismiss={() => setChannelMenuVisible(false)}
            anchor={
              <Button mode="outlined" compact onPress={() => setChannelMenuVisible(true)}>
                {CHANNEL_FILTER_OPTIONS.find((o) => o.value === channel)?.label}
              </Button>
            }
          >
            {CHANNEL_FILTER_OPTIONS.map((option) => (
              <Menu.Item key={String(option.value)} title={option.label} onPress={() => { setChannel(option.value); setChannelMenuVisible(false); }} />
            ))}
          </Menu>
          <Menu
            visible={statusMenuVisible}
            onDismiss={() => setStatusMenuVisible(false)}
            anchor={
              <Button mode="outlined" compact onPress={() => setStatusMenuVisible(true)}>
                {STATUS_FILTER_OPTIONS.find((o) => o.value === notifStatus)?.label}
              </Button>
            }
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <Menu.Item key={String(option.value)} title={option.label} onPress={() => { setNotifStatus(option.value); setStatusMenuVisible(false); }} />
            ))}
          </Menu>
          <Menu
            visible={readMenuVisible}
            onDismiss={() => setReadMenuVisible(false)}
            anchor={
              <Button mode="outlined" compact onPress={() => setReadMenuVisible(true)}>
                {READ_FILTER_OPTIONS.find((o) => o.value === read)?.label}
              </Button>
            }
          >
            {READ_FILTER_OPTIONS.map((option) => (
              <Menu.Item key={String(option.label)} title={option.label} onPress={() => { setRead(option.value); setReadMenuVisible(false); }} />
            ))}
          </Menu>
        </View>
        {unreadCount > 0 ? (
          <Button mode="text" compact onPress={markAllRead} loading={markAllStatus === 'loading'} style={styles.markAllButton}>
            Mark all as read ({unreadCount})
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
                <Text style={styles.emptyText}>No notifications yet.</Text>
              </View>
            )
          }
          ListFooterComponent={status === 'loadingMore' ? <ActivityIndicator style={styles.footerLoader} /> : null}
          renderItem={({ item }) => (
            <Card style={[styles.card, !item.readAt ? styles.unreadCard : null]} mode="outlined" onPress={() => openNotification(item)}>
              <Card.Content>
                <View style={styles.cardHeader}>
                  <Text variant="titleMedium" style={styles.cardText} numberOfLines={1}>
                    {item.alert?.title || 'Notification'}
                  </Text>
                  {item.alert?.severity ? <StatusBadge label={item.alert.severity} tone={SEVERITY_TONE[item.alert.severity]} /> : null}
                </View>
                <Text variant="bodySmall" style={styles.message} numberOfLines={2}>
                  {item.alert?.message}
                </Text>
                <View style={styles.cardFooter}>
                  <Text variant="bodySmall" style={styles.subText}>
                    {item.channel.replace('_', ' ')} — {new Date(item.createdAt).toLocaleString()}
                  </Text>
                  <StatusBadge label={item.status} tone={STATUS_TONE[item.status]} />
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
    gap: 4,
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
