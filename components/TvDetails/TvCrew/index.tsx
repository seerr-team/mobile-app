import Header from '@app/components/Common/Header';
import ListView from '@app/components/Common/ListView';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import TextLink from '@app/components/Common/TextLink';
import ErrorPage from '@app/components/ErrorPage';
import PersonCard from '@app/components/PersonCard';
import useServerUrl from '@app/hooks/useServerUrl';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import type { TvDetails } from '@server/models/Tv';
import { useLocalSearchParams } from 'expo-router';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import useSWR from 'swr';

const messages = getSeerrMessages('components.TvDetails.TvCrew');

const TvCrew = () => {
  const serverUrl = useServerUrl();
  const searchParams = useLocalSearchParams();
  const intl = useIntl();
  const { data, error } = useSWR<TvDetails>(
    `${serverUrl}/api/v1/tv/${searchParams.tvId}`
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
              href={`/tv/${data.id}`}
              className="text-lg text-gray-400 hover:underline"
            >
              {data.name}
            </TextLink>
          }
        >
          {intl.formatMessage(messages.fullseriescrew)}
        </Header>
      }
      isReachingEnd
      focusFirstItem
    >
      {data?.credits.crew.map((person, index) => {
        return (
          <PersonCard
            key={`crew-${person.id}-${index}`}
            name={person.name}
            personId={person.id}
            subName={person.job}
            profilePath={person.profilePath}
            canExpand
          />
        );
      })}
    </ListView>
  );
};

export default TvCrew;
