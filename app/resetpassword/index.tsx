import RequestResetLink from '@app/components/ResetPassword/RequestResetLink';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function RequestResetLinkPage() {
  return <RequestResetLink />;
}

export default withAfterInteractions(RequestResetLinkPage);
