import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { Button, HelperText, Menu, TextInput } from 'react-native-paper';

import * as vehicleApi from '../../api/vehicleApi';
import useCompanyScope from '../../hooks/useCompanyScope';
import DatePickerField from '../../components/DatePickerField';
import { FUEL_TYPE_VALUES } from '../../constants/vehicle';
import {
  FUEL_TANK_CAPACITY_RULES,
  FUEL_TYPE_RULES,
  MAKE_RULES,
  MODEL_RULES,
  ODOMETER_RULES,
  REGISTRATION_NUMBER_RULES,
  VIN_RULES,
  YEAR_RULES,
} from '../../validations/vehicleValidation';

export default function AddVehicleScreen({ navigation }) {
  const { isSuperAdmin, companyId } = useCompanyScope();
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);
  const [fuelMenuVisible, setFuelMenuVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      registrationNumber: '',
      vin: '',
      make: '',
      model: '',
      year: String(new Date().getFullYear()),
      color: '',
      fuelType: '',
      fuelTankCapacity: '',
      odometerReading: '',
      purchaseDate: null,
      insuranceExpiry: null,
      registrationExpiry: null,
    },
  });

  const onSubmit = async (values) => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      await vehicleApi.createVehicle({
        registrationNumber: values.registrationNumber,
        vin: values.vin || undefined,
        make: values.make,
        model: values.model,
        year: Number(values.year),
        color: values.color || undefined,
        fuelType: values.fuelType,
        fuelTankCapacity: Number(values.fuelTankCapacity),
        odometerReading: values.odometerReading ? Number(values.odometerReading) : undefined,
        purchaseDate: values.purchaseDate || undefined,
        insuranceExpiry: values.insuranceExpiry || undefined,
        registrationExpiry: values.registrationExpiry || undefined,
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
          name="registrationNumber"
          rules={REGISTRATION_NUMBER_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="Registration Number"
                value={value}
                onChangeText={(t) => onChange(t.toUpperCase())}
                onBlur={onBlur}
                autoCapitalize="characters"
                error={!!errors.registrationNumber}
              />
              <HelperText type="error" visible={!!errors.registrationNumber}>
                {errors.registrationNumber?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="vin"
          rules={VIN_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="VIN (optional)"
                value={value}
                onChangeText={(t) => onChange(t.toUpperCase())}
                onBlur={onBlur}
                autoCapitalize="characters"
                error={!!errors.vin}
              />
              <HelperText type="error" visible={!!errors.vin}>
                {errors.vin?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="make"
          rules={MAKE_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Make" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.make} />
              <HelperText type="error" visible={!!errors.make}>
                {errors.make?.message}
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
          name="year"
          rules={YEAR_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="Year"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="number-pad"
                error={!!errors.year}
              />
              <HelperText type="error" visible={!!errors.year}>
                {errors.year?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="color"
          render={({ field: { value, onChange, onBlur } }) => (
            <TextInput label="Color (optional)" value={value} onChangeText={onChange} onBlur={onBlur} style={styles.field} />
          )}
        />

        <Controller
          control={control}
          name="fuelType"
          rules={FUEL_TYPE_RULES}
          render={({ field: { value, onChange } }) => (
            <>
              <Menu
                visible={fuelMenuVisible}
                onDismiss={() => setFuelMenuVisible(false)}
                anchor={
                  <Button mode="outlined" onPress={() => setFuelMenuVisible(true)} style={styles.fuelButton}>
                    {value ? value.toUpperCase() : 'Select fuel type'}
                  </Button>
                }
              >
                {FUEL_TYPE_VALUES.map((option) => (
                  <Menu.Item
                    key={option}
                    title={option.toUpperCase()}
                    onPress={() => {
                      onChange(option);
                      setFuelMenuVisible(false);
                    }}
                  />
                ))}
              </Menu>
              <HelperText type="error" visible={!!errors.fuelType}>
                {errors.fuelType?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="fuelTankCapacity"
          rules={FUEL_TANK_CAPACITY_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="Fuel Tank Capacity (L)"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="decimal-pad"
                error={!!errors.fuelTankCapacity}
              />
              <HelperText type="error" visible={!!errors.fuelTankCapacity}>
                {errors.fuelTankCapacity?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="odometerReading"
          rules={ODOMETER_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="Odometer Reading (km, optional)"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="decimal-pad"
                error={!!errors.odometerReading}
              />
              <HelperText type="error" visible={!!errors.odometerReading}>
                {errors.odometerReading?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="purchaseDate"
          render={({ field: { value, onChange } }) => <DatePickerField label="Purchase Date" value={value} onChange={onChange} />}
        />
        <Controller
          control={control}
          name="insuranceExpiry"
          render={({ field: { value, onChange } }) => (
            <DatePickerField label="Insurance Expiry" value={value} onChange={onChange} />
          )}
        />
        <Controller
          control={control}
          name="registrationExpiry"
          render={({ field: { value, onChange } }) => (
            <DatePickerField label="Registration Expiry" value={value} onChange={onChange} />
          )}
        />

        <HelperText type="error" visible={status === 'error'}>
          {errorMessage}
        </HelperText>

        <Button mode="contained" onPress={handleSubmit(onSubmit)} loading={status === 'loading'} disabled={status === 'loading'} style={styles.submitButton}>
          Add Vehicle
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
  fuelButton: {
    marginTop: 4,
    marginBottom: 4,
    alignSelf: 'flex-start',
  },
  submitButton: {
    marginTop: 16,
    marginBottom: 32,
  },
});
