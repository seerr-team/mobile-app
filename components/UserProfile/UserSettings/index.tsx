import Alert from '@app/components/Common/Alert';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import type { SettingsRoute } from '@app/components/Common/SettingsTabs';
import SettingsTabs from '@app/components/Common/SettingsTabs';
import ErrorPage from '@app/components/ErrorPage';
import {
  BOTTOM_NAVIGATION_HEIGHT,
  getBottomNavigationInset,
} from '@app/components/Layout/BottomNavigation';
import ProfileHeader from '@app/components/UserProfile/ProfileHeader';
import {
  useTopBarHeight,
  useTopBarScrollProps,
} from '@app/context/TopBarContext';
import useSettings from '@app/hooks/useSettings';
import { useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { hasPermission, Permission } from '@server/lib/permissions';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import UserGeneralSettings from './UserGeneralSettings';
import UserLinkedAccountsSettings from './UserLinkedAccountsSettings';
import UserNotificationSettings from './UserNotificationSettings';
import UserPasswordChange from './UserPasswordChange';
import UserPermissions from './UserPermissions';

const messages = getSeerrMessages('components.UserProfile.UserSettings');

const UserSettings = () => {
  const searchParams = useLocalSearchParams();
  const settings = useSettings();
  const { user: currentUser } = useUser();
  const { user, error } = useUser({ id: Number(searchParams.userId) });
  const intl = useIntl();
  const insets = useSafeAreaInsets();
  const topBarHeight = useTopBarHeight();
  const topBarScrollProps = useTopBarScrollProps();
  const [currentRoute, setCurrentRoute] = useState<string>();

  if (!user && !error) {
    return (
      <View className="flex flex-1 items-center justify-center">
        <LoadingSpinner />
      </View>
    );
  }

  if (!user) {
    return <ErrorPage statusCode={500} />;
  }

  const settingsRoutes: SettingsRoute[] = [
    {
      key: 'general',
      text: intl.formatMessage(messages.menuGeneralSettings),
      component: UserGeneralSettings,
    },
    {
      key: 'password',
      text: intl.formatMessage(messages.menuChangePass),
      hidden:
        (!settings.currentSettings.localLogin &&
          !hasPermission(Permission.ADMIN, currentUser?.permissions ?? 0)) ||
        (currentUser?.id !== 1 &&
          currentUser?.id !== user?.id &&
          hasPermission(Permission.ADMIN, user?.permissions ?? 0)),
      component: UserPasswordChange,
    },
    {
      key: 'linked-accounts',
      text: intl.formatMessage(messages.menuLinkedAccounts),
      component: UserLinkedAccountsSettings,
    },
    {
      key: 'notifications',
      text: intl.formatMessage(messages.menuNotifications),
      component: UserNotificationSettings,
    },
    {
      key: 'permissions',
      text: intl.formatMessage(messages.menuPermissions),
      requiredPermission: Permission.MANAGE_USERS,
      hidden: currentUser?.id !== 1 && currentUser?.id === user.id,
      component: UserPermissions,
    },
  ];

  if (currentUser?.id !== 1 && user.id === 1) {
    return (
      <View style={{ paddingTop: topBarHeight }}>
        <ProfileHeader user={user} isSettingsPage />
        <View className="mt-6 px-4">
          <Alert
            title={intl.formatMessage(messages.unauthorizedDescription)}
            type="error"
          />
        </View>
      </View>
    );
  }

  const CurrentRoute =
    settingsRoutes.find((route) => route.key === currentRoute) ||
    settingsRoutes[0];

  return (
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: topBarHeight }}
      {...topBarScrollProps}
      extraKeyboardSpace={
        -(BOTTOM_NAVIGATION_HEIGHT + getBottomNavigationInset(insets.bottom))
      }
    >
      <ProfileHeader user={user} isSettingsPage />
      <View className="mt-6 px-4">
        <SettingsTabs
          settingsRoutes={settingsRoutes}
          onChange={(route) => setCurrentRoute(route.key)}
        />
      </View>
      <View className="mt-10 text-white">
        {CurrentRoute.component && <CurrentRoute.component />}
      </View>
    </KeyboardAwareScrollView>
  );
};

export default UserSettings;
