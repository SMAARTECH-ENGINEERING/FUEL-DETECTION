import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { Button, HelperText, RadioButton, Text, TextInput } from 'react-native-paper';

import * as userApi from '../../api/userApi';
import useCompanyScope from '../../hooks/useCompanyScope';
import { EMAIL_RULES, MANAGEABLE_ROLES, NAME_RULES, PHONE_RULES, ROLE_RULES } from '../../validations/userValidation';

const ROLE_LABELS = {
  fleet_manager: 'Fleet Manager',
  driver: 'Driver',
  viewer: 'Viewer',
};

export default function InviteUserScreen({ navigation }) {
  const { isSuperAdmin, companyId } = useCompanyScope();
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { name: '', email: '', phone: '', role: 'driver' } });

  const onSubmit = async (values) => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      await userApi.inviteUser({
        name: values.name,
        email: values.email,
        phone: values.phone || undefined,
        role: values.role,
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
        <Text variant="bodyMedium" style={styles.hint}>
          They'll receive an email with a link to set their own password. No password is set here.
        </Text>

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
          name="email"
          rules={EMAIL_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="Email"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="none"
                keyboardType="email-address"
                error={!!errors.email}
              />
              <HelperText type="error" visible={!!errors.email}>
                {errors.email?.message}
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
                label="Phone (optional)"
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
        <Controller
          control={control}
          name="role"
          rules={ROLE_RULES}
          render={({ field: { value, onChange } }) => (
            <RadioButton.Group onValueChange={onChange} value={value}>
              {MANAGEABLE_ROLES.map((roleValue) => (
                <RadioButton.Item key={roleValue} label={ROLE_LABELS[roleValue]} value={roleValue} />
              ))}
            </RadioButton.Group>
          )}
        />

        <HelperText type="error" visible={status === 'error'}>
          {errorMessage}
        </HelperText>

        <Button mode="contained" onPress={handleSubmit(onSubmit)} loading={status === 'loading'} disabled={status === 'loading'} style={styles.submitButton}>
          Send Invite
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
  hint: {
    opacity: 0.6,
    marginBottom: 16,
  },
  roleLabel: {
    marginTop: 8,
  },
  submitButton: {
    marginTop: 16,
  },
});
