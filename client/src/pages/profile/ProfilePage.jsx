import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Box, Chip, Divider, Paper, Stack, Typography, Button, CircularProgress } from '@mui/material';
import { useSnackbar } from 'notistack';
import useAuth from '@/hooks/useAuth';
import ProfileInfoForm from '@/components/profile/ProfileInfoForm';
import ChangePasswordForm from '@/components/profile/ChangePasswordForm';
import AppearanceSettings from '@/components/theme/AppearanceSettings';
import authService from '@/services/authService';
import { ROLE_LABELS } from '@/constants/roles';

const ProfilePage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const handleLogoutEverywhere = async () => {
    setLoggingOutAll(true);
    try {
      // Clears the refresh cookie server-side for every session, including
      // this one (see authService.logoutAll's backend counterpart) - so
      // this browser also needs to fully log out afterward, not just show a toast.
      await authService.logoutAll();
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not log out of all sessions', { variant: 'error' });
      setLoggingOutAll(false);
    }
  };

  return (
    <Stack spacing={3} sx={{  }}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          My Profile
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage your account details and security.
        </Typography>
      </Box>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={3}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar sx={{ bgcolor: 'primary.main', width: 64, height: 64, fontSize: 24 }}>
              {user?.name?.charAt(0)?.toUpperCase()}
            </Avatar>
            <Stack>
              <Typography variant="h6" fontWeight={700}>
                {user?.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {user?.email}
              </Typography>
              <Chip
                label={ROLE_LABELS[user?.role] || user?.role}
                size="small"
                color="primary"
                variant="outlined"
                sx={{ mt: 0.5, width: 'fit-content' }}
              />
            </Stack>
          </Stack>

          <Divider />

          <ProfileInfoForm user={user} />
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              Appearance
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Personal display preferences for this browser - not shared with your team.
            </Typography>
          </Box>
          <AppearanceSettings />
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              Change password
            </Typography>
            <Typography variant="body2" color="text.secondary">
              You&apos;ll be logged out and need to sign in again afterward.
            </Typography>
          </Box>
          <ChangePasswordForm />
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              Sessions
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Revoke every active session for this account, including this one.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            color="error"
            onClick={handleLogoutEverywhere}
            disabled={loggingOutAll}
            startIcon={loggingOutAll ? <CircularProgress size={16} color="inherit" /> : null}
            sx={{ alignSelf: 'flex-start' }}
          >
            Log out everywhere
          </Button>
        </Stack>
      </Paper>
    </Stack>
  );
};

export default ProfilePage;
