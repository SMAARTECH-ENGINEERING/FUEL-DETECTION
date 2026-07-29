import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import * as authApi from '../../api/authApi';
import { logoutUser } from '../../redux/slices/authSlice';
import { LOGIN_PASSWORD_RULES, NEW_PASSWORD_RULES } from '../../validations/authValidation';

export default function ChangePasswordScreen() {
  const dispatch = useDispatch();
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({ defaultValues: { currentPassword: '', newPassword: '', confirmNewPassword: '' } });

  const newPassword = watch('newPassword');

  const onSubmit = async (values) => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      await authApi.changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword });
      // The backend revokes the refresh cookie on password change, same as
      // a forced session expiry — log out locally and explain why.
      dispatch(logoutUser({ message: 'Password changed successfully. Please log in with your new password.' }));
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text variant="bodyMedium" style={styles.hint}>
          You'll be signed out after changing your password and need to log in again.
        </Text>

        <Controller
          control={control}
          name="currentPassword"
          rules={LOGIN_PASSWORD_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Current Password" value={value} onChangeText={onChange} onBlur={onBlur} secureTextEntry error={!!errors.currentPassword} />
              <HelperText type="error" visible={!!errors.currentPassword}>
                {errors.currentPassword?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="newPassword"
          rules={NEW_PASSWORD_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="New Password" value={value} onChangeText={onChange} onBlur={onBlur} secureTextEntry error={!!errors.newPassword} />
              <HelperText type="error" visible={!!errors.newPassword}>
                {errors.newPassword?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="confirmNewPassword"
          rules={{
            required: 'Please confirm your new password',
            validate: (value) => value === newPassword || 'Passwords do not match',
          }}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Confirm New Password" value={value} onChangeText={onChange} onBlur={onBlur} secureTextEntry error={!!errors.confirmNewPassword} />
              <HelperText type="error" visible={!!errors.confirmNewPassword}>
                {errors.confirmNewPassword?.message}
              </HelperText>
            </>
          )}
        />

        <HelperText type="error" visible={status === 'error'}>
          {errorMessage}
        </HelperText>

        <Button mode="contained" onPress={handleSubmit(onSubmit)} loading={status === 'loading'} disabled={status === 'loading'} style={styles.submitButton}>
          Change Password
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
  submitButton: {
    marginTop: 16,
  },
});
