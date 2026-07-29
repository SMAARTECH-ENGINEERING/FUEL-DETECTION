import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate, useParams, Link as RouterLink } from 'react-router-dom';
import { Stack, Button, Link, Typography, Alert, CircularProgress } from '@mui/material';
import { useSnackbar } from 'notistack';
import authService from '@/services/authService';
import PasswordField from '@/components/common/PasswordField';
import { resetPasswordSchema } from './authSchemas';

const ResetPasswordForm = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [tokenInvalid, setTokenInvalid] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async ({ password }) => {
    try {
      await authService.resetPassword(token, { password });
      enqueueSnackbar('Password reset successfully. Please sign in.', { variant: 'success' });
      navigate('/login', { replace: true });
    } catch (err) {
      if (err.statusCode === 400) {
        setTokenInvalid(true);
      } else {
        enqueueSnackbar(err.message || 'Could not reset password', { variant: 'error' });
      }
    }
  };

  if (tokenInvalid) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">
          This reset link is invalid or has expired. Request a new one to continue.
        </Alert>
        <Link component={RouterLink} to="/forgot-password" underline="hover" fontWeight={600} textAlign="center">
          Request a new reset link
        </Link>
      </Stack>
    );
  }

  return (
    <Stack component="form" spacing={2.5} onSubmit={handleSubmit(onSubmit)} noValidate>
      <PasswordField
        label="New password"
        autoComplete="new-password"
        autoFocus
        error={!!errors.password}
        helperText={errors.password?.message || 'At least 8 characters, with a letter and a number'}
        {...register('password')}
      />

      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        error={!!errors.confirmPassword}
        helperText={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />

      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        disabled={isSubmitting}
        startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}
      >
        {isSubmitting ? 'Resetting...' : 'Reset password'}
      </Button>

      <Typography variant="body2" color="text.secondary" textAlign="center">
        <Link component={RouterLink} to="/login" underline="hover" fontWeight={600}>
          Back to sign in
        </Link>
      </Typography>
    </Stack>
  );
};

export default ResetPasswordForm;
