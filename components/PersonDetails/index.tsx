// import Ellipsis from '@app/assets/ellipsis.svg';
import CachedImage from '@app/components/Common/CachedImage';
import ImageFader from '@app/components/Common/ImageFader';
import ListView from '@app/components/Common/ListView';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import SimpleSelect from '@app/components/Common/SimpleSelect';
import ThemedText from '@app/components/Common/ThemedText';
import ErrorPage from '@app/components/ErrorPage';
import ExternalLinkBlock from '@app/components/ExternalLinkBlock';
import TitleCard from '@app/components/TitleCard';
import {
  useTopBarFadingEdge,
  useTopBarHeight,
} from '@app/context/TopBarContext';
import useServerUrl from '@app/hooks/useServerUrl';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { CircleStack } from '@nandorojo/heroicons/24/solid';
import type { PersonCombinedCreditsResponse } from '@server/interfaces/api/personInterfaces';
import type { PersonDetails as PersonDetailsType } from '@server/models/Person';
import { useLocalSearchParams } from 'expo-router';
import { groupBy } from 'lodash';
import { useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
// import TruncateMarkup from 'react-truncate-markup';
import { Pressable, ScrollView, View } from 'react-native';
import useSWR from 'swr';

const messages = getSeerrMessages('components.PersonDetails');

type MediaType = 'all' | 'movie' | 'tv';

const PersonDetails = () => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const searchParams = useLocalSearchParams();
  const topBarHeight = useTopBarHeight();
  const topBarFadingEdge = useTopBarFadingEdge();
  const [currentMediaType, setCurrentMediaType] = useState<string>('all');
  const { data, error } = useSWR<PersonDetailsType>(
    `${serverUrl}/api/v1/person/${searchParams.personId}`
  );
  const [showBio, setShowBio] = useState(false);

  const { data: combinedCredits, error: errorCombinedCredits } =
    useSWR<PersonCombinedCreditsResponse>(
      `${serverUrl}/api/v1/person/${searchParams.personId}/combined_credits`
    );

  const sortedCast = useMemo(() => {
    const filtered = (combinedCredits?.cast ?? []).filter(
      (media) =>
        currentMediaType === 'all' || media.mediaType === currentMediaType
    );
    const grouped = groupBy(filtered, 'id');

    const reduced = Object.values(grouped).map((objs) => ({
      ...objs[0],
      character: objs.map((pos) => pos.character).join(', '),
    }));

    return reduced.sort((a, b) => {
      const aVotes = a.voteCount ?? 0;
      const bVotes = b.voteCount ?? 0;
      if (aVotes > bVotes) {
        return -1;
      }
      return 1;
    });
  }, [combinedCredits, currentMediaType]);

  const sortedCrew = useMemo(() => {
    const filtered = (combinedCredits?.crew ?? []).filter(
      (media) =>
        currentMediaType === 'all' || media.mediaType === currentMediaType
    );
    const grouped = groupBy(filtered, 'id');

    const reduced = Object.values(grouped).map((objs) => ({
      ...objs[0],
      job: objs.map((pos) => pos.job).join(', '),
    }));

    return reduced.sort((a, b) => {
      const aVotes = a.voteCount ?? 0;
      const bVotes = b.voteCount ?? 0;
      if (aVotes > bVotes) {
        return -1;
      }
      return 1;
    });
  }, [combinedCredits, currentMediaType]);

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

  const personAttributes: string[] = [];

  if (data.birthday) {
    if (data.deathday) {
      personAttributes.push(
        intl.formatMessage(messages.lifespan, {
          birthdate: intl.formatDate(data.birthday, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'UTC',
          }),
          deathdate: intl.formatDate(data.deathday, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'UTC',
          }),
        })
      );
    } else {
      personAttributes.push(
        intl.formatMessage(messages.birthdate, {
          birthdate: intl.formatDate(data.birthday, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'UTC',
          }),
        })
      );
    }
  }

  if (data.placeOfBirth) {
    personAttributes.push(data.placeOfBirth);
  }

  const isLoading = !combinedCredits && !errorCombinedCredits;

  const mediaTypePicker = (
    <View className="mb-2 flex flex-grow flex-row sm:mb-0 sm:mr-2 lg:flex-grow-0">
      <View className="items-center justify-center rounded-l-md border border-r-0 border-gray-500 bg-gray-800 px-3">
        <CircleStack color="#f3f4f6" width={24} height={24} />
      </View>
      <View className="flex-1">
        <SimpleSelect
          data={[
            { label: intl.formatMessage(globalMessages.all), value: 'all' },
            {
              label: intl.formatMessage(globalMessages.movies),
              value: 'movie',
            },
            {
              label: intl.formatMessage(globalMessages.tvshows),
              value: 'tv',
            },
          ]}
          onChange={(item) => {
            setCurrentMediaType(item.value as MediaType);
          }}
          value={currentMediaType}
          style={{
            borderRadius: 0,
            borderTopRightRadius: 6,
            borderBottomRightRadius: 6,
          }}
        />
      </View>
    </View>
  );

  const cast = (sortedCast ?? []).length > 0 && (
    <>
      <View className="slider-header px-4">
        <View className="slider-title flex-row">
          <ThemedText className="truncate text-2xl font-bold">
            {intl.formatMessage(messages.appearsin)}
          </ThemedText>
        </View>
      </View>
      <ListView isReachingEnd scrollEnabled={false}>
        {sortedCast?.map((media, index) => {
          return (
            <View key={`list-cast-item-${media.id}-${index}`}>
              <TitleCard
                key={media.id}
                id={media.id}
                title={media.mediaType === 'movie' ? media.title : media.name}
                userScore={media.voteAverage}
                year={
                  media.mediaType === 'movie'
                    ? media.releaseDate
                    : media.firstAirDate
                }
                image={media.posterPath}
                summary={media.overview}
                mediaType={media.mediaType as 'movie' | 'tv'}
                status={media.mediaInfo?.status}
                canExpand
              />
              {media.character && (
                <ThemedText
                  className="mt-2 w-full truncate text-center text-sm text-gray-300 sm:text-xs"
                  ellipsizeMode="tail"
                  numberOfLines={1}
                >
                  {intl.formatMessage(messages.ascharacter, {
                    character: media.character,
                  })}
                </ThemedText>
              )}
            </View>
          );
        })}
      </ListView>
    </>
  );

  const crew = (sortedCrew ?? []).length > 0 && (
    <>
      <View className="slider-header px-4">
        <View className="slider-title flex-row">
          <ThemedText className="truncate text-2xl font-bold">
            {intl.formatMessage(messages.crewmember)}
          </ThemedText>
        </View>
      </View>
      <ListView isReachingEnd scrollEnabled={false}>
        {sortedCrew?.map((media, index) => {
          return (
            <View key={`list-crew-item-${media.id}-${index}`}>
              <TitleCard
                key={media.id}
                id={media.id}
                title={media.mediaType === 'movie' ? media.title : media.name}
                userScore={media.voteAverage}
                year={
                  media.mediaType === 'movie'
                    ? media.releaseDate
                    : media.firstAirDate
                }
                image={media.posterPath}
                summary={media.overview}
                mediaType={media.mediaType as 'movie' | 'tv'}
                status={media.mediaInfo?.status}
                canExpand
              />
              {media.job && (
                <ThemedText
                  className="mt-2 w-full truncate text-center text-sm text-gray-300 sm:text-xs"
                  ellipsizeMode="tail"
                  numberOfLines={1}
                >
                  {media.job}
                </ThemedText>
              )}
            </View>
          );
        })}
      </ListView>
    </>
  );

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="pb-4"
      contentContainerStyle={{ paddingTop: topBarHeight }}
      fadingEdgeLength={topBarFadingEdge}
    >
      {(sortedCrew || sortedCast) && (
        <View className="absolute left-0 right-0 top-0 z-0 h-96">
          <ImageFader
            isDarker
            backgroundImages={[...(sortedCast ?? []), ...(sortedCrew ?? [])]
              .filter((media) => media.backdropPath)
              .map(
                (media) =>
                  `https://image.tmdb.org/t/p/w1920_and_h800_multi_faces/${media.backdropPath}`
              )
              .slice(0, 6)}
          />
        </View>
      )}
      <View
        className={`relative z-10 mb-8 mt-4 flex flex-col items-center px-4 lg:flex-row ${
          data.biography ? 'lg:items-start' : ''
        }`}
      >
        {data.profilePath && (
          <View className="relative mb-6 mr-0 h-36 w-36 flex-shrink-0 overflow-hidden rounded-full ring-1 ring-gray-700 lg:mb-0 lg:mr-6 lg:h-44 lg:w-44">
            <CachedImage
              type="tmdb"
              src={`https://image.tmdb.org/t/p/w600_and_h900_bestv2${data.profilePath}`}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </View>
        )}
        <View className="w-full lg:flex-1">
          <View className="flex w-full flex-row items-center justify-center lg:justify-between">
            <ThemedText className="flex-shrink text-center text-3xl text-white lg:text-left lg:text-4xl">
              {data.name}
            </ThemedText>
            <View className="hidden w-48 flex-shrink-0 lg:flex">
              {mediaTypePicker}
            </View>
          </View>
          <View className="flex w-full flex-row items-center justify-center lg:justify-between">
            <View className="mb-3 mt-3">
              <ExternalLinkBlock
                mediaType="person"
                tmdbId={data.id}
                imdbId={data.imdbId}
                className="lg:justify-start"
              />
            </View>
          </View>
          <View className="mb-2 mt-1 space-y-1 text-xs text-white sm:text-sm lg:text-base">
            <ThemedText className="text-center text-white lg:text-left">
              {personAttributes.join(' | ')}
            </ThemedText>
            {(data.alsoKnownAs ?? []).length > 0 && (
              <ThemedText className="text-center text-white lg:text-left">
                {intl.formatMessage(messages.alsoknownas, {
                  names: (data.alsoKnownAs ?? []).reduce((prev, curr) =>
                    intl.formatMessage(globalMessages.delimitedlist, {
                      a: prev,
                      b: curr,
                    })
                  ),
                })}
              </ThemedText>
            )}
          </View>
          <View className="lg:hidden">{mediaTypePicker}</View>
          {data.biography && (
            <View className="relative text-left">
              <Pressable
                className="group outline-none ring-0"
                onPress={() => setShowBio((show) => !show)}
                role="button"
                tabIndex={-1}
              >
                {/* <TruncateMarkup
                  lines={showBio ? 200 : 6}
                  ellipsis={
                    <Ellipsis className="relative -top-0.5 ml-2 inline-block opacity-70 transition duration-300 group-hover:opacity-100" />
                  }
                > */}
                <ThemedText
                  className="pt-2 text-gray-300"
                  numberOfLines={showBio ? 200 : 6}
                >
                  {data.biography}
                </ThemedText>
                {/* </TruncateMarkup> */}
              </Pressable>
            </View>
          )}
        </View>
      </View>
      {data.knownForDepartment === 'Acting' ? (
        <>
          {cast}
          {crew}
        </>
      ) : (
        <>
          {crew}
          {cast}
        </>
      )}
      {isLoading && <LoadingSpinner />}
    </ScrollView>
  );
};

export default PersonDetails;
