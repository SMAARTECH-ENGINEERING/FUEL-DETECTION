import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { Button, HelperText, TextInput } from 'react-native-paper';

import * as userApi from '../../api/userApi';
import { updateCurrentUser } from '../../redux/slices/authSlice';
import { NAME_RULES, PHONE_RULES } from '../../validations/userValidation';

export default function EditProfileScreen({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errorMessage, setErrorMessage] = useState(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { name: user.name, phone: user.phone || '' } });

  const onSubmit = async (values) => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      const updated = await userApi.updateUser(user._id, { name: values.name, phone: values.phone || '' });
      dispatch(updateCurrentUser({ name: updated.name, phone: updated.phone }));
      navigation.goBack();
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TextInput label="Email" value={user.email} disabled style={styles.field} />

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
              <TextInput label="Phone" value={value} onChangeText={onChange} onBlur={onBlur} keyboardType="phone-pad" error={!!errors.phone} />
              <HelperText type="error" visible={!!errors.phone}>
                {errors.phone?.message}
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
  submitButton: {
    marginTop: 16,
  },
});
