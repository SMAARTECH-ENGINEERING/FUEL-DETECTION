import { IconButton } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';

// Used by navigators nested under the Drawer whose own header replaces the
// Drawer's (which would otherwise double up) — this restores the hamburger.
export default function DrawerMenuButton() {
  const navigation = useNavigation();
  return <IconButton icon="menu" onPress={() => navigation.getParent()?.openDrawer()} />;
}
