import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Stack, TextField, Button, Grid, Typography, Divider, CircularProgress } from '@mui/material';
import { companySchema, companyDefaultValues } from './companySchemas';

/**
 * One form, two modes: Module 7's page renders it as the one-time "set up
 * your company" screen when the admin has none yet, or as the editable
 * profile once it exists - the fields and validation are identical either way.
 */
const CompanyForm = ({ mode, initialValues, onSubmit }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(companySchema),
    defaultValues: { ...companyDefaultValues, ...initialValues },
  });

  return (
    <Stack component="form" spacing={3} onSubmit={handleSubmit(onSubmit)} noValidate>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6}>
          <TextField
            label="Company name"
            fullWidth
            autoFocus
            error={!!errors.name}
            helperText={errors.name?.message}
            {...register('name')}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            label="Company email"
            type="email"
            fullWidth
            error={!!errors.email}
            helperText={errors.email?.message}
            {...register('email')}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            label="Phone (optional)"
            fullWidth
            error={!!errors.phone}
            helperText={errors.phone?.message}
            {...register('phone')}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            label="Registration number (optional)"
            fullWidth
            error={!!errors.registrationNumber}
            helperText={errors.registrationNumber?.message}
            {...register('registrationNumber')}
          />
        </Grid>
        <Grid item xs={12}>
          <TextField
            label="Industry (optional)"
            fullWidth
            error={!!errors.industry}
            helperText={errors.industry?.message}
            {...register('industry')}
          />
        </Grid>
      </Grid>

      <Divider />

      <Typography variant="subtitle2" color="text.secondary">
        Address (optional)
      </Typography>

      <Grid container spacing={2}>
        <Grid item xs={12}>
          <TextField label="Street" fullWidth {...register('address.street')} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField label="City" fullWidth {...register('address.city')} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField label="State / Province" fullWidth {...register('address.state')} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField label="Country" fullWidth {...register('address.country')} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField label="Postal code" fullWidth {...register('address.postalCode')} />
        </Grid>
      </Grid>

      <Button
        type="submit"
        variant="contained"
        size="large"
        disabled={isSubmitting}
        startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}
        sx={{ alignSelf: 'flex-start' }}
      >
        {isSubmitting ? 'Saving...' : mode === 'create' ? 'Create company' : 'Save changes'}
      </Button>
    </Stack>
  );
};

export default CompanyForm;
