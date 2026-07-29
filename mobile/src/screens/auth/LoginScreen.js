import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Checkbox, HelperText, Text, TextInput } from 'react-native-paper';

import { dismissLogoutMessage, loginUser } from '../../redux/slices/authSlice';
import { AUTH_ROUTES } from '../../navigation/routeNames';
import { EMAIL_RULES, LOGIN_PASSWORD_RULES } from '../../validations/authValidation';

export default function LoginScreen({ navigation }) {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.auth.status);
  const error = useSelector((state) => state.auth.error);
  const logoutMessage = useSelector((state) => state.auth.logoutMessage);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { email: '', password: '', rememberMe: true } });

  const onSubmit = (values) => {
    dispatch(dismissLogoutMessage());
    dispatch(loginUser(values));
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text variant="headlineSmall" style={styles.title}>
          Fuel Theft Detection
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Sign in to continue
        </Text>

        {logoutMessage ? (
          <Text style={styles.sessionExpired}>{logoutMessage}</Text>
        ) : null}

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
                style={styles.input}
              />
              <HelperText type="error" visible={!!errors.email}>
                {errors.email?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="password"
          rules={LOGIN_PASSWORD_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput
                label="Password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                error={!!errors.password}
                style={styles.input}
              />
              <HelperText type="error" visible={!!errors.password}>
                {errors.password?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="rememberMe"
          render={({ field: { value, onChange } }) => (
            <Checkbox.Item
              label="Remember me"
              status={value ? 'checked' : 'unchecked'}
              onPress={() => onChange(!value)}
              style={styles.rememberMe}
              position="leading"
            />
          )}
        />

        <HelperText type="error" visible={!!error}>
          {error}
        </HelperText>

        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={status === 'loading'}
          disabled={status === 'loading'}
          style={styles.signInButton}
        >
          Sign In
        </Button>

        <Button mode="text" onPress={() => navigation.navigate(AUTH_ROUTES.FORGOT_PASSWORD)}>
          Forgot password?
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
  },
  subtitle: {
    textAlign: 'center',
    opacity: 0.6,
    marginBottom: 24,
  },
  sessionExpired: {
    textAlign: 'center',
    marginBottom: 16,
    color: '#D32F2F',
  },
  input: {
    marginBottom: 0,
  },
  rememberMe: {
    paddingHorizontal: 0,
    marginBottom: 8,
  },
  signInButton: {
    marginTop: 8,
    marginBottom: 4,
  },
});
