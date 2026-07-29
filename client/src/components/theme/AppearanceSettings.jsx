import { useDispatch, useSelector } from 'react-redux';
import { Box, Stack, Typography, ToggleButtonGroup, ToggleButton, Tooltip } from '@mui/material';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import SettingsSuggestRoundedIcon from '@mui/icons-material/SettingsSuggestRounded';
import ViewComfyRoundedIcon from '@mui/icons-material/ViewComfyRounded';
import ViewCompactRoundedIcon from '@mui/icons-material/ViewCompactRounded';
import { setThemeMode, setAccentColor, setDensity } from '@/redux/slices/themeSlice';
import { ACCENT_COLOR_VALUES, getPalette } from '@/theme/palette';

const ACCENT_LABELS = { blue: 'Blue', indigo: 'Indigo', teal: 'Teal', rose: 'Rose', amber: 'Amber' };

/**
 * Personal appearance preferences - deliberately not on the company-wide
 * /settings page (Module 19, server-persisted, setting:manage only): this
 * is per-browser, client-only state every authenticated user controls for
 * themselves, so it lives on their own Profile page instead.
 */
const AppearanceSettings = () => {
  const dispatch = useDispatch();
  const { mode, accentColor, density } = useSelector((state) => state.theme);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          Theme
        </Typography>
        <ToggleButtonGroup value={mode} exclusive onChange={(_e, value) => value && dispatch(setThemeMode(value))} size="small">
          <ToggleButton value="light">
            <LightModeRoundedIcon fontSize="small" sx={{ mr: 1 }} />
            Light
          </ToggleButton>
          <ToggleButton value="dark">
            <DarkModeRoundedIcon fontSize="small" sx={{ mr: 1 }} />
            Dark
          </ToggleButton>
          <ToggleButton value="system">
            <SettingsSuggestRoundedIcon fontSize="small" sx={{ mr: 1 }} />
            System
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Box>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          Accent color
        </Typography>
        <Stack direction="row" spacing={1.5}>
          {ACCENT_COLOR_VALUES.map((color) => {
            const swatch = getPalette('light', color).primary.main;
            const selected = accentColor === color;
            return (
              <Tooltip key={color} title={ACCENT_LABELS[color]}>
                <Box
                  component="button"
                  type="button"
                  onClick={() => dispatch(setAccentColor(color))}
                  aria-label={ACCENT_LABELS[color]}
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    bgcolor: swatch,
                    border: '2px solid',
                    borderColor: selected ? 'text.primary' : 'transparent',
                    outline: selected ? '2px solid' : 'none',
                    outlineColor: swatch,
                    outlineOffset: '2px',
                    cursor: 'pointer',
                    p: 0,
                  }}
                />
              </Tooltip>
            );
          })}
        </Stack>
      </Box>

      <Box>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          Table density
        </Typography>
        <ToggleButtonGroup value={density} exclusive onChange={(_e, value) => value && dispatch(setDensity(value))} size="small">
          <ToggleButton value="comfortable">
            <ViewComfyRoundedIcon fontSize="small" sx={{ mr: 1 }} />
            Comfortable
          </ToggleButton>
          <ToggleButton value="compact">
            <ViewCompactRoundedIcon fontSize="small" sx={{ mr: 1 }} />
            Compact
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>
    </Stack>
  );
};

export default AppearanceSettings;
