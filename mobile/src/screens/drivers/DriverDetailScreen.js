import { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Button, Dialog, Divider, HelperText, IconButton, Menu, Portal, Text } from 'react-native-paper';

import * as driverApi from '../../api/driverApi';
import StatusBadge from '../../components/StatusBadge';
import getAssetUrl from '../../utils/getAssetUrl';
import { DRIVER_ROUTES } from '../../navigation/routeNames';

const STATUS_TONE = { active: 'success', on_leave: 'warning', suspended: 'danger', terminated: 'neutral' };

function DetailRow({ label, value }) {
  return (
    <View style={styles.row}>
      <Text variant="bodySmall" style={styles.rowLabel}>
        {label}
      </Text>
      <Text variant="bodyMedium">{value ?? '—'}</Text>
    </View>
  );
}

export default function DriverDetailScreen({ route, navigation }) {
  const [driver, setDriver] = useState(route.params.driver);

  const [photoMenuVisible, setPhotoMenuVisible] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('idle'); // idle | uploading | error
  const [uploadError, setUploadError] = useState(null);

  const [statusDialogVisible, setStatusDialogVisible] = useState(false);
  const [statusActionStatus, setStatusActionStatus] = useState('idle'); // idle | loading | error
  const [statusActionError, setStatusActionError] = useState(null);

  const isTerminated = driver.status === 'terminated';
  const address = driver.address || {};
  const emergencyContact = driver.emergencyContact || {};

  const pickAndUpload = async (source) => {
    setPhotoMenuVisible(false);
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setUploadStatus('error');
      setUploadError('Permission denied. Enable photo access in your device settings.');
      return;
    }

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });

    if (result.canceled) return;

    setUploadStatus('uploading');
    setUploadError(null);
    try {
      const updated = await driverApi.uploadDriverPhoto(driver._id, result.assets[0]);
      setDriver((prev) => ({ ...prev, photoUrl: updated.photoUrl }));
      setUploadStatus('idle');
    } catch (err) {
      setUploadStatus('error');
      setUploadError(err.message);
    }
  };

  const toggleTerminated = async () => {
    setStatusActionStatus('loading');
    setStatusActionError(null);
    try {
      const updated = isTerminated ? await driverApi.reactivateDriver(driver._id) : await driverApi.terminateDriver(driver._id);
      setDriver((prev) => ({ ...prev, status: updated.status }));
      setStatusDialogVisible(false);
      setStatusActionStatus('idle');
    } catch (err) {
      setStatusActionStatus('error');
      setStatusActionError(err.message);
    }
  };

  const photoUri = getAssetUrl(driver.photoUrl);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.photoWrap}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.photo} />
        ) : (
          <View style={[styles.photo, styles.photoPlaceholder]}>
            <Text style={styles.photoPlaceholderText}>No photo</Text>
          </View>
        )}
        <Menu
          visible={photoMenuVisible}
          onDismiss={() => setPhotoMenuVisible(false)}
          anchor={
            <IconButton
              icon="camera"
              mode="contained"
              style={styles.photoButton}
              loading={uploadStatus === 'uploading'}
              onPress={() => setPhotoMenuVisible(true)}
            />
          }
        >
          <Menu.Item title="Take Photo" leadingIcon="camera" onPress={() => pickAndUpload('camera')} />
          <Menu.Item title="Choose from Library" leadingIcon="image" onPress={() => pickAndUpload('library')} />
        </Menu>
      </View>
      <HelperText type="error" visible={uploadStatus === 'error'}>
        {uploadError}
      </HelperText>

      <View style={styles.header}>
        <Text variant="titleLarge">{driver.user?.name || 'Driver'}</Text>
        <StatusBadge label={driver.status.replace('_', ' ')} tone={STATUS_TONE[driver.status]} />
      </View>

      <Divider style={styles.divider} />

      <DetailRow label="Email" value={driver.user?.email} />
      <DetailRow label="Phone" value={driver.user?.phone} />
      <DetailRow label="License Number" value={driver.licenseNumber} />
      <DetailRow label="License Class" value={driver.licenseClass} />
      <DetailRow label="License Expiry" value={driver.licenseExpiry ? new Date(driver.licenseExpiry).toLocaleDateString() : null} />
      <DetailRow label="Date of Birth" value={driver.dateOfBirth ? new Date(driver.dateOfBirth).toLocaleDateString() : null} />
      <DetailRow
        label="Address"
        value={[address.street, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(', ') || null}
      />
      <DetailRow
        label="Emergency Contact"
        value={emergencyContact.name ? `${emergencyContact.name}${emergencyContact.phone ? ` — ${emergencyContact.phone}` : ''}` : null}
      />
      <DetailRow label="Assigned Vehicle" value={driver.assignedVehicle?.registrationNumber || 'None'} />
      {driver.assignedVehicle ? (
        <Text style={styles.hint}>Manage vehicle assignment from Vehicle Management.</Text>
      ) : null}

      <View style={styles.actions}>
        <Button
          mode="contained"
          icon="pencil-outline"
          onPress={() => navigation.navigate(DRIVER_ROUTES.EDIT, { driver })}
        >
          Edit Driver
        </Button>
        <Button
          mode="outlined"
          icon={isTerminated ? 'account-check-outline' : 'account-off-outline'}
          textColor={isTerminated ? undefined : '#D32F2F'}
          onPress={() => setStatusDialogVisible(true)}
        >
          {isTerminated ? 'Reactivate Driver' : 'Terminate Driver'}
        </Button>
      </View>

      <Portal>
        <Dialog visible={statusDialogVisible} onDismiss={() => setStatusDialogVisible(false)}>
          <Dialog.Title>{isTerminated ? 'Reactivate driver?' : 'Terminate driver?'}</Dialog.Title>
          <Dialog.Content>
            <Text>
              {isTerminated
                ? `${driver.user?.name || 'This driver'} will be marked active again.`
                : `${driver.user?.name || 'This driver'} will be marked terminated. This does not deactivate their user account — do that from User Management if needed.`}
            </Text>
            <HelperText type="error" visible={statusActionStatus === 'error'}>
              {statusActionError}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setStatusDialogVisible(false)}>Cancel</Button>
            <Button onPress={toggleTerminated} loading={statusActionStatus === 'loading'}>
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
  photoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E0E0E0',
  },
  photoPlaceholderText: {
    opacity: 0.5,
  },
  photoButton: {
    position: 'absolute',
    right: -4,
    bottom: -4,
  },
  header: {
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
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
  hint: {
    opacity: 0.6,
    marginTop: -8,
    marginBottom: 16,
  },
  actions: {
    marginTop: 12,
    gap: 12,
  },
});
