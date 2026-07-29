import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Link as RouterLink } from 'react-router-dom';
import { Stack, TextField, Button, Link, Typography, Alert, CircularProgress } from '@mui/material';
import authService from '@/services/authService';
import { forgotPasswordSchema } from './authSchemas';

const ForgotPasswordForm = () => {
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const onSubmit = async (values) => {
    // Backend intentionally always returns success here regardless of whether
    // the account exists, to avoid leaking which emails are registered.
    await authService.forgotPassword(values);
    setSent(true);
  };

  if (sent) {
    return (
      <Stack spacing={2}>
        <Alert severity="success">
          If an account with that email exists, a password reset link has been sent.
        </Alert>
        <Typography variant="body2" color="text.secondary" textAlign="center">
          <Link component={RouterLink} to="/login" underline="hover" fontWeight={600}>
            Back to sign in
          </Link>
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack component="form" spacing={2.5} onSubmit={handleSubmit(onSubmit)} noValidate>
      <Typography variant="body2" color="text.secondary">
        Enter the email associated with your account and we&apos;ll send you a link to reset your
        password.
      </Typography>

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

      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        disabled={isSubmitting}
        startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}
      >
        {isSubmitting ? 'Sending...' : 'Send reset link'}
      </Button>

      <Typography variant="body2" color="text.secondary" textAlign="center">
        <Link component={RouterLink} to="/login" underline="hover" fontWeight={600}>
          Back to sign in
        </Link>
      </Typography>
    </Stack>
  );
};

export default ForgotPasswordForm;
