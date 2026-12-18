import Badge from '@app/components/Common/Badge';
import Button from '@app/components/Common/Button';
import CachedImage from '@app/components/Common/CachedImage';
import FormattedRelativeTime from '@app/components/Common/FormattedRelativeTime';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import Modal from '@app/components/Common/Modal';
import TextInput from '@app/components/Common/TextInput';
import TextLink from '@app/components/Common/TextLink';
import ThemedText from '@app/components/Common/ThemedText';
import ErrorPage from '@app/components/ErrorPage';
import IssueComment from '@app/components/IssueDetails/IssueComment';
import IssueDescription from '@app/components/IssueDetails/IssueDescription';
import { issueOptions } from '@app/components/IssueModal/constants';
import {
  BOTTOM_NAVIGATION_HEIGHT,
  getBottomNavigationInset,
} from '@app/components/Layout/BottomNavigation';
import {
  useTopBarHeight,
  useTopBarScrollProps,
} from '@app/context/TopBarContext';
import useDeepLinks from '@app/hooks/useDeepLinks';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import useToasts from '@app/hooks/useToasts';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { HAS_NATIVE_TABS } from '@app/utils/hasNativeTabs';
import {
  ChatBubbleOvalLeftEllipsis,
  CheckCircle,
  Play,
  Server,
} from '@nandorojo/heroicons/24/outline';
import { ArrowPath } from '@nandorojo/heroicons/24/solid';
import { IssueStatus } from '@server/constants/issue';
import { MediaType } from '@server/constants/media';
import { MediaServerType } from '@server/constants/server';
import type Issue from '@server/entity/Issue';
import type { MovieDetails } from '@server/models/Movie';
import type { TvDetails } from '@server/models/Tv';
import axios from 'axios';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { Formik } from 'formik';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Linking, Pressable, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useSWR, { mutate } from 'swr';
import * as Yup from 'yup';

const messages = getSeerrMessages('components.IssueDetails');

const isMovie = (movie: MovieDetails | TvDetails): movie is MovieDetails => {
  return (movie as MovieDetails).title !== undefined;
};

const IssueDetails = () => {
  const serverUrl = useServerUrl();
  const { addToast } = useToasts();
  const searchParams = useLocalSearchParams();
  const intl = useIntl();
  const topBarHeight = useTopBarHeight();
  const topBarScrollProps = useTopBarScrollProps();
  const insets = useSafeAreaInsets();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const { user: currentUser, hasPermission } = useUser();
  const { data: issueData, mutate: revalidateIssue } = useSWR<Issue>(
    `${serverUrl}/api/v1/issue/${searchParams.issueId}`
  );
  const { data, error } = useSWR<MovieDetails | TvDetails>(
    issueData?.media.tmdbId
      ? `${serverUrl}/api/v1/${issueData.media.mediaType}/${issueData.media.tmdbId}`
      : null
  );

  const { mediaUrl, mediaUrl4k } = useDeepLinks({
    mediaUrl: data?.mediaInfo?.mediaUrl,
    mediaUrl4k: data?.mediaInfo?.mediaUrl4k,
    iOSPlexUrl: data?.mediaInfo?.iOSPlexUrl,
    iOSPlexUrl4k: data?.mediaInfo?.iOSPlexUrl4k,
  });

  const CommentSchema = Yup.object().shape({
    message: Yup.string().required(),
  });

  const issueOption = issueOptions.find(
    (opt) => opt.issueType === issueData?.issueType
  );
  const settings = useSettings();

  if (!data && !error) {
    return (
      <View className="flex h-full items-center justify-center">
        <LoadingSpinner />
      </View>
    );
  }

  if (!data || !issueData) {
    return <ErrorPage statusCode={404} />;
  }

  const belongsToUser = issueData.createdBy.id === currentUser?.id;

  const [firstComment, ...otherComments] = issueData.comments;

  const editFirstComment = async (newMessage: string) => {
    try {
      await axios.put(`${serverUrl}/api/v1/issueComment/${firstComment.id}`, {
        message: newMessage,
      });

      addToast(intl.formatMessage(messages.toasteditdescriptionsuccess), {
        appearance: 'success',
        autoDismiss: true,
      });
      revalidateIssue();
    } catch {
      addToast(intl.formatMessage(messages.toasteditdescriptionfailed), {
        appearance: 'error',
        autoDismiss: true,
      });
    }
  };

  const updateIssueStatus = async (newStatus: 'open' | 'resolved') => {
    try {
      await axios.post(
        `${serverUrl}/api/v1/issue/${issueData.id}/${newStatus}`
      );

      addToast(intl.formatMessage(messages.toaststatusupdated), {
        appearance: 'success',
        autoDismiss: true,
      });
      revalidateIssue();
      mutate(`${serverUrl}/api/v1/issue/count`);
    } catch {
      addToast(intl.formatMessage(messages.toaststatusupdatefailed), {
        appearance: 'error',
        autoDismiss: true,
      });
    }
  };

  const deleteIssue = async () => {
    try {
      await axios.delete(`${serverUrl}/api/v1/issue/${issueData.id}`);
      mutate(`${serverUrl}/api/v1/issue/count`);

      addToast(intl.formatMessage(messages.toastissuedeleted), {
        appearance: 'success',
        autoDismiss: true,
      });
      // the native bar may have no issues tab
      router.dismissTo(HAS_NATIVE_TABS ? '/issues' : '/tab/issues');
    } catch {
      addToast(intl.formatMessage(messages.toastissuedeletefailed), {
        appearance: 'error',
        autoDismiss: true,
      });
    }
  };

  const title = isMovie(data) ? data.title : data.name;
  const releaseYear = isMovie(data) ? data.releaseDate : data.firstAirDate;

  return (
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="pb-4"
      contentContainerStyle={{ paddingTop: topBarHeight }}
      {...topBarScrollProps}
      extraKeyboardSpace={
        -(BOTTOM_NAVIGATION_HEIGHT + getBottomNavigationInset(insets.bottom))
      }
    >
      <Modal
        show={showDeleteModal}
        title={intl.formatMessage(messages.deleteissue)}
        onCancel={() => setShowDeleteModal(false)}
        onOk={() => deleteIssue()}
        okText={intl.formatMessage(messages.deleteissue)}
        okButtonType="danger"
      >
        <ThemedText className="text-sm leading-5 text-gray-300">
          {intl.formatMessage(messages.deleteissueconfirm)}
        </ThemedText>
      </Modal>
      {data.backdropPath && (
        <View
          className="absolute inset-x-0 top-0 -z-10 w-full"
          style={{ height: 493 }}
        >
          <CachedImage
            type="tmdb"
            alt=""
            src={`https://image.tmdb.org/t/p/w1920_and_h800_multi_faces/${data.backdropPath}`}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
          <View
            className="absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(17, 24, 39, 0.47) 0%, rgba(17, 24, 39, 1) 100%)',
            }}
          />
        </View>
      )}
      <View className="flex flex-col items-center px-4 pt-4 xl:flex-row xl:items-end">
        <View className="w-32 overflow-hidden rounded shadow md:w-44 md:rounded-lg md:shadow-2xl xl:mr-4 xl:w-52">
          <CachedImage
            type="tmdb"
            src={
              data.posterPath
                ? `https://image.tmdb.org/t/p/w600_and_h900_bestv2${data.posterPath}`
                : '/images/seerr_poster_not_found.png'
            }
            alt=""
            style={{ width: '100%', aspectRatio: 2 / 3 }}
            contentFit="cover"
          />
        </View>
        <View className="mt-4 flex flex-col xl:mr-4 xl:mt-0 xl:flex-1">
          <View className="mb-2 flex flex-row justify-center gap-2 xl:justify-start">
            {issueData.status === IssueStatus.OPEN && (
              <Badge badgeType="warning">
                {intl.formatMessage(globalMessages.open)}
              </Badge>
            )}
            {issueData.status === IssueStatus.RESOLVED && (
              <Badge badgeType="success">
                {intl.formatMessage(globalMessages.resolved)}
              </Badge>
            )}
          </View>
          <View className="flex flex-row flex-wrap items-baseline justify-center xl:justify-start">
            <TextLink
              href={`/${
                issueData.media.mediaType === MediaType.MOVIE ? 'movie' : 'tv'
              }/${data.id}`}
              className="text-center text-2xl font-bold text-gray-100 xl:text-left xl:text-4xl"
            >
              {title}
            </TextLink>
            {releaseYear && (
              <ThemedText className="media-year text-2xl font-bold">
                {' '}
                ({releaseYear.slice(0, 4)})
              </ThemedText>
            )}
          </View>
          <ThemedText className="mt-1 text-center text-xs text-gray-300 sm:text-sm xl:mt-0 xl:text-left xl:text-base">
            {intl.formatMessage(messages.openedby, {
              issueId: issueData.id,
              username: (
                <Link
                  key="username"
                  href={
                    belongsToUser
                      ? '/profile'
                      : `/users/${issueData.createdBy.id}`
                  }
                  asChild
                >
                  <Pressable className="h-2 justify-center pl-1 sm:h-2.5 xl:pl-1.5">
                    {({ focused }) => (
                      <View className="flex h-5 flex-row items-center xl:h-6">
                        <CachedImage
                          type="avatar"
                          src={issueData.createdBy.avatar}
                          alt=""
                          className="mr-0.5 h-5 w-5 rounded-full xl:mr-1 xl:h-6 xl:w-6"
                          contentFit="cover"
                        />
                        <ThemedText
                          className={`text-xs font-semibold text-gray-300 sm:text-sm xl:text-base ${
                            focused ? '!text-indigo-400' : '!text-gray-100'
                          }`}
                        >
                          {issueData.createdBy.displayName}
                        </ThemedText>
                      </View>
                    )}
                  </Pressable>
                </Link>
              ),
              relativeTime: (
                <FormattedRelativeTime
                  key="relativeTime"
                  value={new Date(issueData.createdAt)}
                  updateIntervalInSeconds={1}
                  numeric="auto"
                />
              ),
            })}
          </ThemedText>
        </View>
      </View>
      <View className="relative z-10 mt-6 flex flex-row px-4">
        <View className="flex-1 lg:pr-4">
          <IssueDescription
            description={firstComment.message}
            belongsToUser={belongsToUser}
            commentCount={otherComments.length}
            onEdit={(newMessage) => {
              editFirstComment(newMessage);
            }}
            onDelete={() => setShowDeleteModal(true)}
          />
          <View className="mt-8 lg:hidden">
            <View className="rounded-lg border border-gray-700 bg-gray-900 shadow">
              <View className="flex flex-row justify-between px-4 py-2">
                <ThemedText className="flex-shrink text-sm font-bold text-gray-300">
                  {intl.formatMessage(messages.issuetype)}
                </ThemedText>
                <ThemedText className="ml-2 flex-shrink text-right text-sm font-normal text-gray-400">
                  {intl.formatMessage(
                    issueOption?.name ?? messages.unknownissuetype
                  )}
                </ThemedText>
              </View>
              {issueData.media.mediaType === MediaType.TV && (
                <>
                  <View className="flex flex-row justify-between px-4 py-2">
                    <ThemedText className="flex-shrink text-sm font-bold text-gray-300">
                      {intl.formatMessage(messages.problemseason)}
                    </ThemedText>
                    <ThemedText className="ml-2 flex-shrink text-right text-sm font-normal text-gray-400">
                      {intl.formatMessage(
                        issueData.problemSeason > 0
                          ? messages.season
                          : messages.allseasons,
                        { seasonNumber: issueData.problemSeason }
                      )}
                    </ThemedText>
                  </View>
                  {issueData.problemSeason > 0 && (
                    <View className="flex flex-row justify-between px-4 py-2">
                      <ThemedText className="flex-shrink text-sm font-bold text-gray-300">
                        {intl.formatMessage(messages.problemepisode)}
                      </ThemedText>
                      <ThemedText className="ml-2 flex-shrink text-right text-sm font-normal text-gray-400">
                        {intl.formatMessage(
                          issueData.problemEpisode > 0
                            ? messages.episode
                            : messages.allepisodes,
                          { episodeNumber: issueData.problemEpisode }
                        )}
                      </ThemedText>
                    </View>
                  )}
                </>
              )}
              <View className="flex flex-row justify-between border-b border-gray-700 px-4 py-2">
                <ThemedText className="flex-shrink text-sm font-bold text-gray-300">
                  {intl.formatMessage(messages.lastupdated)}
                </ThemedText>
                <ThemedText className="ml-2 flex-shrink text-right text-sm font-normal text-gray-400">
                  <FormattedRelativeTime
                    value={new Date(issueData.updatedAt)}
                    updateIntervalInSeconds={1}
                    numeric="auto"
                  />
                </ThemedText>
              </View>
            </View>
            <View className="mb-6 mt-4 flex flex-col gap-2">
              {issueData?.media.mediaUrl && (
                <Button
                  onClick={() => mediaUrl && Linking.openURL(mediaUrl)}
                  className="flex w-full flex-row items-center justify-center gap-2"
                  buttonType="ghost"
                >
                  <Play color="#ffffff" width={20} height={20} />
                  <ThemedText>
                    {settings.currentSettings.mediaServerType ===
                    MediaServerType.EMBY
                      ? intl.formatMessage(messages.playonplex, {
                          mediaServerName: 'Emby',
                        })
                      : settings.currentSettings.mediaServerType ===
                          MediaServerType.PLEX
                        ? intl.formatMessage(messages.playonplex, {
                            mediaServerName: 'Plex',
                          })
                        : intl.formatMessage(messages.playonplex, {
                            mediaServerName: 'Jellyfin',
                          })}
                  </ThemedText>
                </Button>
              )}
              {issueData?.media.serviceUrl &&
                hasPermission(Permission.ADMIN) && (
                  <Button
                    onClick={() =>
                      issueData?.media.serviceUrl &&
                      Linking.openURL(issueData.media.serviceUrl)
                    }
                    className="flex w-full flex-row items-center justify-center gap-2"
                    buttonType="ghost"
                  >
                    <Server color="#ffffff" width={20} height={20} />
                    <ThemedText>
                      {intl.formatMessage(messages.openinarr, {
                        arr:
                          issueData.media.mediaType === MediaType.MOVIE
                            ? 'Radarr'
                            : 'Sonarr',
                      })}
                    </ThemedText>
                  </Button>
                )}
              {issueData?.media.mediaUrl4k && (
                <Button
                  onClick={() => mediaUrl4k && Linking.openURL(mediaUrl4k)}
                  className="flex w-full flex-row items-center justify-center gap-2"
                  buttonType="ghost"
                >
                  <Play color="#ffffff" width={20} height={20} />
                  <ThemedText>
                    {settings.currentSettings.mediaServerType ===
                    MediaServerType.EMBY
                      ? intl.formatMessage(messages.play4konplex, {
                          mediaServerName: 'Emby',
                        })
                      : settings.currentSettings.mediaServerType ===
                          MediaServerType.PLEX
                        ? intl.formatMessage(messages.play4konplex, {
                            mediaServerName: 'Plex',
                          })
                        : intl.formatMessage(messages.play4konplex, {
                            mediaServerName: 'Jellyfin',
                          })}
                  </ThemedText>
                </Button>
              )}
              {issueData?.media.serviceUrl4k &&
                hasPermission(Permission.ADMIN) && (
                  <Button
                    onClick={() =>
                      issueData?.media.serviceUrl4k &&
                      Linking.openURL(issueData.media.serviceUrl4k)
                    }
                    className="flex w-full flex-row items-center justify-center gap-2"
                    buttonType="ghost"
                  >
                    <Server color="#ffffff" width={20} height={20} />
                    <ThemedText>
                      {intl.formatMessage(messages.openin4karr, {
                        arr:
                          issueData.media.mediaType === MediaType.MOVIE
                            ? 'Radarr'
                            : 'Sonarr',
                      })}
                    </ThemedText>
                  </Button>
                )}
            </View>
          </View>
          <View className="mt-6">
            <ThemedText className="font-semibold text-gray-100 lg:text-xl">
              {intl.formatMessage(messages.comments)}
            </ThemedText>
            {otherComments.map((comment) => (
              <IssueComment
                comment={comment}
                key={`issue-comment-${comment.id}`}
                isReversed={issueData.createdBy.id === comment.user.id}
                isActiveUser={comment.user.id === currentUser?.id}
                onUpdate={() => revalidateIssue()}
              />
            ))}
            {otherComments.length === 0 && (
              <View className="mb-10 mt-4">
                <ThemedText className="text-gray-400">
                  {intl.formatMessage(messages.nocomments)}
                </ThemedText>
              </View>
            )}
            {(hasPermission(Permission.MANAGE_ISSUES) || belongsToUser) && (
              <Formik
                initialValues={{
                  message: '',
                }}
                validationSchema={CommentSchema}
                onSubmit={async (values, { resetForm }) => {
                  await axios.post(
                    `${serverUrl}/api/v1/issue/${issueData?.id}/comment`,
                    {
                      message: values.message,
                    }
                  );
                  revalidateIssue();
                  resetForm();
                }}
              >
                {({
                  isValid,
                  isSubmitting,
                  values,
                  handleSubmit,
                  setFieldValue,
                  handleBlur,
                }) => {
                  return (
                    <View className="my-6">
                      <TextInput
                        id="message"
                        multiline
                        textAlignVertical="top"
                        placeholder={intl.formatMessage(
                          messages.commentplaceholder
                        )}
                        className="h-20"
                        value={values.message}
                        onChangeText={(text) => setFieldValue('message', text)}
                        onBlur={handleBlur('message')}
                      />
                      <View className="mt-4 flex flex-row flex-wrap items-center justify-end gap-2">
                        {(hasPermission(Permission.MANAGE_ISSUES) ||
                          belongsToUser) && (
                          <>
                            {issueData.status === IssueStatus.OPEN ? (
                              <Button
                                className="flex flex-row items-center justify-center gap-2"
                                buttonType="danger"
                                onClick={async () => {
                                  await updateIssueStatus('resolved');

                                  if (values.message) {
                                    handleSubmit();
                                  }
                                }}
                              >
                                <CheckCircle
                                  color="#ffffff"
                                  width={20}
                                  height={20}
                                />
                                <ThemedText>
                                  {intl.formatMessage(
                                    values.message
                                      ? messages.closeissueandcomment
                                      : messages.closeissue
                                  )}
                                </ThemedText>
                              </Button>
                            ) : (
                              <Button
                                className="flex flex-row items-center justify-center gap-2"
                                buttonType="ghost"
                                onClick={async () => {
                                  await updateIssueStatus('open');

                                  if (values.message) {
                                    handleSubmit();
                                  }
                                }}
                              >
                                <ArrowPath
                                  color="#ffffff"
                                  width={20}
                                  height={20}
                                />
                                <ThemedText>
                                  {intl.formatMessage(
                                    values.message
                                      ? messages.reopenissueandcomment
                                      : messages.reopenissue
                                  )}
                                </ThemedText>
                              </Button>
                            )}
                          </>
                        )}
                        <Button
                          className="flex flex-row items-center justify-center gap-2"
                          buttonType="primary"
                          disabled={!isValid || isSubmitting || !values.message}
                          onClick={() => handleSubmit()}
                        >
                          <ChatBubbleOvalLeftEllipsis
                            color="#ffffff"
                            width={20}
                            height={20}
                          />
                          <ThemedText>
                            {intl.formatMessage(messages.leavecomment)}
                          </ThemedText>
                        </Button>
                      </View>
                    </View>
                  );
                }}
              </Formik>
            )}
          </View>
        </View>
        <View className="hidden lg:flex lg:w-80 lg:pl-4">
          <View className="rounded-lg border border-gray-700 bg-gray-900 shadow">
            <View className="flex flex-row justify-between px-4 py-2">
              <ThemedText className="flex-shrink text-sm font-bold text-gray-300">
                {intl.formatMessage(messages.issuetype)}
              </ThemedText>
              <ThemedText className="ml-2 flex-shrink text-right text-sm font-normal text-gray-400">
                {intl.formatMessage(
                  issueOption?.name ?? messages.unknownissuetype
                )}
              </ThemedText>
            </View>
            {issueData.media.mediaType === MediaType.TV && (
              <>
                <View className="flex flex-row justify-between px-4 py-2">
                  <ThemedText className="flex-shrink text-sm font-bold text-gray-300">
                    {intl.formatMessage(messages.problemseason)}
                  </ThemedText>
                  <ThemedText className="ml-2 flex-shrink text-right text-sm font-normal text-gray-400">
                    {intl.formatMessage(
                      issueData.problemSeason > 0
                        ? messages.season
                        : messages.allseasons,
                      { seasonNumber: issueData.problemSeason }
                    )}
                  </ThemedText>
                </View>
                {issueData.problemSeason > 0 && (
                  <View className="flex flex-row justify-between px-4 py-2">
                    <ThemedText className="flex-shrink text-sm font-bold text-gray-300">
                      {intl.formatMessage(messages.problemepisode)}
                    </ThemedText>
                    <ThemedText className="ml-2 flex-shrink text-right text-sm font-normal text-gray-400">
                      {intl.formatMessage(
                        issueData.problemEpisode > 0
                          ? messages.episode
                          : messages.allepisodes,
                        { episodeNumber: issueData.problemEpisode }
                      )}
                    </ThemedText>
                  </View>
                )}
              </>
            )}
            <View className="flex flex-row justify-between border-b border-gray-700 px-4 py-2">
              <ThemedText className="flex-shrink text-sm font-bold text-gray-300">
                {intl.formatMessage(messages.lastupdated)}
              </ThemedText>
              <ThemedText className="ml-2 flex-shrink text-right text-sm font-normal text-gray-400">
                <FormattedRelativeTime
                  value={new Date(issueData.updatedAt)}
                  updateIntervalInSeconds={1}
                  numeric="auto"
                />
              </ThemedText>
            </View>
          </View>
          <View className="mb-6 mt-4 flex flex-col gap-2">
            {issueData?.media.mediaUrl && (
              <Button
                onClick={() => mediaUrl && Linking.openURL(mediaUrl)}
                className="flex w-full flex-row items-center justify-center gap-2"
                buttonType="ghost"
              >
                <Play color="#ffffff" width={20} height={20} />
                <ThemedText>
                  {settings.currentSettings.mediaServerType ===
                  MediaServerType.EMBY
                    ? intl.formatMessage(messages.playonplex, {
                        mediaServerName: 'Emby',
                      })
                    : settings.currentSettings.mediaServerType ===
                        MediaServerType.PLEX
                      ? intl.formatMessage(messages.playonplex, {
                          mediaServerName: 'Plex',
                        })
                      : intl.formatMessage(messages.playonplex, {
                          mediaServerName: 'Jellyfin',
                        })}
                </ThemedText>
              </Button>
            )}
            {issueData?.media.serviceUrl && hasPermission(Permission.ADMIN) && (
              <Button
                onClick={() =>
                  issueData?.media.serviceUrl &&
                  Linking.openURL(issueData.media.serviceUrl)
                }
                className="flex w-full flex-row items-center justify-center gap-2"
                buttonType="ghost"
              >
                <Server color="#ffffff" width={20} height={20} />
                <ThemedText>
                  {intl.formatMessage(messages.openinarr, {
                    arr:
                      issueData.media.mediaType === MediaType.MOVIE
                        ? 'Radarr'
                        : 'Sonarr',
                  })}
                </ThemedText>
              </Button>
            )}
            {issueData?.media.mediaUrl4k && (
              <Button
                onClick={() => mediaUrl4k && Linking.openURL(mediaUrl4k)}
                className="flex w-full flex-row items-center justify-center gap-2"
                buttonType="ghost"
              >
                <Play color="#ffffff" width={20} height={20} />
                <ThemedText>
                  {settings.currentSettings.mediaServerType ===
                  MediaServerType.EMBY
                    ? intl.formatMessage(messages.play4konplex, {
                        mediaServerName: 'Emby',
                      })
                    : settings.currentSettings.mediaServerType ===
                        MediaServerType.PLEX
                      ? intl.formatMessage(messages.play4konplex, {
                          mediaServerName: 'Plex',
                        })
                      : intl.formatMessage(messages.play4konplex, {
                          mediaServerName: 'Jellyfin',
                        })}
                </ThemedText>
              </Button>
            )}
            {issueData?.media.serviceUrl4k &&
              hasPermission(Permission.ADMIN) && (
                <Button
                  onClick={() =>
                    issueData?.media.serviceUrl4k &&
                    Linking.openURL(issueData.media.serviceUrl4k)
                  }
                  className="flex w-full flex-row items-center justify-center gap-2"
                  buttonType="ghost"
                >
                  <Server color="#ffffff" width={20} height={20} />
                  <ThemedText>
                    {intl.formatMessage(messages.openin4karr, {
                      arr:
                        issueData.media.mediaType === MediaType.MOVIE
                          ? 'Radarr'
                          : 'Sonarr',
                    })}
                  </ThemedText>
                </Button>
              )}
          </View>
        </View>
      </View>
      {/* <div className="extra-bottom-space" /> */}
    </KeyboardAwareScrollView>
  );
};

export default IssueDetails;
