import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate } from 'react-router-dom';
import { Stack, Button, CircularProgress } from '@mui/material';
import { useSnackbar } from 'notistack';
import PasswordField from '@/components/common/PasswordField';
import useAuth from '@/hooks/useAuth';
import authService from '@/services/authService';
import { changePasswordSchema } from '@/components/auth/authSchemas';

/**
 * The backend clears the refresh cookie on a successful change (see
 * auth.controller.js's changePassword - "Please log in again") - the
 * session ends here too, not just on other devices, so this always logs
 * out and redirects on success rather than just showing a toast.
 */
const ChangePasswordForm = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const submit = async (values) => {
    try {
      await authService.changePassword(values);
      enqueueSnackbar('Password changed. Please log in again.', { variant: 'success' });
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not change password', { variant: 'error' });
      reset({ currentPassword: '', newPassword: '' });
    }
  };

  return (
    <Stack component="form" spacing={2.5} onSubmit={handleSubmit(submit)} noValidate>
      <PasswordField
        label="Current password"
        autoComplete="current-password"
        error={!!errors.currentPassword}
        helperText={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <PasswordField
        label="New password"
        autoComplete="new-password"
        error={!!errors.newPassword}
        helperText={errors.newPassword?.message || 'At least 8 characters, with a letter and a number'}
        {...register('newPassword')}
      />
      <Button
        type="submit"
        variant="contained"
        disabled={isSubmitting}
        startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
        sx={{ alignSelf: 'flex-start' }}
      >
        Change password
      </Button>
    </Stack>
  );
};

export default ChangePasswordForm;
