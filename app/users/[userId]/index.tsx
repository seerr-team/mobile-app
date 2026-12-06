import UserProfile from '@app/components/UserProfile';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function UserPage() {
  return <UserProfile />;
}

export default withAfterInteractions(UserPage);
