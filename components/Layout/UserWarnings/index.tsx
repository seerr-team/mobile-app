import ThemedText from '@app/components/Common/ThemedText';
import AddEmailModal from '@app/components/Login/AddEmailModal';
import { useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import {
  ChevronRight,
  ExclamationTriangle,
} from '@nandorojo/heroicons/24/outline';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable } from 'react-native';

const messages = getSeerrMessages('components.Layout.UserWarnings');

const UserWarnings: React.FC = () => {
  const intl = useIntl();
  const { user, revalidate } = useUser();
  const [showEmailModal, setShowEmailModal] = useState(false);

  if (!user || !user.warnings || user.warnings.length === 0) {
    return null;
  }

  let warningText = '';
  let showSetEmail = false;

  for (const warning of user.warnings) {
    switch (warning) {
      case 'userEmailRequired':
        warningText = intl.formatMessage(messages.emailRequired);
        showSetEmail = true;
        break;
    }
  }

  if (!warningText) {
    return null;
  }

  return (
    <>
      {showEmailModal && (
        <AddEmailModal
          onClose={() => setShowEmailModal(false)}
          onSave={() => {
            setShowEmailModal(false);
            revalidate();
          }}
        />
      )}
      <Pressable
        onPress={showSetEmail ? () => setShowEmailModal(true) : undefined}
        className="service-error-banner mb-4 w-full cursor-pointer flex-row transition duration-300 hover:border-yellow-400 hover:bg-yellow-500/30 focus:border-yellow-400 focus:bg-yellow-500/30"
      >
        <ExclamationTriangle
          className="flex-shrink-0"
          width={20}
          height={20}
          color="#fef08a"
        />
        <ThemedText className="flex-1 text-left text-sm text-yellow-200">
          <ThemedText className="text-sm font-bold text-yellow-200">
            {intl.formatMessage(messages.profileIncomplete)}
          </ThemedText>
          {': '}
          {warningText}
        </ThemedText>
        <ChevronRight
          className="flex-shrink-0"
          width={20}
          height={20}
          color="#fef08a"
        />
      </Pressable>
    </>
  );
};

export default UserWarnings;
