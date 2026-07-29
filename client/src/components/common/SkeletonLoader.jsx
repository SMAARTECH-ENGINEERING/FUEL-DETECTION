import { Box, Skeleton, Stack } from '@mui/material';

/**
 * Generic skeleton placeholder covering the shapes reused across feature
 * modules. Feature-specific skeletons (e.g. a vehicle status card) should
 * compose these variants rather than hand-rolling new <Skeleton> markup.
 */
const SkeletonLoader = ({ variant = 'list', rows = 5, height = 220 }) => {
  if (variant === 'card') {
    return <Skeleton variant="rounded" width="100%" height={height} />;
  }

  if (variant === 'table') {
    return (
      <Stack spacing={1}>
        <Skeleton variant="rounded" height={40} />
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} variant="rounded" height={48} />
        ))}
      </Stack>
    );
  }

  if (variant === 'stat') {
    return (
      <Box display="grid" gridTemplateColumns="repeat(auto-fit, minmax(220px, 1fr))" gap={2}>
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} variant="rounded" height={100} />
        ))}
      </Box>
    );
  }

  // 'list'
  return (
    <Stack spacing={1.5}>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} variant="rounded" height={56} />
      ))}
    </Stack>
  );
};

export default SkeletonLoader;
