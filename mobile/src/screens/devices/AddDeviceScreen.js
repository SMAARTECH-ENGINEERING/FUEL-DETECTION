import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { Button, HelperText, Menu, TextInput } from 'react-native-paper';

import * as deviceApi from '../../api/deviceApi';
import useCompanyScope from '../../hooks/useCompanyScope';
import { DEVICE_TYPE_VALUES } from '../../constants/device';
import {
  DEVICE_TYPE_RULES,
  FIRMWARE_VERSION_RULES,
  IMEI_RULES,
  MANUFACTURER_RULES,
  MODEL_RULES,
  SERIAL_NUMBER_RULES,
  SIM_NUMBER_RULES,
} from '../../validations/deviceValidation';

export default function AddDeviceScreen({ navigation }) {
  const { isSuperAdmin, companyId } = useCompanyScope();
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);
  const [typeMenuVisible, setTypeMenuVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      deviceType: '',
      serialNumber: '',
      imei: '',
      simNumber: '',
      manufacturer: '',
      model: '',
      firmwareVersion: '',
    },
  });

  const onSubmit = async (values) => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      await deviceApi.createDevice({
        deviceType: values.deviceType,
        serialNumber: values.serialNumber,
        imei: values.imei || undefined,
        simNumber: values.simNumber || undefined,
        manufacturer: values.manufacturer || undefined,
        model: values.model || undefined,
        firmwareVersion: values.firmwareVersion || undefined,
        ...(isSuperAdmin ? { company: companyId } : {}),
      });
      navigation.goBack();
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Controller
          control={control}
          name="deviceType"
          rules={DEVICE_TYPE_RULES}
          render={({ field: { value, onChange } }) => (
            <>
              <Menu
                visible={typeMenuVisible}
                onDismiss={() => setTypeMenuVisible(false)}
                anchor={
                  <Button mode="outlined" onPress={() => setTypeMenuVisible(true)} style={styles.pickerButton}>
                    {value ? value.replace('_', ' ') : 'Select device type'}
                  </Button>
                }
              >
                {DEVICE_TYPE_VALUES.map((option) => (
                  <Menu.Item
                    key={option}
                    title={option.replace('_', ' ')}
                    onPress={() => {
                      onChange(option);
                      setTypeMenuVisible(false);
                    }}
                  />
                ))}
              </Menu>
              <HelperText type="error" visible={!!errors.deviceType}>
                {errors.deviceType?.message}
              </HelperText>
            </>
          )}
        />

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
              <TextInput
                label="IMEI (optional)"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="number-pad"
                error={!!errors.imei}
              />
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
              <TextInput label="SIM Number (optional)" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.simNumber} />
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
              <TextInput label="Manufacturer (optional)" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.manufacturer} />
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
              <TextInput label="Model (optional)" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.model} />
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
              <TextInput label="Firmware Version (optional)" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.firmwareVersion} />
              <HelperText type="error" visible={!!errors.firmwareVersion}>
                {errors.firmwareVersion?.message}
              </HelperText>
            </>
          )}
        />

        <HelperText type="error" visible={status === 'error'}>
          {errorMessage}
        </HelperText>

        <Button mode="contained" onPress={handleSubmit(onSubmit)} loading={status === 'loading'} disabled={status === 'loading'} style={styles.submitButton}>
          Register Device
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
