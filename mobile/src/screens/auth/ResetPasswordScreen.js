import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import * as authApi from '../../api/authApi';
import { AUTH_ROUTES } from '../../navigation/routeNames';
import { NEW_PASSWORD_RULES } from '../../validations/authValidation';

export default function ResetPasswordScreen({ navigation }) {
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [errorMessage, setErrorMessage] = useState(null);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({ defaultValues: { token: '', password: '', confirmPassword: '' } });

  const password = watch('password');

  const onSubmit = async ({ token, password: newPassword }) => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      await authApi.resetPassword({ token: token.trim(), password: newPassword });
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message);
    }
  };

  if (status === 'success') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text variant="titleMedium" style={styles.title}>
          Password reset
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Your password has been changed. Please log in with your new password.
        </Text>
        <Button mode="contained" onPress={() => navigation.navigate(AUTH_ROUTES.LOGIN)} style={styles.button}>
          Back to Login
        </Button>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text variant="titleMedium" style={styles.title}>
          Reset your password
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Paste the reset code from your email, then choose a new password.
        </Text>

        <Controller
          control={control}
          name="token"
          rules={{ required: 'Reset code is required' }}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="Reset code"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="none"
                multiline
                error={!!errors.token}
              />
              <HelperText type="error" visible={!!errors.token}>
                {errors.token?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="password"
          rules={NEW_PASSWORD_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="New password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                error={!!errors.password}
              />
              <HelperText type="error" visible={!!errors.password}>
                {errors.password?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          rules={{
            required: 'Please confirm your password',
            validate: (value) => value === password || 'Passwords do not match',
          }}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="Confirm new password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                error={!!errors.confirmPassword}
              />
              <HelperText type="error" visible={!!errors.confirmPassword}>
                {errors.confirmPassword?.message}
              </HelperText>
            </>
          )}
        />

        <HelperText type="error" visible={status === 'error'}>
          {errorMessage}
        </HelperText>

        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={status === 'loading'}
          disabled={status === 'loading'}
          style={styles.button}
        >
          Reset Password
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
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    opacity: 0.6,
    marginBottom: 24,
  },
  button: {
    marginTop: 8,
  },
});
