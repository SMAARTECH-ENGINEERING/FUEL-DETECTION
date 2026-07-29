import { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  ActivityIndicator,
  Button,
  Dialog,
  Divider,
  HelperText,
  IconButton,
  List,
  Menu,
  Portal,
  Text,
} from 'react-native-paper';

import * as vehicleApi from '../../api/vehicleApi';
import * as driverApi from '../../api/driverApi';
import StatusBadge from '../../components/StatusBadge';
import getAssetUrl from '../../utils/getAssetUrl';
import useCompanyScope from '../../hooks/useCompanyScope';
import useUnits from '../../hooks/useUnits';
import { VEHICLE_ROUTES } from '../../navigation/routeNames';

const STATUS_TONE = { active: 'success', maintenance: 'warning', inactive: 'neutral', retired: 'danger' };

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

export default function VehicleDetailScreen({ route, navigation }) {
  const { params: companyParams } = useCompanyScope();
  const { formatDistance, formatVolume } = useUnits();
  const [vehicle, setVehicle] = useState(route.params.vehicle);

  const [photoMenuVisible, setPhotoMenuVisible] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('idle'); // idle | uploading | error
  const [uploadError, setUploadError] = useState(null);

  const [retireDialogVisible, setRetireDialogVisible] = useState(false);
  const [retireStatus, setRetireStatus] = useState('idle');
  const [retireError, setRetireError] = useState(null);

  const [assignDialogVisible, setAssignDialogVisible] = useState(false);
  const [drivers, setDrivers] = useState([]);
  const [driversStatus, setDriversStatus] = useState('idle'); // idle | loading | error
  const [assignStatus, setAssignStatus] = useState('idle');
  const [assignError, setAssignError] = useState(null);

  const isRetired = vehicle.status === 'retired';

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
      const updated = await vehicleApi.uploadVehiclePhoto(vehicle._id, result.assets[0]);
      setVehicle((prev) => ({ ...prev, photoUrl: updated.photoUrl }));
      setUploadStatus('idle');
    } catch (err) {
      setUploadStatus('error');
      setUploadError(err.message);
    }
  };

  const toggleRetired = async () => {
    setRetireStatus('loading');
    setRetireError(null);
    try {
      const updated = isRetired ? await vehicleApi.reactivateVehicle(vehicle._id) : await vehicleApi.retireVehicle(vehicle._id);
      setVehicle((prev) => ({ ...prev, status: updated.status }));
      setRetireDialogVisible(false);
      setRetireStatus('idle');
    } catch (err) {
      setRetireStatus('error');
      setRetireError(err.message);
    }
  };

  const openAssignDialog = async () => {
    setAssignDialogVisible(true);
    setDriversStatus('loading');
    try {
      const { data } = await driverApi.listDrivers({ status: 'active', limit: 100, ...companyParams });
      setDrivers(data.filter((d) => !d.assignedVehicle));
      setDriversStatus('idle');
    } catch {
      setDriversStatus('error');
    }
  };

  const confirmAssign = async (driver) => {
    setAssignStatus('loading');
    setAssignError(null);
    try {
      await vehicleApi.assignDriver(vehicle._id, driver._id);
      setVehicle((prev) => ({ ...prev, assignedDriver: driver }));
      setAssignDialogVisible(false);
      setAssignStatus('idle');
    } catch (err) {
      setAssignStatus('error');
      setAssignError(err.message);
    }
  };

  const unassign = async () => {
    setAssignStatus('loading');
    setAssignError(null);
    try {
      await vehicleApi.unassignDriver(vehicle._id);
      setVehicle((prev) => ({ ...prev, assignedDriver: null }));
      setAssignStatus('idle');
    } catch (err) {
      setAssignStatus('error');
      setAssignError(err.message);
    }
  };

  const photoUri = getAssetUrl(vehicle.photoUrl);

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
        <Text variant="titleLarge">{vehicle.registrationNumber}</Text>
        <View style={styles.badgeRow}>
          <StatusBadge label={vehicle.status} tone={STATUS_TONE[vehicle.status]} />
          <StatusBadge label={vehicle.fuelType} tone="info" />
        </View>
      </View>

      <Divider style={styles.divider} />

      <DetailRow label="Make / Model" value={`${vehicle.make} ${vehicle.model}`} />
      <DetailRow label="Year" value={vehicle.year} />
      <DetailRow label="Color" value={vehicle.color} />
      <DetailRow label="VIN" value={vehicle.vin} />
      <DetailRow label="Fuel Tank Capacity" value={formatVolume(vehicle.fuelTankCapacity)} />
      <DetailRow label="Odometer" value={vehicle.odometerReading != null ? formatDistance(vehicle.odometerReading) : null} />
      <DetailRow
        label="Purchase Date"
        value={vehicle.purchaseDate ? new Date(vehicle.purchaseDate).toLocaleDateString() : null}
      />
      <DetailRow
        label="Insurance Expiry"
        value={vehicle.insuranceExpiry ? new Date(vehicle.insuranceExpiry).toLocaleDateString() : null}
      />
      <DetailRow
        label="Registration Expiry"
        value={vehicle.registrationExpiry ? new Date(vehicle.registrationExpiry).toLocaleDateString() : null}
      />

      <Divider style={styles.divider} />

      <Text variant="titleMedium" style={styles.sectionTitle}>
        Assigned Driver
      </Text>
      {vehicle.assignedDriver ? (
        <List.Item
          title={vehicle.assignedDriver.user?.name || 'Driver'}
          description={vehicle.assignedDriver.user?.email}
          left={(props) => <List.Icon {...props} icon="account" />}
          right={() => (
            <Button compact onPress={unassign} loading={assignStatus === 'loading'}>
              Unassign
            </Button>
          )}
        />
      ) : (
        <Button mode="outlined" icon="account-plus-outline" onPress={openAssignDialog} style={styles.assignButton}>
          Assign Driver
        </Button>
      )}
      <HelperText type="error" visible={!!assignError}>
        {assignError}
      </HelperText>

      <View style={styles.actions}>
        <Button
          mode="contained"
          icon="pencil-outline"
          onPress={() => navigation.navigate(VEHICLE_ROUTES.EDIT, { vehicle })}
        >
          Edit Vehicle
        </Button>
        <Button
          mode="outlined"
          icon={isRetired ? 'truck-check-outline' : 'truck-remove-outline'}
          textColor={isRetired ? undefined : '#D32F2F'}
          onPress={() => setRetireDialogVisible(true)}
        >
          {isRetired ? 'Reactivate Vehicle' : 'Retire Vehicle'}
        </Button>
      </View>

      <Portal>
        <Dialog visible={retireDialogVisible} onDismiss={() => setRetireDialogVisible(false)}>
          <Dialog.Title>{isRetired ? 'Reactivate vehicle?' : 'Retire vehicle?'}</Dialog.Title>
          <Dialog.Content>
            <Text>
              {isRetired
                ? `${vehicle.registrationNumber} will become active again.`
                : `${vehicle.registrationNumber} will be marked retired and excluded from active fleet views.`}
            </Text>
            <HelperText type="error" visible={retireStatus === 'error'}>
              {retireError}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRetireDialogVisible(false)}>Cancel</Button>
            <Button onPress={toggleRetired} loading={retireStatus === 'loading'}>
              Confirm
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={assignDialogVisible} onDismiss={() => setAssignDialogVisible(false)}>
          <Dialog.Title>Assign Driver</Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScrollArea}>
            {driversStatus === 'loading' ? (
              <ActivityIndicator style={styles.dialogLoader} />
            ) : driversStatus === 'error' ? (
              <Text style={styles.errorText}>Failed to load drivers.</Text>
            ) : drivers.length === 0 ? (
              <Text style={styles.emptyText}>No unassigned active drivers available.</Text>
            ) : (
              <ScrollView>
                {drivers.map((driver) => (
                  <List.Item
                    key={driver._id}
                    title={driver.user?.name || 'Driver'}
                    description={driver.user?.email}
                    onPress={() => confirmAssign(driver)}
                    left={(props) => <List.Icon {...props} icon="account" />}
                  />
                ))}
              </ScrollView>
            )}
            <HelperText type="error" visible={assignStatus === 'error'}>
              {assignError}
            </HelperText>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setAssignDialogVisible(false)}>Cancel</Button>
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
    width: '100%',
    height: 180,
    borderRadius: 12,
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
    right: 8,
    bottom: 8,
  },
  header: {
    alignItems: 'center',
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
  sectionTitle: {
    marginBottom: 8,
  },
  assignButton: {
    alignSelf: 'flex-start',
  },
  actions: {
    marginTop: 20,
    gap: 12,
  },
  dialogScrollArea: {
    maxHeight: 320,
  },
  dialogLoader: {
    marginVertical: 24,
  },
  errorText: {
    color: '#D32F2F',
    textAlign: 'center',
    marginVertical: 12,
  },
  emptyText: {
    opacity: 0.6,
    textAlign: 'center',
    marginVertical: 12,
  },
});
