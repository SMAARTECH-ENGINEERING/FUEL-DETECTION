import { Box, Stack, Typography } from '@mui/material';

/**
 * Horizontal bars for a {category: count} breakdown - bars grow from a
 * single baseline (left edge), capped thickness, rounded only at the data
 * end, value labeled at the tip rather than a number stamped on every
 * point. `colorFor`/`labelFor` let the caller decide whether a category is
 * a reserved status color (severity/status breakdowns) or a neutral series
 * color (type breakdowns), per the data-viz palette rules.
 */
const CategoryBreakdownBars = ({ title, data, colorFor, labelFor }) => {
  const entries = Object.entries(data || {});
  const max = Math.max(1, ...entries.map(([, count]) => count));

  if (entries.length === 0) return null;

  return (
    <Box sx={{ flex: 1, minWidth: 220 }}>
      {title && (
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          {title}
        </Typography>
      )}
      <Stack spacing={1}>
        {entries.map(([key, count]) => (
          <Stack key={key} direction="row" alignItems="center" spacing={1.5}>
            <Typography variant="body2" sx={{ width: 110, flexShrink: 0 }} noWrap>
              {labelFor ? labelFor(key) : key}
            </Typography>
            <Box sx={{ flex: 1, height: 20, bgcolor: 'action.hover', borderRadius: '4px', overflow: 'hidden' }}>
              <Box
                sx={{
                  height: '100%',
                  width: `${(count / max) * 100}%`,
                  bgcolor: colorFor ? colorFor(key) : 'primary.main',
                  borderRadius: '4px',
                  transition: 'width 300ms ease',
                }}
              />
            </Box>
            <Typography variant="body2" fontWeight={600} sx={{ width: 32, textAlign: 'right', flexShrink: 0 }}>
              {count}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
};

export default CategoryBreakdownBars;
