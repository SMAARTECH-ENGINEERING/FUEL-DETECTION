import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { Button, HelperText, Menu, TextInput } from 'react-native-paper';

import * as deviceApi from '../../api/deviceApi';
import { OPERATIONAL_STATUS_VALUES } from '../../constants/device';
import { DEVICE_ROUTES } from '../../navigation/routeNames';
import {
  FIRMWARE_VERSION_RULES,
  IMEI_RULES,
  MANUFACTURER_RULES,
  MODEL_RULES,
  SERIAL_NUMBER_RULES,
  SIM_NUMBER_RULES,
} from '../../validations/deviceValidation';

export default function EditDeviceScreen({ route, navigation }) {
  const { device } = route.params;
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      serialNumber: device.serialNumber,
      imei: device.imei || '',
      simNumber: device.simNumber || '',
      manufacturer: device.manufacturer || '',
      model: device.model || '',
      firmwareVersion: device.firmwareVersion || '',
      deviceStatus: OPERATIONAL_STATUS_VALUES.includes(device.status) ? device.status : OPERATIONAL_STATUS_VALUES[0],
    },
  });

  const onSubmit = async (values) => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      await deviceApi.updateDevice(device._id, {
        serialNumber: values.serialNumber,
        imei: values.imei || null,
        simNumber: values.simNumber || null,
        manufacturer: values.manufacturer || null,
        model: values.model || null,
        firmwareVersion: values.firmwareVersion || null,
        status: values.deviceStatus,
      });
      navigation.navigate(DEVICE_ROUTES.LIST);
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TextInput label="Device Type" value={device.deviceType.replace('_', ' ')} disabled style={styles.field} />

        <Controller
          control={control}
          name="serialNumber"
          rules={SERIAL_NUMBER_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Serial Number" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.serialNumber} />
              <HelperText type="error" visible={!!errors.serialNumber}>
                {errors.serialNumber?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="imei"
          rules={IMEI_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="IMEI" value={value} onChangeText={onChange} onBlur={onBlur} keyboardType="number-pad" error={!!errors.imei} />
              <HelperText type="error" visible={!!errors.imei}>
                {errors.imei?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="simNumber"
          rules={SIM_NUMBER_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="SIM Number" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.simNumber} />
              <HelperText type="error" visible={!!errors.simNumber}>
                {errors.simNumber?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="manufacturer"
          rules={MANUFACTURER_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Manufacturer" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.manufacturer} />
              <HelperText type="error" visible={!!errors.manufacturer}>
                {errors.manufacturer?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="model"
          rules={MODEL_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Model" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.model} />
              <HelperText type="error" visible={!!errors.model}>
                {errors.model?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="firmwareVersion"
          rules={FIRMWARE_VERSION_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Firmware Version" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.firmwareVersion} />
              <HelperText type="error" visible={!!errors.firmwareVersion}>
                {errors.firmwareVersion?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="deviceStatus"
          render={({ field: { value, onChange } }) => (
            <Menu
              visible={statusMenuVisible}
              onDismiss={() => setStatusMenuVisible(false)}
              anchor={
                <Button mode="outlined" onPress={() => setStatusMenuVisible(true)} style={styles.pickerButton}>
                  Status: {value.charAt(0).toUpperCase() + value.slice(1)}
                </Button>
              }
            >
              {OPERATIONAL_STATUS_VALUES.map((option) => (
                <Menu.Item
                  key={option}
                  title={option.charAt(0).toUpperCase() + option.slice(1)}
                  onPress={() => {
                    onChange(option);
                    setStatusMenuVisible(false);
                  }}
                />
              ))}
            </Menu>
          )}
        />
        <HelperText type="info" visible>
          Decommissioning a device is a separate action from the device's details page.
        </HelperText>

        <HelperText type="error" visible={status === 'error'}>
          {errorMessage}
        </HelperText>

        <Button mode="contained" onPress={handleSubmit(onSubmit)} loading={status === 'loading'} disabled={status === 'loading'} style={styles.submitButton}>
          Save Changes
        </Button>
      </ScrollView>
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
    marginTop: 4,
    marginBottom: 4,
    alignSelf: 'flex-start',
  },
  submitButton: {
    marginTop: 16,
    marginBottom: 32,
  },
});
