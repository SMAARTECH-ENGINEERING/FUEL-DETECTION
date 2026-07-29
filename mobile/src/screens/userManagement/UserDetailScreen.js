import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSelector } from 'react-redux';
import { Avatar, Button, Dialog, Divider, HelperText, Portal, Text } from 'react-native-paper';

import * as userApi from '../../api/userApi';
import StatusBadge from '../../components/StatusBadge';
import { ROLES } from '../../constants/roles';
import { USER_MANAGEMENT_ROUTES } from '../../navigation/routeNames';

const ADMIN_ROLES = [ROLES.COMPANY_ADMIN, ROLES.SUPER_ADMIN];

function DetailRow({ label, value }) {
  return (
    <View style={styles.row}>
      <Text variant="bodySmall" style={styles.rowLabel}>
        {label}
      </Text>
      <Text variant="bodyMedium">{value || '—'}</Text>
    </View>
  );
}

export default function UserDetailScreen({ route, navigation }) {
  const { user } = route.params;
  const currentUserId = useSelector((state) => state.auth.user?._id);
  const currentRole = useSelector((state) => state.auth.role);

  const [dialogVisible, setDialogVisible] = useState(false);
  const [actionStatus, setActionStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);

  const isSelf = user._id === currentUserId;
  const isTargetAdmin = ADMIN_ROLES.includes(user.role);
  // Mirrors server/src/services/user.service.js's assertManageable: only
  // super_admin can manage admin-role accounts; company_admin cannot touch
  // them even within their own company.
  const canManage = !isSelf && (currentRole === ROLES.SUPER_ADMIN || !isTargetAdmin);

  const toggleActive = async () => {
    setActionStatus('loading');
    setErrorMessage(null);
    try {
      if (user.isActive) {
        await userApi.deactivateUser(user._id);
      } else {
        await userApi.reactivateUser(user._id);
      }
      setDialogVisible(false);
      navigation.goBack();
    } catch (err) {
      setActionStatus('error');
      setErrorMessage(err.message);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Avatar.Text size={56} label={user.name?.slice(0, 2).toUpperCase() || '?'} />
        <Text variant="titleLarge" style={styles.name}>
          {user.name}
        </Text>
        <View style={styles.badgeRow}>
          <StatusBadge label={user.role.replace('_', ' ')} tone="info" />
          <StatusBadge label={user.isActive ? 'Active' : 'Inactive'} tone={user.isActive ? 'success' : 'danger'} />
        </View>
      </View>

      <Divider style={styles.divider} />

      <DetailRow label="Email" value={user.email} />
      <DetailRow label="Phone" value={user.phone} />
      <DetailRow label="Last Login" value={user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never'} />
      <DetailRow label="Joined" value={user.createdAt ? new Date(user.createdAt).toLocaleDateString() : null} />

      {canManage ? (
        <View style={styles.actions}>
          <Button
            mode="contained"
            icon="pencil-outline"
            onPress={() => navigation.navigate(USER_MANAGEMENT_ROUTES.EDIT, { user })}
          >
            Edit User
          </Button>
          <Button
            mode="outlined"
            icon={user.isActive ? 'account-off-outline' : 'account-check-outline'}
            textColor={user.isActive ? '#D32F2F' : undefined}
            onPress={() => setDialogVisible(true)}
          >
            {user.isActive ? 'Deactivate' : 'Reactivate'}
          </Button>
        </View>
      ) : isSelf ? (
        <Text style={styles.hint}>Edit your own account from Profile.</Text>
      ) : (
        <Text style={styles.hint}>You don't have permission to manage this account.</Text>
      )}

      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>{user.isActive ? 'Deactivate user?' : 'Reactivate user?'}</Dialog.Title>
          <Dialog.Content>
            <Text>
              {user.isActive
                ? `${user.name} will be signed out of all devices and won't be able to log in until reactivated.`
                : `${user.name} will be able to log in again.`}
            </Text>
            <HelperText type="error" visible={actionStatus === 'error'}>
              {errorMessage}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Cancel</Button>
            <Button onPress={toggleActive} loading={actionStatus === 'loading'}>
              Confirm
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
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
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  divider: {
    marginVertical: 20,
  },
  row: {
    marginBottom: 16,
  },
  rowLabel: {
    opacity: 0.6,
    marginBottom: 2,
  },
  actions: {
    marginTop: 12,
    gap: 12,
  },
  hint: {
    marginTop: 20,
    opacity: 0.6,
    textAlign: 'center',
  },
});
