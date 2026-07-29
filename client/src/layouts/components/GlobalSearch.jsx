import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IconButton,
  Dialog,
  Box,
  TextField,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Tooltip,
  Chip,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import useAuth from '@/hooks/useAuth';
import { NAV_ITEMS } from '@/constants/navigation';

/**
 * Quick-navigation search (Ctrl/Cmd+K) over the same permission-gated nav
 * config the sidebar renders from - so it only ever suggests pages the user
 * can actually open. Once Modules 6+ add real list pages with real records
 * (vehicles by plate, drivers by name, ...), this is the natural place to
 * extend results to those too - not a reason to fake that data now.
 */
const GlobalSearch = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const results = useMemo(() => {
    const visible = NAV_ITEMS.filter((item) => hasPermission(item.permission));
    if (!query.trim()) return visible;
    const q = query.trim().toLowerCase();
    return visible.filter((item) => item.label.toLowerCase().includes(q));
  }, [query, hasPermission]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const isShortcut = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      if (isShortcut) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleClose = () => {
    setOpen(false);
    setQuery('');
  };

  const goTo = (item) => {
    if (!item) return;
    handleClose();
    navigate(item.path);
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      goTo(results[activeIndex]);
    }
  };

  return (
    <>
      <Tooltip title="Search (Ctrl+K)">
        <IconButton onClick={() => setOpen(true)}>
          <SearchRoundedIcon />
        </IconButton>
      </Tooltip>

      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth="sm"
        fullWidth
        TransitionProps={{ onEntered: () => inputRef.current?.focus() }}
        PaperProps={{ sx: { position: 'fixed', top: 96, m: 0 } }}
      >
        <Box sx={{ p: 1.5 }}>
          <TextField
            inputRef={inputRef}
            fullWidth
            autoFocus
            placeholder="Search pages..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </Box>

        <List sx={{ maxHeight: 360, overflowY: 'auto', pt: 0 }}>
          {results.length === 0 && (
            <Box sx={{ px: 2, py: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No matching pages.
              </Typography>
            </Box>
          )}

          {results.map((item, index) => (
            <ListItemButton
              key={item.path}
              selected={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => goTo(item)}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <item.icon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={item.label} />
              {item.path === '/' && <Chip label="Home" size="small" variant="outlined" />}
            </ListItemButton>
          ))}
        </List>
      </Dialog>
    </>
  );
};

export default GlobalSearch;
