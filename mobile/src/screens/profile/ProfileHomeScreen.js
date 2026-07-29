import { ScrollView, StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Avatar, Button, Divider, List, Text } from 'react-native-paper';

import { logoutUser } from '../../redux/slices/authSlice';
import { ROLES } from '../../constants/roles';
import { PROFILE_ROUTES } from '../../navigation/routeNames';

// No self-service way to show driver-specific (license) info here — the
// `driver` role has no `driver:read` permission and there's no `/drivers/me`
// endpoint, so a driver can't look up their own Driver profile id at all.
// See README "Known items".
const COMPANY_VISIBLE_ROLES = [ROLES.COMPANY_ADMIN, ROLES.FLEET_MANAGER];

export default function ProfileHomeScreen({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const role = useSelector((state) => state.auth.role);

  const showCompanySection = COMPANY_VISIBLE_ROLES.includes(role);
  const hasCompany = !!user?.company;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Avatar.Text size={72} label={user?.name?.slice(0, 2).toUpperCase() || '?'} />
        <Text variant="titleLarge" style={styles.name}>
          {user?.name}
        </Text>
        <Text variant="bodyMedium" style={styles.role}>
          {role?.replace('_', ' ')}
        </Text>
      </View>

      <Divider style={styles.divider} />

      <List.Item title="Email" description={user?.email} left={(props) => <List.Icon {...props} icon="email-outline" />} />
      <List.Item title="Phone" description={user?.phone || 'Not set'} left={(props) => <List.Icon {...props} icon="phone-outline" />} />
      <List.Item
        title="Last Login"
        description={user?.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never'}
        left={(props) => <List.Icon {...props} icon="clock-outline" />}
      />

      <Divider style={styles.divider} />

      <View style={styles.actions}>
        <Button mode="contained" icon="account-edit-outline" onPress={() => navigation.navigate(PROFILE_ROUTES.EDIT)}>
          Edit Profile
        </Button>
        <Button mode="outlined" icon="lock-reset" onPress={() => navigation.navigate(PROFILE_ROUTES.CHANGE_PASSWORD)}>
          Change Password
        </Button>
        {showCompanySection ? (
          <Button mode="outlined" icon="domain" onPress={() => navigation.navigate(PROFILE_ROUTES.COMPANY)}>
            {hasCompany ? 'Company Details' : 'Create Company'}
          </Button>
        ) : null}
        <Button mode="text" icon="logout" textColor="#D32F2F" onPress={() => dispatch(logoutUser())}>
          Logout
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
  },
  name: {
    marginTop: 12,
  },
  role: {
    opacity: 0.6,
    textTransform: 'capitalize',
  },
  divider: {
    marginVertical: 20,
  },
  actions: {
    gap: 12,
  },
});
