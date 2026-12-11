import MovieCast from '@app/components/MovieDetails/MovieCast';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function MovieCastPage() {
  return <MovieCast />;
}

export default withAfterInteractions(MovieCastPage);
