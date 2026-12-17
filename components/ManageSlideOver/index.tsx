import BlocklistBlock from '@app/components/BlocklistBlock';
import Button from '@app/components/Common/Button';
import CachedImage from '@app/components/Common/CachedImage';
import ConfirmButton from '@app/components/Common/ConfirmButton';
import SlideOver from '@app/components/Common/SlideOver';
import ThemedText from '@app/components/Common/ThemedText';
import Tooltip from '@app/components/Common/Tooltip';
import DownloadBlock from '@app/components/DownloadBlock';
import IssueBlock from '@app/components/IssueBlock';
import RequestBlock from '@app/components/RequestBlock';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import useToasts from '@app/hooks/useToasts';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { Bars4, Server } from '@nandorojo/heroicons/24/outline';
import {
  CheckCircle,
  DocumentMinus,
  Trash,
} from '@nandorojo/heroicons/24/solid';
import { IssueStatus } from '@server/constants/issue';
import {
  MediaRequestStatus,
  MediaStatus,
  MediaType,
} from '@server/constants/media';
import { MediaServerType } from '@server/constants/server';
import type { MediaWatchDataResponse } from '@server/interfaces/api/mediaInterfaces';
import type { DownloadingItem } from '@server/lib/downloadtracker';
import type { RadarrSettings, SonarrSettings } from '@server/lib/settings';
import type { MovieDetails } from '@server/models/Movie';
import type { TvDetails } from '@server/models/Tv';
import axios from 'axios';
import { Link, useNavigation } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useIntl } from 'react-intl';
import { Linking, Pressable, View } from 'react-native';
import useSWR from 'swr';

import type { JSX } from 'react';

const filterDuplicateDownloads = (
  items: DownloadingItem[] = []
): DownloadingItem[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.downloadId)) return false;
    seen.add(item.downloadId);
    return true;
  });
};

const messages = getSeerrMessages('components.ManageSlideOver');

const isMovie = (movie: MovieDetails | TvDetails): movie is MovieDetails => {
  return (movie as MovieDetails).title !== undefined;
};

interface ManageSlideOverProps {
  // mediaType: 'movie' | 'tv';
  show?: boolean;
  onClose: () => void;
  revalidate: () => void;
}

interface ManageSlideOverMovieProps extends ManageSlideOverProps {
  mediaType: 'movie';
  data: MovieDetails;
}

interface ManageSlideOverTvProps extends ManageSlideOverProps {
  mediaType: 'tv';
  data: TvDetails;
}

const ManageSlideOver = ({
  show,
  mediaType,
  onClose,
  data,
  revalidate,
}: ManageSlideOverMovieProps | ManageSlideOverTvProps) => {
  const serverUrl = useServerUrl();
  const { user: currentUser, hasPermission } = useUser();
  const intl = useIntl();
  const { addToast } = useToasts();
  const settings = useSettings();
  const navigation = useNavigation();
  const { data: watchData } = useSWR<MediaWatchDataResponse>(
    settings.currentSettings.mediaServerType === MediaServerType.PLEX &&
      data.mediaInfo &&
      hasPermission(Permission.ADMIN)
      ? `${serverUrl}/api/v1/media/${data.mediaInfo.id}/watch_data`
      : null
  );
  const { data: radarrData } = useSWR<RadarrSettings[]>(
    hasPermission(Permission.ADMIN)
      ? `${serverUrl}/api/v1/settings/radarr`
      : null
  );
  const { data: sonarrData } = useSWR<SonarrSettings[]>(
    hasPermission(Permission.ADMIN)
      ? `${serverUrl}/api/v1/settings/sonarr`
      : null
  );

  // close it when the page blurs
  const latestProps = useRef({ show, onClose });
  useEffect(() => {
    latestProps.current = { show, onClose };
  });
  useEffect(
    () =>
      navigation.addListener('blur', () => {
        if (latestProps.current.show) {
          latestProps.current.onClose();
        }
      }),
    [navigation]
  );

  const deleteMedia = async () => {
    if (data.mediaInfo) {
      try {
        await axios.delete(`${serverUrl}/api/v1/media/${data.mediaInfo.id}`);
        revalidate();
        onClose();
      } catch {
        addToast(intl.formatMessage(messages.clearmediadataerror), {
          appearance: 'error',
          autoDismiss: true,
        });
      }
    }
  };

  const deleteMediaFile = async (is4k = false) => {
    if (data.mediaInfo) {
      try {
        await axios.delete(
          `${serverUrl}/api/v1/media/${data.mediaInfo.id}/file?is4k=${is4k}`
        );
      } catch (e) {
        if (!axios.isAxiosError(e) || e.response?.status !== 404) {
          addToast(intl.formatMessage(messages.removemediaerror), {
            appearance: 'error',
            autoDismiss: true,
          });
          revalidate();
          return;
        }
      }
      revalidate();
      onClose();
    }
  };

  const isDefaultService = () => {
    if (data.mediaInfo) {
      if (data.mediaInfo.mediaType === MediaType.MOVIE) {
        return (
          radarrData?.find(
            (radarr) =>
              radarr.isDefault && radarr.id === data.mediaInfo?.serviceId
          ) !== undefined
        );
      } else {
        return (
          sonarrData?.find(
            (sonarr) =>
              sonarr.isDefault && sonarr.id === data.mediaInfo?.serviceId
          ) !== undefined
        );
      }
    }
    return false;
  };

  const isDefault4kService = () => {
    if (data.mediaInfo) {
      if (data.mediaInfo.mediaType === MediaType.MOVIE) {
        return (
          radarrData?.find(
            (radarr) =>
              radarr.isDefault &&
              radarr.is4k &&
              radarr.id === data.mediaInfo?.serviceId4k
          ) !== undefined
        );
      } else {
        return (
          sonarrData?.find(
            (sonarr) =>
              sonarr.isDefault &&
              sonarr.is4k &&
              sonarr.id === data.mediaInfo?.serviceId4k
          ) !== undefined
        );
      }
    }
    return false;
  };

  const markAvailable = async (is4k = false) => {
    if (data.mediaInfo) {
      await axios.post(
        `${serverUrl}/api/v1/media/${data.mediaInfo?.id}/available`,
        {
          is4k,
          ...(mediaType === 'tv' && {
            seasons: data.seasons.filter((season) => season.seasonNumber !== 0),
          }),
        }
      );
      revalidate();
    }
  };

  const requests =
    data.mediaInfo?.requests?.filter(
      (request) => request.status !== MediaRequestStatus.DECLINED
    ) ?? [];

  const openIssues =
    data.mediaInfo?.issues?.filter(
      (issue) => issue.status === IssueStatus.OPEN
    ) ?? [];

  const styledPlayCount = (playCount: number): JSX.Element => {
    return (
      <>
        {intl.formatMessage(messages.plays, {
          playCount,
          strong: (msg: React.ReactNode) => (
            <ThemedText
              key="strong"
              className="text-2xl font-semibold text-white"
            >
              {msg}
            </ThemedText>
          ),
        })}
      </>
    );
  };

  const downloads = [
    ...filterDuplicateDownloads(data.mediaInfo?.downloadStatus).map(
      (status) => ({ status, is4k: false })
    ),
    ...filterDuplicateDownloads(data.mediaInfo?.downloadStatus4k).map(
      (status) => ({ status, is4k: true })
    ),
  ];

  return (
    <SlideOver
      show={show}
      title={intl.formatMessage(messages.manageModalTitle, {
        mediaType: intl.formatMessage(
          mediaType === 'movie' ? globalMessages.movie : globalMessages.tvshow
        ),
      })}
      onClose={() => onClose()}
      subText={isMovie(data) ? data.title : data.name}
    >
      <View className="gap-6">
        {((data?.mediaInfo?.downloadStatus ?? []).length > 0 ||
          (data?.mediaInfo?.downloadStatus4k ?? []).length > 0) && (
          <View>
            <ThemedText className="mb-2 text-xl font-bold">
              {intl.formatMessage(messages.downloadstatus)}
            </ThemedText>
            <View className="overflow-hidden rounded-md border border-gray-700 bg-gray-800 shadow">
              {downloads.map(({ status, is4k }, index) => (
                <Tooltip
                  key={`dl-status-${is4k ? '4k-' : ''}${status.externalId}-${index}`}
                  content={status.title}
                >
                  <View
                    className={
                      index < downloads.length - 1
                        ? 'border-b border-gray-700'
                        : ''
                    }
                  >
                    <DownloadBlock downloadItem={status} is4k={is4k} />
                  </View>
                </Tooltip>
              ))}
            </View>
          </View>
        )}
        {hasPermission([Permission.MANAGE_ISSUES, Permission.VIEW_ISSUES], {
          type: 'or',
        }) &&
          openIssues.length > 0 && (
            <View>
              <ThemedText className="mb-2 text-xl font-bold">
                {intl.formatMessage(messages.manageModalIssues)}
              </ThemedText>
              <View className="overflow-hidden rounded-md border border-gray-700 bg-gray-800 shadow">
                {openIssues.map((issue, index) => (
                  <View
                    key={`manage-issue-${issue.id}`}
                    className={
                      index < openIssues.length - 1
                        ? 'border-b border-gray-700'
                        : ''
                    }
                  >
                    <IssueBlock issue={issue} />
                  </View>
                ))}
              </View>
            </View>
          )}
        {requests.length > 0 && (
          <View>
            <ThemedText className="mb-2 text-xl font-bold">
              {intl.formatMessage(messages.manageModalRequests)}
            </ThemedText>
            <View className="overflow-hidden rounded-md border border-gray-700 bg-gray-800 shadow">
              {requests.map((request, index) => (
                <View
                  key={`manage-request-${request.id}`}
                  className={
                    index < requests.length - 1
                      ? 'border-b border-gray-700'
                      : ''
                  }
                >
                  <RequestBlock
                    request={request}
                    onUpdate={() => revalidate()}
                  />
                </View>
              ))}
            </View>
          </View>
        )}
        {data.mediaInfo?.status === MediaStatus.BLOCKLISTED && (
          <View>
            <ThemedText className="mb-2 text-xl font-bold">
              {intl.formatMessage(globalMessages.blocklist)}
            </ThemedText>
            <View className="overflow-hidden rounded-md border border-gray-700 bg-gray-800 shadow">
              <BlocklistBlock
                tmdbId={data.mediaInfo.tmdbId}
                mediaType={data.mediaInfo.mediaType}
                onUpdate={() => revalidate()}
                onDelete={() => onClose()}
              />
            </View>
          </View>
        )}
        {hasPermission(Permission.ADMIN) &&
          (data.mediaInfo?.serviceUrl ||
            data.mediaInfo?.tautulliUrl ||
            watchData?.data) && (
            <View>
              <ThemedText className="mb-2 text-xl font-bold">
                {intl.formatMessage(messages.manageModalMedia)}
              </ThemedText>
              <View className="gap-2">
                {(watchData?.data || data.mediaInfo?.tautulliUrl) && (
                  <View>
                    {!!watchData?.data && (
                      <View
                        className={`overflow-hidden border-gray-700 bg-gray-800 shadow ${
                          data.mediaInfo?.tautulliUrl
                            ? 'rounded-t-md border-x border-t'
                            : 'rounded-md border'
                        }`}
                      >
                        <View className="flex flex-row">
                          <View className="flex-1 px-4 py-3">
                            <ThemedText className="text-sm font-bold text-gray-300">
                              {intl.formatMessage(messages.pastdays, {
                                days: 7,
                              })}
                            </ThemedText>
                            <ThemedText className="text-sm text-white">
                              {styledPlayCount(watchData.data.playCount7Days)}
                            </ThemedText>
                          </View>
                          <View className="flex-1 border-l border-gray-700 px-4 py-3">
                            <ThemedText className="text-sm font-bold text-gray-300">
                              {intl.formatMessage(messages.pastdays, {
                                days: 30,
                              })}
                            </ThemedText>
                            <ThemedText className="text-sm text-white">
                              {styledPlayCount(watchData.data.playCount30Days)}
                            </ThemedText>
                          </View>
                          <View className="flex-1 border-l border-gray-700 px-4 py-3">
                            <ThemedText className="text-sm font-bold text-gray-300">
                              {intl.formatMessage(messages.alltime)}
                            </ThemedText>
                            <ThemedText className="text-sm text-white">
                              {styledPlayCount(watchData.data.playCount)}
                            </ThemedText>
                          </View>
                        </View>
                        {!!watchData.data.users.length && (
                          <View className="flex flex-row gap-2 border-t border-gray-700 px-4 pb-2 pt-3">
                            <ThemedText className="shrink-0 text-sm font-bold leading-8 text-gray-300">
                              {intl.formatMessage(messages.playedby)}
                            </ThemedText>
                            <View className="flex flex-1 flex-row flex-wrap">
                              {watchData.data.users.map((user) => (
                                <Link
                                  href={
                                    currentUser?.id === user.id
                                      ? '/profile'
                                      : `/users/${user.id}`
                                  }
                                  key={`watch-user-${user.id}`}
                                  asChild
                                >
                                  <Pressable className="z-0 -mr-2 mb-1 shrink-0 rounded-full border border-gray-500 transition duration-300 focus:scale-105 focus:border-indigo-500">
                                    <Tooltip
                                      key={`watch-user-${user.id}`}
                                      content={user.displayName}
                                    >
                                      <CachedImage
                                        type="avatar"
                                        src={user.avatar}
                                        alt={user.displayName}
                                        style={{
                                          width: 32,
                                          height: 32,
                                          borderRadius: 16,
                                        }}
                                      />
                                    </Tooltip>
                                  </Pressable>
                                </Link>
                              ))}
                            </View>
                          </View>
                        )}
                      </View>
                    )}
                    {data.mediaInfo?.tautulliUrl && (
                      <Button
                        buttonType="ghost"
                        className={`flex w-full flex-row items-center justify-center gap-2 ${
                          watchData?.data ? 'rounded-t-none' : ''
                        }`}
                        onClick={() =>
                          data.mediaInfo?.tautulliUrl &&
                          Linking.openURL(data.mediaInfo.tautulliUrl)
                        }
                      >
                        <Bars4 color="#ffffff" width={20} height={20} />
                        <ThemedText>
                          {intl.formatMessage(messages.opentautulli)}
                        </ThemedText>
                      </Button>
                    )}
                  </View>
                )}
                {data.mediaInfo?.serviceUrl && (
                  <Button
                    buttonType="ghost"
                    className="flex w-full flex-row items-center justify-center gap-2"
                    onClick={() =>
                      data.mediaInfo?.serviceUrl &&
                      Linking.openURL(data.mediaInfo.serviceUrl)
                    }
                  >
                    <Server color="#ffffff" width={20} height={20} />
                    <ThemedText>
                      {intl.formatMessage(messages.openarr, {
                        arr: mediaType === 'movie' ? 'Radarr' : 'Sonarr',
                      })}
                    </ThemedText>
                  </Button>
                )}

                {hasPermission(Permission.ADMIN) &&
                  data?.mediaInfo?.serviceUrl &&
                  isDefaultService() && (
                    <View>
                      <ConfirmButton
                        onClick={() => deleteMediaFile(false)}
                        confirmText={intl.formatMessage(
                          globalMessages.areyousure
                        )}
                        className="w-full"
                      >
                        <Trash color="#ffffff" width={20} height={20} />
                        <ThemedText>
                          {intl.formatMessage(messages.removearr, {
                            arr: mediaType === 'movie' ? 'Radarr' : 'Sonarr',
                          })}
                        </ThemedText>
                      </ConfirmButton>
                      <ThemedText className="mt-1 text-xs text-gray-400">
                        {intl.formatMessage(
                          messages.manageModalRemoveMediaWarning,
                          {
                            mediaType: intl.formatMessage(
                              mediaType === 'movie'
                                ? messages.movie
                                : messages.tvshow
                            ),
                            arr: mediaType === 'movie' ? 'Radarr' : 'Sonarr',
                          }
                        )}
                      </ThemedText>
                    </View>
                  )}
              </View>
            </View>
          )}
        {hasPermission(Permission.ADMIN) &&
          (data.mediaInfo?.serviceUrl4k ||
            data.mediaInfo?.tautulliUrl4k ||
            watchData?.data4k) && (
            <View>
              <ThemedText className="mb-2 text-xl font-bold">
                {intl.formatMessage(messages.manageModalMedia4k)}
              </ThemedText>
              <View className="gap-2">
                {(watchData?.data4k || data.mediaInfo?.tautulliUrl4k) && (
                  <View>
                    {watchData?.data4k && (
                      <View
                        className={`overflow-hidden border-gray-700 bg-gray-800 shadow ${
                          data.mediaInfo?.tautulliUrl4k
                            ? 'rounded-t-md border-x border-t'
                            : 'rounded-md border'
                        }`}
                      >
                        <View className="flex flex-row">
                          <View className="flex-1 px-4 py-3">
                            <ThemedText className="text-sm font-bold text-gray-300">
                              {intl.formatMessage(messages.pastdays, {
                                days: 7,
                              })}
                            </ThemedText>
                            <ThemedText className="text-sm text-white">
                              {styledPlayCount(watchData.data4k.playCount7Days)}
                            </ThemedText>
                          </View>
                          <View className="flex-1 border-l border-gray-700 px-4 py-3">
                            <ThemedText className="text-sm font-bold text-gray-300">
                              {intl.formatMessage(messages.pastdays, {
                                days: 30,
                              })}
                            </ThemedText>
                            <ThemedText className="text-sm text-white">
                              {styledPlayCount(
                                watchData.data4k.playCount30Days
                              )}
                            </ThemedText>
                          </View>
                          <View className="flex-1 border-l border-gray-700 px-4 py-3">
                            <ThemedText className="text-sm font-bold text-gray-300">
                              {intl.formatMessage(messages.alltime)}
                            </ThemedText>
                            <ThemedText className="text-sm text-white">
                              {styledPlayCount(watchData.data4k.playCount)}
                            </ThemedText>
                          </View>
                        </View>
                        {!!watchData.data4k.users.length && (
                          <View className="flex flex-row gap-2 border-t border-gray-700 px-4 pb-2 pt-3">
                            <ThemedText className="shrink-0 text-sm font-bold leading-8 text-gray-300">
                              {intl.formatMessage(messages.playedby)}
                            </ThemedText>
                            <View className="flex flex-1 flex-row flex-wrap">
                              {watchData.data4k.users.map((user) => (
                                <Link
                                  href={
                                    currentUser?.id === user.id
                                      ? '/profile'
                                      : `/users/${user.id}`
                                  }
                                  key={`watch-user-${user.id}`}
                                  asChild
                                >
                                  <Pressable className="z-0 -mr-2 mb-1 shrink-0 rounded-full border border-gray-500 transition duration-300 focus:scale-105 focus:border-indigo-500">
                                    <Tooltip
                                      key={`watch-user-${user.id}`}
                                      content={user.displayName}
                                    >
                                      <CachedImage
                                        type="avatar"
                                        src={user.avatar}
                                        alt={user.displayName}
                                        style={{
                                          width: 32,
                                          height: 32,
                                          borderRadius: 16,
                                        }}
                                      />
                                    </Tooltip>
                                  </Pressable>
                                </Link>
                              ))}
                            </View>
                          </View>
                        )}
                      </View>
                    )}
                    {data.mediaInfo?.tautulliUrl4k && (
                      <Button
                        buttonType="ghost"
                        className={`flex w-full flex-row items-center justify-center gap-2 ${
                          watchData?.data4k ? 'rounded-t-none' : ''
                        }`}
                        onClick={() =>
                          data.mediaInfo?.tautulliUrl4k &&
                          Linking.openURL(data.mediaInfo.tautulliUrl4k)
                        }
                      >
                        <Bars4 color="#ffffff" width={20} height={20} />
                        <ThemedText>
                          {intl.formatMessage(messages.opentautulli)}
                        </ThemedText>
                      </Button>
                    )}
                  </View>
                )}
                {data?.mediaInfo?.serviceUrl4k && (
                  <>
                    <Button
                      buttonType="ghost"
                      className="flex w-full flex-row items-center justify-center gap-2"
                      onClick={() =>
                        data.mediaInfo?.serviceUrl4k &&
                        Linking.openURL(data.mediaInfo.serviceUrl4k)
                      }
                    >
                      <Server color="#ffffff" width={20} height={20} />
                      <ThemedText>
                        {intl.formatMessage(messages.openarr4k, {
                          arr: mediaType === 'movie' ? 'Radarr' : 'Sonarr',
                        })}
                      </ThemedText>
                    </Button>
                    {isDefault4kService() && (
                      <View>
                        <ConfirmButton
                          onClick={() => deleteMediaFile(true)}
                          confirmText={intl.formatMessage(
                            globalMessages.areyousure
                          )}
                          className="w-full"
                        >
                          <Trash color="#ffffff" width={20} height={20} />
                          <ThemedText>
                            {intl.formatMessage(messages.removearr4k, {
                              arr: mediaType === 'movie' ? 'Radarr' : 'Sonarr',
                            })}
                          </ThemedText>
                        </ConfirmButton>
                        <ThemedText className="mt-1 text-xs text-gray-400">
                          {intl.formatMessage(
                            messages.manageModalRemoveMediaWarning,
                            {
                              mediaType: intl.formatMessage(
                                mediaType === 'movie'
                                  ? messages.movie
                                  : messages.tvshow
                              ),
                              arr: mediaType === 'movie' ? 'Radarr' : 'Sonarr',
                            }
                          )}
                        </ThemedText>
                      </View>
                    )}
                  </>
                )}
              </View>
            </View>
          )}
        {hasPermission(Permission.ADMIN) &&
          data?.mediaInfo &&
          data.mediaInfo.status !== MediaStatus.BLOCKLISTED && (
            <View>
              <ThemedText className="mb-2 text-xl font-bold">
                {intl.formatMessage(messages.manageModalAdvanced)}
              </ThemedText>
              <View className="gap-2">
                {data?.mediaInfo.status !== MediaStatus.AVAILABLE && (
                  <Button
                    onClick={() => markAvailable()}
                    className="flex w-full flex-row items-center justify-center gap-2"
                    buttonType="success"
                  >
                    <CheckCircle color="#ffffff" width={20} height={20} />
                    <ThemedText>
                      {intl.formatMessage(
                        mediaType === 'movie'
                          ? messages.markavailable
                          : messages.markallseasonsavailable
                      )}
                    </ThemedText>
                  </Button>
                )}
                {data?.mediaInfo.status4k !== MediaStatus.AVAILABLE &&
                  settings.currentSettings.series4kEnabled && (
                    <Button
                      onClick={() => markAvailable(true)}
                      className="flex w-full flex-row items-center justify-center gap-2"
                      buttonType="success"
                    >
                      <CheckCircle color="#ffffff" width={20} height={20} />
                      <ThemedText>
                        {intl.formatMessage(
                          mediaType === 'movie'
                            ? messages.mark4kavailable
                            : messages.markallseasons4kavailable
                        )}
                      </ThemedText>
                    </Button>
                  )}
                <View>
                  <ConfirmButton
                    onClick={() => deleteMedia()}
                    confirmText={intl.formatMessage(globalMessages.areyousure)}
                    className="w-full"
                  >
                    <DocumentMinus color="#ffffff" width={20} height={20} />
                    <ThemedText>
                      {intl.formatMessage(messages.manageModalClearMedia)}
                    </ThemedText>
                  </ConfirmButton>
                  <ThemedText className="mt-2 text-xs text-gray-400">
                    {intl.formatMessage(messages.manageModalClearMediaWarning, {
                      mediaType: intl.formatMessage(
                        mediaType === 'movie' ? messages.movie : messages.tvshow
                      ),
                      mediaServerName:
                        settings.currentSettings.mediaServerType ===
                        MediaServerType.EMBY
                          ? 'Emby'
                          : settings.currentSettings.mediaServerType ===
                              MediaServerType.PLEX
                            ? 'Plex'
                            : 'Jellyfin',
                    })}
                  </ThemedText>
                </View>
              </View>
            </View>
          )}
      </View>
    </SlideOver>
  );
};

export default ManageSlideOver;
