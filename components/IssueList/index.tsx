import Button from '@app/components/Common/Button';
import Header from '@app/components/Common/Header';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import SimpleSelect from '@app/components/Common/SimpleSelect';
import ThemedText from '@app/components/Common/ThemedText';
import IssueItem from '@app/components/IssueList/IssueItem';
import {
  useTopBarFadingEdge,
  useTopBarHeight,
} from '@app/context/TopBarContext';
import useServerUrl from '@app/hooks/useServerUrl';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { BarsArrowDown, Funnel } from '@nandorojo/heroicons/24/solid';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IssueResultsResponse } from '@server/interfaces/api/issueInterfaces';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import {
  FlatList,
  Platform,
  RefreshControl,
  TVFocusGuideView,
  View,
} from 'react-native';
import useSWRInfinite from 'swr/infinite';

const messages = getSeerrMessages('components.IssueList');

enum Filter {
  ALL = 'all',
  OPEN = 'open',
  RESOLVED = 'resolved',
}

type Sort = 'added' | 'modified';

const IssueList = () => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const topBarHeight = useTopBarHeight();
  const topBarFadingEdge = useTopBarFadingEdge();
  const searchParams = useLocalSearchParams();
  const navigation = useNavigation();
  const [currentFilter, setCurrentFilter] = useState<Filter>(Filter.OPEN);
  const [currentSort, setCurrentSort] = useState<Sort>('added');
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

  const {
    data,
    error,
    size,
    setSize,
    isValidating,
    mutate: revalidate,
  } = useSWRInfinite<IssueResultsResponse>(
    (pageIndex: number, previousPageData: IssueResultsResponse | null) => {
      if (!filterSettingsRestored) {
        return null;
      }

      if (previousPageData && pageIndex + 1 > previousPageData.pageInfo.pages) {
        return null;
      }

      return `${serverUrl}/api/v1/issue?take=${currentPageSize}&skip=${
        pageIndex * currentPageSize
      }&filter=${currentFilter}&sort=${currentSort}`;
    },
    {
      revalidateFirstPage: false,
    }
  );

  useEffect(
    () => navigation.addListener('focus', () => revalidate()),
    [navigation, revalidate]
  );

  useEffect(() => {
    AsyncStorage.getItem('il-filter-settings')
      .then((filterString) => {
        if (filterString) {
          const filterSettings = JSON.parse(filterString);

          setCurrentFilter(filterSettings.currentFilter);
          setCurrentSort(filterSettings.currentSort);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (Object.values(Filter).includes(searchParams.filter as Filter)) {
          setCurrentFilter(searchParams.filter as Filter);
        }

        setFilterSettingsRestored(true);
      });
  }, [searchParams.filter]);

  useEffect(() => {
    if (!filterSettingsRestored) {
      return;
    }

    AsyncStorage.setItem(
      'il-filter-settings',
      JSON.stringify({
        currentFilter,
        currentSort,
        currentPageSize,
      })
    );
  }, [filterSettingsRestored, currentFilter, currentSort, currentPageSize]);

  if (!filterSettingsRestored) {
    return (
      <View className="flex flex-1 items-center justify-center">
        <LoadingSpinner />
      </View>
    );
  }

  const issueIds = new Set<number>();
  const issues = (data ?? [])
    .flatMap((page) => page.results)
    .filter((issue) => {
      if (issueIds.has(issue.id)) {
        return false;
      }
      issueIds.add(issue.id);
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
            <Header>{intl.formatMessage(messages.issues)}</Header>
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
                        label: intl.formatMessage(globalMessages.open),
                        value: 'open',
                      },
                      {
                        label: intl.formatMessage(globalMessages.resolved),
                        value: 'resolved',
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
                  <BarsArrowDown color="#f3f4f6" width={24} height={24} />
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
                    style={{
                      borderRadius: 0,
                      borderTopRightRadius: 6,
                      borderBottomRightRadius: 6,
                    }}
                  />
                </View>
              </View>
            </View>
          </View>
        }
        data={issues}
        keyExtractor={(issue) => `issue-item-${issue.id}`}
        renderItem={({ item: issue, index }) => (
          <TVFocusGuideView autoFocus trapFocusLeft trapFocusRight>
            <View className="px-2 pt-4">
              <IssueItem issue={issue} {...firstItemFocusProps(index)} />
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
                    {intl.formatMessage(messages.showallissues)}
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

export default IssueList;
