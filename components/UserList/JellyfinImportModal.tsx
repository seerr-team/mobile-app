import Alert from '@app/components/Common/Alert';
import CachedImage from '@app/components/Common/CachedImage';
import Modal from '@app/components/Common/Modal';
import Switch from '@app/components/Common/Switch';
import ThemedText from '@app/components/Common/ThemedText';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import useToasts from '@app/hooks/useToasts';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { MediaServerType } from '@server/constants/server';
import type { UserResultsResponse } from '@server/interfaces/api/userInterfaces';
import axios from 'axios';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import useSWR from 'swr';

interface JellyfinImportProps {
  onCancel?: () => void;
  onComplete?: () => void;
  children?: React.ReactNode;
}

const messages = getSeerrMessages('components.UserList');

const JellyfinImportModal: React.FC<JellyfinImportProps> = ({
  onCancel,
  onComplete,
  children,
}) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const settings = useSettings();
  const { addToast } = useToasts();
  const [isImporting, setImporting] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const { data, error } = useSWR<
    {
      id: string;
      title: string;
      username: string;
      email: string;
      thumb: string;
    }[]
  >(`${serverUrl}/api/v1/settings/jellyfin/users`, {
    revalidateOnMount: true,
  });

  const { data: existingUsers } = useSWR<UserResultsResponse>(
    `${serverUrl}/api/v1/user?take=${children}`
  );

  const importUsers = async () => {
    setImporting(true);

    try {
      const { data: createdUsers } = await axios.post(
        `${serverUrl}/api/v1/user/import-from-jellyfin`,
        { jellyfinUserIds: selectedUsers }
      );

      if (!createdUsers.length) {
        throw new Error('No users were imported from Jellyfin.');
      }

      addToast(
        <ThemedText>
          {intl.formatMessage(messages.importedfromJellyfin, {
            userCount: createdUsers.length,
            strong: (msg: React.ReactNode) => (
              <ThemedText key="strong" className="font-bold">
                {msg}
              </ThemedText>
            ),
            mediaServerName:
              settings.currentSettings.mediaServerType === MediaServerType.EMBY
                ? 'Emby'
                : 'Jellyfin',
          })}
        </ThemedText>,
        {
          autoDismiss: true,
          appearance: 'success',
        }
      );

      addToast(
        intl.formatMessage(messages.importedUsersNoPassword, {
          applicationTitle: settings.currentSettings.applicationTitle,
          mediaServerName:
            settings.currentSettings.mediaServerType === MediaServerType.EMBY
              ? 'Emby'
              : 'Jellyfin',
        }),
        {
          autoDismiss: false,
          appearance: 'warning',
        }
      );

      if (onComplete) {
        onComplete();
      }
    } catch {
      addToast(
        intl.formatMessage(messages.importfromJellyfinerror, {
          mediaServerName:
            settings.currentSettings.mediaServerType === MediaServerType.EMBY
              ? 'Emby'
              : 'Jellyfin',
        }),
        {
          autoDismiss: true,
          appearance: 'error',
        }
      );
    } finally {
      setImporting(false);
    }
  };

  const isSelectedUser = (JellyfinId: string): boolean =>
    selectedUsers.includes(JellyfinId);

  const isAllUsers = (): boolean => selectedUsers.length === data?.length;

  const toggleUser = (JellyfinId: string): void => {
    if (selectedUsers.includes(JellyfinId)) {
      setSelectedUsers((users) => users.filter((user) => user !== JellyfinId));
    } else {
      setSelectedUsers((users) => [...users, JellyfinId]);
    }
  };

  const toggleAllUsers = (): void => {
    if (data && selectedUsers.length >= 0 && !isAllUsers()) {
      setSelectedUsers(data.map((user) => user.id));
    } else {
      setSelectedUsers([]);
    }
  };

  return (
    <Modal
      show
      loading={!data && !error}
      title={intl.formatMessage(messages.importfromJellyfin, {
        mediaServerName:
          settings.currentSettings.mediaServerType === MediaServerType.EMBY
            ? 'Emby'
            : 'Jellyfin',
      })}
      onOk={() => {
        importUsers();
      }}
      okDisabled={isImporting || !selectedUsers.length}
      okText={intl.formatMessage(
        isImporting ? globalMessages.importing : globalMessages.import
      )}
      onCancel={onCancel}
    >
      {data?.length ? (
        <>
          {settings.currentSettings.newPlexLogin && (
            <Alert
              title={intl.formatMessage(messages.newJellyfinsigninenabled, {
                mediaServerName:
                  settings.currentSettings.mediaServerType ===
                  MediaServerType.EMBY
                    ? 'Emby'
                    : 'Jellyfin',
                strong: (msg: React.ReactNode) => (
                  <ThemedText key="strong" className="font-semibold text-white">
                    {msg}
                  </ThemedText>
                ),
              })}
              type="info"
            />
          )}
          <View className="flex flex-col">
            <View className="-mx-4 sm:mx-0">
              <View className="inline-block min-w-full py-2 align-middle">
                <View className="overflow-hidden bg-gray-600 sm:rounded-lg">
                  <View className="min-w-full">
                    <View className="flex flex-row">
                      <View className="flex w-16 items-center justify-center bg-gray-500 py-3">
                        <Switch
                          value={isAllUsers()}
                          onValueChange={() => toggleAllUsers()}
                          trackColor={{ false: '#1f2937', true: '#6366f1' }}
                        />
                      </View>
                      <View className="flex flex-1 justify-center bg-gray-500 px-1 py-3 md:px-6">
                        <ThemedText className="text-left text-xs font-medium uppercase leading-4 tracking-wider text-gray-200">
                          {intl.formatMessage(messages.user)}
                        </ThemedText>
                      </View>
                    </View>
                    {data
                      ?.filter(
                        (user) =>
                          !existingUsers?.results.some(
                            (u) => u.jellyfinUserId === user.id
                          )
                      )
                      .map((user, index) => (
                        <View
                          key={`user-${user.id}`}
                          className={`flex flex-row ${
                            index > 0 ? 'border-t border-gray-700' : ''
                          }`}
                        >
                          <View className="flex w-16 items-center justify-center py-4">
                            <Switch
                              value={isSelectedUser(user.id)}
                              onValueChange={() => toggleUser(user.id)}
                              trackColor={{ false: '#1f2937', true: '#6366f1' }}
                            />
                          </View>
                          <View className="flex flex-1 justify-center px-1 py-4 md:px-6">
                            <View className="flex flex-row items-center">
                              <CachedImage
                                type="avatar"
                                src={user.thumb}
                                alt=""
                                style={{
                                  width: 40,
                                  height: 40,
                                  borderRadius: 20,
                                }}
                              />
                              <View className="ml-4 flex-shrink">
                                <ThemedText className="text-base font-bold leading-5 text-gray-100">
                                  {user.username}
                                </ThemedText>
                                {/* {user.username &&
                                  user.username.toLowerCase() !==
                                  user.email && (
                                    <div className="text-sm leading-5 text-gray-300">
                                      {user.email}
                                    </div>
                                  )} */}
                              </View>
                            </View>
                          </View>
                        </View>
                      ))}
                  </View>
                </View>
              </View>
            </View>
          </View>
        </>
      ) : (
        <Alert
          title={intl.formatMessage(messages.noJellyfinuserstoimport, {
            mediaServerName:
              settings.currentSettings.mediaServerType === MediaServerType.EMBY
                ? 'Emby'
                : 'Jellyfin',
          })}
          type="info"
        />
      )}
    </Modal>
  );
};

export default JellyfinImportModal;
