import Button from '@app/components/Common/Button';
import Header from '@app/components/Common/Header';
import ListView from '@app/components/Common/ListView';
import ThemedText from '@app/components/Common/ThemedText';
import type { FilterOptions } from '@app/components/Discover/constants';
import {
  countActiveFilters,
  prepareFilterValues,
} from '@app/components/Discover/constants';
import FilterSlideover from '@app/components/Discover/FilterSlideover';
import ErrorPage from '@app/components/ErrorPage';
import useDiscover from '@app/hooks/useDiscover';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { Funnel } from '@nandorojo/heroicons/24/solid';
import type { MovieResult } from '@server/models/Search';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';

const messages = getSeerrMessages('components.Discover.DiscoverMovies');

const DiscoverMovies = () => {
  const intl = useIntl();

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
