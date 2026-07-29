import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {
  ActivityIndicator,
  Button,
  Dialog,
  Divider,
  HelperText,
  List,
  Portal,
  Text,
} from 'react-native-paper';

import * as deviceApi from '../../api/deviceApi';
import * as vehicleApi from '../../api/vehicleApi';
import StatusBadge from '../../components/StatusBadge';
import useCompanyScope from '../../hooks/useCompanyScope';
import { DEVICE_ROUTES } from '../../navigation/routeNames';

const STATUS_TONE = { active: 'success', inactive: 'neutral', maintenance: 'warning', faulty: 'danger', decommissioned: 'neutral' };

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

export default function DeviceDetailScreen({ route, navigation }) {
  const { params: companyParams } = useCompanyScope();
  const [device, setDevice] = useState(route.params.device);

  const [decommissionDialogVisible, setDecommissionDialogVisible] = useState(false);
  const [decommissionStatus, setDecommissionStatus] = useState('idle');
  const [decommissionError, setDecommissionError] = useState(null);

  const [installDialogVisible, setInstallDialogVisible] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [vehiclesStatus, setVehiclesStatus] = useState('idle'); // idle | loading | error
  const [installStatus, setInstallStatus] = useState('idle');
  const [installError, setInstallError] = useState(null);

  const [apiKeyConfirmVisible, setApiKeyConfirmVisible] = useState(false);
  const [apiKeyRevealVisible, setApiKeyRevealVisible] = useState(false);
  const [apiKeyStatus, setApiKeyStatus] = useState('idle'); // idle | loading | error
  const [apiKeyError, setApiKeyError] = useState(null);
  const [generatedApiKey, setGeneratedApiKey] = useState(null);
  const [copied, setCopied] = useState(false);

  const isDecommissioned = device.status === 'decommissioned';

  const toggleDecommissioned = async () => {
    setDecommissionStatus('loading');
    setDecommissionError(null);
    try {
      const updated = isDecommissioned
        ? await deviceApi.reactivateDevice(device._id)
        : await deviceApi.decommissionDevice(device._id);
      setDevice((prev) => ({ ...prev, status: updated.status }));
      setDecommissionDialogVisible(false);
      setDecommissionStatus('idle');
    } catch (err) {
      setDecommissionStatus('error');
      setDecommissionError(err.message);
    }
  };

  const openInstallDialog = async () => {
    setInstallDialogVisible(true);
    setVehiclesStatus('loading');
    try {
      const { data } = await vehicleApi.listVehicles({ status: 'active', limit: 100, ...companyParams });
      setVehicles(data);
      setVehiclesStatus('idle');
    } catch {
      setVehiclesStatus('error');
    }
  };

  const confirmInstall = async (vehicle) => {
    setInstallStatus('loading');
    setInstallError(null);
    try {
      await deviceApi.installDevice(device._id, vehicle._id);
      setDevice((prev) => ({ ...prev, vehicle }));
      setInstallDialogVisible(false);
      setInstallStatus('idle');
    } catch (err) {
      setInstallStatus('error');
      setInstallError(err.message);
    }
  };

  const uninstall = async () => {
    setInstallStatus('loading');
    setInstallError(null);
    try {
      await deviceApi.uninstallDevice(device._id);
      setDevice((prev) => ({ ...prev, vehicle: null }));
      setInstallStatus('idle');
    } catch (err) {
      setInstallStatus('error');
      setInstallError(err.message);
    }
  };

  const confirmGenerateApiKey = async () => {
    setApiKeyStatus('loading');
    setApiKeyError(null);
    try {
      const rawKey = await deviceApi.generateApiKey(device._id);
      setDevice((prev) => ({ ...prev, apiKeyGeneratedAt: new Date().toISOString() }));
      setGeneratedApiKey(rawKey);
      setApiKeyConfirmVisible(false);
      setApiKeyRevealVisible(true);
      setApiKeyStatus('idle');
    } catch (err) {
      setApiKeyStatus('error');
      setApiKeyError(err.message);
    }
  };

  const copyApiKey = async () => {
    await Clipboard.setStringAsync(generatedApiKey);
    setCopied(true);
  };

  const closeApiKeyReveal = () => {
    setApiKeyRevealVisible(false);
    setGeneratedApiKey(null);
    setCopied(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text variant="titleLarge">{device.serialNumber}</Text>
        <View style={styles.badgeRow}>
          <StatusBadge label={device.status} tone={STATUS_TONE[device.status]} />
          <StatusBadge label={device.deviceType.replace('_', ' ')} tone="info" />
        </View>
      </View>

      <Divider style={styles.divider} />

      <DetailRow label="IMEI" value={device.imei} />
      <DetailRow label="SIM Number" value={device.simNumber} />
      <DetailRow label="Manufacturer" value={device.manufacturer} />
      <DetailRow label="Model" value={device.model} />
      <DetailRow label="Firmware Version" value={device.firmwareVersion} />
      <DetailRow
        label="API Key"
        value={device.apiKeyGeneratedAt ? `Generated ${new Date(device.apiKeyGeneratedAt).toLocaleString()}` : 'Never generated'}
      />

      <Divider style={styles.divider} />

      <Text variant="titleMedium" style={styles.sectionTitle}>
        Installed Vehicle
      </Text>
      {device.vehicle ? (
        <List.Item
          title={device.vehicle.registrationNumber}
          description={[device.vehicle.make, device.vehicle.model].filter(Boolean).join(' ')}
          left={(props) => <List.Icon {...props} icon="truck-outline" />}
          right={() => (
            <Button compact onPress={uninstall} loading={installStatus === 'loading'}>
              Uninstall
            </Button>
          )}
        />
      ) : (
        <Button mode="outlined" icon="truck-plus-outline" onPress={openInstallDialog} style={styles.installButton}>
          Install into Vehicle
        </Button>
      )}
      <HelperText type="error" visible={!!installError}>
        {installError}
      </HelperText>

      <View style={styles.actions}>
        <Button
          mode="contained"
          icon="pencil-outline"
          onPress={() => navigation.navigate(DEVICE_ROUTES.EDIT, { device })}
        >
          Edit Device
        </Button>
        <Button mode="outlined" icon="key-outline" onPress={() => setApiKeyConfirmVisible(true)}>
          Generate API Key
        </Button>
        <Button
          mode="outlined"
          icon={isDecommissioned ? 'chip' : 'close-circle-outline'}
          textColor={isDecommissioned ? undefined : '#D32F2F'}
          onPress={() => setDecommissionDialogVisible(true)}
        >
          {isDecommissioned ? 'Reactivate Device' : 'Decommission Device'}
        </Button>
      </View>

      <Portal>
        <Dialog visible={decommissionDialogVisible} onDismiss={() => setDecommissionDialogVisible(false)}>
          <Dialog.Title>{isDecommissioned ? 'Reactivate device?' : 'Decommission device?'}</Dialog.Title>
          <Dialog.Content>
            <Text>
              {isDecommissioned
                ? `${device.serialNumber} will become active again.`
                : `${device.serialNumber} will be marked decommissioned and excluded from active fleet views.`}
            </Text>
            <HelperText type="error" visible={decommissionStatus === 'error'}>
              {decommissionError}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDecommissionDialogVisible(false)}>Cancel</Button>
            <Button onPress={toggleDecommissioned} loading={decommissionStatus === 'loading'}>
              Confirm
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={installDialogVisible} onDismiss={() => setInstallDialogVisible(false)}>
          <Dialog.Title>Install into Vehicle</Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScrollArea}>
            {vehiclesStatus === 'loading' ? (
              <ActivityIndicator style={styles.dialogLoader} />
            ) : vehiclesStatus === 'error' ? (
              <Text style={styles.dialogErrorText}>Failed to load vehicles.</Text>
            ) : vehicles.length === 0 ? (
              <Text style={styles.dialogEmptyText}>No active vehicles available.</Text>
            ) : (
              <ScrollView>
                {vehicles.map((vehicle) => (
                  <List.Item
                    key={vehicle._id}
                    title={vehicle.registrationNumber}
                    description={`${vehicle.make} ${vehicle.model}`}
                    onPress={() => confirmInstall(vehicle)}
                    left={(props) => <List.Icon {...props} icon="truck-outline" />}
                  />
                ))}
              </ScrollView>
            )}
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setInstallDialogVisible(false)}>Cancel</Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={apiKeyConfirmVisible} onDismiss={() => setApiKeyConfirmVisible(false)}>
          <Dialog.Title>Generate new API key?</Dialog.Title>
          <Dialog.Content>
            <Text>
              This replaces any existing API key for this device — the previous key stops working immediately. The
              new key is shown once and cannot be retrieved again.
            </Text>
            <HelperText type="error" visible={apiKeyStatus === 'error'}>
              {apiKeyError}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setApiKeyConfirmVisible(false)}>Cancel</Button>
            <Button onPress={confirmGenerateApiKey} loading={apiKeyStatus === 'loading'}>
              Generate
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={apiKeyRevealVisible} dismissable={false}>
          <Dialog.Title>New API Key</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.apiKeyText} selectable>
              {generatedApiKey}
            </Text>
            <Text style={styles.apiKeyWarning}>
              Copy this now and store it securely — it will not be shown again after you close this dialog.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={copyApiKey} icon={copied ? 'check' : 'content-copy'}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button onPress={closeApiKeyReveal}>Done</Button>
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
  installButton: {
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
  dialogErrorText: {
    color: '#D32F2F',
    textAlign: 'center',
    marginVertical: 12,
  },
  dialogEmptyText: {
    opacity: 0.6,
    textAlign: 'center',
    marginVertical: 12,
  },
  apiKeyText: {
    fontFamily: 'monospace',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#0000000F',
  },
  apiKeyWarning: {
    marginTop: 12,
    color: '#D32F2F',
  },
});
