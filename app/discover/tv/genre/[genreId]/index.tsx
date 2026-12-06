import DiscoverTvGenre from '@app/components/Discover/DiscoverTvGenre';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function DiscoverTvGenrePage() {
  return <DiscoverTvGenre />;
}

export default withAfterInteractions(DiscoverTvGenrePage);
