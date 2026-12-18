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
import axios from 'axios';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import useSWR from 'swr';

interface PlexImportProps {
  onCancel?: () => void;
  onComplete?: () => void;
}

interface PlexImportResponse {
  createdUsers: unknown[];
  refreshedUsers: number;
}

const messages = getSeerrMessages('components.UserList');

const PlexImportModal = ({ onCancel, onComplete }: PlexImportProps) => {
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
  >(`${serverUrl}/api/v1/settings/plex/users`, {
    revalidateOnMount: true,
  });

  const importUsers = async () => {
    setImporting(true);

    try {
      const { data: importResponse } = await axios.post<
        PlexImportResponse | PlexImportResponse['createdUsers']
      >(`${serverUrl}/api/v1/user/import-from-plex`, {
        plexIds: selectedUsers,
      });

      // Before Seerr v3.4.0, the response is only the list of created users: the
      // existing ones are refreshed too, but not counted
      const { createdUsers, refreshedUsers } = Array.isArray(importResponse)
        ? { createdUsers: importResponse, refreshedUsers: undefined }
        : importResponse;
      const hasRefreshedUsers =
        refreshedUsers === undefined || refreshedUsers > 0;

      if (isSyncOnly) {
        if (hasRefreshedUsers) {
          addToast(intl.formatMessage(messages.importfromplexsynced), {
            autoDismiss: true,
            appearance: 'success',
          });
        } else {
          addToast(intl.formatMessage(messages.importfromplexnochanges), {
            autoDismiss: true,
            appearance: 'info',
          });
        }
      } else if (createdUsers.length > 0) {
        addToast(
          <ThemedText>
            {intl.formatMessage(messages.importedfromplex, {
              userCount: createdUsers.length,
              strong: (msg: React.ReactNode) => (
                <ThemedText key="strong" className="font-bold">
                  {msg}
                </ThemedText>
              ),
            })}
          </ThemedText>,
          {
            autoDismiss: true,
            appearance: 'success',
          }
        );

        addToast(
          intl.formatMessage(messages.importedPlexUsersNoPassword, {
            applicationTitle: settings.currentSettings.applicationTitle,
          }),
          {
            autoDismiss: false,
            appearance: 'warning',
          }
        );
      } else if (hasRefreshedUsers) {
        addToast(intl.formatMessage(messages.importfromplexsynced), {
          autoDismiss: true,
          appearance: 'success',
        });
      } else {
        addToast(intl.formatMessage(messages.importfromplexnochanges), {
          autoDismiss: true,
          appearance: 'info',
        });
      }

      if (onComplete) {
        onComplete();
      }
    } catch {
      addToast(intl.formatMessage(messages.importfromplexerror), {
        autoDismiss: true,
        appearance: 'error',
      });
    } finally {
      setImporting(false);
    }
  };

  const isSelectedUser = (plexId: string): boolean =>
    selectedUsers.includes(plexId);

  const isAllUsers = (): boolean => selectedUsers.length === data?.length;

  const toggleUser = (plexId: string): void => {
    if (selectedUsers.includes(plexId)) {
      setSelectedUsers((users) => users.filter((user) => user !== plexId));
    } else {
      setSelectedUsers((users) => [...users, plexId]);
    }
  };

  const toggleAllUsers = (): void => {
    if (data && selectedUsers.length >= 0 && !isAllUsers()) {
      setSelectedUsers(data.map((user) => user.id));
    } else {
      setSelectedUsers([]);
    }
  };

  const isSyncOnly = !!data && data.length === 0;

  return (
    <Modal
      show
      loading={!data && !error}
      title={intl.formatMessage(messages.importfromplex)}
      onOk={() => {
        importUsers();
      }}
      okDisabled={
        isImporting || !data || (data.length > 0 && !selectedUsers.length)
      }
      okText={intl.formatMessage(
        isImporting
          ? isSyncOnly
            ? globalMessages.syncing
            : globalMessages.importing
          : isSyncOnly
            ? globalMessages.sync
            : globalMessages.import
      )}
      onCancel={onCancel}
    >
      {data?.length ? (
        <>
          {settings.currentSettings.newPlexLogin && (
            <Alert
              title={intl.formatMessage(messages.newplexsigninenabled, {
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
                    {data?.map((user, index) => (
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
                              {!!user.username &&
                                user.username.toLowerCase() !== user.email && (
                                  <ThemedText className="text-sm leading-5 text-gray-300">
                                    {user.email}
                                  </ThemedText>
                                )}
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
        <Alert title={intl.formatMessage(messages.nouserstoimport)} type="info">
          <ThemedText className="text-sm text-gray-300">
            {intl.formatMessage(messages.syncnotice)}
          </ThemedText>
        </Alert>
      )}
    </Modal>
  );
};

export default PlexImportModal;
