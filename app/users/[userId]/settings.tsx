import UserSettings from '@app/components/UserProfile/UserSettings';
import useRouteGuard from '@app/hooks/useRouteGuard';
import { Permission } from '@app/hooks/useUser';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function UserSettingsPage() {
  useRouteGuard(Permission.MANAGE_USERS);
  return <UserSettings />;
}

export default withAfterInteractions(UserSettingsPage);
