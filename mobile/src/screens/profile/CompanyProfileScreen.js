import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { ActivityIndicator, Button, HelperText, Text, TextInput } from 'react-native-paper';

import * as companyApi from '../../api/companyApi';
import { updateCurrentUser } from '../../redux/slices/authSlice';
import { ROLES } from '../../constants/roles';
import {
  COMPANY_EMAIL_RULES,
  COMPANY_NAME_RULES,
  COMPANY_PHONE_RULES,
  INDUSTRY_RULES,
  REGISTRATION_NUMBER_RULES,
} from '../../validations/companyValidation';

const emptyDefaults = {
  name: '',
  email: '',
  phone: '',
  registrationNumber: '',
  industry: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
};

const toFormValues = (company) => ({
  name: company.name || '',
  email: company.email || '',
  phone: company.phone || '',
  registrationNumber: company.registrationNumber || '',
  industry: company.industry || '',
  street: company.address?.street || '',
  city: company.address?.city || '',
  state: company.address?.state || '',
  postalCode: company.address?.postalCode || '',
  country: company.address?.country || '',
});

export default function CompanyProfileScreen({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const role = useSelector((state) => state.auth.role);
  const isCompanyAdmin = role === ROLES.COMPANY_ADMIN;
  const isCreating = !user?.company;

  const [company, setCompany] = useState({ status: isCreating ? 'idle' : 'loading', data: null, error: null });
  const [editing, setEditing] = useState(isCreating);
  const [submitStatus, setSubmitStatus] = useState('idle'); // idle | loading | error
  const [submitError, setSubmitError] = useState(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: emptyDefaults });

  useEffect(() => {
    if (isCreating) return;
    companyApi
      .getCompanyById(user.company)
      .then((data) => {
        setCompany({ status: 'succeeded', data, error: null });
        reset(toFormValues(data));
      })
      .catch((err) => setCompany({ status: 'error', data: null, error: err.message }));
  }, [isCreating, user?.company, reset]);

  const onSubmit = async (values) => {
    setSubmitStatus('loading');
    setSubmitError(null);
    const payload = {
      name: values.name,
      email: values.email,
      phone: values.phone || null,
      registrationNumber: values.registrationNumber || null,
      industry: values.industry || null,
      address: {
        street: values.street || null,
        city: values.city || null,
        state: values.state || null,
        postalCode: values.postalCode || null,
        country: values.country || null,
      },
    };

    try {
      if (isCreating) {
        const { company: created, user: updatedUser } = await companyApi.createCompanyForSelf(payload);
        dispatch(updateCurrentUser({ company: updatedUser.company || created._id }));
        navigation.goBack();
      } else {
        const updated = await companyApi.updateCompany(user.company, payload);
        setCompany({ status: 'succeeded', data: updated, error: null });
        reset(toFormValues(updated));
        setEditing(false);
      }
      setSubmitStatus('idle');
    } catch (err) {
      setSubmitStatus('error');
      setSubmitError(err.message);
    }
  };

  if (!isCreating && company.status === 'loading') {
    return <ActivityIndicator style={styles.loader} />;
  }

  if (!isCreating && company.status === 'error') {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{company.error}</Text>
      </View>
    );
  }

  const fieldsDisabled = !isCreating && !editing;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {isCreating ? (
          <Text variant="bodyMedium" style={styles.hint}>
            Your account has no company yet — create one to start adding vehicles, drivers, and devices.
          </Text>
        ) : null}

        <Controller
          control={control}
          name="name"
          rules={COMPANY_NAME_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Company Name" value={value} onChangeText={onChange} onBlur={onBlur} disabled={fieldsDisabled} error={!!errors.name} />
              <HelperText type="error" visible={!!errors.name}>
                {errors.name?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="email"
          rules={COMPANY_EMAIL_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Company Email" value={value} onChangeText={onChange} onBlur={onBlur} disabled={fieldsDisabled} autoCapitalize="none" keyboardType="email-address" error={!!errors.email} />
              <HelperText type="error" visible={!!errors.email}>
                {errors.email?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="phone"
          rules={COMPANY_PHONE_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Phone" value={value} onChangeText={onChange} onBlur={onBlur} disabled={fieldsDisabled} error={!!errors.phone} />
              <HelperText type="error" visible={!!errors.phone}>
                {errors.phone?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="registrationNumber"
          rules={REGISTRATION_NUMBER_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <>
              <TextInput label="Registration Number" value={value} onChangeText={onChange} onBlur={onBlur} disabled={fieldsDisabled} error={!!errors.registrationNumber} />
              <HelperText type="error" visible={!!errors.registrationNumber}>
                {errors.registrationNumber?.message}
              </HelperText>
            </>
          )}
        />

        <Controller
          control={control}
          name="industry"
          rules={INDUSTRY_RULES}
          render={({ field: { value, onChange, onBlur } }) => (
            <TextInput label="Industry" value={value} onChangeText={onChange} onBlur={onBlur} disabled={fieldsDisabled} style={styles.field} />
          )}
        />

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Address
        </Text>
        <Controller control={control} name="street" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="Street" value={value} onChangeText={onChange} onBlur={onBlur} disabled={fieldsDisabled} style={styles.field} />
        )} />
        <Controller control={control} name="city" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="City" value={value} onChangeText={onChange} onBlur={onBlur} disabled={fieldsDisabled} style={styles.field} />
        )} />
        <Controller control={control} name="state" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="State" value={value} onChangeText={onChange} onBlur={onBlur} disabled={fieldsDisabled} style={styles.field} />
        )} />
        <Controller control={control} name="postalCode" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="Postal Code" value={value} onChangeText={onChange} onBlur={onBlur} disabled={fieldsDisabled} style={styles.field} />
        )} />
        <Controller control={control} name="country" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput label="Country" value={value} onChangeText={onChange} onBlur={onBlur} disabled={fieldsDisabled} style={styles.field} />
        )} />

        {!isCreating && company.data ? (
          <>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Subscription
            </Text>
            <Text variant="bodyMedium" style={styles.readOnlyText}>
              Plan: {company.data.subscriptionPlan || '—'} · Status: {company.data.isActive ? 'Active' : 'Inactive'}
            </Text>
            <Text variant="bodySmall" style={styles.hint}>
              Subscription plan and account status can't be changed here.
            </Text>
          </>
        ) : null}

        <HelperText type="error" visible={submitStatus === 'error'}>
          {submitError}
        </HelperText>

        {isCreating ? (
          <Button mode="contained" onPress={handleSubmit(onSubmit)} loading={submitStatus === 'loading'} disabled={submitStatus === 'loading'} style={styles.submitButton}>
            Create Company
          </Button>
        ) : isCompanyAdmin ? (
          editing ? (
            <View style={styles.editActions}>
              <Button
                mode="outlined"
                onPress={() => {
                  reset(toFormValues(company.data));
                  setEditing(false);
                }}
                disabled={submitStatus === 'loading'}
              >
                Cancel
              </Button>
              <Button mode="contained" onPress={handleSubmit(onSubmit)} loading={submitStatus === 'loading'} disabled={submitStatus === 'loading'}>
                Save Changes
              </Button>
            </View>
          ) : (
            <Button mode="contained" icon="pencil-outline" onPress={() => setEditing(true)} style={styles.submitButton}>
              Edit Company
            </Button>
          )
        ) : null}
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
  hint: {
    opacity: 0.6,
    marginBottom: 16,
  },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 8,
  },
  readOnlyText: {
    marginBottom: 4,
    textTransform: 'capitalize',
  },
  submitButton: {
    marginTop: 16,
    marginBottom: 32,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
    marginBottom: 32,
  },
  loader: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    color: '#D32F2F',
    textAlign: 'center',
  },
});
