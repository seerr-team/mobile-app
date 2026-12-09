import Badge from '@app/components/Common/Badge';
import Button from '@app/components/Common/Button';
import CachedImage from '@app/components/Common/CachedImage';
import ConfirmButton from '@app/components/Common/ConfirmButton';
import FormattedRelativeTime from '@app/components/Common/FormattedRelativeTime';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import ThemedText from '@app/components/Common/ThemedText';
import RequestModal from '@app/components/RequestModal';
import StatusBadge from '@app/components/StatusBadge';
import useDeepLinks from '@app/hooks/useDeepLinks';
import useServerUrl from '@app/hooks/useServerUrl';
import useToasts from '@app/hooks/useToasts';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import {
  getRequestDownloadStatus,
  refreshIntervalHelper,
} from '@app/utils/refreshIntervalHelper';
import {
  ArrowPath,
  Check,
  Pencil,
  Trash,
  XMark,
} from '@nandorojo/heroicons/24/solid';
import { MediaRequestStatus, MediaStatus } from '@server/constants/media';
import type { MediaRequest } from '@server/entity/MediaRequest';
import type { NonFunctionProperties } from '@server/interfaces/api/common';
import type { RequestResultsResponse } from '@server/interfaces/api/requestInterfaces';
import type { MovieDetails } from '@server/models/Movie';
import type { TvDetails } from '@server/models/Tv';
import axios from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { Children, useState } from 'react';
// import { useInView } from 'react-intersection-observer';
import { useIntl } from 'react-intl';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import useSWR, { mutate } from 'swr';

const messages = getSeerrMessages('components.RequestList.RequestItem');

const isMovie = (movie: MovieDetails | TvDetails): movie is MovieDetails => {
  return (movie as MovieDetails).title !== undefined;
};

// `.card-field` / `.card-field-name` from the web globals.css
const cardFieldClassName = 'flex flex-row items-center py-0.5 sm:py-1';
const cardFieldNameClassName = 'mr-2 text-sm font-bold text-gray-400';
const cardFieldValueClassName = 'text-sm text-gray-300';

// Rich messages ("{date} by {user}") mix strings and Views: wrap the strings
// so they can be laid out in a flex row.
const textNodes = (node: React.ReactNode) =>
  Children.map(node, (child) =>
    typeof child === 'string' ? (
      <ThemedText className={cardFieldValueClassName}>{child}</ThemedText>
    ) : (
      child
    )
  );

const UserLink = ({
  user,
}: {
  user: NonFunctionProperties<MediaRequest>['requestedBy'];
}) => (
  // <Link href={`/users/${user.id}`} className="group flex items-center truncate">
  <View className="flex flex-shrink flex-row items-center">
    <CachedImage
      type="avatar"
      src={user.avatar}
      alt=""
      className="ml-1.5 mr-1"
      style={{ width: 20, height: 20, borderRadius: 10 }}
    />
    <ThemedText
      className="flex-shrink text-sm font-semibold text-gray-300"
      numberOfLines={1}
    >
      {user.displayName}
    </ThemedText>
  </View>
  // </Link>
);

interface RequestItemErrorProps {
  requestData?: NonFunctionProperties<MediaRequest>;
  revalidateList: () => void;
}

const RequestItemError = ({
  requestData,
  revalidateList,
}: RequestItemErrorProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const { hasPermission } = useUser();

  const deleteRequest = async () => {
    await axios.delete(`${serverUrl}/api/v1/media/${requestData?.media.id}`);
    revalidateList();
    mutate(serverUrl + '/api/v1/request/count');
  };

  const { mediaUrl: plexUrl, mediaUrl4k: plexUrl4k } = useDeepLinks({
    mediaUrl: requestData?.media?.mediaUrl,
    mediaUrl4k: requestData?.media?.mediaUrl4k,
    iOSPlexUrl: requestData?.media?.iOSPlexUrl,
    iOSPlexUrl4k: requestData?.media?.iOSPlexUrl4k,
  });

  const requestDownloadStatus = getRequestDownloadStatus(
    requestData?.media?.[
      requestData?.is4k ? 'downloadStatus4k' : 'downloadStatus'
    ],
    requestData?.type === 'tv'
      ? (requestData?.seasons ?? []).map((season) => season.seasonNumber)
      : []
  );

  return (
    <View className="flex w-full flex-col justify-center rounded-xl border border-red-500 bg-gray-800 py-4 shadow-md xl:h-28 xl:flex-row">
      <View className="flex w-full flex-col justify-between overflow-hidden sm:flex-row xl:flex-shrink">
        <View className="flex w-full flex-col justify-center overflow-hidden pl-4 pr-4 sm:flex-shrink sm:pr-0 xl:w-7/12 2xl:w-2/3">
          <ThemedText className="text-lg font-bold text-white xl:text-xl">
            {intl.formatMessage(messages.mediaerror, {
              mediaType: intl.formatMessage(
                requestData?.type
                  ? requestData?.type === 'movie'
                    ? globalMessages.movie
                    : globalMessages.tvshow
                  : globalMessages.request
              ),
            })}
          </ThemedText>
          {requestData && hasPermission(Permission.MANAGE_REQUESTS) && (
            <>
              <View className={cardFieldClassName}>
                <ThemedText className={cardFieldNameClassName}>
                  {intl.formatMessage(messages.tmdbid)}
                </ThemedText>
                <ThemedText
                  className={cardFieldValueClassName}
                  numberOfLines={1}
                >
                  {requestData.media.tmdbId}
                </ThemedText>
              </View>
              {requestData.media.tvdbId && (
                <View className={cardFieldClassName}>
                  <ThemedText className={cardFieldNameClassName}>
                    {intl.formatMessage(messages.tvdbid)}
                  </ThemedText>
                  <ThemedText
                    className={cardFieldValueClassName}
                    numberOfLines={1}
                  >
                    {requestData?.media.tvdbId}
                  </ThemedText>
                </View>
              )}
            </>
          )}
        </View>
        <View className="ml-4 mt-4 flex w-full flex-col justify-center overflow-hidden pr-4 sm:ml-2 sm:mt-0 sm:flex-shrink xl:flex-1 xl:pr-0">
          {requestData && (
            <>
              <View className={cardFieldClassName}>
                <ThemedText className={cardFieldNameClassName}>
                  {intl.formatMessage(globalMessages.status)}
                </ThemedText>
                {requestData.status === MediaRequestStatus.DECLINED ||
                requestData.status === MediaRequestStatus.FAILED ? (
                  <Badge badgeType="danger">
                    {requestData.status === MediaRequestStatus.DECLINED
                      ? intl.formatMessage(globalMessages.declined)
                      : intl.formatMessage(globalMessages.failed)}
                  </Badge>
                ) : (
                  <StatusBadge
                    status={
                      requestData.media[
                        requestData.is4k ? 'status4k' : 'status'
                      ]
                    }
                    downloadItem={requestDownloadStatus}
                    title={intl.formatMessage(messages.unknowntitle)}
                    inProgress={requestDownloadStatus.length > 0}
                    is4k={requestData.is4k}
                    mediaType={requestData.type}
                    plexUrl={requestData.is4k ? plexUrl4k : plexUrl}
                    serviceUrl={
                      requestData.is4k
                        ? requestData.media.serviceUrl4k
                        : requestData.media.serviceUrl
                    }
                  />
                )}
              </View>
              <View className={cardFieldClassName}>
                {hasPermission(
                  [Permission.MANAGE_REQUESTS, Permission.REQUEST_VIEW],
                  { type: 'or' }
                ) ? (
                  <>
                    <ThemedText className={cardFieldNameClassName}>
                      {intl.formatMessage(messages.requested)}
                    </ThemedText>
                    <View className="flex flex-shrink flex-row items-center">
                      {textNodes(
                        intl.formatMessage(messages.modifieduserdate, {
                          date: (
                            <ThemedText
                              key="date"
                              className={cardFieldValueClassName}
                            >
                              <FormattedRelativeTime
                                value={new Date(requestData.createdAt)}
                                updateIntervalInSeconds={1}
                                numeric="auto"
                              />
                            </ThemedText>
                          ),
                          user: (
                            <UserLink
                              key="user"
                              user={requestData.requestedBy}
                            />
                          ),
                        })
                      )}
                    </View>
                  </>
                ) : (
                  <>
                    <ThemedText className={cardFieldNameClassName}>
                      {intl.formatMessage(messages.requesteddate)}
                    </ThemedText>
                    <ThemedText
                      className={cardFieldValueClassName}
                      numberOfLines={1}
                    >
                      <FormattedRelativeTime
                        value={new Date(requestData.createdAt)}
                        updateIntervalInSeconds={1}
                        numeric="auto"
                      />
                    </ThemedText>
                  </>
                )}
              </View>
              {requestData.modifiedBy && (
                <View className={cardFieldClassName}>
                  <ThemedText className={cardFieldNameClassName}>
                    {intl.formatMessage(messages.modified)}
                  </ThemedText>
                  <View className="flex flex-shrink flex-row items-center">
                    {textNodes(
                      intl.formatMessage(messages.modifieduserdate, {
                        date: (
                          <ThemedText
                            key="date"
                            className={cardFieldValueClassName}
                          >
                            <FormattedRelativeTime
                              value={new Date(requestData.updatedAt)}
                              updateIntervalInSeconds={1}
                              numeric="auto"
                            />
                          </ThemedText>
                        ),
                        user: (
                          <UserLink key="user" user={requestData.modifiedBy} />
                        ),
                      })
                    )}
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      </View>
      <View className="z-10 mt-4 flex w-full flex-col justify-center pl-4 pr-4 xl:mt-0 xl:w-96 xl:items-end xl:pl-0">
        {hasPermission(Permission.MANAGE_REQUESTS) && requestData?.media.id && (
          <Button
            className="flex w-full flex-row items-center justify-center gap-2"
            buttonType="danger"
            onClick={() => deleteRequest()}
          >
            <Trash color="#ffffff" width={20} height={20} />
            <ThemedText>
              {intl.formatMessage(messages.deleterequest)}
            </ThemedText>
          </Button>
        )}
      </View>
    </View>
  );
};

interface RequestItemProps {
  request: RequestResultsResponse['results'][number];
  revalidateList: () => void;
  hasTVPreferredFocus?: boolean;
  onFocus?: () => void;
}

const RequestItem = ({
  request,
  revalidateList,
  hasTVPreferredFocus,
  onFocus,
}: RequestItemProps) => {
  const serverUrl = useServerUrl();
  // const { ref, inView } = useInView({
  //   triggerOnce: true,
  // });
  const { addToast } = useToasts();
  const intl = useIntl();
  const { user, hasPermission } = useUser();
  const [showEditModal, setShowEditModal] = useState(false);
  const [isFocused, setFocused] = useState(false);
  const url =
    request.type === 'movie'
      ? `/api/v1/movie/${request.media.tmdbId}`
      : `/api/v1/tv/${request.media.tmdbId}`;
  const { data: title, error } = useSWR<MovieDetails | TvDetails>(
    serverUrl + url
  );
  const { data: requestData, mutate: revalidate } = useSWR<
    NonFunctionProperties<MediaRequest>
  >(`${serverUrl}/api/v1/request/${request.id}`, {
    fallbackData: request,
    refreshInterval: refreshIntervalHelper(
      {
        downloadStatus: request.media.downloadStatus,
        downloadStatus4k: request.media.downloadStatus4k,
      },
      15000
    ),
  });

  const [isRetrying, setRetrying] = useState(false);
  const [updatingType, setUpdatingType] = useState<
    'approve' | 'decline' | null
  >(null);

  const modifyRequest = async (type: 'approve' | 'decline') => {
    setUpdatingType(type);
    try {
      await axios.post(`${serverUrl}/api/v1/request/${request.id}/${type}`);
      revalidate();
      revalidateList();
      mutate(serverUrl + '/api/v1/request/count');
    } catch {
      addToast(intl.formatMessage(messages.failedmodify), {
        autoDismiss: true,
        appearance: 'error',
      });
    } finally {
      setUpdatingType(null);
    }
  };

  const deleteRequest = async () => {
    await axios.delete(`${serverUrl}/api/v1/request/${request.id}`);

    revalidateList();
    mutate(serverUrl + '/api/v1/request/count');
  };

  const deleteMediaFile = async () => {
    if (request.media) {
      try {
        await axios.delete(
          `${serverUrl}/api/v1/media/${request.media.id}/file?is4k=${request.is4k}`
        );
      } catch (e) {
        if (!axios.isAxiosError(e) || e.response?.status !== 404) {
          addToast(intl.formatMessage(messages.removemediaerror), {
            autoDismiss: true,
            appearance: 'error',
          });
          revalidateList();
          return;
        }
      }
      revalidateList();
    }
  };

  const retryRequest = async () => {
    setRetrying(true);

    try {
      const result = await axios.post(
        `${serverUrl}/api/v1/request/${request.id}/retry`
      );
      revalidate(result.data);
    } catch {
      addToast(intl.formatMessage(messages.failedretry), {
        autoDismiss: true,
        appearance: 'error',
      });
    } finally {
      setRetrying(false);
    }
  };

  const { mediaUrl: plexUrl, mediaUrl4k: plexUrl4k } = useDeepLinks({
    mediaUrl: requestData?.media?.mediaUrl,
    mediaUrl4k: requestData?.media?.mediaUrl4k,
    iOSPlexUrl: requestData?.media?.iOSPlexUrl,
    iOSPlexUrl4k: requestData?.media?.iOSPlexUrl4k,
  });

  if (!title && !error) {
    return <View className="h-64 w-full rounded-xl bg-gray-800 xl:h-28" />;
  }

  if (!title || !requestData) {
    return (
      <RequestItemError
        requestData={requestData}
        revalidateList={revalidateList}
      />
    );
  }

  const requestDownloadStatus = getRequestDownloadStatus(
    requestData.media[requestData.is4k ? 'downloadStatus4k' : 'downloadStatus'],
    requestData.type === 'tv'
      ? requestData.seasons.map((season) => season.seasonNumber)
      : []
  );

  return (
    <>
      <RequestModal
        show={showEditModal}
        tmdbId={request.media.tmdbId}
        type={request.type}
        is4k={request.is4k}
        editRequest={request}
        onCancel={() => setShowEditModal(false)}
        onComplete={() => {
          revalidateList();
          setShowEditModal(false);
        }}
      />
      <View
        className={`relative flex w-full flex-col justify-between overflow-hidden rounded-xl border bg-gray-800 py-2 shadow-md transition duration-300 xl:h-28 xl:flex-row ${
          isFocused ? 'border-indigo-500' : 'border-gray-700'
        }`}
      >
        {title.backdropPath && (
          <View className="absolute inset-0 z-0 w-full xl:w-2/3">
            <CachedImage
              type="tmdb"
              src={`https://image.tmdb.org/t/p/w1920_and_h800_multi_faces/${title.backdropPath}`}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <LinearGradient
              colors={['rgba(31, 41, 55, 0.47)', 'rgba(31, 41, 55, 1)']}
              start={[0, 0]}
              end={[1, 0]}
              locations={[0, 1]}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                height: '100%',
              }}
            />
          </View>
        )}
        <View className="relative flex w-full flex-col justify-between overflow-hidden sm:flex-row xl:flex-shrink">
          <View className="relative z-10 flex w-full flex-row items-center overflow-hidden pl-4 pr-4 sm:flex-shrink sm:pr-0 xl:w-7/12 2xl:w-2/3">
            <Link
              href={
                requestData.type === 'movie'
                  ? `/movie/${requestData.media.tmdbId}`
                  : `/tv/${requestData.media.tmdbId}`
              }
              asChild
            >
              <Pressable
                className="relative w-12 flex-shrink-0 overflow-hidden rounded-md"
                hasTVPreferredFocus={hasTVPreferredFocus}
                onFocus={() => {
                  setFocused(true);
                  onFocus?.();
                }}
                onBlur={() => setFocused(false)}
              >
                <CachedImage
                  type="tmdb"
                  src={
                    title.posterPath
                      ? `https://image.tmdb.org/t/p/w600_and_h900_bestv2${title.posterPath}`
                      : '/images/seerr_poster_not_found.png'
                  }
                  alt=""
                  style={{ width: '100%', aspectRatio: 2 / 3 }}
                  contentFit="cover"
                />
              </Pressable>
            </Link>
            <View className="flex flex-shrink flex-col justify-center overflow-hidden pl-2 xl:pl-4">
              <ThemedText className="pt-0.5 text-xs font-medium text-white sm:pt-1">
                {(isMovie(title)
                  ? title.releaseDate
                  : title.firstAirDate
                )?.slice(0, 4)}
              </ThemedText>
              <Link
                href={
                  requestData.type === 'movie'
                    ? `/movie/${requestData.media.tmdbId}`
                    : `/tv/${requestData.media.tmdbId}`
                }
                className="mr-2 text-lg font-bold text-white xl:text-xl"
                numberOfLines={1}
              >
                {isMovie(title) ? title.title : title.name}
              </Link>
              {!isMovie(title) && request.seasons.length > 0 && (
                <View className={cardFieldClassName}>
                  <ThemedText className={cardFieldNameClassName}>
                    {intl.formatMessage(messages.seasons, {
                      seasonCount: request.seasons.length,
                    })}
                  </ThemedText>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="flex-shrink"
                  >
                    {request.seasons.map((season) => (
                      <View key={`season-${season.id}`} className="mr-2">
                        <Badge>
                          {season.seasonNumber === 0
                            ? intl.formatMessage(globalMessages.specials)
                            : season.seasonNumber}
                        </Badge>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
          </View>
          <View className="z-10 ml-4 mt-4 flex w-full flex-col justify-center gap-1 overflow-hidden pr-4 sm:ml-2 sm:mt-0 sm:flex-shrink xl:flex-1 xl:pr-0">
            <View className={cardFieldClassName}>
              <ThemedText className={cardFieldNameClassName}>
                {intl.formatMessage(globalMessages.status)}
              </ThemedText>
              {requestData.status === MediaRequestStatus.DECLINED ? (
                <Badge badgeType="danger">
                  {intl.formatMessage(globalMessages.declined)}
                </Badge>
              ) : requestData.status === MediaRequestStatus.FAILED ? (
                <Badge
                  badgeType="danger"
                  href={
                    !Platform.isTV
                      ? `/${requestData.type}/${requestData.media.tmdbId}?manage=1`
                      : undefined
                  }
                >
                  {intl.formatMessage(globalMessages.failed)}
                </Badge>
              ) : requestData.status === MediaRequestStatus.PENDING &&
                requestData.media[requestData.is4k ? 'status4k' : 'status'] ===
                  MediaStatus.DELETED ? (
                <Badge
                  badgeType="warning"
                  href={
                    !Platform.isTV
                      ? `/${requestData.type}/${requestData.media.tmdbId}?manage=1`
                      : undefined
                  }
                >
                  {intl.formatMessage(globalMessages.pending)}
                </Badge>
              ) : (
                <StatusBadge
                  status={
                    requestData.media[requestData.is4k ? 'status4k' : 'status']
                  }
                  downloadItem={requestDownloadStatus}
                  title={isMovie(title) ? title.title : title.name}
                  inProgress={requestDownloadStatus.length > 0}
                  is4k={requestData.is4k}
                  tmdbId={requestData.media.tmdbId}
                  mediaType={requestData.type}
                  plexUrl={requestData.is4k ? plexUrl4k : plexUrl}
                  serviceUrl={
                    requestData.is4k
                      ? requestData.media.serviceUrl4k
                      : requestData.media.serviceUrl
                  }
                />
              )}
            </View>
            <View className={cardFieldClassName}>
              {hasPermission(
                [Permission.MANAGE_REQUESTS, Permission.REQUEST_VIEW],
                { type: 'or' }
              ) ? (
                <>
                  <ThemedText className={cardFieldNameClassName}>
                    {intl.formatMessage(messages.requested)}
                  </ThemedText>
                  <View className="flex flex-shrink flex-row items-center">
                    {textNodes(
                      intl.formatMessage(messages.modifieduserdate, {
                        date: (
                          <ThemedText
                            key="date"
                            className={cardFieldValueClassName}
                          >
                            <FormattedRelativeTime
                              value={new Date(requestData.createdAt)}
                              updateIntervalInSeconds={1}
                              numeric="auto"
                            />
                          </ThemedText>
                        ),
                        user: (
                          <UserLink key="user" user={requestData.requestedBy} />
                        ),
                      })
                    )}
                  </View>
                </>
              ) : (
                <>
                  <ThemedText className={cardFieldNameClassName}>
                    {intl.formatMessage(messages.requesteddate)}
                  </ThemedText>
                  <ThemedText
                    className={cardFieldValueClassName}
                    numberOfLines={1}
                  >
                    <FormattedRelativeTime
                      value={new Date(requestData.createdAt)}
                      updateIntervalInSeconds={1}
                      numeric="auto"
                    />
                  </ThemedText>
                </>
              )}
            </View>
            {requestData.modifiedBy && (
              <View className={cardFieldClassName}>
                <ThemedText className={cardFieldNameClassName}>
                  {intl.formatMessage(messages.modified)}
                </ThemedText>
                <View className="flex flex-shrink flex-row items-center">
                  {textNodes(
                    intl.formatMessage(messages.modifieduserdate, {
                      date: (
                        <ThemedText
                          key="date"
                          className={cardFieldValueClassName}
                        >
                          <FormattedRelativeTime
                            value={new Date(requestData.updatedAt)}
                            updateIntervalInSeconds={1}
                            numeric="auto"
                          />
                        </ThemedText>
                      ),
                      user: (
                        <UserLink key="user" user={requestData.modifiedBy} />
                      ),
                    })
                  )}
                </View>
              </View>
            )}
            {request.profileName && (
              <View className={cardFieldClassName}>
                <ThemedText className={cardFieldNameClassName}>
                  {intl.formatMessage(messages.profileName)}
                </ThemedText>
                <ThemedText
                  className={`flex-shrink ${cardFieldValueClassName}`}
                  numberOfLines={1}
                >
                  {request.profileName}
                </ThemedText>
              </View>
            )}
          </View>
        </View>
        <View className="z-10 mt-4 flex w-full flex-col justify-center gap-2 pl-4 pr-4 xl:mt-0 xl:w-96 xl:items-end xl:pl-0">
          {requestData.status === MediaRequestStatus.FAILED &&
            hasPermission(Permission.MANAGE_REQUESTS) && (
              <Button
                className="flex w-full flex-row items-center justify-center gap-2"
                buttonType="primary"
                disabled={isRetrying}
                onClick={() => retryRequest()}
              >
                {/* web: <ArrowPathIcon className="animate-spin" style={{ animationDirection: 'reverse' }} /> */}
                {isRetrying ? (
                  <LoadingSpinner size={20} />
                ) : (
                  <ArrowPath color="#ffffff" width={20} height={20} />
                )}
                <ThemedText>
                  {intl.formatMessage(
                    isRetrying ? globalMessages.retrying : globalMessages.retry
                  )}
                </ThemedText>
              </Button>
            )}
          {requestData.status !== MediaRequestStatus.PENDING &&
            hasPermission(Permission.MANAGE_REQUESTS) && (
              <>
                <ConfirmButton
                  onClick={() => deleteRequest()}
                  confirmText={intl.formatMessage(globalMessages.areyousure)}
                  className="w-full"
                >
                  <Trash color="#ffffff" width={20} height={20} />
                  <ThemedText>
                    {intl.formatMessage(messages.deleterequest)}
                  </ThemedText>
                </ConfirmButton>
                {request.canRemove && (
                  <ConfirmButton
                    onClick={() => deleteMediaFile()}
                    confirmText={intl.formatMessage(globalMessages.areyousure)}
                    className="w-full"
                  >
                    <Trash color="#ffffff" width={20} height={20} />
                    <ThemedText>
                      {intl.formatMessage(messages.removearr, {
                        arr: request.type === 'movie' ? 'Radarr' : 'Sonarr',
                      })}
                    </ThemedText>
                  </ConfirmButton>
                )}
              </>
            )}
          {requestData.status === MediaRequestStatus.PENDING &&
            hasPermission(Permission.MANAGE_REQUESTS) && (
              <View className="flex w-full flex-row gap-2">
                <View className="flex-1">
                  <Button
                    className="flex w-full flex-row items-center justify-center gap-2"
                    buttonType="success"
                    onClick={() => modifyRequest('approve')}
                    disabled={updatingType !== null}
                  >
                    {updatingType === 'approve' ? (
                      <LoadingSpinner size={20} />
                    ) : (
                      <Check color="#ffffff" width={20} height={20} />
                    )}
                    <ThemedText>
                      {intl.formatMessage(globalMessages.approve)}
                    </ThemedText>
                  </Button>
                </View>
                <View className="flex-1">
                  <Button
                    className="flex w-full flex-row items-center justify-center gap-2"
                    buttonType="danger"
                    onClick={() => modifyRequest('decline')}
                    disabled={updatingType !== null}
                  >
                    {updatingType === 'decline' ? (
                      <LoadingSpinner size={20} />
                    ) : (
                      <XMark color="#ffffff" width={20} height={20} />
                    )}
                    <ThemedText>
                      {intl.formatMessage(globalMessages.decline)}
                    </ThemedText>
                  </Button>
                </View>
              </View>
            )}
          {requestData.status === MediaRequestStatus.PENDING &&
            (hasPermission(Permission.MANAGE_REQUESTS) ||
              (requestData.requestedBy.id === user?.id &&
                (requestData.type === 'tv' ||
                  hasPermission(Permission.REQUEST_ADVANCED)))) && (
              <View className="w-full">
                <Button
                  className="flex w-full flex-row items-center justify-center gap-2"
                  buttonType="primary"
                  onClick={() => setShowEditModal(true)}
                  disabled={updatingType !== null}
                >
                  <Pencil color="#ffffff" width={20} height={20} />
                  <ThemedText>
                    {intl.formatMessage(messages.editrequest)}
                  </ThemedText>
                </Button>
              </View>
            )}
          {requestData.status === MediaRequestStatus.PENDING &&
            !hasPermission(Permission.MANAGE_REQUESTS) &&
            requestData.requestedBy.id === user?.id && (
              <ConfirmButton
                onClick={() => deleteRequest()}
                confirmText={intl.formatMessage(globalMessages.areyousure)}
                className="w-full"
              >
                <XMark color="#ffffff" width={20} height={20} />
                <ThemedText>
                  {intl.formatMessage(messages.cancelRequest)}
                </ThemedText>
              </ConfirmButton>
            )}
        </View>
      </View>
    </>
  );
};

export default RequestItem;
