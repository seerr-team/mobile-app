import BlocklistedTagsBadge from '@app/components/BlocklistedTagsBadge';
import Badge from '@app/components/Common/Badge';
import Button from '@app/components/Common/Button';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import TextLink from '@app/components/Common/TextLink';
import ThemedText from '@app/components/Common/ThemedText';
import Tooltip from '@app/components/Common/Tooltip';
import useServerUrl from '@app/hooks/useServerUrl';
import useToasts from '@app/hooks/useToasts';
import { useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { Calendar, Trash, User } from '@nandorojo/heroicons/24/solid';
import type { MediaType } from '@server/constants/media';
import type { Blocklist } from '@server/entity/Blocklist';
import axios from 'axios';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import useSWR from 'swr';

const messages = getSeerrMessages('component.BlocklistBlock');

interface BlocklistBlockProps {
  tmdbId: number;
  mediaType: MediaType;
  onUpdate?: () => void;
  onDelete?: () => void;
}

const BlocklistBlock = ({
  tmdbId,
  mediaType,
  onUpdate,
  onDelete,
}: BlocklistBlockProps) => {
  const serverUrl = useServerUrl();
  const { user } = useUser();
  const intl = useIntl();
  const [isUpdating, setIsUpdating] = useState(false);
  const { addToast } = useToasts();
  const { data } = useSWR<Blocklist>(
    `${serverUrl}/api/v1/blocklist/${tmdbId}?mediaType=${mediaType}`
  );

  const removeFromBlocklist = async (tmdbId: number, title?: string) => {
    setIsUpdating(true);

    try {
      await axios.delete(
        `${serverUrl}/api/v1/blocklist/${tmdbId}?mediaType=${mediaType}`
      );

      addToast(
        <ThemedText>
          {intl.formatMessage(globalMessages.removeFromBlocklistSuccess, {
            title,
            strong: (msg: React.ReactNode) => (
              <ThemedText key="strong" className="font-bold">
                {msg}
              </ThemedText>
            ),
          })}
        </ThemedText>,
        { appearance: 'success', autoDismiss: true }
      );
    } catch {
      addToast(intl.formatMessage(globalMessages.blocklistError), {
        appearance: 'error',
        autoDismiss: true,
      });
    }

    onUpdate?.();
    onDelete?.();

    setIsUpdating(false);
  };

  if (!data) {
    return (
      <>
        <LoadingSpinner />
      </>
    );
  }

  return (
    <View className="px-4 py-3">
      <View className="flex flex-row items-center justify-between">
        <View className="mr-6 min-w-0 flex-1">
          <View className="white mb-1 flex flex-row flex-nowrap items-center">
            {data.user ? (
              <>
                <Tooltip content={intl.formatMessage(messages.blocklistedby)}>
                  <User
                    className="mr-1.5 min-w-0 flex-shrink-0"
                    width={20}
                    height={20}
                    color="#d1d5db"
                  />
                </Tooltip>
                <TextLink
                  href={
                    data.user.id === user?.id
                      ? '/profile'
                      : `/users/${data.user.id}`
                  }
                  className="flex-shrink text-sm font-semibold leading-5 text-gray-100"
                >
                  {data.user.displayName}
                </TextLink>
              </>
            ) : data.blocklistedTags ? (
              <>
                <ThemedText
                  className="flex-shrink text-sm leading-5 text-gray-300"
                  numberOfLines={1}
                >
                  {intl.formatMessage(messages.blocklistedby)}:{' '}
                </ThemedText>
                <BlocklistedTagsBadge /* data={data} */ />
              </>
            ) : null}
          </View>
        </View>
        <View className="ml-2 flex flex-shrink-0 flex-row flex-wrap">
          <Tooltip
            content={intl.formatMessage(globalMessages.removefromBlocklist)}
          >
            <Button
              buttonType="danger"
              onClick={() => removeFromBlocklist(data.tmdbId, data.title)}
              disabled={isUpdating}
            >
              <Trash color="#ffffff" width={16} height={16} />
            </Button>
          </Tooltip>
        </View>
      </View>
      <View className="mt-2 sm:flex-row sm:justify-between">
        <View className="sm:flex-row">
          <View className="mr-6 flex flex-row items-center">
            <Badge badgeType="danger">
              {intl.formatMessage(globalMessages.blocklisted)}
            </Badge>
          </View>
        </View>
        <View className="mt-2 flex flex-row items-center sm:mt-0">
          <Tooltip content={intl.formatMessage(messages.blocklistdate)}>
            <Calendar
              className="mr-1.5 flex-shrink-0"
              width={20}
              height={20}
              color="#d1d5db"
            />
          </Tooltip>
          <ThemedText className="text-sm leading-5 text-gray-300">
            {intl.formatDate(data.createdAt, {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </ThemedText>
        </View>
      </View>
    </View>
  );
};

export default BlocklistBlock;
