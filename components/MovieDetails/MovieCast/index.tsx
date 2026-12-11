import Header from '@app/components/Common/Header';
import ListView from '@app/components/Common/ListView';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import TextLink from '@app/components/Common/TextLink';
import ErrorPage from '@app/components/ErrorPage';
import PersonCard from '@app/components/PersonCard';
import useServerUrl from '@app/hooks/useServerUrl';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import type { MovieDetails } from '@server/models/Movie';
import { useLocalSearchParams } from 'expo-router';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import useSWR from 'swr';

const messages = getSeerrMessages('components.MovieDetails.MovieCast');

const MovieCast = () => {
  const serverUrl = useServerUrl();
  const searchParams = useLocalSearchParams();
  const intl = useIntl();
  const { data, error } = useSWR<MovieDetails>(
    `${serverUrl}/api/v1/movie/${searchParams.movieId}`
  );

  if (!data && !error) {
    return (
      <View className="flex h-full items-center justify-center">
        <LoadingSpinner />
      </View>
    );
  }

  if (!data) {
    return <ErrorPage statusCode={404} />;
  }

  return (
    <ListView
      header={
        <Header
          subtext={
            <TextLink
              href={`/movie/${data.id}`}
              className="text-lg text-gray-400 hover:underline"
            >
              {data.title}
            </TextLink>
          }
        >
          {intl.formatMessage(messages.fullcast)}
        </Header>
      }
      isReachingEnd
      focusFirstItem
    >
      {data?.credits.cast.map((person, index) => {
        return (
          <PersonCard
            key={`cast-${person.id}-${index}`}
            name={person.name}
            personId={person.id}
            subName={person.character}
            profilePath={person.profilePath}
            canExpand
          />
        );
      })}
    </ListView>
  );
};

export default MovieCast;
