import ThemedText from '@app/components/Common/ThemedText';
import { genreColorMap } from '@app/components/Discover/constants';
import GenreCard from '@app/components/GenreCard';
import Slider from '@app/components/Slider';
import useServerUrl from '@app/hooks/useServerUrl';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { VisibilitySensor } from '@futurejj/react-native-visibility-sensor';
import { ArrowRightCircle } from '@nandorojo/heroicons/24/outline';
import type { GenreSliderItem } from '@server/interfaces/api/discoverInterfaces';
import { Link } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, View } from 'react-native';
import useSWR from 'swr';

const messages = getSeerrMessages('components.Discover.MovieGenreSlider');

const MovieGenreSlider = () => {
  const intl = useIntl();
  const serverUrl = useServerUrl();
  const [isVisible, setIsVisible] = useState(false);
  const [hasBeenVisible, setHasBeenVisible] = useState(false);

  const { data, error } = useSWR<GenreSliderItem[]>(
    isVisible || hasBeenVisible
      ? serverUrl + `/api/v1/discover/genreslider/movie`
      : null,
    {
      refreshInterval: 0,
      revalidateOnFocus: false,
    }
  );

  useEffect(() => {
    if (data && !hasBeenVisible) {
      setHasBeenVisible(true);
    }
  }, [data, hasBeenVisible]);

  return (
    <VisibilitySensor onChange={setIsVisible}>
      <View className="slider-header px-4">
        <Link href="/discover/movies/genres" asChild>
          <Pressable className="group">
            <View className="flex min-w-0 flex-row items-center gap-2">
              <ThemedText className="truncate text-2xl font-bold text-white group-focus:text-gray-400">
                {intl.formatMessage(messages.moviegenres)}
              </ThemedText>
              <ArrowRightCircle className="text-white group-focus:text-gray-400" />
            </View>
          </Pressable>
        </Link>
      </View>
      <Slider
        sliderKey="movie-genres"
        isLoading={!data && !error}
        isEmpty={false}
        items={(data ?? []).map((genre, index) => (
          <GenreCard
            key={`genre-${genre.id}-${index}`}
            name={genre.name}
            image={`https://image.tmdb.org/t/p/w1280_filter(duotone,${
              genreColorMap[genre.id] ?? genreColorMap[0]
            })${genre.backdrops[4]}`}
            url={`/discover/movies?genre=${genre.id}`}
          />
        ))}
        placeholder={<GenreCard.Placeholder />}
        emptyMessage=""
      />
    </VisibilitySensor>
  );
};

export default React.memo(MovieGenreSlider);
