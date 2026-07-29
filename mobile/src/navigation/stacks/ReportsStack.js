import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { REPORT_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import ReportListScreen from '../../screens/reports/ReportListScreen';
import ReportDetailScreen from '../../screens/reports/ReportDetailScreen';

const Stack = createNativeStackNavigator();

export default function ReportsStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={REPORT_ROUTES.LIST}
        component={ReportListScreen}
        options={{ title: 'Reports', headerLeft: () => <DrawerMenuButton /> }}
      />
      <Stack.Screen name={REPORT_ROUTES.DETAIL} component={ReportDetailScreen} options={{ title: 'Report' }} />
    </Stack.Navigator>
  );
}
