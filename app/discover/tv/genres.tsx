import TvGenreList from '@app/components/Discover/TvGenreList';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function TvGenresPage() {
  return <TvGenreList />;
}

export default withAfterInteractions(TvGenresPage);
