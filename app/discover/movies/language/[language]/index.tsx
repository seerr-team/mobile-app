import DiscoverMovieLanguage from '@app/components/Discover/DiscoverMovieLanguage';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function DiscoverMovieLanguagePage() {
  return <DiscoverMovieLanguage />;
}

export default withAfterInteractions(DiscoverMovieLanguagePage);
