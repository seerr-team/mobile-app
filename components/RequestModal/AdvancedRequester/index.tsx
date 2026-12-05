/* eslint-disable react-hooks/exhaustive-deps */
import CachedImage from '@app/components/Common/CachedImage';
import { Listbox } from '@app/components/Common/Listbox';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import Switch from '@app/components/Common/Switch';
import ThemedText from '@app/components/Common/ThemedText';
import useServerUrl from '@app/hooks/useServerUrl';
import useToasts from '@app/hooks/useToasts';
import type { User } from '@app/hooks/useUser';
import { Permission, useUser } from '@app/hooks/useUser';
import { dropdownContainerMargins } from '@app/utils/dropdownHelpers';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { formatBytes } from '@app/utils/numberHelpers';
import { Check, ChevronDown } from '@nandorojo/heroicons/24/solid';
import type {
  ServiceCommonServer,
  ServiceCommonServerWithDetails,
} from '@server/interfaces/api/serviceInterfaces';
import type { UserResultsResponse } from '@server/interfaces/api/userInterfaces';
import type { OverrideRulesResult } from '@server/lib/overrideRules';
import { hasPermission } from '@server/lib/permissions';
import axios, { isAxiosError } from 'axios';
import { isEqual } from 'lodash';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, View } from 'react-native';
import {
  type IMultiSelectRef,
  MultiSelect,
} from 'react-native-element-dropdown';
import useSWR from 'swr';

const messages = getSeerrMessages('components.RequestModal.AdvancedRequester');

export type RequestOverrides = {
  server?: number;
  profile?: number;
  folder?: string;
  tags?: number[];
  language?: number;
  user?: User;
  ignoreQuota?: boolean;
};

interface AdvancedRequesterProps {
  type: 'movie' | 'tv';
  tmdbId?: number;
  is4k: boolean;
  isAnime?: boolean;
  defaultOverrides?: RequestOverrides;
  requestUser?: User;
  requestId?: number;
  quota?: { movie: { limit?: number }; tv: { limit?: number } };
  onChange: (overrides: RequestOverrides) => void;
}

const AdvancedRequester = ({
  type,
  tmdbId,
  is4k = false,
  isAnime = false,
  defaultOverrides,
  requestUser,
  requestId,
  quota,
  onChange,
}: AdvancedRequesterProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const { addToast } = useToasts();
  const { user: currentUser, hasPermission: currentHasPermission } = useUser();
  const { data, error } = useSWR<ServiceCommonServer[]>(
    `${serverUrl}/api/v1/service/${type === 'movie' ? 'radarr' : 'sonarr'}`,
    {
      refreshInterval: 0,
      refreshWhenHidden: false,
      revalidateOnFocus: false,
      revalidateOnMount: true,
    }
  );
  const [selectedServer, setSelectedServer] = useState<number | null>(
    defaultOverrides?.server !== undefined && defaultOverrides?.server >= 0
      ? defaultOverrides?.server
      : null
  );
  const [selectedProfile, setSelectedProfile] = useState<number>(
    defaultOverrides?.profile ?? -1
  );
  const [selectedFolder, setSelectedFolder] = useState<string>(
    defaultOverrides?.folder ?? ''
  );

  const [selectedLanguage, setSelectedLanguage] = useState<number>(
    defaultOverrides?.language ?? -1
  );

  const [selectedTags, setSelectedTags] = useState<number[]>(
    defaultOverrides?.tags ?? []
  );

  const [isTagFocused, setIsTagFocused] = useState(false);
  const tagDropdownRef = useRef<IMultiSelectRef>(null);

  const [ignoreQuota, setIgnoreQuota] = useState<boolean>(
    defaultOverrides?.ignoreQuota ?? false
  );
  const isIgnoreQuotaVisible =
    currentHasPermission([Permission.MANAGE_REQUESTS]) &&
    ((type === 'movie' ? quota?.movie.limit : quota?.tv.limit) ?? 0) > 0;

  const { data: serverData, isValidating } =
    useSWR<ServiceCommonServerWithDetails>(
      selectedServer !== null
        ? `${serverUrl}/api/v1/service/${
            type === 'movie' ? 'radarr' : 'sonarr'
          }/${selectedServer}`
        : null,
      {
        refreshInterval: 0,
        refreshWhenHidden: false,
        revalidateOnFocus: false,
      }
    );

  const [selectedUser, setSelectedUser] = useState<User | null>(
    requestUser ?? null
  );
  const selectedUserId = selectedUser?.id;
  const previousSelectedUserIdRef = useRef<number | undefined>(selectedUserId);

  const { data: userData } = useSWR<UserResultsResponse>(
    currentHasPermission([Permission.MANAGE_REQUESTS, Permission.MANAGE_USERS])
      ? `${serverUrl}/api/v1/user?take=1000&sort=displayname`
      : null
  );
  const filteredUserData = useMemo(
    () =>
      userData?.results.filter((user) =>
        hasPermission(
          is4k
            ? [
                Permission.REQUEST_4K,
                type === 'movie'
                  ? Permission.REQUEST_4K_MOVIE
                  : Permission.REQUEST_4K_TV,
              ]
            : [
                Permission.REQUEST,
                type === 'movie'
                  ? Permission.REQUEST_MOVIE
                  : Permission.REQUEST_TV,
              ],
          user.permissions,
          { type: 'or' }
        )
      ),
    [userData?.results]
  );

  useEffect(() => {
    if (filteredUserData && !requestUser) {
      const nextSelectedUser =
        filteredUserData.find((u) => u.id === currentUser?.id) ?? null;

      if (nextSelectedUser?.id !== selectedUserId) {
        setIgnoreQuota(false);
      }

      setSelectedUser(nextSelectedUser);
    }
  }, [filteredUserData]);

  useEffect(() => {
    let defaultServer = data?.find(
      (server) => server.isDefault && is4k === server.is4k
    );

    if (!defaultServer && (data ?? []).length > 0) {
      defaultServer = data?.[0];
    }

    if (
      defaultServer &&
      defaultServer.id !== selectedServer &&
      (!defaultOverrides || defaultOverrides.server === null)
    ) {
      setSelectedServer(defaultServer.id);
    }
  }, [data]);

  useEffect(() => {
    if (serverData) {
      const defaultProfile = serverData.profiles.find(
        (profile) =>
          profile.id ===
          (isAnime && serverData.server.activeAnimeProfileId
            ? serverData.server.activeAnimeProfileId
            : serverData.server.activeProfileId)
      );
      const defaultFolder = serverData.rootFolders.find(
        (folder) =>
          folder.path ===
          (isAnime && serverData.server.activeAnimeDirectory
            ? serverData.server.activeAnimeDirectory
            : serverData.server.activeDirectory)
      );
      const defaultLanguage = serverData.languageProfiles?.find(
        (language) =>
          language.id ===
          (isAnime && serverData.server.activeAnimeLanguageProfileId
            ? serverData.server.activeAnimeLanguageProfileId
            : serverData.server.activeLanguageProfileId)
      );
      const defaultTags = isAnime
        ? serverData.server.activeAnimeTags
        : serverData.server.activeTags;

      const applyOverrides =
        defaultOverrides &&
        ((defaultOverrides.server === null && serverData.server.isDefault) ||
          defaultOverrides.server === serverData.server.id);

      if (
        defaultProfile &&
        defaultProfile.id !== selectedProfile &&
        (!applyOverrides || defaultOverrides.profile === null)
      ) {
        setSelectedProfile(defaultProfile.id);
      }

      if (
        defaultFolder &&
        defaultFolder.path !== selectedFolder &&
        (!applyOverrides || !defaultOverrides.folder)
      ) {
        setSelectedFolder(defaultFolder.path ?? '');
      }

      if (
        defaultLanguage &&
        defaultLanguage.id !== selectedLanguage &&
        (!applyOverrides || defaultOverrides.language === null)
      ) {
        setSelectedLanguage(defaultLanguage.id);
      }

      if (
        defaultTags &&
        !isEqual(defaultTags, selectedTags) &&
        (!applyOverrides || defaultOverrides.tags === null)
      ) {
        setSelectedTags(defaultTags);
      }
    }
  }, [serverData]);

  useEffect(() => {
    if (defaultOverrides && defaultOverrides.server != null) {
      setSelectedServer(defaultOverrides.server);
    }

    if (defaultOverrides && defaultOverrides.profile != null) {
      setSelectedProfile(defaultOverrides.profile);
    }

    if (defaultOverrides && defaultOverrides.folder) {
      setSelectedFolder(defaultOverrides.folder);
    }

    if (defaultOverrides && defaultOverrides.language != null) {
      setSelectedLanguage(defaultOverrides.language);
    }

    if (defaultOverrides && defaultOverrides.tags != null) {
      setSelectedTags(defaultOverrides.tags);
    }

    if (defaultOverrides && defaultOverrides.ignoreQuota != null) {
      setIgnoreQuota(defaultOverrides.ignoreQuota);
    }
  }, [
    defaultOverrides?.server,
    defaultOverrides?.folder,
    defaultOverrides?.profile,
    defaultOverrides?.language,
    defaultOverrides?.tags,
    defaultOverrides?.ignoreQuota,
  ]);

  useEffect(() => {
    const selectedUserChanged =
      previousSelectedUserIdRef.current !== selectedUserId;
    previousSelectedUserIdRef.current = selectedUserId;

    if (!isIgnoreQuotaVisible || selectedUserChanged) {
      setIgnoreQuota(false);
    }
  }, [isIgnoreQuotaVisible, selectedUserId]);

  useEffect(() => {
    if (selectedServer !== null || selectedUser) {
      onChange({
        folder: selectedFolder !== '' ? selectedFolder : undefined,
        profile: selectedProfile !== -1 ? selectedProfile : undefined,
        server: selectedServer ?? undefined,
        user: selectedUser ?? undefined,
        language: selectedLanguage !== -1 ? selectedLanguage : undefined,
        tags: selectedTags,
        ignoreQuota: isIgnoreQuotaVisible && ignoreQuota ? true : undefined,
      });
    }
  }, [
    selectedFolder,
    selectedServer,
    selectedProfile,
    selectedUser,
    selectedLanguage,
    selectedTags,
    ignoreQuota,
    isIgnoreQuotaVisible,
  ]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (tmdbId && serverData?.server.id === selectedServer) {
        try {
          const { data: override } = await axios.post<OverrideRulesResult>(
            serverUrl + '/api/v1/overrideRule/advancedRequest',
            {
              mediaType: type,
              is4k,
              requestUser:
                selectedUser?.id ?? requestUser?.id ?? currentUser?.id,
              tmdbId,
              tags: selectedTags.length > 0 ? selectedTags : undefined,
              serviceId: selectedServer ?? undefined,
              requestId: requestId ?? undefined,
            }
          );
          if (cancelled) {
            return;
          }
          if (!defaultOverrides?.folder && override.rootFolder) {
            setSelectedFolder(override.rootFolder);
          }
          if (!defaultOverrides?.profile && override.profileId) {
            setSelectedProfile(override.profileId);
          }
          if (
            !defaultOverrides?.tags &&
            override.tags &&
            !isEqual(override.tags, selectedTags)
          ) {
            setSelectedTags(override.tags);
          }
        } catch (e) {
          if (cancelled) {
            return;
          }
          // Servers up to v3.4.1 don't have this endpoint
          if (
            isAxiosError(e) &&
            (e.response?.status === 404 || e.response?.status === 405)
          ) {
            return;
          }
          addToast(intl.formatMessage(globalMessages.error), {
            appearance: 'error',
            autoDismiss: true,
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    tmdbId,
    type,
    is4k,
    serverData?.server.id,
    selectedServer,
    selectedUserId,
    requestUser?.id,
    currentUser?.id,
    defaultOverrides?.folder,
    defaultOverrides?.profile,
    defaultOverrides?.tags,
  ]);

  if (!data && !error) {
    return (
      <View className="mb-2 w-full">
        <LoadingSpinner size={16} />
      </View>
    );
  }

  if (
    (!data ||
      selectedServer === null ||
      (data.filter((server) => server.is4k === is4k).length < 2 &&
        (!serverData ||
          (serverData.profiles.length < 2 &&
            serverData.rootFolders.length < 2 &&
            (serverData.languageProfiles ?? []).length < 2 &&
            !serverData.tags?.length)))) &&
    (!selectedUser || (filteredUserData ?? []).length < 2)
  ) {
    return null;
  }

  return (
    <>
      <ThemedText className="mb-2 mt-4 flex items-center text-lg font-semibold">
        {intl.formatMessage(messages.advancedoptions)}
      </ThemedText>
      <View className="rounded-md">
        {!!data && selectedServer !== null && (
          <View className="flex flex-col md:flex-row">
            {data.filter((server) => server.is4k === is4k).length > 1 && (
              <View className="mb-3 w-full flex-shrink-0 flex-grow last:pr-0 md:w-1/4 md:pr-4">
                <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
                  {intl.formatMessage(messages.destinationserver)}
                </ThemedText>
                <Listbox
                  value={selectedServer}
                  onChange={(value) => setSelectedServer(value)}
                >
                  {({ open }) => (
                    <>
                      <View className="relative w-full">
                        <Listbox.Button className="focus:shadow-outline-blue relative h-12 w-full cursor-default rounded-md border border-gray-700 bg-gray-800 py-1 pl-3 pr-2 text-left text-white transition duration-150 ease-in-out focus:border-blue-300 focus:outline-none sm:text-sm sm:leading-5">
                          <View className="flex h-full flex-row items-center justify-between">
                            <ThemedText className="block truncate">
                              {data
                                .filter((server) => server.is4k === is4k)
                                .find((server) => server.id === selectedServer)
                                ?.name || ''}
                            </ThemedText>
                            <ChevronDown
                              color="#6b7280"
                              width={20}
                              height={20}
                            />
                          </View>
                        </Listbox.Button>

                        <Listbox.Options>
                          {data
                            .filter((server) => server.is4k === is4k)
                            .map((server) => (
                              <Listbox.Option
                                key={`server-list-${server.id}`}
                                value={server.id}
                              >
                                {({ selected, active }) => (
                                  <View
                                    className={`${
                                      active
                                        ? 'bg-indigo-600 text-white'
                                        : 'text-gray-300'
                                    } relative cursor-default select-none py-2 pl-8 pr-4`}
                                  >
                                    <ThemedText
                                      className={`${
                                        selected ? 'font-medium' : 'font-normal'
                                      } block truncate`}
                                    >
                                      {server.isDefault
                                        ? intl.formatMessage(messages.default, {
                                            name: server.name,
                                          })
                                        : server.name}
                                    </ThemedText>
                                    {selected && (
                                      <View className="absolute inset-y-0 left-0 flex flex-row items-center pl-1.5">
                                        <Check
                                          width={20}
                                          height={20}
                                          color={active ? '#ffffff' : '#4f46e5'}
                                        />
                                      </View>
                                    )}
                                  </View>
                                )}
                              </Listbox.Option>
                            ))}
                        </Listbox.Options>
                      </View>
                    </>
                  )}
                </Listbox>
              </View>
            )}
            {(isValidating ||
              !serverData ||
              serverData.profiles.length > 1) && (
              <View className="mb-3 w-full flex-shrink-0 flex-grow last:pr-0 md:w-1/4 md:pr-4">
                <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
                  {intl.formatMessage(messages.qualityprofile)}
                </ThemedText>
                <Listbox
                  value={selectedProfile}
                  onChange={(value) => setSelectedProfile(value)}
                  // disabled={isValidating || !serverData}
                >
                  {({ open }) => (
                    <>
                      <View className="relative w-full">
                        <Listbox.Button
                          className="focus:shadow-outline-blue relative h-12 w-full cursor-default rounded-md border border-gray-700 bg-gray-800 py-1 pl-3 pr-2 text-left text-white transition duration-150 ease-in-out focus:border-blue-300 focus:outline-none sm:text-sm sm:leading-5"
                          disabled={isValidating || !serverData}
                        >
                          <View className="flex h-full flex-row items-center justify-between">
                            <ThemedText className="block truncate">
                              {isValidating || !serverData
                                ? intl.formatMessage(globalMessages.loading)
                                : serverData.profiles.find(
                                    (profile) => profile.id === selectedProfile
                                  )?.name || ''}
                            </ThemedText>
                            <ChevronDown
                              color="#6b7280"
                              width={20}
                              height={20}
                            />
                          </View>
                        </Listbox.Button>

                        <Listbox.Options>
                          {!isValidating &&
                            serverData &&
                            serverData.profiles
                              .toSorted((a, b) =>
                                a.name.localeCompare(b.name, intl.locale, {
                                  numeric: true,
                                  sensitivity: 'base',
                                })
                              )
                              .map((profile) => (
                                <Listbox.Option
                                  key={`profile-list-${profile.id}`}
                                  value={profile.id}
                                >
                                  {({ selected, active }) => (
                                    <View
                                      className={`${
                                        active
                                          ? 'bg-indigo-600 text-white'
                                          : 'text-gray-300'
                                      } relative cursor-default select-none py-2 pl-8 pr-4`}
                                    >
                                      <ThemedText
                                        className={`${
                                          selected
                                            ? 'font-medium'
                                            : 'font-normal'
                                        } block truncate`}
                                      >
                                        {isAnime &&
                                        serverData.server
                                          .activeAnimeProfileId === profile.id
                                          ? intl.formatMessage(
                                              messages.default,
                                              {
                                                name: profile.name,
                                              }
                                            )
                                          : !isAnime &&
                                              serverData.server
                                                .activeProfileId === profile.id
                                            ? intl.formatMessage(
                                                messages.default,
                                                {
                                                  name: profile.name,
                                                }
                                              )
                                            : profile.name}
                                      </ThemedText>
                                      {selected && (
                                        <View className="absolute inset-y-0 left-0 flex flex-row items-center pl-1.5">
                                          <Check
                                            width={20}
                                            height={20}
                                            color={
                                              active ? '#ffffff' : '#4f46e5'
                                            }
                                          />
                                        </View>
                                      )}
                                    </View>
                                  )}
                                </Listbox.Option>
                              ))}
                        </Listbox.Options>
                      </View>
                    </>
                  )}
                </Listbox>
              </View>
            )}
            {(isValidating ||
              !serverData ||
              serverData.rootFolders.length > 1) && (
              <View className="mb-3 w-full flex-shrink-0 flex-grow last:pr-0 md:w-1/4 md:pr-4">
                <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
                  {intl.formatMessage(messages.rootfolder)}
                </ThemedText>
                <Listbox
                  value={selectedFolder}
                  onChange={(value) => setSelectedFolder(value)}
                  // disabled={isValidating || !serverData}
                >
                  {({ open }) => (
                    <>
                      <View className="relative w-full">
                        <Listbox.Button
                          className="focus:shadow-outline-blue relative h-12 w-full cursor-default rounded-md border border-gray-700 bg-gray-800 py-1 pl-3 pr-2 text-left text-white transition duration-150 ease-in-out focus:border-blue-300 focus:outline-none sm:text-sm sm:leading-5"
                          disabled={isValidating || !serverData}
                        >
                          <View className="flex h-full flex-row items-center justify-between">
                            <ThemedText className="block truncate">
                              {isValidating || !serverData
                                ? intl.formatMessage(globalMessages.loading)
                                : selectedFolder
                                  ? serverData.rootFolders.find(
                                      (folder) => folder.path === selectedFolder
                                    )
                                    ? isAnime &&
                                      serverData.server.activeAnimeDirectory ===
                                        selectedFolder
                                      ? intl.formatMessage(messages.default, {
                                          name: intl.formatMessage(
                                            messages.folder,
                                            {
                                              path: selectedFolder,
                                              space: formatBytes(
                                                serverData.rootFolders.find(
                                                  (folder) =>
                                                    folder.path ===
                                                    selectedFolder
                                                )?.freeSpace ?? 0
                                              ),
                                            }
                                          ),
                                        })
                                      : !isAnime &&
                                          serverData.server.activeDirectory ===
                                            selectedFolder
                                        ? intl.formatMessage(messages.default, {
                                            name: intl.formatMessage(
                                              messages.folder,
                                              {
                                                path: selectedFolder,
                                                space: formatBytes(
                                                  serverData.rootFolders.find(
                                                    (folder) =>
                                                      folder.path ===
                                                      selectedFolder
                                                  )?.freeSpace ?? 0
                                                ),
                                              }
                                            ),
                                          })
                                        : intl.formatMessage(messages.folder, {
                                            path: selectedFolder,
                                            space: formatBytes(
                                              serverData.rootFolders.find(
                                                (folder) =>
                                                  folder.path === selectedFolder
                                              )?.freeSpace ?? 0
                                            ),
                                          })
                                    : selectedFolder
                                  : ''}
                            </ThemedText>
                            <ChevronDown
                              color="#6b7280"
                              width={20}
                              height={20}
                            />
                          </View>
                        </Listbox.Button>

                        <Listbox.Options>
                          {!isValidating &&
                            serverData &&
                            serverData.rootFolders.map((folder) => (
                              <Listbox.Option
                                key={`folder-list-${folder.id}`}
                                value={folder.path}
                              >
                                {({ selected, active }) => (
                                  <View
                                    className={`${
                                      active
                                        ? 'bg-indigo-600 text-white'
                                        : 'text-gray-300'
                                    } relative cursor-default select-none py-2 pl-8 pr-4`}
                                  >
                                    <ThemedText
                                      className={`${
                                        selected ? 'font-medium' : 'font-normal'
                                      } block truncate`}
                                    >
                                      {isAnime &&
                                      serverData.server.activeAnimeDirectory ===
                                        folder.path
                                        ? intl.formatMessage(messages.default, {
                                            name: intl.formatMessage(
                                              messages.folder,
                                              {
                                                path: folder.path,
                                                space: formatBytes(
                                                  folder.freeSpace ?? 0
                                                ),
                                              }
                                            ),
                                          })
                                        : !isAnime &&
                                            serverData.server
                                              .activeDirectory === folder.path
                                          ? intl.formatMessage(
                                              messages.default,
                                              {
                                                name: intl.formatMessage(
                                                  messages.folder,
                                                  {
                                                    path: folder.path,
                                                    space: formatBytes(
                                                      folder.freeSpace ?? 0
                                                    ),
                                                  }
                                                ),
                                              }
                                            )
                                          : intl.formatMessage(
                                              messages.folder,
                                              {
                                                path: folder.path,
                                                space: formatBytes(
                                                  folder.freeSpace ?? 0
                                                ),
                                              }
                                            )}
                                    </ThemedText>
                                    {selected && (
                                      <View className="absolute inset-y-0 left-0 flex flex-row items-center pl-1.5">
                                        <Check
                                          width={20}
                                          height={20}
                                          color={active ? '#ffffff' : '#4f46e5'}
                                        />
                                      </View>
                                    )}
                                  </View>
                                )}
                              </Listbox.Option>
                            ))}
                        </Listbox.Options>
                      </View>
                    </>
                  )}
                </Listbox>
              </View>
            )}
            {type === 'tv' &&
              (isValidating ||
                !serverData ||
                (serverData.languageProfiles ?? []).length > 1) && (
                <View className="mb-3 w-full flex-shrink-0 flex-grow last:pr-0 md:w-1/4 md:pr-4">
                  <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
                    {intl.formatMessage(messages.languageprofile)}
                  </ThemedText>
                  <Listbox
                    value={selectedLanguage}
                    onChange={(value) => setSelectedLanguage(value)}
                    // disabled={isValidating || !serverData}
                  >
                    {({ open }) => (
                      <>
                        <View className="relative w-full">
                          <Listbox.Button
                            className="focus:shadow-outline-blue relative h-12 w-full cursor-default rounded-md border border-gray-700 bg-gray-800 py-1 pl-3 pr-2 text-left text-white transition duration-150 ease-in-out focus:border-blue-300 focus:outline-none sm:text-sm sm:leading-5"
                            disabled={isValidating || !serverData}
                          >
                            <View className="flex h-full flex-row items-center justify-between">
                              <ThemedText className="block truncate">
                                {isValidating || !serverData
                                  ? intl.formatMessage(globalMessages.loading)
                                  : serverData.languageProfiles?.find(
                                      (language) =>
                                        language.id === selectedLanguage
                                    )?.name || ''}
                              </ThemedText>
                              <ChevronDown
                                color="#6b7280"
                                width={20}
                                height={20}
                              />
                            </View>
                          </Listbox.Button>

                          <Listbox.Options>
                            {!isValidating &&
                              serverData &&
                              serverData.languageProfiles?.map((language) => (
                                <Listbox.Option
                                  key={`language-list-${language.id}`}
                                  value={language.id}
                                >
                                  {({ selected, active }) => (
                                    <View
                                      className={`${
                                        active
                                          ? 'bg-indigo-600 text-white'
                                          : 'text-gray-300'
                                      } relative cursor-default select-none py-2 pl-8 pr-4`}
                                    >
                                      <ThemedText
                                        className={`${
                                          selected
                                            ? 'font-medium'
                                            : 'font-normal'
                                        } block truncate`}
                                      >
                                        {isAnime &&
                                        serverData.server
                                          .activeAnimeLanguageProfileId ===
                                          language.id
                                          ? intl.formatMessage(
                                              messages.default,
                                              {
                                                name: language.name,
                                              }
                                            )
                                          : !isAnime &&
                                              serverData.server
                                                .activeLanguageProfileId ===
                                                language.id
                                            ? intl.formatMessage(
                                                messages.default,
                                                {
                                                  name: language.name,
                                                }
                                              )
                                            : language.name}
                                      </ThemedText>
                                      {selected && (
                                        <View className="absolute inset-y-0 left-0 flex flex-row items-center pl-1.5">
                                          <Check
                                            width={20}
                                            height={20}
                                            color={
                                              active ? '#ffffff' : '#4f46e5'
                                            }
                                          />
                                        </View>
                                      )}
                                    </View>
                                  )}
                                </Listbox.Option>
                              ))}
                          </Listbox.Options>
                        </View>
                      </>
                    )}
                  </Listbox>
                </View>
              )}
          </View>
        )}
        {selectedServer !== null &&
          (isValidating || !serverData || !!serverData?.tags?.length) && (
            <View className="mb-2">
              <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
                {intl.formatMessage(messages.tags)}
              </ThemedText>
              <Pressable
                onFocus={() => setIsTagFocused(true)}
                onBlur={() => setIsTagFocused(false)}
                focusable
                onPress={() => tagDropdownRef.current?.open()}
              >
                <MultiSelect
                  ref={tagDropdownRef}
                  alwaysRenderSelectedItem
                  data={(serverData?.tags ?? []).map((tag) => ({
                    label: tag.label,
                    value: tag.id.toString(),
                  }))}
                  disable={isValidating || !serverData}
                  placeholder={
                    isValidating || !serverData
                      ? intl.formatMessage(globalMessages.loading)
                      : intl.formatMessage(messages.selecttags)
                  }
                  value={selectedTags
                    .map((tagId) => {
                      const foundTag = serverData?.tags.find(
                        (tag) => tag.id === tagId
                      );

                      if (!foundTag) {
                        return undefined;
                      }

                      return foundTag.id.toString();
                    })
                    .filter((option) => option !== undefined)}
                  onChange={(values) => {
                    setSelectedTags(values.map((v) => Number(v)));
                  }}
                  searchPlaceholder={intl.formatMessage(messages.notagoptions)}
                  labelField="label"
                  valueField="value"
                  renderRightIcon={() => (
                    <ChevronDown color="#6b7280" width={20} height={20} />
                  )}
                  style={{
                    backgroundColor: '#1f2937',
                    borderWidth: 1,
                    borderRadius: 6,
                    borderColor: isTagFocused ? '#93c5fd' : '#374151',
                    paddingLeft: 12,
                    paddingRight: 8,
                    paddingVertical: 4,
                    height: 40,
                  }}
                  placeholderStyle={{
                    color: '#9ca3af',
                    fontSize: 14,
                  }}
                  containerStyle={{
                    ...dropdownContainerMargins(24),
                    backgroundColor: '#1f2937',
                    borderWidth: 1,
                    borderRadius: 6,
                    borderColor: isTagFocused ? '#93c5fd' : '#374151',
                  }}
                  activeColor=""
                  itemContainerStyle={{}}
                  itemTextStyle={{}}
                  selectedStyle={{
                    borderRadius: 6,
                    padding: 2,
                  }}
                  selectedTextStyle={{
                    color: '#ffffff',
                  }}
                  renderItem={(item) => (
                    <View className="flex flex-row items-center gap-2 p-2">
                      <View className="w-6">
                        {selectedTags.includes(Number(item.value)) && (
                          <Check color="#4ade80" width={20} height={20} />
                        )}
                      </View>
                      <ThemedText>{item.label}</ThemedText>
                    </View>
                  )}
                />
              </Pressable>
            </View>
          )}
        {isIgnoreQuotaVisible && (
          <View className="mb-2">
            <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
              {intl.formatMessage(messages.ignoreQuotaTitle)}
            </ThemedText>
            <View className="flex flex-row items-center justify-between gap-2">
              <ThemedText className="flex-1 text-sm text-gray-400">
                {intl.formatMessage(messages.ignoreQuotaDescription)}
              </ThemedText>
              <Switch
                value={ignoreQuota}
                onValueChange={() => setIgnoreQuota(!ignoreQuota)}
                trackColor={{ false: '#1f2937', true: '#6366f1' }}
                thumbColor="#ffffff"
              />
            </View>
          </View>
        )}
        {currentHasPermission([
          Permission.MANAGE_REQUESTS,
          Permission.MANAGE_USERS,
        ]) &&
          selectedUser &&
          (filteredUserData ?? []).length > 1 && (
            <Listbox
              value={selectedUser}
              onChange={(value) => {
                setIgnoreQuota(false);
                setSelectedUser(value);
              }}
            >
              {({ open }) => (
                <>
                  <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
                    {intl.formatMessage(messages.requestas)}
                  </ThemedText>
                  <View className="relative w-full">
                    <Listbox.Button className="focus:shadow-outline-blue relative h-12 w-full cursor-default rounded-md border border-gray-700 bg-gray-800 py-1 pl-2 text-left text-white transition duration-150 ease-in-out focus:border-blue-300 focus:outline-none sm:text-sm sm:leading-5">
                      <View className="relative">
                        <View
                          className="group mb-3 flex translate-y-1.5 flex-row items-center gap-1.5 truncate pl-1 pr-10"
                          pointerEvents="none"
                        >
                          <View className="avatar-sm overflow-hidden rounded-full">
                            <CachedImage
                              type="avatar"
                              src={selectedUser.avatar}
                              alt=""
                              style={{ width: 20, height: 20 }}
                            />
                          </View>
                          <ThemedText className="truncate font-bold text-gray-300 group-hover:underline">
                            {selectedUser.displayName}
                          </ThemedText>
                          {selectedUser.displayName.toLowerCase() !==
                            selectedUser.email && (
                            <ThemedText className="truncate text-gray-400">
                              ({selectedUser.email})
                            </ThemedText>
                          )}
                        </View>
                        <View className="absolute inset-y-0 right-0 flex flex-row items-center pr-2">
                          <ChevronDown color="#6b7280" width={20} height={20} />
                        </View>
                      </View>
                    </Listbox.Button>

                    <Listbox.Options>
                      {filteredUserData?.map((user) => (
                        <Listbox.Option key={user.id} value={user}>
                          {({ selected, active }) => (
                            <View
                              className={`${
                                active
                                  ? 'bg-indigo-600 text-white'
                                  : 'text-gray-300'
                              } relative cursor-default select-none py-2 pl-8 pr-4`}
                              pointerEvents="none"
                            >
                              <View className="group flex flex-row items-center gap-1.5 truncate pl-1">
                                <View className="avatar-sm overflow-hidden rounded-full">
                                  <CachedImage
                                    type="avatar"
                                    src={user.avatar}
                                    alt=""
                                    style={{ width: 20, height: 20 }}
                                  />
                                </View>
                                <ThemedText className="truncate font-bold text-gray-300 group-hover:underline">
                                  {user.displayName}
                                </ThemedText>
                                {user.displayName.toLowerCase() !==
                                  user.email && (
                                  <ThemedText className="ml-1 truncate text-gray-400">
                                    ({user.email})
                                  </ThemedText>
                                )}
                              </View>
                              {selected && (
                                <View className="absolute inset-y-0 left-0 flex flex-row items-center pl-1.5">
                                  <Check
                                    width={20}
                                    height={20}
                                    color={active ? '#ffffff' : '#4f46e5'}
                                  />
                                </View>
                              )}
                            </View>
                          )}
                        </Listbox.Option>
                      ))}
                    </Listbox.Options>
                  </View>
                </>
              )}
            </Listbox>
          )}
        {isAnime && (
          <ThemedText className="mt-4 italic">
            {intl.formatMessage(messages.animenote)}
          </ThemedText>
        )}
      </View>
    </>
  );
};

export default AdvancedRequester;
