import DiscoverWatchlist from '@app/components/Discover/DiscoverWatchlist';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function UserWatchlistPage() {
  return <DiscoverWatchlist />;
}

export default withAfterInteractions(UserWatchlistPage);
