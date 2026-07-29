import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { PROFILE_ROUTES } from '../routeNames';
import DrawerMenuButton from '../DrawerMenuButton';
import ProfileHomeScreen from '../../screens/profile/ProfileHomeScreen';
import EditProfileScreen from '../../screens/profile/EditProfileScreen';
import ChangePasswordScreen from '../../screens/profile/ChangePasswordScreen';
import CompanyProfileScreen from '../../screens/profile/CompanyProfileScreen';

const Stack = createNativeStackNavigator();

export default function ProfileStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name={PROFILE_ROUTES.HOME}
        component={ProfileHomeScreen}
        options={{ title: 'Profile', headerLeft: () => <DrawerMenuButton /> }}
      />
      <Stack.Screen name={PROFILE_ROUTES.EDIT} component={EditProfileScreen} options={{ title: 'Edit Profile' }} />
      <Stack.Screen
        name={PROFILE_ROUTES.CHANGE_PASSWORD}
        component={ChangePasswordScreen}
        options={{ title: 'Change Password' }}
      />
      <Stack.Screen
        name={PROFILE_ROUTES.COMPANY}
        component={CompanyProfileScreen}
        options={{ title: 'Company Details' }}
      />
    </Stack.Navigator>
  );
}
