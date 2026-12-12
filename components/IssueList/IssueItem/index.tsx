import Badge from '@app/components/Common/Badge';
import Button from '@app/components/Common/Button';
import CachedImage from '@app/components/Common/CachedImage';
import FormattedRelativeTime from '@app/components/Common/FormattedRelativeTime';
import ThemedText from '@app/components/Common/ThemedText';
import Tooltip from '@app/components/Common/Tooltip';
import { issueOptions } from '@app/components/IssueModal/constants';
import useServerUrl from '@app/hooks/useServerUrl';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { Eye } from '@nandorojo/heroicons/24/solid';
import { IssueStatus } from '@server/constants/issue';
import { MediaType } from '@server/constants/media';
import type Issue from '@server/entity/Issue';
import type { MovieDetails } from '@server/models/Movie';
import type { TvDetails } from '@server/models/Tv';
import { Link, router } from 'expo-router';
import { useState } from 'react';
// import { useInView } from 'react-intersection-observer';
import { useIntl } from 'react-intl';
import { Pressable, View } from 'react-native';
import useSWR from 'swr';

const messages = getSeerrMessages('components.IssueList.IssueItem');

const isMovie = (movie: MovieDetails | TvDetails): movie is MovieDetails => {
  return (movie as MovieDetails).title !== undefined;
};

const UserLink = ({ user }: { user: Issue['createdBy'] }) => (
  // <Link href={`/users/${user.id}`} className="group flex items-center truncate">
  <>
    <View className="h-2.5 justify-center pl-1.5 pr-1">
      <CachedImage
        type="avatar"
        src={user.avatar}
        alt=""
        style={{ width: 20, height: 20, borderRadius: 10 }}
      />
    </View>
    <ThemedText className="font-semibold text-gray-300">
      {user.displayName}
    </ThemedText>
  </>
  // </Link>
);

interface IssueItemProps {
  issue: Issue;
  hasTVPreferredFocus?: boolean;
  onFocus?: () => void;
}

const IssueItem = ({ issue, hasTVPreferredFocus, onFocus }: IssueItemProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const { hasPermission } = useUser();
  const [isFocused, setFocused] = useState(false);
  // const { ref, inView } = useInView({
  //   triggerOnce: true,
  // });
  const url =
    issue.media.mediaType === 'movie'
      ? `/api/v1/movie/${issue.media.tmdbId}`
      : `/api/v1/tv/${issue.media.tmdbId}`;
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

  if (!title) {
    return (
      <View>
        <ThemedText>uh oh</ThemedText>
      </View>
    );
  }

  const issueOption = issueOptions.find(
    (opt) => opt.issueType === issue?.issueType
  );

  const problemSeasonEpisodeLine: React.ReactNode[] = [];

  if (!isMovie(title) && issue) {
    problemSeasonEpisodeLine.push(
      <>
        <ThemedText className={'mr-2 text-sm font-bold text-gray-400'}>
          {intl.formatMessage(messages.seasons, {
            seasonCount: issue.problemSeason ? 1 : 0,
          })}
        </ThemedText>
        <View className="mr-4">
          <Badge className="uppercase">
            {issue.problemSeason > 0
              ? issue.problemSeason
              : intl.formatMessage(globalMessages.all)}
          </Badge>
        </View>
      </>
    );

    if (issue.problemSeason > 0) {
      problemSeasonEpisodeLine.push(
        <>
          <ThemedText className={'mr-2 text-sm font-bold text-gray-400'}>
            {intl.formatMessage(messages.episodes, {
              episodeCount: issue.problemEpisode ? 1 : 0,
            })}
          </ThemedText>
          <View>
            <Badge className="uppercase">
              {issue.problemEpisode > 0
                ? issue.problemEpisode
                : intl.formatMessage(globalMessages.all)}
            </Badge>
          </View>
        </>
      );
    }
  }

  const description = issue.comments?.[0]?.message || '';
  const maxDescriptionLength = 120;
  const shouldTruncate = description.length > maxDescriptionLength;
  const truncatedDescription = shouldTruncate
    ? description.substring(0, maxDescriptionLength) + '...'
    : description;

  return (
    <View
      className={`relative flex w-full flex-col justify-between overflow-hidden rounded-xl border bg-gray-800 py-4 shadow-md transition duration-300 xl:flex-row ${
        isFocused ? 'border-indigo-500' : 'border-gray-700'
      }`}
    >
      {title.backdropPath && (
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
              issue.media.mediaType === MediaType.MOVIE
                ? `/movie/${issue.media.tmdbId}`
                : `/tv/${issue.media.tmdbId}`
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
                  title.posterPath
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
            <ThemedText className="pt-0.5 text-xs text-white sm:pt-1">
              {(isMovie(title) ? title.releaseDate : title.firstAirDate)?.slice(
                0,
                4
              )}
            </ThemedText>
            <Link
              href={
                issue.media.mediaType === MediaType.MOVIE
                  ? `/movie/${issue.media.tmdbId}`
                  : `/tv/${issue.media.tmdbId}`
              }
              className="mr-2 text-lg font-bold text-white xl:text-xl"
              numberOfLines={1}
            >
              {isMovie(title) ? title.title : title.name}
            </Link>
            {description && (
              <View className="mt-1 max-w-full">
                <View className="overflow-hidden">
                  {shouldTruncate ? (
                    <Tooltip
                      content={
                        <View className="max-w-sm p-3">
                          <ThemedText className="mb-1 text-sm font-medium text-gray-200">
                            Issue Description
                          </ThemedText>
                          <ThemedText className="text-sm leading-relaxed text-gray-300">
                            {description}
                          </ThemedText>
                        </View>
                      }
                      tooltipConfig={{
                        placement: 'top',
                        offset: [0, 8],
                      }}
                    >
                      <ThemedText
                        className="text-sm text-gray-300"
                        numberOfLines={1}
                      >
                        {truncatedDescription}
                      </ThemedText>
                    </Tooltip>
                  ) : (
                    <ThemedText className="text-sm text-gray-300">
                      {description}
                    </ThemedText>
                  )}
                </View>
              </View>
            )}
            {problemSeasonEpisodeLine.length > 0 && (
              <View
                className={`mt-1 ${'flex flex-row items-center py-0.5 sm:py-1'}`}
              >
                {problemSeasonEpisodeLine.map((t, k) => (
                  <View key={k} className="flex flex-row items-center">
                    {t}
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
        <View className="z-10 ml-4 mt-4 flex w-full flex-col justify-center overflow-hidden pr-4 sm:ml-2 sm:mt-0 sm:flex-shrink xl:flex-1 xl:pr-0">
          <View className={'flex flex-row items-center py-0.5 sm:py-1'}>
            <ThemedText className={'mr-2 text-sm font-bold text-gray-400'}>
              {intl.formatMessage(messages.issuestatus)}
            </ThemedText>
            {issue.status === IssueStatus.OPEN ? (
              <Badge badgeType="warning" href={`/issues/${issue.id}`}>
                {intl.formatMessage(globalMessages.open)}
              </Badge>
            ) : (
              <Badge badgeType="success" href={`/issues/${issue.id}`}>
                {intl.formatMessage(globalMessages.resolved)}
              </Badge>
            )}
          </View>
          <View className={'flex flex-row items-center py-0.5 sm:py-1'}>
            <ThemedText className={'mr-2 text-sm font-bold text-gray-400'}>
              {intl.formatMessage(messages.issuetype)}
            </ThemedText>
            <ThemedText
              className={`flex-shrink ${'text-sm text-gray-300'}`}
              numberOfLines={1}
            >
              {intl.formatMessage(
                issueOption?.name ?? messages.unknownissuetype
              )}
            </ThemedText>
          </View>
          <View className={'flex flex-row items-center py-0.5 sm:py-1'}>
            {hasPermission([Permission.MANAGE_ISSUES, Permission.VIEW_ISSUES], {
              type: 'or',
            }) ? (
              <>
                <ThemedText className={'mr-2 text-sm font-bold text-gray-400'}>
                  {intl.formatMessage(messages.opened)}
                </ThemedText>
                <ThemedText
                  className={`flex-shrink ${'text-sm text-gray-300'}`}
                  numberOfLines={1}
                >
                  {intl.formatMessage(messages.openeduserdate, {
                    date: (
                      <FormattedRelativeTime
                        key="date"
                        value={new Date(issue.createdAt)}
                        updateIntervalInSeconds={1}
                        numeric="auto"
                      />
                    ),
                    user: <UserLink key="user" user={issue.createdBy} />,
                  })}
                </ThemedText>
              </>
            ) : (
              <>
                <ThemedText className={'mr-2 text-sm font-bold text-gray-400'}>
                  {intl.formatMessage(messages.opened)}
                </ThemedText>
                <ThemedText
                  className={'text-sm text-gray-300'}
                  numberOfLines={1}
                >
                  <FormattedRelativeTime
                    value={new Date(issue.createdAt)}
                    updateIntervalInSeconds={1}
                    numeric="auto"
                  />
                </ThemedText>
              </>
            )}
          </View>
        </View>
      </View>
      <View className="z-10 mt-4 flex w-full flex-col justify-center pl-4 pr-4 xl:mt-0 xl:w-96 xl:items-end xl:pl-0">
        <View className="w-full">
          {/* <Link href={`/issues/${issue.id}`} passHref legacyBehavior> */}
          <Button
            className="flex w-full flex-row items-center justify-center gap-2"
            buttonType="primary"
            onClick={() => router.push(`/issues/${issue.id}`)}
          >
            <Eye color="#ffffff" width={20} height={20} />
            <ThemedText>{intl.formatMessage(messages.viewissue)}</ThemedText>
          </Button>
          {/* </Link> */}
        </View>
      </View>
    </View>
  );
};

export default IssueItem;
