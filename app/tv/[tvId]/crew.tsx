import TvCrew from '@app/components/TvDetails/TvCrew';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function TvCrewPage() {
  return <TvCrew />;
}

export default withAfterInteractions(TvCrewPage);
