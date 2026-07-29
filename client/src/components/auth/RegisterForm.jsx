import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Stack, TextField, Button, Link, Typography, CircularProgress } from '@mui/material';
import { useSnackbar } from 'notistack';
import useAuth from '@/hooks/useAuth';
import PasswordField from '@/components/common/PasswordField';
import { registerSchema } from './authSchemas';

const RegisterForm = () => {
  const { register: registerAccount } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', phone: '' },
  });

  const onSubmit = async (values) => {
    try {
      const payload = { ...values, phone: values.phone || undefined };
      await registerAccount(payload);
      navigate('/', { replace: true });
    } catch (err) {
      if (err.statusCode === 409) {
        setError('email', { message: err.message });
      } else {
        enqueueSnackbar(err.message || 'Registration failed', { variant: 'error' });
      }
    }
  };

  return (
    <Stack component="form" spacing={2.5} onSubmit={handleSubmit(onSubmit)} noValidate>
      <TextField
        label="Full name"
        fullWidth
        autoComplete="name"
        autoFocus
        error={!!errors.name}
        helperText={errors.name?.message}
        {...register('name')}
      />

      <TextField
        label="Email address"
        type="email"
        fullWidth
        autoComplete="email"
        error={!!errors.email}
        helperText={errors.email?.message}
        {...register('email')}
      />

      <TextField
        label="Phone number (optional)"
        fullWidth
        autoComplete="tel"
        error={!!errors.phone}
        helperText={errors.phone?.message}
        {...register('phone')}
      />

      <PasswordField
        autoComplete="new-password"
        error={!!errors.password}
        helperText={errors.password?.message || 'At least 8 characters, with a letter and a number'}
        {...register('password')}
      />

      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        disabled={isSubmitting}
        startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}
      >
        {isSubmitting ? 'Creating account...' : 'Create account'}
      </Button>

      <Typography variant="body2" color="text.secondary" textAlign="center">
        Already have an account?{' '}
        <Link component={RouterLink} to="/login" underline="hover" fontWeight={600}>
          Sign in
        </Link>
      </Typography>
    </Stack>
  );
};

export default RegisterForm;
