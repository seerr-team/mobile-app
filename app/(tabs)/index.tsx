import Discover from '@app/components/Discover';
import { useUser } from '@app/hooks/useUser';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function Home() {
  const { user } = useUser();

  // avoid useless discover rendering
  if (!user) {
    return null;
  }

  return <Discover />;
}

export default withAfterInteractions(Home);
