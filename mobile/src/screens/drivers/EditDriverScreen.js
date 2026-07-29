import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { Button, HelperText, Menu, Text, TextInput } from 'react-native-paper';

import * as driverApi from '../../api/driverApi';
import DatePickerField from '../../components/DatePickerField';
import { DRIVER_STATUS_VALUES } from '../../constants/driver';
import { DRIVER_ROUTES } from '../../navigation/routeNames';
import { LICENSE_CLASS_RULES, LICENSE_NUMBER_RULES, PHONE_RULES } from '../../validations/driverValidation';

export default function EditDriverScreen({ route, navigation }) {
  const { driver } = route.params;
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);

  const address = driver.address || {};
  const emergencyContact = driver.emergencyContact || {};

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      licenseNumber: driver.licenseNumber,
      licenseClass: driver.licenseClass || '',
      licenseExpiry: driver.licenseExpiry ? new Date(driver.licenseExpiry) : null,
      dateOfBirth: driver.dateOfBirth ? new Date(driver.dateOfBirth) : null,
      driverStatus: driver.status,
      street: address.street || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
      country: address.country || '',
      emergencyContactName: emergencyContact.name || '',
      emergencyContactPhone: emergencyContact.phone || '',
    },
  });

  const onSubmit = async (values) => {
    if (!values.licenseExpiry) {
      setErrorMessage('License expiry date is required.');
      setStatus('error');
      return;
    }

    setStatus('loading');
    setErrorMessage(null);
    try {
      await driverApi.updateDriver(driver._id, {
        licenseNumber: values.licenseNumber,
        licenseClass: values.licenseClass || null,
        licenseExpiry: values.licenseExpiry,
        dateOfBirth: values.dateOfBirth || null,
        status: values.driverStatus,
        address: {
          street: values.street || null,
          city: values.city || null,
          state: values.state || null,
          postalCode: values.postalCode || null,
          country: values.country || null,
        },
        emergencyContact: {
          name: values.emergencyContactName || null,
          phone: values.emergencyContactPhone || null,
        },
      });
      navigation.navigate(DRIVER_ROUTES.LIST);
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TextInput label="Name" value={driver.user?.name} disabled style={styles.field} />
        <TextInput label="Email" value={driver.user?.email} disabled style={styles.field} />

        <Controller
          control={control}
          name="licenseNumber"
          rules={LICENSE_NUMBER_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="License Number" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.licenseNumber} />
              <HelperText type="error" visible={!!errors.licenseNumber}>
                {errors.licenseNumber?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="licenseClass"
          rules={LICENSE_CLASS_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="License Class" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.licenseClass} />
              <HelperText type="error" visible={!!errors.licenseClass}>
                {errors.licenseClass?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="licenseExpiry"
          render={({ field: { value, onChange } }) => <DatePickerField label="License Expiry" value={value} onChange={onChange} />}
        />

        <Controller
          control={control}
          name="dateOfBirth"
          render={({ field: { value, onChange } }) => (
            <DatePickerField label="Date of Birth" value={value} onChange={onChange} maximumDate={new Date()} />
          )}
        />

        <Controller
          control={control}
          name="driverStatus"
          render={({ field: { value, onChange } }) => (
            <Menu
              visible={statusMenuVisible}
              onDismiss={() => setStatusMenuVisible(false)}
              anchor={
                <Button mode="outlined" onPress={() => setStatusMenuVisible(true)} style={styles.pickerButton}>
                  Status: {value.replace('_', ' ')}
                </Button>
              }
            >
              {DRIVER_STATUS_VALUES.map((option) => (
                <Menu.Item
                  key={option}
                  title={option.replace('_', ' ')}
                  onPress={() => {
                    onChange(option);
                    setStatusMenuVisible(false);
                  }}
                />
              ))}
            </Menu>
          )}
        />

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Address
        </Text>
        <Controller control={control} name="street" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="Street" value={value} onChangeText={onChange} onBlur={onBlur} style={styles.field} />
        )} />
        <Controller control={control} name="city" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="City" value={value} onChangeText={onChange} onBlur={onBlur} style={styles.field} />
        )} />
        <Controller control={control} name="state" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="State" value={value} onChangeText={onChange} onBlur={onBlur} style={styles.field} />
        )} />
        <Controller control={control} name="postalCode" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="Postal Code" value={value} onChangeText={onChange} onBlur={onBlur} style={styles.field} />
        )} />
        <Controller control={control} name="country" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="Country" value={value} onChangeText={onChange} onBlur={onBlur} style={styles.field} />
        )} />

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Emergency Contact
        </Text>
        <Controller control={control} name="emergencyContactName" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="Contact Name" value={value} onChangeText={onChange} onBlur={onBlur} style={styles.field} />
        )} />
        <Controller
          control={control}
          name="emergencyContactPhone"
          rules={PHONE_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Contact Phone" value={value} onChangeText={onChange} onBlur={onBlur} keyboardType="phone-pad" error={!!errors.emergencyContactPhone} />
              <HelperText type="error" visible={!!errors.emergencyContactPhone}>
                {errors.emergencyContactPhone?.message}
              </HelperText>
            </>
          )}
        />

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
  sectionTitle: {
    marginTop: 8,
    marginBottom: 8,
  },
  submitButton: {
    marginTop: 16,
    marginBottom: 32,
  },
});
