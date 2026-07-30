import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Box,
  Avatar,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Tooltip,
  Divider,
  Chip,
} from '@mui/material';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import MenuOpenRoundedIcon from '@mui/icons-material/MenuOpenRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import logo from '@/assets/logo.jpeg';
import { toggleThemeMode, selectEffectiveThemeMode } from '@/redux/slices/themeSlice';
import { toggleSidebarOpen, toggleSidebarCollapsed } from '@/redux/slices/layoutSlice';
import useAuth from '@/hooks/useAuth';
import useResponsive from '@/hooks/useResponsive';
import { ROLE_LABELS } from '@/constants/roles';
import { DRAWER_WIDTH, DRAWER_WIDTH_COLLAPSED, HEADER_HEIGHT } from '@/constants/layout';
import GlobalSearch from './GlobalSearch';
import NotificationsMenu from './NotificationsMenu';

const Header = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isMobile } = useResponsive();
  const mode = useSelector(selectEffectiveThemeMode);
  const sidebarCollapsed = useSelector((state) => state.layout.sidebarCollapsed);
  const { user, hasPermission, logout } = useAuth();

  const [anchorEl, setAnchorEl] = useState(null);
  const menuOpen = Boolean(anchorEl);

  const handleToggleSidebar = () => {
    dispatch(isMobile ? toggleSidebarOpen() : toggleSidebarCollapsed());
  };

  const goTo = (path) => {
    setAnchorEl(null);
    navigate(path);
  };

  const handleLogout = () => {
    setAnchorEl(null);
    logout();
  };

  const drawerWidth = sidebarCollapsed ? DRAWER_WIDTH_COLLAPSED : DRAWER_WIDTH;

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        height: HEADER_HEIGHT,
        width: { md: `calc(100% - ${drawerWidth}px)` },
        ml: { md: `${drawerWidth}px` },
        bgcolor: 'background.paper',
        color: 'text.primary',
        borderBottom: '1px solid',
        borderColor: 'divider',
        transition: (theme) => theme.transitions.create(['width', 'margin'], { duration: 200 }),
      }}
    >
      <Toolbar sx={{ height: HEADER_HEIGHT, gap: 0.5 }}>
        <IconButton onClick={handleToggleSidebar} edge="start">
          {isMobile || !sidebarCollapsed ? <MenuRoundedIcon /> : <MenuOpenRoundedIcon />}
        </IconButton>

        {isMobile && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 1 }}>
            <Box component="img" src={logo} alt="SMAATRACK" sx={{ height: 28, width: 28, objectFit: 'contain' }} />
            <Typography variant="subtitle1" fontWeight={700}>
              SMAATRACK
            </Typography>
          </Box>
        )}

        <Box sx={{ flexGrow: 1 }} />

        <GlobalSearch />
        <NotificationsMenu />

        <Tooltip title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
          <IconButton onClick={() => dispatch(toggleThemeMode())}>
            {mode === 'dark' ? <LightModeRoundedIcon /> : <DarkModeRoundedIcon />}
          </IconButton>
        </Tooltip>

        <Tooltip title="Account">
          <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ ml: 0.5 }}>
            <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 15 }}>
              {user?.name?.charAt(0)?.toUpperCase()}
            </Avatar>
          </IconButton>
        </Tooltip>

        <Menu
          anchorEl={anchorEl}
          open={menuOpen}
          onClose={() => setAnchorEl(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <Box sx={{ px: 2, py: 1, minWidth: 220 }}>
            <Typography variant="subtitle2" fontWeight={700} noWrap>
              {user?.name}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
              {user?.email}
            </Typography>
            <Chip
              label={ROLE_LABELS[user?.role] || user?.role}
              size="small"
              color="primary"
              variant="outlined"
              sx={{ mt: 1, height: 20, fontSize: 11 }}
            />
          </Box>

          <Divider />

          <MenuItem onClick={() => goTo('/profile')}>
            <ListItemIcon>
              <PersonRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="My Profile" />
          </MenuItem>

          {hasPermission('setting:manage') && (
            <MenuItem onClick={() => goTo('/settings')}>
              <ListItemIcon>
                <SettingsRoundedIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Settings" />
            </MenuItem>
          )}

          <Divider />

          <MenuItem onClick={handleLogout}>
            <ListItemIcon>
              <LogoutRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Log out" />
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
