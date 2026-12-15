import ResetPassword from '@app/components/ResetPassword';
import { withAfterInteractions } from '@app/utils/withAfterInteractions';

function ResetPasswordPage() {
  return <ResetPassword />;
}

export default withAfterInteractions(ResetPasswordPage);
