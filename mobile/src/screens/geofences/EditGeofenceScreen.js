import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Chip,
  Dialog,
  HelperText,
  List,
  Menu,
  Portal,
  Text,
  TextInput,
} from 'react-native-paper';

import * as geofenceApi from '../../api/geofenceApi';
import * as vehicleApi from '../../api/vehicleApi';
import useCompanyScope from '../../hooks/useCompanyScope';
import GeofenceShapeEditor from '../../components/GeofenceShapeEditor';
import { GEOFENCE_ALERT_ON_VALUES, GEOFENCE_APPLIES_TO_VALUES, GEOFENCE_TYPE_VALUES } from '../../constants/geofence';
import { GEOFENCE_ROUTES } from '../../navigation/routeNames';

export default function EditGeofenceScreen({ route, navigation }) {
  const { geofence } = route.params;
  const { params: companyParams } = useCompanyScope();

  const [name, setName] = useState(geofence.name);
  const [type, setType] = useState(geofence.type);
  const [center, setCenter] = useState(geofence.center || null);
  const [radiusKm, setRadiusKm] = useState(geofence.radiusKm || null);
  const [polygon, setPolygon] = useState(geofence.polygon || []);
  const [appliesTo, setAppliesTo] = useState(geofence.appliesTo);
  const [alertOn, setAlertOn] = useState(geofence.alertOn);
  const [selectedVehicles, setSelectedVehicles] = useState([]);
  const [initialVehiclesLoaded, setInitialVehiclesLoaded] = useState(geofence.appliesTo !== 'specific_vehicles');

  const [typeMenuVisible, setTypeMenuVisible] = useState(false);
  const [appliesToMenuVisible, setAppliesToMenuVisible] = useState(false);
  const [alertOnMenuVisible, setAlertOnMenuVisible] = useState(false);
  const [vehicleDialogVisible, setVehicleDialogVisible] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [vehiclesStatus, setVehiclesStatus] = useState('idle'); // idle | loading | error

  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);

  const region =
    type === 'circle' && center
      ? { latitude: center.lat, longitude: center.lng, latitudeDelta: 0.1, longitudeDelta: 0.1 }
      : type === 'polygon' && polygon.length
      ? { latitude: polygon[0].lat, longitude: polygon[0].lng, latitudeDelta: 0.1, longitudeDelta: 0.1 }
      : undefined;

  const fetchVehicles = async () => {
    setVehiclesStatus('loading');
    try {
      const { data } = await vehicleApi.listVehicles({ limit: 100, ...companyParams });
      setVehicles(data);
      setVehiclesStatus('idle');
      return data;
    } catch {
      setVehiclesStatus('error');
      return [];
    }
  };

  const openVehicleDialog = async () => {
    setVehicleDialogVisible(true);
    const list = vehicles.length > 0 ? vehicles : await fetchVehicles();

    if (!initialVehiclesLoaded) {
      const preselected = list.filter((v) => (geofence.vehicles || []).includes(v._id));
      setSelectedVehicles(preselected);
      setInitialVehiclesLoaded(true);
    }
  };

  const toggleVehicle = (vehicle) => {
    setSelectedVehicles((prev) =>
      prev.some((v) => v._id === vehicle._id) ? prev.filter((v) => v._id !== vehicle._id) : [...prev, vehicle]
    );
  };

  const validate = () => {
    if (!name.trim()) return 'Name is required.';
    if (type === 'circle') {
      if (!center) return 'Tap the map to place the circle center.';
      if (!radiusKm || radiusKm <= 0) return 'Enter a radius greater than 0.';
    } else if (polygon.length < 3) {
      return 'Add at least 3 points to the polygon.';
    }
    if (appliesTo === 'specific_vehicles' && selectedVehicles.length === 0 && !geofence.vehicles?.length) {
      return 'Select at least one vehicle.';
    }
    return null;
  };

  const onSubmit = async () => {
    const validationError = validate();
    if (validationError) {
      setStatus('error');
      setErrorMessage(validationError);
      return;
    }

    setStatus('loading');
    setErrorMessage(null);
    try {
      const updated = await geofenceApi.updateGeofence(geofence._id, {
        name: name.trim(),
        type,
        ...(type === 'circle' ? { center, radiusKm } : { polygon }),
        appliesTo,
        ...(appliesTo === 'specific_vehicles'
          ? { vehicles: (selectedVehicles.length > 0 ? selectedVehicles.map((v) => v._id) : geofence.vehicles) }
          : {}),
        alertOn,
      });
      navigation.navigate(GEOFENCE_ROUTES.DETAIL, { geofence: updated });
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TextInput label="Name" value={name} onChangeText={setName} style={styles.field} />

        <Menu
          visible={typeMenuVisible}
          onDismiss={() => setTypeMenuVisible(false)}
          anchor={
            <Button mode="outlined" onPress={() => setTypeMenuVisible(true)} style={styles.pickerButton}>
              Type: {type}
            </Button>
          }
        >
          {GEOFENCE_TYPE_VALUES.map((option) => (
            <Menu.Item
              key={option}
              title={option}
              onPress={() => {
                setType(option);
                setTypeMenuVisible(false);
              }}
            />
          ))}
        </Menu>

        <GeofenceShapeEditor
          type={type}
          center={center}
          radiusKm={radiusKm}
          onChangeCenter={setCenter}
          onChangeRadiusKm={setRadiusKm}
          polygon={polygon}
          onChangePolygon={setPolygon}
          initialRegion={region}
        />

        <Menu
          visible={appliesToMenuVisible}
          onDismiss={() => setAppliesToMenuVisible(false)}
          anchor={
            <Button mode="outlined" onPress={() => setAppliesToMenuVisible(true)} style={styles.pickerButton}>
              Applies To: {appliesTo === 'all_vehicles' ? 'All vehicles' : 'Specific vehicles'}
            </Button>
          }
        >
          {GEOFENCE_APPLIES_TO_VALUES.map((option) => (
            <Menu.Item
              key={option}
              title={option === 'all_vehicles' ? 'All vehicles' : 'Specific vehicles'}
              onPress={() => {
                setAppliesTo(option);
                setAppliesToMenuVisible(false);
              }}
            />
          ))}
        </Menu>

        {appliesTo === 'specific_vehicles' ? (
          <View style={styles.vehiclesSection}>
            <Button mode="outlined" compact onPress={openVehicleDialog} style={styles.vehiclesButton}>
              Select Vehicles
            </Button>
            <View style={styles.chipRow}>
              {(selectedVehicles.length > 0 ? selectedVehicles : []).map((v) => (
                <Chip key={v._id} onClose={() => toggleVehicle(v)} style={styles.chip}>
                  {v.registrationNumber}
                </Chip>
              ))}
              {selectedVehicles.length === 0 && geofence.vehicles?.length ? (
                <Text variant="bodySmall" style={styles.hint}>
                  {geofence.vehicles.length} vehicle(s) currently selected — tap "Select Vehicles" to change.
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        <Menu
          visible={alertOnMenuVisible}
          onDismiss={() => setAlertOnMenuVisible(false)}
          anchor={
            <Button mode="outlined" onPress={() => setAlertOnMenuVisible(true)} style={styles.pickerButton}>
              Alerts On: {alertOn}
            </Button>
          }
        >
          {GEOFENCE_ALERT_ON_VALUES.map((option) => (
            <Menu.Item
              key={option}
              title={option}
              onPress={() => {
                setAlertOn(option);
                setAlertOnMenuVisible(false);
              }}
            />
          ))}
        </Menu>

        <HelperText type="error" visible={status === 'error'}>
          {errorMessage}
        </HelperText>

        <Button mode="contained" onPress={onSubmit} loading={status === 'loading'} disabled={status === 'loading'} style={styles.submitButton}>
          Save Changes
        </Button>
      </ScrollView>

      <Portal>
        <Dialog visible={vehicleDialogVisible} onDismiss={() => setVehicleDialogVisible(false)}>
          <Dialog.Title>Select Vehicles</Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScrollArea}>
            {vehiclesStatus === 'loading' ? (
              <ActivityIndicator style={styles.dialogLoader} />
            ) : vehiclesStatus === 'error' ? (
              <Text style={styles.dialogErrorText}>Failed to load vehicles.</Text>
            ) : (
              <ScrollView>
                {vehicles.map((vehicle) => {
                  const isSelected = selectedVehicles.some((v) => v._id === vehicle._id);
                  return (
                    <List.Item
                      key={vehicle._id}
                      title={vehicle.registrationNumber}
                      description={`${vehicle.make} ${vehicle.model}`}
                      onPress={() => toggleVehicle(vehicle)}
                      left={(props) => <List.Icon {...props} icon={isSelected ? 'checkbox-marked' : 'checkbox-blank-outline'} />}
                    />
                  );
                })}
              </ScrollView>
            )}
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setVehicleDialogVisible(false)}>Done</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    padding: 20,
  },
  field: {
    marginBottom: 16,
  },
  pickerButton: {
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  vehiclesSection: {
    marginBottom: 16,
  },
  vehiclesButton: {
    alignSelf: 'flex-start',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
    alignItems: 'center',
  },
  chip: {
    marginBottom: 4,
  },
  hint: {
    opacity: 0.6,
  },
  submitButton: {
    marginTop: 8,
    marginBottom: 32,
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
