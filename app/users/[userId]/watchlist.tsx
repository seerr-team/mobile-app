import DiscoverWatchlist from '@app/components/Discover/DiscoverWatchlist';
import useRouteGuard from '@app/hooks/useRouteGuard';
import { Permission } from '@app/hooks/useUser';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function UserRequestsPage() {
  useRouteGuard([Permission.MANAGE_REQUESTS, Permission.WATCHLIST_VIEW], {
    type: 'or',
  });
  return <DiscoverWatchlist />;
}

export default withAfterInteractions(UserRequestsPage);
