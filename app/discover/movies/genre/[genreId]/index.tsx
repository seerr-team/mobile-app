import DiscoverMovieGenre from '@app/components/Discover/DiscoverMovieGenre';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function DiscoverMoviesGenrePage() {
  return <DiscoverMovieGenre />;
}

export default withAfterInteractions(DiscoverMoviesGenrePage);
