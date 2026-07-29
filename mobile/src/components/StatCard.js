import { StyleSheet, View } from 'react-native';
import { Card, Text, useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function StatCard({ icon, label, value, color, onPress }) {
  const theme = useTheme();
  const tint = color || theme.colors.primary;

  return (
    <Card style={styles.card} onPress={onPress} mode="outlined">
      <Card.Content style={styles.content}>
        <View style={[styles.iconWrap, { backgroundColor: `${tint}22` }]}>
          <MaterialCommunityIcons name={icon} size={22} color={tint} />
        </View>
        <View style={styles.textWrap}>
          <Text variant="titleLarge">{value}</Text>
          <Text variant="bodySmall" style={styles.label} numberOfLines={2}>
            {label}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexBasis: '48%',
    marginBottom: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flexShrink: 1,
  },
  label: {
    opacity: 0.6,
  },
});
