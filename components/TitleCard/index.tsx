// import BlocklistModal from '@app/components/BlocklistModal';
import Button from '@app/components/Common/Button';
import CachedImage from '@app/components/Common/CachedImage';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import StatusBadgeMini from '@app/components/Common/StatusBadgeMini';
import ThemedText from '@app/components/Common/ThemedText';
// import Tooltip from '@app/components/Common/Tooltip';
import RequestModal from '@app/components/RequestModal';
import ErrorCard from '@app/components/TitleCard/ErrorCard';
import Placeholder from '@app/components/TitleCard/Placeholder';
import useServerUrl from '@app/hooks/useServerUrl';
import useToasts from '@app/hooks/useToasts';
import { Permission, UserType, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { withProperties } from '@app/utils/typeHelpers';
import {
  ArrowDownTray,
  // Eye,
  // EyeSlash,
  MinusCircle,
  Star,
} from '@nandorojo/heroicons/24/outline';
import { MediaStatus } from '@server/constants/media';
import type { Watchlist } from '@server/entity/Watchlist';
import type { MediaType } from '@server/models/Search';
import axios from 'axios';
import { Link, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Pressable, View } from 'react-native';
import { mutate } from 'swr';

interface TitleCardProps {
  id: number;
  image?: string;
  summary?: string;
  year?: string;
  title: string;
  userScore?: number;
  mediaType: MediaType;
  status?: MediaStatus;
  canExpand?: boolean;
  inProgress?: boolean;
  isAddedToWatchlist?: number | boolean;
  mutateParent?: () => void;
}

const messages = getSeerrMessages('components.TitleCard');

// RN has no mouseleave: like a tap elsewhere on a touch screen on the web,
// showing the details of a card hides the ones of the previous card
let hidePreviousDetail: (() => void) | undefined;

const TitleCard = ({
  id,
  image,
  summary,
  year,
  title,
  status,
  mediaType,
  isAddedToWatchlist = false,
  inProgress = false,
  canExpand = false,
  mutateParent,
}: TitleCardProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const { user, hasPermission } = useUser();
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(status);
  const [showDetail, setShowDetail] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const { addToast } = useToasts();
  const [toggleWatchlist, setToggleWatchlist] =
    useState<boolean>(!isAddedToWatchlist);
  // const [showBlocklistModal, setShowBlocklistModal] = useState(false);
  // const cardRef = useRef<View>(null);

  if (year) {
    year = year.slice(0, 4);
  }

  useEffect(() => {
    setCurrentStatus(status);
  }, [status]);

  useEffect(() => {
    if (!showDetail) {
      return;
    }
    const hideDetail = () => setShowDetail(false);
    hidePreviousDetail?.();
    hidePreviousDetail = hideDetail;
    return () => {
      if (hidePreviousDetail === hideDetail) {
        hidePreviousDetail = undefined;
      }
    };
  }, [showDetail]);

  const requestComplete = useCallback((newStatus: MediaStatus) => {
    setCurrentStatus(newStatus);
    setShowRequestModal(false);
  }, []);

  const requestUpdating = useCallback(
    (status: boolean) => setIsUpdating(status),
    []
  );

  // const closeBlocklistModal = useCallback(
  //   () => setShowBlocklistModal(false),
  //   []
  // );

  const onClickWatchlistBtn = async (): Promise<void> => {
    setIsUpdating(true);
    try {
      const response = await axios.post<Watchlist>(
        serverUrl + '/api/v1/watchlist',
        {
          tmdbId: id,
          mediaType,
          title,
        }
      );
      mutate(serverUrl + '/api/v1/discover/watchlist');
      if (response.data) {
        addToast(
          <ThemedText>
            {intl.formatMessage(messages.watchlistSuccess, {
              title,
              strong: (msg: React.ReactNode) => (
                <ThemedText className="font-bold">{msg}</ThemedText>
              ),
            })}
          </ThemedText>,
          { appearance: 'success', autoDismiss: true }
        );
      }
    } catch {
      addToast(intl.formatMessage(messages.watchlistError), {
        appearance: 'error',
        autoDismiss: true,
      });
    } finally {
      setIsUpdating(false);
      setToggleWatchlist((prevState) => !prevState);
    }
  };

  const onClickDeleteWatchlistBtn = async (): Promise<void> => {
    setIsUpdating(true);
    try {
      const response = await axios.delete<Watchlist>(
        `${serverUrl}/api/v1/watchlist/${id}?mediaType=${mediaType}`
      );

      if (response.status === 204) {
        addToast(
          <ThemedText>
            {intl.formatMessage(messages.watchlistDeleted, {
              title,
              strong: (msg: React.ReactNode) => (
                <ThemedText className="font-bold">{msg}</ThemedText>
              ),
            })}
          </ThemedText>,
          { appearance: 'info', autoDismiss: true }
        );
      }
    } catch {
      addToast(intl.formatMessage(messages.watchlistError), {
        appearance: 'error',
        autoDismiss: true,
      });
    } finally {
      setIsUpdating(false);
      mutate(serverUrl + '/api/v1/discover/watchlist');
      if (mutateParent) {
        mutateParent();
      }
      setToggleWatchlist((prevState) => !prevState);
    }
  };

  // const onClickHideItemBtn = async (): Promise<void> => {
  //   setIsUpdating(true);
  //   const topNode = cardRef.current;

  //   if (topNode) {
  //     try {
  //       if (mediaType === 'collection') {
  //         await axios.post(`${serverUrl}/api/v1/blocklist/collection/${id}`);
  //       } else {
  //         await axios.post(serverUrl + '/api/v1/blocklist', {
  //           tmdbId: id,
  //           mediaType,
  //           title,
  //           user: user?.id,
  //         });
  //       }
  //       addToast(
  //         <ThemedText>
  //           {intl.formatMessage(globalMessages.blocklistSuccess, {
  //             title,
  //             strong: (msg: React.ReactNode) => (
  //               <ThemedText className="font-bold">{msg}</ThemedText>
  //             ),
  //           })}
  //         </ThemedText>,
  //         { appearance: 'success', autoDismiss: true }
  //       );
  //       setCurrentStatus(MediaStatus.BLOCKLISTED);
  //       if (mutateParent) {
  //         mutateParent();
  //       }
  //     } catch (e) {
  //       if (e?.response?.status === 412) {
  //         addToast(
  //           <ThemedText>
  //             {intl.formatMessage(globalMessages.blocklistDuplicateError, {
  //               title,
  //               strong: (msg: React.ReactNode) => (
  //                 <ThemedText className="font-bold">{msg}</ThemedText>
  //               ),
  //             })}
  //           </ThemedText>,
  //           { appearance: 'info', autoDismiss: true }
  //         );
  //       } else {
  //         addToast(intl.formatMessage(globalMessages.blocklistError), {
  //           appearance: 'error',
  //           autoDismiss: true,
  //         });
  //       }
  //     }

  //     setIsUpdating(false);
  //     closeBlocklistModal();
  //   } else {
  //     addToast(intl.formatMessage(globalMessages.blocklistError), {
  //       appearance: 'error',
  //       autoDismiss: true,
  //     });
  //   }
  // };

  // const onClickShowBlocklistBtn = async (): Promise<void> => {
  //   setIsUpdating(true);
  //   const topNode = cardRef.current;

  //   if (topNode) {
  //     try {
  //       if (mediaType === 'collection') {
  //         const res = await axios.delete(
  //           `${serverUrl}/api/v1/blocklist/collection/${id}`
  //         );

  //         if (res.status === 204) {
  //           addToast(
  //             <ThemedText>
  //               {intl.formatMessage(globalMessages.removeFromBlocklistSuccess, {
  //                 title,
  //                 strong: (msg: React.ReactNode) => (
  //                   <ThemedText className="font-bold">{msg}</ThemedText>
  //                 ),
  //               })}
  //             </ThemedText>,
  //             { appearance: 'success', autoDismiss: true }
  //           );
  //           setCurrentStatus(MediaStatus.UNKNOWN);
  //           if (mutateParent) {
  //             mutateParent();
  //           }
  //         } else {
  //           addToast(intl.formatMessage(globalMessages.blocklistError), {
  //             appearance: 'error',
  //             autoDismiss: true,
  //           });
  //         }
  //       } else {
  //         const res = await axios.delete(
  //           `${serverUrl}/api/v1/blocklist/${id}?mediaType=${mediaType}`
  //         );

  //         if (res.status === 204) {
  //           addToast(
  //             <ThemedText>
  //               {intl.formatMessage(globalMessages.removeFromBlocklistSuccess, {
  //                 title,
  //                 strong: (msg: React.ReactNode) => (
  //                   <ThemedText className="font-bold">{msg}</ThemedText>
  //                 ),
  //               })}
  //             </ThemedText>,
  //             { appearance: 'success', autoDismiss: true }
  //           );
  //           setCurrentStatus(MediaStatus.UNKNOWN);
  //           if (mutateParent) {
  //             mutateParent();
  //           }
  //         } else {
  //           addToast(intl.formatMessage(globalMessages.blocklistError), {
  //             appearance: 'error',
  //             autoDismiss: true,
  //           });
  //         }
  //       }
  //     } catch {
  //       addToast(intl.formatMessage(globalMessages.blocklistError), {
  //         appearance: 'error',
  //         autoDismiss: true,
  //       });
  //     }
  //   } else {
  //     addToast(intl.formatMessage(globalMessages.blocklistError), {
  //       appearance: 'error',
  //       autoDismiss: true,
  //     });
  //   }

  //   setIsUpdating(false);
  // };

  const closeModal = useCallback(() => setShowRequestModal(false), []);

  // TV remotes can't focus the buttons inside a focused card
  const showRequestButton =
    !Platform.isTV &&
    hasPermission(
      [
        Permission.REQUEST,
        mediaType === 'movie' || mediaType === 'collection'
          ? Permission.REQUEST_MOVIE
          : Permission.REQUEST_TV,
      ],
      { type: 'or' }
    );

  // const showHideButton = hasPermission([Permission.MANAGE_BLOCKLIST], {
  //   type: 'or',
  // });

  const mediaUrl =
    mediaType === 'movie'
      ? `/movie/${id}`
      : mediaType === 'collection'
        ? `/collection/${id}`
        : `/tv/${id}`;

  return (
    <View
      className={canExpand ? 'w-full' : ''}
      style={!canExpand ? { width: 150 } : {}}
      data-testid="title-card"
      // ref={cardRef}
    >
      <RequestModal
        tmdbId={id}
        show={showRequestModal}
        type={
          mediaType === 'movie'
            ? 'movie'
            : mediaType === 'collection'
              ? 'collection'
              : 'tv'
        }
        onComplete={requestComplete}
        onUpdating={requestUpdating}
        onCancel={closeModal}
      />
      {/* <BlocklistModal
        tmdbId={id}
        type={
          mediaType === 'movie'
            ? 'movie'
            : mediaType === 'collection'
              ? 'collection'
              : 'tv'
        }
        show={showBlocklistModal}
        onCancel={closeBlocklistModal}
        onComplete={onClickHideItemBtn}
        isUpdating={isUpdating}
      /> */}
      <Pressable
        className={`relative overflow-hidden rounded-xl border bg-gray-800 transition duration-300 focus:border-indigo-500 ${
          showDetail
            ? 'scale-105 border-gray-500 shadow-lg'
            : 'scale-100 border-gray-700 shadow'
        }`}
        style={{
          aspectRatio: 2 / 3,
        }}
        // TV focus is what the mouse hover is on the web
        onFocus={() => setShowDetail(true)}
        onBlur={() => setShowDetail(false)}
        onPress={() => {
          if (Platform.isTV) {
            // the link of the details can't be focused either
            router.navigate(mediaUrl);
          } else {
            setShowDetail(true);
          }
        }}
      >
        <View className="absolute inset-0 h-full w-full overflow-hidden">
          <CachedImage
            type="tmdb"
            alt=""
            src={
              image
                ? `https://image.tmdb.org/t/p/w300_and_h450_face${image}`
                : `/images/seerr_poster_not_found_logo_top.png`
            }
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            placeholder={null}
            placeholderContentFit="cover"
          />
          {/* z-40 here as RN only orders siblings, box-none to let the link
              below get the touches outside of the buttons */}
          <View className="pointer-events-box-none absolute left-0 right-0 z-40 flex flex-row items-center justify-between p-2">
            <View
              className={`pointer-events-none z-40 self-start rounded-full border shadow-md ${
                mediaType === 'movie' || mediaType === 'collection'
                  ? 'border-blue-500 bg-blue-600/80'
                  : 'border-purple-600 bg-purple-600/80'
              }`}
            >
              <View className="flex items-center px-2 py-1 text-center">
                <ThemedText className="text-xs font-medium uppercase tracking-wider text-white">
                  {mediaType === 'movie'
                    ? intl.formatMessage(globalMessages.movie)
                    : mediaType === 'collection'
                      ? intl.formatMessage(globalMessages.collection)
                      : intl.formatMessage(globalMessages.tvshow)}
                </ThemedText>
              </View>
            </View>
            {showDetail &&
              !Platform.isTV &&
              currentStatus !== MediaStatus.BLOCKLISTED && (
                <View className="flex flex-col gap-1">
                  {user?.userType !== UserType.PLEX &&
                    (toggleWatchlist ? (
                      <Button
                        buttonType={'ghost'}
                        className="z-40"
                        buttonSize={'sm'}
                        onClick={onClickWatchlistBtn}
                      >
                        <Star width={12} height={12} color="#fcd34d" />
                      </Button>
                    ) : (
                      <Button
                        buttonType={'ghost'}
                        className="z-40"
                        buttonSize={'sm'}
                        onClick={onClickDeleteWatchlistBtn}
                      >
                        <MinusCircle width={12} height={12} color="#e5e7eb" />
                      </Button>
                    ))}
                  {/* {showHideButton &&
                    currentStatus !== MediaStatus.PROCESSING &&
                    currentStatus !== MediaStatus.AVAILABLE &&
                    currentStatus !== MediaStatus.PARTIALLY_AVAILABLE &&
                    currentStatus !== MediaStatus.PENDING && (
                      <Button
                        buttonType={'ghost'}
                        className="z-40"
                        buttonSize={'sm'}
                        onClick={() => setShowBlocklistModal(true)}
                      >
                        <EyeSlash width={12} height={12} color="#ffffff" />
                      </Button>
                    )} */}
                </View>
              )}
            {/* {showDetail &&
              showHideButton &&
              currentStatus == MediaStatus.BLOCKLISTED && (
                <Tooltip
                  content={intl.formatMessage(
                    globalMessages.removefromBlocklist
                  )}
                >
                  <Button
                    buttonType={'ghost'}
                    className="z-40"
                    buttonSize={'sm'}
                    onClick={() => onClickShowBlocklistBtn()}
                  >
                    <Eye width={12} height={12} color="#ffffff" />
                  </Button>
                </Tooltip>
              )} */}
            {currentStatus && currentStatus !== MediaStatus.UNKNOWN && (
              <View className="flex flex-col items-center gap-1">
                <View className="pointer-events-none z-40 flex">
                  <StatusBadgeMini
                    status={currentStatus}
                    inProgress={inProgress}
                    shrink
                  />
                </View>
              </View>
            )}
          </View>
          {isUpdating && (
            <View className="absolute inset-0 z-40 flex items-center justify-center rounded-xl bg-gray-800/75 text-white">
              <LoadingSpinner size={40} />
            </View>
          )}

          {(!image || showDetail || showRequestModal) && (
            <View className="absolute inset-0 overflow-hidden rounded-xl">
              <Link href={mediaUrl} asChild>
                <Pressable
                  className="absolute inset-0 h-full w-full cursor-pointer overflow-hidden text-left"
                  style={{
                    backgroundImage:
                      'linear-gradient(180deg, rgba(45, 55, 72, 0.4) 0%, rgba(45, 55, 72, 0.9) 100%)',
                  }}
                  focusable={false}
                >
                  <View className="flex h-full w-full justify-end">
                    <View
                      className={`px-2 text-white ${
                        !showRequestButton ||
                        (currentStatus &&
                          currentStatus !== MediaStatus.UNKNOWN &&
                          currentStatus !== MediaStatus.DELETED)
                          ? 'pb-2'
                          : 'pb-11'
                      }`}
                    >
                      {year && (
                        <ThemedText className="text-sm font-medium">
                          {year}
                        </ThemedText>
                      )}

                      <ThemedText
                        className="whitespace-normal text-xl font-bold leading-tight"
                        numberOfLines={3}
                        data-testid="title-card-title"
                      >
                        {title}
                      </ThemedText>
                      <ThemedText
                        className="whitespace-normal text-xs"
                        numberOfLines={
                          !showRequestButton ||
                          (currentStatus &&
                            currentStatus !== MediaStatus.UNKNOWN &&
                            currentStatus !== MediaStatus.DELETED)
                            ? 5
                            : 3
                        }
                      >
                        {summary}
                      </ThemedText>
                    </View>
                  </View>
                </Pressable>
              </Link>

              <View className="pointer-events-box-none absolute bottom-0 left-0 right-0 flex flex-row justify-between px-2 py-2">
                {showRequestButton &&
                  (!currentStatus ||
                    currentStatus === MediaStatus.UNKNOWN ||
                    currentStatus === MediaStatus.DELETED) && (
                    <Button
                      buttonType="primary"
                      buttonSize="sm"
                      onClick={() => {
                        setShowRequestModal(true);
                      }}
                      className="h-7 w-full flex-row items-center justify-center gap-1.5"
                    >
                      <ArrowDownTray width={16} height={16} color="#ffffff" />
                      <ThemedText className="text-xs font-medium">
                        {intl.formatMessage(globalMessages.request)}
                      </ThemedText>
                    </Button>
                  )}
              </View>
            </View>
          )}
        </View>
      </Pressable>
    </View>
  );
};

export default withProperties(TitleCard, { Placeholder, ErrorCard });
