import MovieCrew from '@app/components/MovieDetails/MovieCrew';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function MovieCrewPage() {
  return <MovieCrew />;
}

export default withAfterInteractions(MovieCrewPage);
