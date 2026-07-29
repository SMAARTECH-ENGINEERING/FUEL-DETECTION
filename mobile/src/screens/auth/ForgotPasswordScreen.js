import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import * as authApi from '../../api/authApi';
import { AUTH_ROUTES } from '../../navigation/routeNames';
import { EMAIL_RULES } from '../../validations/authValidation';

export default function ForgotPasswordScreen({ navigation }) {
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [errorMessage, setErrorMessage] = useState(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { email: '' } });

  const onSubmit = async ({ email }) => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      await authApi.forgotPassword({ email });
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
          Check your email
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          If an account with that email exists, a password reset link has been sent. The link opens in a
          browser — come back here and use "I have a reset code" to finish on the app.
        </Text>
        <Button mode="contained" onPress={() => navigation.navigate(AUTH_ROUTES.RESET_PASSWORD)} style={styles.button}>
          I have a reset code
        </Button>
        <Button mode="text" onPress={() => navigation.goBack()}>
          Back to Login
        </Button>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text variant="titleMedium" style={styles.title}>
          Forgot your password?
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Enter your account email and we'll send you a reset link.
        </Text>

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
          Send Reset Link
        </Button>
        <Button mode="text" onPress={() => navigation.navigate(AUTH_ROUTES.RESET_PASSWORD)}>
          Already have a reset code?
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
