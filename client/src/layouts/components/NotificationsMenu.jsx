import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IconButton,
  Badge,
  Popover,
  Box,
  Stack,
  Typography,
  Button,
  Divider,
  List,
  ListItemButton,
  ListItemText,
  Chip,
  Tooltip,
} from '@mui/material';
import { formatDistanceToNow } from 'date-fns';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import useNotifications from '@/hooks/useNotifications';
import LoadingSpinner from '@/components/common/LoadingSpinner';

const SEVERITY_COLOR = { high: 'error', medium: 'warning', low: 'info' };

const NotificationsMenu = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const handleItemClick = (notification) => {
    if (!notification.readAt) markAsRead(notification._id);
  };

  const handleViewAll = () => {
    setAnchorEl(null);
    navigate('/notifications');
  };

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
          <Badge badgeContent={unreadCount} color="error" max={99}>
            <NotificationsRoundedIcon />
          </Badge>
        </IconButton>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ width: 380, maxWidth: '90vw' }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.5 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Notifications
            </Typography>
            {unreadCount > 0 && (
              <Button size="small" onClick={markAllAsRead}>
                Mark all as read
              </Button>
            )}
          </Stack>
          <Divider />

          {loading && <LoadingSpinner label="Loading notifications..." />}

          {!loading && notifications.length === 0 && (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                You&apos;re all caught up - no notifications yet.
              </Typography>
            </Box>
          )}

          {!loading && notifications.length > 0 && (
            <List sx={{ maxHeight: 420, overflowY: 'auto', py: 0 }}>
              {notifications.map((notification) => (
                <ListItemButton
                  key={notification._id}
                  onClick={() => handleItemClick(notification)}
                  alignItems="flex-start"
                  sx={{
                    bgcolor: notification.readAt ? 'transparent' : 'action.hover',
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <ListItemText
                    primary={
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="body2" fontWeight={notification.readAt ? 400 : 700} noWrap>
                          {notification.alert?.title || 'Alert notification'}
                        </Typography>
                        {notification.alert?.severity && (
                          <Chip
                            size="small"
                            label={notification.alert.severity}
                            color={SEVERITY_COLOR[notification.alert.severity] || 'default'}
                            sx={{ height: 18, fontSize: 11 }}
                          />
                        )}
                      </Stack>
                    }
                    secondary={
                      <>
                        <Typography variant="caption" color="text.secondary" component="span" display="block" noWrap>
                          {notification.alert?.message}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                        </Typography>
                      </>
                    }
                  />
                </ListItemButton>
              ))}
            </List>
          )}

          <Divider />
          <Box sx={{ p: 1 }}>
            <Button fullWidth size="small" onClick={handleViewAll}>
              View all notifications
            </Button>
          </Box>
        </Box>
      </Popover>
    </>
  );
};

export default NotificationsMenu;
