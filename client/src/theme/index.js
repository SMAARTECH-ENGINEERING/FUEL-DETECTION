import { createTheme } from '@mui/material/styles';
import { getPalette } from './palette';
import { typography } from './typography';

export const getAppTheme = (mode, accentColor) =>
  createTheme({
    palette: getPalette(mode, accentColor),
    typography,
    shape: { borderRadius: 10 },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { borderRadius: 8 },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: ({ theme }) => ({
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: 'none',
          }),
        },
      },
    },
  });
