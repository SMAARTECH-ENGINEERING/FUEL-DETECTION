import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Button,
  Dialog,
  HelperText,
  List,
  Portal,
  Text,
  TextInput,
} from 'react-native-paper';

import * as driverApi from '../../api/driverApi';
import * as userApi from '../../api/userApi';
import useCompanyScope from '../../hooks/useCompanyScope';
import DatePickerField from '../../components/DatePickerField';
import { LICENSE_CLASS_RULES, LICENSE_NUMBER_RULES, PHONE_RULES } from '../../validations/driverValidation';

export default function AddDriverScreen({ navigation }) {
  const { params: companyParams } = useCompanyScope();
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);

  const [userDialogVisible, setUserDialogVisible] = useState(false);
  const [eligibleUsers, setEligibleUsers] = useState([]);
  const [usersStatus, setUsersStatus] = useState('idle'); // idle | loading | error
  const [selectedUser, setSelectedUser] = useState(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      licenseNumber: '',
      licenseClass: '',
      licenseExpiry: null,
      dateOfBirth: null,
      street: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
    },
  });

  const openUserPicker = async () => {
    setUserDialogVisible(true);
    setUsersStatus('loading');
    try {
      const [usersRes, driversRes] = await Promise.all([
        userApi.listUsers({ role: 'driver', limit: 100, ...companyParams }),
        driverApi.listDrivers({ limit: 100, ...companyParams }),
      ]);
      const existingDriverUserIds = new Set(driversRes.data.map((d) => d.user?._id));
      setEligibleUsers(usersRes.data.filter((u) => !existingDriverUserIds.has(u._id)));
      setUsersStatus('idle');
    } catch {
      setUsersStatus('error');
    }
  };

  const onSubmit = async (values) => {
    if (!selectedUser) {
      setErrorMessage('Select a user for this driver profile first.');
      setStatus('error');
      return;
    }
    if (!values.licenseExpiry) {
      setErrorMessage('License expiry date is required.');
      setStatus('error');
      return;
    }

    setStatus('loading');
    setErrorMessage(null);
    try {
      await driverApi.createDriver({
        userId: selectedUser._id,
        licenseNumber: values.licenseNumber,
        licenseClass: values.licenseClass || undefined,
        licenseExpiry: values.licenseExpiry,
        dateOfBirth: values.dateOfBirth || undefined,
        address: {
          street: values.street || undefined,
          city: values.city || undefined,
          state: values.state || undefined,
          postalCode: values.postalCode || undefined,
          country: values.country || undefined,
        },
        emergencyContact: {
          name: values.emergencyContactName || undefined,
          phone: values.emergencyContactPhone || undefined,
        },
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
        <Text variant="bodyMedium" style={styles.hint}>
          Driver profiles link to an existing team member with the "Driver" role. Invite them from User Management
          first if they don't have an account yet.
        </Text>

        <Button mode="outlined" icon="account-search-outline" onPress={openUserPicker} style={styles.userButton}>
          {selectedUser ? selectedUser.name : 'Select User'}
        </Button>
        {selectedUser ? (
          <Text variant="bodySmall" style={styles.selectedUserEmail}>
            {selectedUser.email}
          </Text>
        ) : null}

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
              <TextInput label="License Class (optional)" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.licenseClass} />
              <HelperText type="error" visible={!!errors.licenseClass}>
                {errors.licenseClass?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="licenseExpiry"
          render={({ field: { value, onChange } }) => (
            <DatePickerField label="License Expiry" value={value} onChange={onChange} minimumDate={new Date()} />
          )}
        />

        <Controller
          control={control}
          name="dateOfBirth"
          render={({ field: { value, onChange } }) => (
            <DatePickerField label="Date of Birth (optional)" value={value} onChange={onChange} maximumDate={new Date()} />
          )}
        />

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Address (optional)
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
          Emergency Contact (optional)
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
          Add Driver
        </Button>
      </ScrollView>

      <Portal>
        <Dialog visible={userDialogVisible} onDismiss={() => setUserDialogVisible(false)}>
          <Dialog.Title>Select User</Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScrollArea}>
            {usersStatus === 'loading' ? (
              <ActivityIndicator style={styles.dialogLoader} />
            ) : usersStatus === 'error' ? (
              <Text style={styles.dialogErrorText}>Failed to load eligible users.</Text>
            ) : eligibleUsers.length === 0 ? (
              <Text style={styles.dialogEmptyText}>
                No driver-role users without an existing profile. Invite one from User Management first.
              </Text>
            ) : (
              <ScrollView>
                {eligibleUsers.map((user) => (
                  <List.Item
                    key={user._id}
                    title={user.name}
                    description={user.email}
                    onPress={() => {
                      setSelectedUser(user);
                      setUserDialogVisible(false);
                    }}
                    left={(props) => <List.Icon {...props} icon="account" />}
                  />
                ))}
              </ScrollView>
            )}
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setUserDialogVisible(false)}>Cancel</Button>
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
  hint: {
    opacity: 0.6,
    marginBottom: 16,
  },
  userButton: {
    alignSelf: 'flex-start',
  },
  selectedUserEmail: {
    opacity: 0.6,
    marginTop: 4,
    marginBottom: 16,
  },
  field: {
    marginBottom: 16,
  },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 8,
  },
  submitButton: {
    marginTop: 16,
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
  dialogEmptyText: {
    opacity: 0.6,
    textAlign: 'center',
    marginVertical: 12,
  },
});
