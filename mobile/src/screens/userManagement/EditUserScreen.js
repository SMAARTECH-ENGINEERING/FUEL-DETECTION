import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { Button, HelperText, RadioButton, Text, TextInput } from 'react-native-paper';

import * as userApi from '../../api/userApi';
import { MANAGEABLE_ROLES, NAME_RULES, PHONE_RULES } from '../../validations/userValidation';

const ROLE_LABELS = {
  fleet_manager: 'Fleet Manager',
  driver: 'Driver',
  viewer: 'Viewer',
};

export default function EditUserScreen({ route, navigation }) {
  const { user } = route.params;
  const roleIsEditable = MANAGEABLE_ROLES.includes(user.role);

  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { name: user.name, phone: user.phone || '', role: user.role } });

  const onSubmit = async (values) => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      const payload = { name: values.name, phone: values.phone || '' };
      if (roleIsEditable) payload.role = values.role;
      await userApi.updateUser(user._id, payload);
      navigation.goBack();
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TextInput label="Email" value={user.email} disabled style={styles.disabledInput} />

        <Controller
          control={control}
          name="name"
          rules={NAME_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Full name" value={value} onChangeText={onChange} onBlur={onBlur} error={!!errors.name} />
              <HelperText type="error" visible={!!errors.name}>
                {errors.name?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="phone"
          rules={PHONE_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="Phone"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="phone-pad"
                error={!!errors.phone}
              />
              <HelperText type="error" visible={!!errors.phone}>
                {errors.phone?.message}
              </HelperText>
            </>
          )}
        />

        <Text variant="bodyMedium" style={styles.roleLabel}>
          Role
        </Text>
        {roleIsEditable ? (
          <Controller
            control={control}
            name="role"
            render={({ field: { value, onChange } }) => (
              <RadioButton.Group onValueChange={onChange} value={value}>
                {MANAGEABLE_ROLES.map((roleValue) => (
                  <RadioButton.Item key={roleValue} label={ROLE_LABELS[roleValue]} value={roleValue} />
                ))}
              </RadioButton.Group>
            )}
          />
        ) : (
          <Text style={styles.readOnlyRole}>{user.role.replace('_', ' ')} (not editable here)</Text>
        )}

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
  disabledInput: {
    marginBottom: 16,
  },
  roleLabel: {
    marginTop: 8,
  },
  readOnlyRole: {
    opacity: 0.6,
    textTransform: 'capitalize',
    marginTop: 4,
  },
  submitButton: {
    marginTop: 16,
  },
});
