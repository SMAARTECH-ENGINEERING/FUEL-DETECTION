import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { Stack, TextField, Button, Link, Typography, CircularProgress } from '@mui/material';
import { useSnackbar } from 'notistack';
import useAuth from '@/hooks/useAuth';
import PasswordField from '@/components/common/PasswordField';
import { loginSchema } from './authSchemas';

const LoginForm = () => {
  const { login } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = async (values) => {
    try {
      await login(values);
      navigate(from, { replace: true });
    } catch (err) {
      enqueueSnackbar(err.message || 'Invalid email or password', { variant: 'error' });
    }
  };

  return (
    <Stack component="form" spacing={2.5} onSubmit={handleSubmit(onSubmit)} noValidate>
      <TextField
        label="Email address"
        type="email"
        fullWidth
        autoComplete="email"
        autoFocus
        error={!!errors.email}
        helperText={errors.email?.message}
        {...register('email')}
      />

      <PasswordField
        autoComplete="current-password"
        error={!!errors.password}
        helperText={errors.password?.message}
        {...register('password')}
      />

      <Stack direction="row" justifyContent="flex-end">
        <Link component={RouterLink} to="/forgot-password" variant="body2" underline="hover">
          Forgot password?
        </Link>
      </Stack>

      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        disabled={isSubmitting}
        startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}
      >
        {isSubmitting ? 'Signing in...' : 'Sign in'}
      </Button>

      <Typography variant="body2" color="text.secondary" textAlign="center">
        Don&apos;t have an account?{' '}
        <Link component={RouterLink} to="/register" underline="hover" fontWeight={600}>
          Create one
        </Link>
      </Typography>
    </Stack>
  );
};

export default LoginForm;
