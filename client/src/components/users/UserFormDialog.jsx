import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  TextField,
  MenuItem,
  Button,
  FormControlLabel,
  Switch,
  CircularProgress,
} from '@mui/material';
import { ROLE_LABELS } from '@/constants/roles';
import { inviteUserSchema, editUserSchema, editSelfSchema, MANAGEABLE_ROLES } from './userSchemas';

const SCHEMAS = { invite: inviteUserSchema, 'edit-admin': editUserSchema, 'edit-self': editSelfSchema };

const DEFAULTS = {
  invite: { name: '', email: '', role: '', phone: '' },
  'edit-admin': { name: '', phone: '', role: '', isActive: true },
  'edit-self': { name: '', phone: '' },
};

const TITLES = {
  invite: 'Invite team member',
  'edit-admin': 'Edit user',
  'edit-self': 'Edit my details',
};

/**
 * One dialog, three modes - mirrors exactly what the backend allows for each
 * (server/src/services/user.service.js): 'invite' creates a fleet_manager/
 * driver/viewer, 'edit-admin' can also change role/active status, 'edit-self'
 * is name/phone only, even for the account's own company_admin.
 */
const UserFormDialog = ({ open, mode, initialValues, onClose, onSubmit }) => {
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(SCHEMAS[mode]),
    defaultValues: DEFAULTS[mode],
  });

  useEffect(() => {
    if (open) reset({ ...DEFAULTS[mode], ...initialValues });
  }, [open, mode, initialValues, reset]);

  const submit = async (values) => {
    await onSubmit(values);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{TITLES[mode]}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="user-form" spacing={2.5} sx={{ mt: 0.5 }} onSubmit={handleSubmit(submit)} noValidate>
          <TextField
            label="Full name"
            fullWidth
            autoFocus
            error={!!errors.name}
            helperText={errors.name?.message}
            {...register('name')}
          />

          {mode === 'invite' && (
            <TextField
              label="Email address"
              type="email"
              fullWidth
              error={!!errors.email}
              helperText={errors.email?.message}
              {...register('email')}
            />
          )}

          <TextField
            label="Phone number (optional)"
            fullWidth
            error={!!errors.phone}
            helperText={errors.phone?.message}
            {...register('phone')}
          />

          {(mode === 'invite' || mode === 'edit-admin') && (
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <TextField {...field} select label="Role" fullWidth error={!!errors.role} helperText={errors.role?.message}>
                  {MANAGEABLE_ROLES.map((role) => (
                    <MenuItem key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          )}

          {mode === 'edit-admin' && (
            <Controller
              name="isActive"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />}
                  label={field.value ? 'Active' : 'Deactivated'}
                />
              )}
            />
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          form="user-form"
          variant="contained"
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {mode === 'invite' ? 'Send invite' : 'Save changes'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default UserFormDialog;
