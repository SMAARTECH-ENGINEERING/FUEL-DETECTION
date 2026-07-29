import { StyleSheet, View } from 'react-native';
import { Badge, Text } from 'react-native-paper';

const TONE_COLORS = {
  success: '#2E7D32',
  danger: '#D32F2F',
  warning: '#F9A825',
  neutral: '#616161',
  info: '#0288D1',
};

// Generic pill badge for status/role display — reused across every module
// with list rows (users, vehicles, drivers, devices, trips, alerts...).
export default function StatusBadge({ label, tone = 'neutral' }) {
  const color = TONE_COLORS[tone] || TONE_COLORS.neutral;

  return (
    <View style={[styles.pill, { backgroundColor: `${color}22` }]}>
      <Badge style={[styles.dot, { backgroundColor: color }]} size={8} />
      <Text style={[styles.label, { color }]} variant="labelSmall">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  dot: {
    alignSelf: 'center',
  },
  label: {
    textTransform: 'capitalize',
  },
});
