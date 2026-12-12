import Blocklist from '@app/components/Blocklist';
import useRouteGuard from '@app/hooks/useRouteGuard';
import { Permission } from '@app/hooks/useUser';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function BlocklistPage() {
  useRouteGuard([Permission.MANAGE_BLOCKLIST, Permission.VIEW_BLOCKLIST], {
    type: 'or',
  });
  return <Blocklist />;
}

export default withAfterInteractions(BlocklistPage);
