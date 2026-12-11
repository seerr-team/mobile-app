import TvCast from '@app/components/TvDetails/TvCast';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function TvCastPage() {
  return <TvCast />;
}

export default withAfterInteractions(TvCastPage);
