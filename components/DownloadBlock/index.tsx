import Badge from '@app/components/Common/Badge';
import FormattedRelativeTime from '@app/components/Common/FormattedRelativeTime';
import ThemedText from '@app/components/Common/ThemedText';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import type { DownloadingItem } from '@server/lib/downloadtracker';
import { useIntl } from 'react-intl';
import { View } from 'react-native';

const messages = getSeerrMessages('components.DownloadBlock');

interface DownloadBlockProps {
  downloadItem: DownloadingItem;
  is4k?: boolean;
  title?: string;
}

const DownloadBlock = ({
  downloadItem,
  is4k = false,
  title,
}: DownloadBlockProps) => {
  const intl = useIntl();
  const { hasPermission } = useUser();

  return (
    <View className="p-4">
      <ThemedText className="mb-2 text-sm" numberOfLines={1}>
        {hasPermission(Permission.ADMIN)
          ? downloadItem.title
          : downloadItem.episode
            ? intl.formatMessage(messages.formattedTitle, {
                title,
                seasonNumber: downloadItem?.episode?.seasonNumber,
                episodeNumber: downloadItem?.episode?.episodeNumber,
              })
            : title}
      </ThemedText>
      <View className="relative mb-2 h-6 min-w-0 overflow-hidden rounded-full bg-gray-700">
        <View
          className="h-8 bg-indigo-600 transition-all duration-200 ease-in-out"
          style={{
            width: `${
              downloadItem.size
                ? Math.round(
                    ((downloadItem.size - downloadItem.sizeLeft) /
                      downloadItem.size) *
                      100
                  )
                : 0
            }%`,
          }}
        />
        <View className="absolute inset-0 flex h-6 w-full items-center justify-center">
          <ThemedText className="text-xs">
            {downloadItem.size
              ? Math.round(
                  ((downloadItem.size - downloadItem.sizeLeft) /
                    downloadItem.size) *
                    100
                )
              : 0}
            %
          </ThemedText>
        </View>
      </View>
      <View className="flex flex-row items-center justify-between">
        <View className="flex flex-row">
          {is4k && (
            <Badge badgeType="warning" className="mr-2">
              4K
            </Badge>
          )}
          <Badge className="capitalize">{downloadItem.status}</Badge>
        </View>
        <ThemedText className="text-xs">
          {downloadItem.estimatedCompletionTime
            ? intl.formatMessage(messages.estimatedtime, {
                time: (
                  <FormattedRelativeTime
                    key="time"
                    value={new Date(downloadItem.estimatedCompletionTime)}
                    updateIntervalInSeconds={1}
                    numeric="auto"
                  />
                ),
              })
            : ''}
        </ThemedText>
      </View>
    </View>
  );
};

export default DownloadBlock;
