import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Stack, TextField, Button, CircularProgress } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useDispatch } from 'react-redux';
import { updateCurrentUser } from '@/redux/slices/authSlice';
import userService from '@/services/userService';
import { profileInfoSchema } from './profileInfoSchema';

/**
 * Name/phone are the only fields SELF_EDITABLE_FIELDS allows a user to
 * change on their own account (user.service.js) - role/isActive require
 * user:manage on someone else's account, so this form never shows them.
 */
const ProfileInfoForm = ({ user }) => {
  const dispatch = useDispatch();
  const { enqueueSnackbar } = useSnackbar();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: yupResolver(profileInfoSchema),
    defaultValues: { name: user?.name || '', phone: user?.phone || '' },
  });

  useEffect(() => {
    reset({ name: user?.name || '', phone: user?.phone || '' });
  }, [user, reset]);

  const submit = async (values) => {
    try {
      const { data } = await userService.update(user._id, values);
      dispatch(updateCurrentUser({ name: data.user.name, phone: data.user.phone }));
      reset({ name: data.user.name, phone: data.user.phone || '' });
      enqueueSnackbar('Profile updated', { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not update profile', { variant: 'error' });
    }
  };

  return (
    <Stack component="form" spacing={2.5} onSubmit={handleSubmit(submit)} noValidate>
      <TextField label="Full name" fullWidth error={!!errors.name} helperText={errors.name?.message} {...register('name')} />
      <TextField label="Phone (optional)" fullWidth error={!!errors.phone} helperText={errors.phone?.message} {...register('phone')} />
      <Button
        type="submit"
        variant="contained"
        disabled={isSubmitting || !isDirty}
        startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
        sx={{ alignSelf: 'flex-start' }}
      >
        Save changes
      </Button>
    </Stack>
  );
};

export default ProfileInfoForm;
