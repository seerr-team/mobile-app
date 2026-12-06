import MovieGenreList from '@app/components/Discover/MovieGenreList';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function MovieGenresPage() {
  return <MovieGenreList />;
}

export default withAfterInteractions(MovieGenresPage);
