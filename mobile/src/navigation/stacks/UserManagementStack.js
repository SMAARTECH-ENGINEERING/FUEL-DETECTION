import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { USER_MANAGEMENT_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import UserListScreen from '../../screens/userManagement/UserListScreen';
import UserDetailScreen from '../../screens/userManagement/UserDetailScreen';
import InviteUserScreen from '../../screens/userManagement/InviteUserScreen';
import EditUserScreen from '../../screens/userManagement/EditUserScreen';

const Stack = createNativeStackNavigator();

export default function UserManagementStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={USER_MANAGEMENT_ROUTES.LIST}
        component={UserListScreen}
        options={{ title: 'User Management', headerLeft: () => <DrawerMenuButton /> }}
      />
      <Stack.Screen name={USER_MANAGEMENT_ROUTES.DETAIL} component={UserDetailScreen} options={{ title: 'User' }} />
      <Stack.Screen
        name={USER_MANAGEMENT_ROUTES.INVITE}
        component={InviteUserScreen}
        options={{ title: 'Invite User' }}
      />
      <Stack.Screen name={USER_MANAGEMENT_ROUTES.EDIT} component={EditUserScreen} options={{ title: 'Edit User' }} />
    </Stack.Navigator>
  );
}
