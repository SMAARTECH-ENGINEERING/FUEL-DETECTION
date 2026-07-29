import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { Button, HelperText, Menu, TextInput } from 'react-native-paper';

import * as vehicleApi from '../../api/vehicleApi';
import DatePickerField from '../../components/DatePickerField';
import { FUEL_TYPE_VALUES, OPERATIONAL_STATUS_VALUES } from '../../constants/vehicle';
import { VEHICLE_ROUTES } from '../../navigation/routeNames';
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

export default function EditVehicleScreen({ route, navigation }) {
  const { vehicle } = route.params;
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);
  const [fuelMenuVisible, setFuelMenuVisible] = useState(false);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      registrationNumber: vehicle.registrationNumber,
      vin: vehicle.vin || '',
      make: vehicle.make,
      model: vehicle.model,
      year: String(vehicle.year),
      color: vehicle.color || '',
      fuelType: vehicle.fuelType,
      fuelTankCapacity: String(vehicle.fuelTankCapacity),
      odometerReading: vehicle.odometerReading != null ? String(vehicle.odometerReading) : '',
      vehicleStatus: OPERATIONAL_STATUS_VALUES.includes(vehicle.status) ? vehicle.status : OPERATIONAL_STATUS_VALUES[0],
      purchaseDate: vehicle.purchaseDate ? new Date(vehicle.purchaseDate) : null,
      insuranceExpiry: vehicle.insuranceExpiry ? new Date(vehicle.insuranceExpiry) : null,
      registrationExpiry: vehicle.registrationExpiry ? new Date(vehicle.registrationExpiry) : null,
    },
  });

  const onSubmit = async (values) => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      await vehicleApi.updateVehicle(vehicle._id, {
        registrationNumber: values.registrationNumber,
        vin: values.vin || null,
        make: values.make,
        model: values.model,
        year: Number(values.year),
        color: values.color || null,
        fuelType: values.fuelType,
        fuelTankCapacity: Number(values.fuelTankCapacity),
        odometerReading: values.odometerReading ? Number(values.odometerReading) : undefined,
        status: values.vehicleStatus,
        purchaseDate: values.purchaseDate || null,
        insuranceExpiry: values.insuranceExpiry || null,
        registrationExpiry: values.registrationExpiry || null,
      });
      navigation.navigate(VEHICLE_ROUTES.LIST);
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
                  <Button mode="outlined" onPress={() => setFuelMenuVisible(true)} style={styles.pickerButton}>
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
          name="vehicleStatus"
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
          Retiring a vehicle is a separate action from the vehicle's details page.
        </HelperText>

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
