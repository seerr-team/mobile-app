import Button from '@app/components/Common/Button';
import Header from '@app/components/Common/Header';
import ListView from '@app/components/Common/ListView';
import SimpleSelect from '@app/components/Common/SimpleSelect';
import ThemedText from '@app/components/Common/ThemedText';
import type { FilterOptions } from '@app/components/Discover/constants';
import {
  countActiveFilters,
  prepareFilterValues,
} from '@app/components/Discover/constants';
import FilterSlideover from '@app/components/Discover/FilterSlideover';
import ErrorPage from '@app/components/ErrorPage';
import useDiscover from '@app/hooks/useDiscover';
import { useUpdateQueryParams } from '@app/hooks/useUpdateQueryParams';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { BarsArrowDown, Funnel } from '@nandorojo/heroicons/24/solid';
import type { MovieResult } from '@server/models/Search';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';

const messages = getSeerrMessages('components.Discover.DiscoverMovies');

const DiscoverMovies = () => {
  const intl = useIntl();
  const updateQueryParams = useUpdateQueryParams({});

  const searchParams = useLocalSearchParams();
  const preparedFilters = prepareFilterValues(searchParams);

  const {
    isLoadingInitialData,
    isEmpty,
    isLoadingMore,
    isReachingEnd,
    titles,
    fetchMore,
    error,
  } = useDiscover<MovieResult, unknown, FilterOptions>(
    '/api/v1/discover/movies',
    preparedFilters
  );
  const [showFilters, setShowFilters] = useState(false);

  const activeFilters = countActiveFilters(preparedFilters);

  if (error) {
    return <ErrorPage statusCode={500} />;
  }

  const title = intl.formatMessage(messages.discovermovies);

  return (
    <View>
      <FilterSlideover
        type="movie"
        currentFilters={preparedFilters}
        onClose={() => setShowFilters(false)}
        show={showFilters}
        sortOptions={
          <View className="flex flex-row">
            <View className="items-center justify-center rounded-l-md border border-r-0 border-gray-500 bg-gray-800 px-3">
              <BarsArrowDown color="#f3f4f6" width={24} height={24} />
            </View>
            <View className="flex-1">
              <SimpleSelect
                data={[
                  {
                    value: 'popularity.desc',
                    message: messages.sortPopularityDesc,
                  },
                  {
                    value: 'popularity.asc',
                    message: messages.sortPopularityAsc,
                  },
                  {
                    value: 'release_date.desc',
                    message: messages.sortReleaseDateDesc,
                  },
                  {
                    value: 'release_date.asc',
                    message: messages.sortReleaseDateAsc,
                  },
                  {
                    value: 'vote_average.desc',
                    message: messages.sortTmdbRatingDesc,
                  },
                  {
                    value: 'vote_average.asc',
                    message: messages.sortTmdbRatingAsc,
                  },
                  {
                    value: 'original_title.asc',
                    message: messages.sortTitleAsc,
                  },
                  {
                    value: 'original_title.desc',
                    message: messages.sortTitleDesc,
                  },
                ].map((option) => ({
                  label: intl.formatMessage(option.message),
                  value: option.value,
                }))}
                value={preparedFilters.sortBy || 'popularity.desc'}
                onChange={(item) => updateQueryParams('sortBy', item.value)}
                style={{
                  borderRadius: 0,
                  borderTopRightRadius: 6,
                  borderBottomRightRadius: 6,
                }}
              />
            </View>
          </View>
        }
      />
      <ListView
        header={
          <View className="flex flex-row items-center justify-between">
            <Header>{title}</Header>
            <Button
              onClick={() => setShowFilters(true)}
              buttonType="ghost"
              className="mx-2 mb-4 mt-8 flex flex-row items-center justify-center"
            >
              <Funnel color="white" width={24} height={24} />
              {activeFilters > 0 && (
                <View className="absolute -right-2 -top-2 h-5 min-w-5 items-center justify-center rounded-full bg-indigo-500 px-1">
                  <ThemedText className="text-xs font-bold">
                    {activeFilters}
                  </ThemedText>
                </View>
              )}
            </Button>
          </View>
        }
        items={titles}
        focusFirstItem
        isEmpty={isEmpty}
        isLoading={
          isLoadingInitialData || (isLoadingMore && (titles?.length ?? 0) > 0)
        }
        isReachingEnd={isReachingEnd}
        onScrollBottom={fetchMore}
      />
    </View>
  );
};

export default DiscoverMovies;
