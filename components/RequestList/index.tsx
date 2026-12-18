import Button from '@app/components/Common/Button';
import Header from '@app/components/Common/Header';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import SimpleSelect from '@app/components/Common/SimpleSelect';
import ThemedText from '@app/components/Common/ThemedText';
import Tooltip from '@app/components/Common/Tooltip';
import RequestItem from '@app/components/RequestList/RequestItem';
import {
  useTopBarHeight,
  useTopBarScrollProps,
} from '@app/context/TopBarContext';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { ExclamationTriangle } from '@nandorojo/heroicons/24/outline';
import {
  ArrowDown,
  ArrowUp,
  Bars3BottomLeft,
  CircleStack,
  Funnel,
} from '@nandorojo/heroicons/24/solid';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RequestResultsResponse } from '@server/interfaces/api/requestInterfaces';
import {
  Link,
  useLocalSearchParams,
  useNavigation,
  useRoutePath,
} from 'expo-router';
import { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import {
  FlatList,
  Platform,
  RefreshControl,
  TVFocusGuideView,
  View,
} from 'react-native';
import { mutate } from 'swr';
import useSWRInfinite from 'swr/infinite';

const messages = getSeerrMessages('components.RequestList');

enum Filter {
  ALL = 'all',
  PENDING = 'pending',
  APPROVED = 'approved',
  PROCESSING = 'processing',
  AVAILABLE = 'available',
  UNAVAILABLE = 'unavailable',
  FAILED = 'failed',
  DELETED = 'deleted',
  COMPLETED = 'completed',
}

type Sort = 'added' | 'modified';

type SortDirection = 'asc' | 'desc';

type MediaType = 'all' | 'movie' | 'tv';

const RequestList = () => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const topBarHeight = useTopBarHeight();
  const topBarScrollProps = useTopBarScrollProps();
  const pathname = useRoutePath();
  const navigation = useNavigation();
  const searchParams = useLocalSearchParams();
  const { currentSettings } = useSettings();
  const { user } = useUser({
    id: Number(searchParams.userId),
  });
  const { user: currentUser, hasPermission } = useUser();
  const [currentFilter, setCurrentFilter] = useState<Filter>(Filter.PENDING);
  const [currentSort, setCurrentSort] = useState<Sort>('added');
  const [currentMediaType, setCurrentMediaType] = useState<string>('all');
  const [currentSortDirection, setCurrentSortDirection] =
    useState<SortDirection>('desc');
  // The page size select of the web pagination is replaced by automatic
  // pagination, so pages keep the web default size
  const currentPageSize = 10;
  // AsyncStorage is async, unlike the web localStorage: wait for the saved
  // filters before fetching (and before saving over them)
  const [filterSettingsRestored, setFilterSettingsRestored] = useState(false);
  // a lingering hasTVPreferredFocus steals focus back on remount
  const [preferFirstItem, setPreferFirstItem] = useState(Platform.isTV);
  const firstItemFocusProps = (index: number) =>
    preferFirstItem && index === 0
      ? {
          hasTVPreferredFocus: true,
          onFocus: () => setPreferFirstItem(false),
        }
      : {};

  // The mediaType filter (Seerr v2.6.0) came with the youtubeUrl public
  // setting, and older servers reject unknown query parameters
  const hasMediaTypeFilter = currentSettings.youtubeUrl !== undefined;

  const {
    data,
    error,
    size,
    setSize,
    isValidating,
    mutate: revalidate,
  } = useSWRInfinite<RequestResultsResponse>(
    (pageIndex: number, previousPageData: RequestResultsResponse | null) => {
      if (!filterSettingsRestored) {
        return null;
      }

      if (previousPageData && pageIndex + 1 > previousPageData.pageInfo.pages) {
        return null;
      }

      return `${serverUrl}/api/v1/request?take=${currentPageSize}&skip=${
        pageIndex * currentPageSize
      }&filter=${currentFilter}${
        hasMediaTypeFilter ? `&mediaType=${currentMediaType}` : ''
      }&sort=${currentSort}&sortDirection=${currentSortDirection}${
        pathname.startsWith('/profile')
          ? `&requestedBy=${currentUser?.id}`
          : searchParams.userId
            ? `&requestedBy=${searchParams.userId}`
            : ''
      }`;
    },
    {
      revalidateFirstPage: false,
    }
  );

  useEffect(
    () =>
      navigation.addListener('focus', () => {
        revalidate();
        // the items load their own request
        mutate(
          (key) =>
            typeof key === 'string' &&
            key.startsWith(`${serverUrl}/api/v1/request/`)
        );
      }),
    [navigation, revalidate, serverUrl]
  );

  // Restore last set filter values on component mount
  useEffect(() => {
    AsyncStorage.getItem('rl-filter-settings')
      .then((filterString) => {
        if (filterString) {
          const filterSettings = JSON.parse(filterString);

          setCurrentFilter(filterSettings.currentFilter);
          setCurrentSort(filterSettings.currentSort);
          if (['asc', 'desc'].includes(filterSettings.currentSortDirection)) {
            setCurrentSortDirection(filterSettings.currentSortDirection);
          }
        }
      })
      .catch(() => {
        // Unreadable settings: keep the defaults
      })
      .finally(() => {
        // If filter value is provided in query, use that instead
        if (Object.values(Filter).includes(searchParams.filter as Filter)) {
          setCurrentFilter(searchParams.filter as Filter);
        }

        setFilterSettingsRestored(true);
      });
  }, [searchParams.filter]);

  // Set filter values to local storage any time they are changed
  useEffect(() => {
    if (!filterSettingsRestored) {
      return;
    }

    AsyncStorage.setItem(
      'rl-filter-settings',
      JSON.stringify({
        currentFilter,
        currentMediaType,
        currentSort,
        currentSortDirection,
        currentPageSize,
      })
    );
  }, [
    filterSettingsRestored,
    currentFilter,
    currentMediaType,
    currentSort,
    currentSortDirection,
    currentPageSize,
  ]);

  if (!filterSettingsRestored) {
    return (
      <View className="flex flex-1 items-center justify-center">
        <LoadingSpinner />
      </View>
    );
  }

  // Requests can move between pages while scrolling (new or deleted ones
  // shift the offsets), so skip the ones already loaded
  const requestIds = new Set<number>();
  const requests = (data ?? [])
    .flatMap((page) => page.results)
    .filter((request) => {
      if (requestIds.has(request.id)) {
        return false;
      }
      requestIds.add(request.id);
      return true;
    });

  const isLoadingMore =
    size > 0 && !!data && typeof data[size - 1] === 'undefined' && isValidating;
  const isReachingEnd =
    !!data && (data[data.length - 1]?.pageInfo.pages ?? 0) <= data.length;
  const serviceErrors = data?.[0]?.serviceErrors;

  return (
    <TVFocusGuideView autoFocus style={{ flex: 1 }}>
      <FlatList
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="pb-4"
        contentContainerStyle={{ paddingTop: topBarHeight }}
        {...topBarScrollProps}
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
          <>
            <View className="flex flex-col justify-between lg:flex-row lg:items-end">
              <Header
                subtext={
                  pathname.startsWith('/profile') ? (
                    <Link href={`/profile`} className="hover:underline">
                      <ThemedText>{currentUser?.displayName}</ThemedText>
                    </Link>
                  ) : searchParams.userId ? (
                    <Link
                      href={`/users/${user?.id}`}
                      className="hover:underline"
                    >
                      <ThemedText>{user?.displayName}</ThemedText>
                    </Link>
                  ) : (
                    ''
                  )
                }
              >
                {intl.formatMessage(messages.requests)}
              </Header>
              <View className="mx-2 flex flex-col sm:flex-row lg:mb-4 lg:flex-1">
                {hasMediaTypeFilter && (
                  <View className="mb-2 flex flex-row sm:mb-0 sm:mr-2 sm:flex-1">
                    <View className="items-center justify-center rounded-l-md border border-r-0 border-gray-500 bg-gray-800 px-3">
                      <CircleStack color="#f3f4f6" width={24} height={24} />
                    </View>
                    <View className="flex-1">
                      <SimpleSelect
                        data={[
                          {
                            label: intl.formatMessage(globalMessages.all),
                            value: 'all',
                          },
                          {
                            label: intl.formatMessage(globalMessages.movies),
                            value: 'movie',
                          },
                          {
                            label: intl.formatMessage(globalMessages.tvshows),
                            value: 'tv',
                          },
                        ]}
                        value={currentMediaType}
                        onChange={(item) =>
                          setCurrentMediaType(item.value as MediaType)
                        }
                        style={{
                          borderRadius: 0,
                          borderTopRightRadius: 6,
                          borderBottomRightRadius: 6,
                        }}
                      />
                    </View>
                  </View>
                )}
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
                          label: intl.formatMessage(globalMessages.pending),
                          value: 'pending',
                        },
                        {
                          label: intl.formatMessage(globalMessages.approved),
                          value: 'approved',
                        },
                        {
                          label: intl.formatMessage(globalMessages.completed),
                          value: 'completed',
                        },
                        {
                          label: intl.formatMessage(globalMessages.processing),
                          value: 'processing',
                        },
                        {
                          label: intl.formatMessage(globalMessages.failed),
                          value: 'failed',
                        },
                        {
                          label: intl.formatMessage(globalMessages.available),
                          value: 'available',
                        },
                        {
                          label: intl.formatMessage(globalMessages.unavailable),
                          value: 'unavailable',
                        },
                        {
                          label: intl.formatMessage(globalMessages.deleted),
                          value: 'deleted',
                        },
                      ]}
                      value={currentFilter}
                      onChange={(item) =>
                        setCurrentFilter(item.value as Filter)
                      }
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
                    <Bars3BottomLeft color="#f3f4f6" width={24} height={24} />
                  </View>
                  <View className="flex-1">
                    <SimpleSelect
                      data={[
                        {
                          label: intl.formatMessage(messages.sortAdded),
                          value: 'added',
                        },
                        {
                          label: intl.formatMessage(messages.sortModified),
                          value: 'modified',
                        },
                      ]}
                      value={currentSort}
                      onChange={(item) => setCurrentSort(item.value as Sort)}
                      style={{ borderRadius: 0, borderRightWidth: 0 }}
                    />
                  </View>
                  <Tooltip content={intl.formatMessage(messages.sortDirection)}>
                    <Button
                      forceClassName="items-center justify-center rounded-r-md border border-gray-500 bg-gray-800 px-3 focus:border-blue-500"
                      onClick={() =>
                        setCurrentSortDirection(
                          currentSortDirection === 'asc' ? 'desc' : 'asc'
                        )
                      }
                      pressableProps={{
                        accessibilityLabel: intl.formatMessage(
                          messages.sortDirection
                        ),
                      }}
                    >
                      {currentSortDirection === 'asc' ? (
                        <ArrowUp color="#6b7280" width={24} height={24} />
                      ) : (
                        <ArrowDown color="#6b7280" width={24} height={24} />
                      )}
                    </Button>
                  </Tooltip>
                </View>
              </View>
            </View>

            {serviceErrors &&
              (serviceErrors.radarr.length > 0 ||
                serviceErrors.sonarr.length > 0) &&
              (hasPermission(Permission.MANAGE_REQUESTS) ||
                hasPermission(Permission.REQUEST_ADVANCED)) && (
                <View className="mx-2 mt-2 flex flex-row items-center gap-2 rounded-md border border-yellow-500 bg-yellow-500/20 px-3 py-2">
                  <ExclamationTriangle color="#fef08a" width={20} height={20} />
                  <ThemedText className="flex-shrink text-sm text-yellow-200">
                    {intl.formatMessage(messages.unableToConnect, {
                      services: [
                        ...serviceErrors.radarr.map((s) => s.name),
                        ...serviceErrors.sonarr.map((s) => s.name),
                      ].join(', '),
                    })}
                  </ThemedText>
                </View>
              )}
          </>
        }
        data={requests}
        keyExtractor={(request) => `request-list-${request.id}`}
        renderItem={({ item: request, index }) => (
          <TVFocusGuideView autoFocus trapFocusLeft trapFocusRight>
            <View className="px-2 pt-4">
              <RequestItem
                request={request}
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
              {(currentFilter !== Filter.ALL ||
                currentMediaType !== Filter.ALL) && (
                <View className="mt-4">
                  <Button
                    buttonType="primary"
                    onClick={() => {
                      setCurrentFilter(Filter.ALL);
                      setCurrentMediaType(Filter.ALL);
                    }}
                  >
                    {intl.formatMessage(messages.showallrequests)}
                  </Button>
                </View>
              )}
            </View>
          ) : !error ? (
            <View className="py-24">
              <LoadingSpinner />
            </View>
          ) : undefined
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

export default RequestList;
