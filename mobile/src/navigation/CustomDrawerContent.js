import { StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import { Avatar, Badge, Button, Divider, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { logoutUser } from '../redux/slices/authSlice';
import { DRAWER_ROUTES } from './routeNames';

export default function CustomDrawerContent(props) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const role = useSelector((state) => state.auth.role);
  const unreadCount = useSelector((state) => state.notifications.unreadCount);

  return (
    <View style={styles.container}>
      <DrawerContentScrollView {...props} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Avatar.Icon size={48} icon="account" />
          <Text variant="titleMedium" style={styles.nameText}>
            {user?.name}
          </Text>
          <Text variant="bodySmall" style={styles.roleText}>
            {role?.replace('_', ' ')}
          </Text>
        </View>
        <Divider />
        {props.state.routes.map((route, index) => {
          const item = props.items.find((navItem) => navItem.route === route.name);
          if (!item) return null;
          const focused = props.state.index === index;
          const showUnreadBadge = route.name === DRAWER_ROUTES.NOTIFICATIONS && unreadCount > 0;
          return (
            <DrawerItem
              key={route.key}
              label={({ color }) => (
                <View style={styles.labelRow}>
                  <Text style={{ color }}>{item.label}</Text>
                  {showUnreadBadge ? <Badge style={styles.unreadBadge}>{unreadCount}</Badge> : null}
                </View>
              )}
              focused={focused}
              icon={({ color, size }) => <MaterialCommunityIcons name={item.icon} color={color} size={size} />}
              onPress={() => props.navigation.navigate(route.name)}
            />
          );
        })}
      </DrawerContentScrollView>
      <Divider />
      <Button style={styles.logoutButton} icon="logout" mode="outlined" onPress={() => dispatch(logoutUser())}>
        Logout
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 0,
  },
  header: {
    padding: 16,
    alignItems: 'flex-start',
  },
  nameText: {
    marginTop: 8,
  },
  roleText: {
    opacity: 0.6,
    textTransform: 'capitalize',
  },
  logoutButton: {
    margin: 16,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  unreadBadge: {
    marginLeft: 8,
  },
});
