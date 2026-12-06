import Header from '@app/components/Common/Header';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import { genreColorMap } from '@app/components/Discover/constants';
import ErrorPage from '@app/components/ErrorPage';
import GenreCard from '@app/components/GenreCard';
import {
  useTopBarFadingEdge,
  useTopBarHeight,
} from '@app/context/TopBarContext';
import useServerUrl from '@app/hooks/useServerUrl';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import type { GenreSliderItem } from '@server/interfaces/api/discoverInterfaces';
import { useIntl } from 'react-intl';
import { ScrollView, View } from 'react-native';
import useSWR from 'swr';

const messages = getSeerrMessages('components.Discover.MovieGenreList');

const MovieGenreList = () => {
  const intl = useIntl();
  const serverUrl = useServerUrl();
  const topBarHeight = useTopBarHeight();
  const topBarFadingEdge = useTopBarFadingEdge();
  const { data, error } = useSWR<GenreSliderItem[]>(
    serverUrl + `/api/v1/discover/genreslider/movie`
  );

  if (!data && !error) {
    return (
      <View className="flex flex-1 items-center justify-center">
        <LoadingSpinner />
      </View>
    );
  }

  if (!data) {
    return <ErrorPage statusCode={404} />;
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="px-2 pb-4"
      contentContainerStyle={{ paddingTop: topBarHeight }}
      fadingEdgeLength={topBarFadingEdge}
    >
      <Header>{intl.formatMessage(messages.moviegenres)}</Header>
      <View className="flex-row flex-wrap">
        {data.map((genre, index) => (
          <View
            key={`genre-${genre.id}-${index}`}
            className="w-full p-2 sm:w-1/2 xl:w-1/4"
          >
            <GenreCard
              name={genre.name}
              image={`https://image.tmdb.org/t/p/w1280_filter(duotone,${
                genreColorMap[genre.id] ?? genreColorMap[0]
              })${genre.backdrops[4]}`}
              url={`/discover/movies/genre/${genre.id}`}
              canExpand
            />
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

export default MovieGenreList;
