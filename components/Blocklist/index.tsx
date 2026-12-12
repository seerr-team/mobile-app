import BlocklistedTagsBadge from '@app/components/BlocklistedTagsBadge';
import Badge from '@app/components/Common/Badge';
import Button from '@app/components/Common/Button';
import CachedImage from '@app/components/Common/CachedImage';
import ConfirmButton from '@app/components/Common/ConfirmButton';
import FormattedRelativeTime from '@app/components/Common/FormattedRelativeTime';
import Header from '@app/components/Common/Header';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import SimpleSelect from '@app/components/Common/SimpleSelect';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import ErrorPage from '@app/components/ErrorPage';
import {
  useTopBarFadingEdge,
  useTopBarHeight,
} from '@app/context/TopBarContext';
import useDebouncedState from '@app/hooks/useDebouncedState';
import useServerUrl from '@app/hooks/useServerUrl';
import useToasts from '@app/hooks/useToasts';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { Funnel, MagnifyingGlass, Trash } from '@nandorojo/heroicons/24/solid';
import type {
  BlocklistItem,
  BlocklistResultsResponse,
} from '@server/interfaces/api/blocklistInterfaces';
import type { MovieDetails } from '@server/models/Movie';
import type { TvDetails } from '@server/models/Tv';
import axios from 'axios';
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
// import { useInView } from 'react-intersection-observer';
import { useIntl } from 'react-intl';
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  TVFocusGuideView,
  View,
} from 'react-native';
import useSWR from 'swr';
import useSWRInfinite from 'swr/infinite';

const messages = getSeerrMessages('components.Blocklist');

enum Filter {
  ALL = 'all',
  MANUAL = 'manual',
  BLOCKLISTEDTAGS = 'blocklistedTags',
}

const isMovie = (movie: MovieDetails | TvDetails): movie is MovieDetails => {
  return (movie as MovieDetails).title !== undefined;
};

const Blocklist = () => {
  const serverUrl = useServerUrl();
  const topBarHeight = useTopBarHeight();
  const topBarFadingEdge = useTopBarFadingEdge();
  // The page size select of the web pagination is replaced by automatic
  // pagination, so pages keep the web default size
  const currentPageSize = 10;
  const [searchFilter, debouncedSearchFilter, setSearchFilter] =
    useDebouncedState('');
  const [currentFilter, setCurrentFilter] = useState<Filter>(Filter.MANUAL);
  const intl = useIntl();
  // a lingering hasTVPreferredFocus steals focus back on remount
  const [preferFirstItem, setPreferFirstItem] = useState(Platform.isTV);
  const firstItemFocusProps = (index: number) =>
    preferFirstItem && index === 0
      ? {
          hasTVPreferredFocus: true,
          onFocus: () => setPreferFirstItem(false),
        }
      : {};

  const {
    data,
    error,
    size,
    setSize,
    isValidating,
    mutate: revalidate,
  } = useSWRInfinite<BlocklistResultsResponse>(
    (pageIndex: number, previousPageData: BlocklistResultsResponse | null) => {
      if (previousPageData && pageIndex + 1 > previousPageData.pageInfo.pages) {
        return null;
      }

      return `${serverUrl}/api/v1/blocklist/?take=${currentPageSize}&skip=${
        pageIndex * currentPageSize
      }&filter=${currentFilter}${
        debouncedSearchFilter
          ? `&search=${encodeURIComponent(debouncedSearchFilter)}`
          : ''
      }`;
    },
    {
      refreshInterval: 0,
      revalidateOnFocus: false,
      revalidateFirstPage: false,
    }
  );

  const hasCachedData = useRef(false);
  useEffect(() => {
    hasCachedData.current = !!data;
  }, [data]);
  useFocusEffect(
    useCallback(() => {
      if (hasCachedData.current) {
        revalidate();
      }
    }, [revalidate])
  );

  if (!data && error) {
    return <ErrorPage statusCode={500} />;
  }

  const itemKeys = new Set<string>();
  const items = (data ?? [])
    .flatMap((page) => page.results)
    .filter((item) => {
      const itemKey = `${item.mediaType}-${item.tmdbId}`;
      if (itemKeys.has(itemKey)) {
        return false;
      }
      itemKeys.add(itemKey);
      return true;
    });

  const isLoadingMore =
    size > 0 && !!data && typeof data[size - 1] === 'undefined' && isValidating;
  const isReachingEnd =
    !!data && (data[data.length - 1]?.pageInfo.pages ?? 0) <= data.length;

  return (
    <TVFocusGuideView autoFocus style={{ flex: 1 }}>
      <FlatList
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="pb-4"
        contentContainerStyle={{ paddingTop: topBarHeight }}
        fadingEdgeLength={topBarFadingEdge}
        className="px-2"
        refreshControl={
          <RefreshControl
            refreshing={false}
            progressViewOffset={topBarHeight}
            onRefresh={() => {
              revalidate();
            }}
            colors={['white']}
            progressBackgroundColor={'black'}
          />
        }
        ListHeaderComponent={
          <View className="flex flex-col justify-between lg:flex-row lg:items-end">
            <Header>{intl.formatMessage(globalMessages.blocklist)}</Header>
            <View className="mx-2 flex flex-col sm:flex-row lg:mb-4 lg:flex-1">
              <View className="mb-2 flex flex-row sm:mb-0 sm:mr-2 sm:flex-1">
                <View className="items-center justify-center rounded-l-md border border-r-0 border-gray-500 bg-gray-800 px-3">
                  <Funnel color="#f3f4f6" width={24} height={24} />
                </View>
                <View className="flex-1">
                  <SimpleSelect
                    data={[
                      {
                        label: intl.formatMessage(globalMessages.all),
                        value: 'all',
                      },
                      {
                        label: intl.formatMessage(messages.filterManual),
                        value: 'manual',
                      },
                      {
                        label: intl.formatMessage(
                          messages.filterBlocklistedTags
                        ),
                        value: 'blocklistedTags',
                      },
                    ]}
                    value={currentFilter}
                    onChange={(item) => setCurrentFilter(item.value as Filter)}
                    style={{
                      borderRadius: 0,
                      borderTopRightRadius: 6,
                      borderBottomRightRadius: 6,
                    }}
                  />
                </View>
              </View>
              <View className="mb-2 flex flex-row sm:mb-0 sm:flex-1">
                <View className="items-center justify-center rounded-l-md border border-r-0 border-gray-500 bg-gray-800 px-3">
                  <MagnifyingGlass color="#f3f4f6" width={24} height={24} />
                </View>
                <View className="flex-1">
                  <TextInput
                    className="h-auto grow rounded-l-none"
                    value={searchFilter}
                    onChangeText={setSearchFilter}
                  />
                </View>
              </View>
            </View>
          </View>
        }
        data={items}
        keyExtractor={(item) => `request-list-${item.mediaType}-${item.tmdbId}`}
        renderItem={({ item, index }) => (
          <TVFocusGuideView autoFocus trapFocusLeft trapFocusRight>
            <View className="px-2 pt-4">
              <BlocklistedItem
                item={item}
                revalidateList={() => revalidate()}
                {...firstItemFocusProps(index)}
              />
            </View>
          </TVFocusGuideView>
        )}
        ListEmptyComponent={
          data ? (
            <View className="mt-4 flex w-full flex-col items-center justify-center py-24 text-white">
              <ThemedText className="text-2xl text-gray-400">
                {intl.formatMessage(globalMessages.noresults)}
              </ThemedText>
              {currentFilter !== Filter.ALL && (
                <View className="mt-4">
                  <Button
                    buttonType="primary"
                    onClick={() => setCurrentFilter(Filter.ALL)}
                  >
                    {intl.formatMessage(messages.showAllBlocklisted)}
                  </Button>
                </View>
              )}
            </View>
          ) : (
            <View className="py-24">
              <LoadingSpinner />
            </View>
          )
        }
        onEndReached={() => {
          if (data && !isLoadingMore && !isReachingEnd && !error) {
            setSize(size + 1);
          }
        }}
        onEndReachedThreshold={0.8}
        ListFooterComponent={
          isLoadingMore ? (
            <View className="py-4">
              <LoadingSpinner />
            </View>
          ) : undefined
        }
      />
    </TVFocusGuideView>
  );
};

export default Blocklist;

interface BlocklistedItemProps {
  item: BlocklistItem;
  revalidateList: () => void;
  hasTVPreferredFocus?: boolean;
  onFocus?: () => void;
}

const BlocklistedItem = ({
  item,
  revalidateList,
  hasTVPreferredFocus,
  onFocus,
}: BlocklistedItemProps) => {
  const serverUrl = useServerUrl();
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [isFocused, setFocused] = useState(false);
  const { addToast } = useToasts();
  // const { ref, inView } = useInView({
  //   triggerOnce: true,
  // });
  const intl = useIntl();
  const { hasPermission } = useUser();

  const url =
    item.mediaType === 'movie'
      ? `/api/v1/movie/${item.tmdbId}`
      : `/api/v1/tv/${item.tmdbId}`;
  const { data: title, error } = useSWR<MovieDetails | TvDetails>(
    serverUrl + url
  );

  if (!title && !error) {
    return (
      <View
        key="placeholder"
        className="h-64 w-full rounded-xl bg-gray-800 xl:h-28"
      />
    );
  }

  const removeFromBlocklist = async (tmdbId: number, title?: string) => {
    setIsUpdating(true);

    try {
      await axios.delete(
        `${serverUrl}/api/v1/blocklist/${tmdbId}?mediaType=${item.mediaType}`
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

    revalidateList();
    setIsUpdating(false);
  };

  return (
    <View
      className={`relative flex w-full flex-col justify-between overflow-hidden rounded-xl border bg-gray-800 py-4 shadow-md transition duration-300 xl:flex-row ${
        isFocused ? 'border-indigo-500' : 'border-gray-700'
      }`}
    >
      {title && title.backdropPath && (
        <View className="absolute inset-0 z-0 w-full xl:w-2/3">
          <CachedImage
            type="tmdb"
            src={`https://image.tmdb.org/t/p/w1920_and_h800_multi_faces/${title.backdropPath}`}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <View
            className="absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(31, 41, 55, 0.47) 0%, rgba(31, 41, 55, 1) 100%)',
            }}
          />
        </View>
      )}
      <View className="relative flex w-full flex-col justify-between overflow-hidden sm:flex-row xl:flex-shrink">
        <View className="relative z-10 flex w-full flex-row items-center overflow-hidden pl-4 pr-4 sm:flex-shrink sm:pr-0 xl:w-7/12 2xl:w-2/3">
          <Link
            href={
              item.mediaType === 'movie'
                ? `/movie/${item.tmdbId}`
                : `/tv/${item.tmdbId}`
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
                  title?.posterPath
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
              {title &&
                (isMovie(title)
                  ? title.releaseDate
                  : title.firstAirDate
                )?.slice(0, 4)}
            </ThemedText>
            <Link
              href={
                item.mediaType === 'movie'
                  ? `/movie/${item.tmdbId}`
                  : `/tv/${item.tmdbId}`
              }
              className="mr-2 text-lg font-bold text-white xl:text-xl"
              numberOfLines={1}
            >
              {title && (isMovie(title) ? title.title : title.name)}
            </Link>
          </View>
        </View>

        <View className="z-10 ml-4 mt-4 flex w-full flex-col justify-center overflow-hidden pr-4 sm:ml-2 sm:mt-0 sm:flex-shrink xl:flex-1 xl:pr-0">
          <View className="flex flex-row items-center py-0.5 sm:py-1">
            <ThemedText className="mr-2 text-sm font-bold text-gray-400">
              {intl.formatMessage(globalMessages.status)}
            </ThemedText>
            <Badge badgeType="danger">
              {intl.formatMessage(globalMessages.blocklisted)}
            </Badge>
          </View>

          {item.createdAt && (
            <View className="flex flex-row items-center py-0.5 sm:py-1">
              <ThemedText className="mr-2 text-sm font-bold text-gray-400">
                {intl.formatMessage(globalMessages.blocklisted)}
              </ThemedText>
              <ThemedText
                className="flex-shrink text-sm text-gray-300"
                numberOfLines={1}
              >
                {intl.formatMessage(messages.blocklistedby, {
                  date: (
                    <FormattedRelativeTime
                      key="date"
                      value={new Date(item.createdAt)}
                      updateIntervalInSeconds={1}
                      numeric="auto"
                    />
                  ),
                  user: item.user ? (
                    <Link
                      key="user"
                      href={`/users/${item.user.id}`}
                      className="font-semibold text-gray-300"
                    >
                      <View className="h-2.5 justify-center pl-1.5 pr-1">
                        <CachedImage
                          type="avatar"
                          src={item.user.avatar}
                          alt=""
                          style={{ width: 20, height: 20, borderRadius: 10 }}
                        />
                      </View>
                      {item.user.displayName}
                    </Link>
                  ) : item.blocklistedTags ? (
                    <View key="user" className="h-2.5 justify-center pl-1">
                      <View className="h-6 flex-row items-center">
                        <BlocklistedTagsBadge />
                      </View>
                    </View>
                  ) : (
                    <ThemedText
                      key="user"
                      className="font-semibold text-gray-300"
                    >
                      ???
                    </ThemedText>
                  ),
                })}
              </ThemedText>
            </View>
          )}
          <View className="flex flex-row items-center py-0.5 sm:py-1">
            {item.mediaType === 'movie' ? (
              <View className="pointer-events-none z-40 self-start rounded-full border border-blue-500 bg-blue-600/80 shadow-md">
                <View className="flex items-center px-2 py-1 text-center">
                  <ThemedText className="text-xs font-medium uppercase tracking-wider text-white">
                    {intl.formatMessage(globalMessages.movie)}
                  </ThemedText>
                </View>
              </View>
            ) : (
              <View className="pointer-events-none z-40 self-start rounded-full border border-purple-600 bg-purple-600/80 shadow-md">
                <View className="flex items-center px-2 py-1 text-center">
                  <ThemedText className="text-xs font-medium uppercase tracking-wider text-white">
                    {intl.formatMessage(globalMessages.tvshow)}
                  </ThemedText>
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
      <View className="z-10 mt-4 flex w-full flex-col justify-center gap-2 pl-4 pr-4 xl:mt-0 xl:w-96 xl:items-end xl:pl-0">
        {hasPermission(Permission.MANAGE_BLOCKLIST) && (
          <ConfirmButton
            onClick={() =>
              removeFromBlocklist(
                item.tmdbId,
                title && (isMovie(title) ? title.title : title.name)
              )
            }
            confirmText={intl.formatMessage(
              isUpdating ? globalMessages.deleting : globalMessages.areyousure
            )}
            className={`w-full ${
              isUpdating ? 'pointer-events-none opacity-50' : ''
            }`}
          >
            <Trash color="#ffffff" width={20} height={20} />
            <ThemedText>
              {intl.formatMessage(globalMessages.removefromBlocklist)}
            </ThemedText>
          </ConfirmButton>
        )}
      </View>
    </View>
  );
};
