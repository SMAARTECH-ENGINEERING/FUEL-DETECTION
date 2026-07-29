import { useDispatch, useSelector } from 'react-redux';
import { NavLink } from 'react-router-dom';
import {
  Drawer,
  Box,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Tooltip,
  Divider,
} from '@mui/material';
import LocalGasStationRoundedIcon from '@mui/icons-material/LocalGasStationRounded';
import { closeSidebar } from '@/redux/slices/layoutSlice';
import useAuth from '@/hooks/useAuth';
import useResponsive from '@/hooks/useResponsive';
import { NAV_SECTIONS } from '@/constants/navigation';
import { DRAWER_WIDTH, DRAWER_WIDTH_COLLAPSED, HEADER_HEIGHT } from '@/constants/layout';

const SidebarContent = ({ collapsed, onNavigate }) => {
  const { hasPermission } = useAuth();

  const visibleSections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => hasPermission(item.permission)),
  })).filter((section) => section.items.length > 0);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box
        sx={{
          height: HEADER_HEIGHT,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: 1.5,
          px: collapsed ? 0 : 2.5,
          borderBottom: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
        }}
      >
        <LocalGasStationRoundedIcon color="primary" fontSize="large" />
        {!collapsed && (
          <Typography variant="subtitle1" fontWeight={700} noWrap>
            FleetGuard
          </Typography>
        )}
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', py: 1 }}>
        {visibleSections.map((section, sectionIndex) => (
          <Box key={section.title || 'root'}>
            {sectionIndex > 0 && <Divider sx={{ my: 1, mx: collapsed ? 1 : 2 }} />}

            {section.title && !collapsed && (
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  px: 2.5,
                  pt: 1,
                  pb: 0.5,
                  color: 'text.secondary',
                  fontWeight: 700,
                  letterSpacing: 0.6,
                  textTransform: 'uppercase',
                  fontSize: 11,
                }}
              >
                {section.title}
              </Typography>
            )}

            <List sx={{ px: collapsed ? 1 : 1.5, py: 0 }}>
              {section.items.map((item) => (
                <Tooltip key={item.path} title={collapsed ? item.label : ''} placement="right">
                  <ListItemButton
                    component={NavLink}
                    to={item.path}
                    end={item.end}
                    onClick={onNavigate}
                    sx={{
                      borderRadius: 2,
                      mb: 0.5,
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      '&.active': {
                        bgcolor: 'primary.main',
                        color: 'primary.contrastText',
                        '& .MuiListItemIcon-root': { color: 'inherit' },
                        '&:hover': { bgcolor: 'primary.dark' },
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: collapsed ? 0 : 40, justifyContent: 'center' }}>
                      <item.icon fontSize="small" />
                    </ListItemIcon>
                    {!collapsed && <ListItemText primary={item.label} />}
                  </ListItemButton>
                </Tooltip>
              ))}
            </List>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

const Sidebar = () => {
  const dispatch = useDispatch();
  const { isMobile } = useResponsive();
  const sidebarOpen = useSelector((state) => state.layout.sidebarOpen);
  const sidebarCollapsed = useSelector((state) => state.layout.sidebarCollapsed);

  if (isMobile) {
    return (
      <Drawer
        variant="temporary"
        open={sidebarOpen}
        onClose={() => dispatch(closeSidebar())}
        ModalProps={{ keepMounted: true }}
        sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' } }}
      >
        <SidebarContent collapsed={false} onNavigate={() => dispatch(closeSidebar())} />
      </Drawer>
    );
  }

  const width = sidebarCollapsed ? DRAWER_WIDTH_COLLAPSED : DRAWER_WIDTH;

  return (
    <Drawer
      variant="permanent"
      sx={{
        width,
        flexShrink: 0,
        whiteSpace: 'nowrap',
        '& .MuiDrawer-paper': {
          width,
          boxSizing: 'border-box',
          borderRight: '1px solid',
          borderColor: 'divider',
          overflowX: 'hidden',
          transition: (theme) => theme.transitions.create('width', { duration: 200 }),
        },
      }}
    >
      <SidebarContent collapsed={sidebarCollapsed} />
    </Drawer>
  );
};

export default Sidebar;
