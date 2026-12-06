import Modal from '@app/components/Common/Modal';
import SimpleSelect from '@app/components/Common/SimpleSelect';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import { issueOptions } from '@app/components/IssueModal/constants';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import useToasts from '@app/hooks/useToasts';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { MediaStatus } from '@server/constants/media';
import type Issue from '@server/entity/Issue';
import type { MovieDetails } from '@server/models/Movie';
import type { TvDetails } from '@server/models/Tv';
import axios from 'axios';
import { Formik } from 'formik';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, View } from 'react-native';
import useSWR, { mutate } from 'swr';
import * as Yup from 'yup';

const messages = getSeerrMessages('components.IssueModal.CreateIssueModal');

const isMovie = (movie: MovieDetails | TvDetails): movie is MovieDetails => {
  return (movie as MovieDetails).title !== undefined;
};

const classNames = (...classes: string[]) => {
  return classes.filter(Boolean).join(' ');
};

interface CreateIssueModalProps {
  show: boolean;
  mediaType: 'movie' | 'tv';
  tmdbId?: number;
  onCancel?: () => void;
}

const CreateIssueModal = ({
  show,
  onCancel,
  mediaType,
  tmdbId,
}: CreateIssueModalProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const settings = useSettings();
  const { hasPermission } = useUser();
  const { addToast } = useToasts();
  const { data, error } = useSWR<MovieDetails | TvDetails>(
    tmdbId ? `${serverUrl}/api/v1/${mediaType}/${tmdbId}` : null
  );
  const [focusedIssue, setFocusedIssue] = useState<
    (typeof issueOptions)[number] | undefined
  >();

  if (!tmdbId) {
    return null;
  }

  const availableSeasons = (data?.mediaInfo?.seasons ?? [])
    .filter(
      (season) =>
        season.status === MediaStatus.AVAILABLE ||
        season.status === MediaStatus.PARTIALLY_AVAILABLE ||
        (settings.currentSettings.series4kEnabled &&
          hasPermission([Permission.REQUEST_4K, Permission.REQUEST_4K_TV], {
            type: 'or',
          }) &&
          (season.status4k === MediaStatus.AVAILABLE ||
            season.status4k === MediaStatus.PARTIALLY_AVAILABLE))
    )
    .map((season) => season.seasonNumber);

  const CreateIssueModalSchema = Yup.object().shape({
    message: Yup.string().required(
      intl.formatMessage(messages.validationMessageRequired)
    ),
  });

  return (
    <Formik
      initialValues={{
        selectedIssue: issueOptions[0],
        message: '',
        problemSeason: availableSeasons.length === 1 ? availableSeasons[0] : 0,
        problemEpisode: 0,
      }}
      validationSchema={CreateIssueModalSchema}
      onSubmit={async (values) => {
        try {
          await axios.post<Issue>(`${serverUrl}/api/v1/issue`, {
            issueType: values.selectedIssue.issueType,
            message: values.message,
            mediaId: data?.mediaInfo?.id,
            problemSeason: values.problemSeason,
            problemEpisode:
              values.problemSeason > 0 ? values.problemEpisode : 0,
          });

          if (data) {
            addToast(
              <>
                <ThemedText>
                  {intl.formatMessage(messages.toastSuccessCreate, {
                    title: isMovie(data) ? data.title : data.name,
                    strong: (msg: React.ReactNode) => (
                      <ThemedText key="strong" className="font-bold">
                        {msg}
                      </ThemedText>
                    ),
                  })}
                </ThemedText>
                {/* <Link href={`/issues/${newIssue.data.id}`} legacyBehavior>
                  <Button as="a" className="mt-4">
                    <span>{intl.formatMessage(messages.toastviewissue)}</span>
                    <ArrowRightCircleIcon />
                  </Button>
                </Link> */}
              </>,
              {
                appearance: 'success',
                autoDismiss: true,
              }
            );

            mutate(`${serverUrl}/api/v1/issue/count`);
          }

          if (onCancel) {
            onCancel();
          }
        } catch {
          addToast(intl.formatMessage(messages.toastFailedCreate), {
            appearance: 'error',
            autoDismiss: true,
          });
        }
      }}
    >
      {({
        handleSubmit,
        handleBlur,
        values,
        setFieldValue,
        errors,
        touched,
      }) => {
        return (
          <Modal
            show={show}
            backgroundClickable
            onCancel={onCancel}
            title={intl.formatMessage(messages.reportissue)}
            subTitle={data && isMovie(data) ? data?.title : data?.name}
            cancelText={intl.formatMessage(globalMessages.close)}
            onOk={() => handleSubmit()}
            okText={intl.formatMessage(messages.submitissue)}
            loading={!data && !error}
            backdrop={`https://image.tmdb.org/t/p/w1920_and_h800_multi_faces/${data?.backdropPath}`}
          >
            {mediaType === 'tv' && data && !isMovie(data) && (
              <>
                <View className="form-row mt-6">
                  <View className="text-label flex flex-row">
                    <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
                      {intl.formatMessage(messages.problemseason)}
                    </ThemedText>
                    <ThemedText className="label-required ml-1 text-red-500">
                      *
                    </ThemedText>
                  </View>
                  <View className="form-input-area">
                    <View className="form-input-field">
                      <SimpleSelect
                        data={[
                          ...(availableSeasons.length > 1
                            ? [
                                {
                                  label: intl.formatMessage(
                                    messages.allseasons
                                  ),
                                  value: '0',
                                },
                              ]
                            : []),
                          ...availableSeasons.map((season) => ({
                            label:
                              season === 0
                                ? intl.formatMessage(messages.extras)
                                : intl.formatMessage(messages.season, {
                                    seasonNumber: season,
                                  }),
                            value: String(season),
                          })),
                        ]}
                        value={String(values.problemSeason)}
                        onChange={(item) =>
                          setFieldValue('problemSeason', Number(item.value))
                        }
                        disabled={availableSeasons.length === 1}
                      />
                    </View>
                  </View>
                </View>
                {values.problemSeason > 0 && (
                  <View className="form-row mb-2 mt-6">
                    <View className="text-label flex flex-row">
                      <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
                        {intl.formatMessage(messages.problemepisode)}
                      </ThemedText>
                      <ThemedText className="label-required ml-1 text-red-500">
                        *
                      </ThemedText>
                    </View>
                    <View className="form-input-area">
                      <View className="form-input-field">
                        <SimpleSelect
                          data={[
                            {
                              label: intl.formatMessage(messages.allepisodes),
                              value: '0',
                            },
                            ...[
                              ...Array(
                                data.seasons.find(
                                  (season) =>
                                    Number(values.problemSeason) ===
                                    season.seasonNumber
                                )?.episodeCount ?? 0
                              ),
                            ].map((i, index) => ({
                              label: intl.formatMessage(messages.episode, {
                                episodeNumber: index + 1,
                              }),
                              value: String(index + 1),
                            })),
                          ]}
                          value={String(values.problemEpisode)}
                          onChange={(item) =>
                            setFieldValue('problemEpisode', Number(item.value))
                          }
                        />
                      </View>
                    </View>
                  </View>
                )}
              </>
            )}
            <View
              role="radiogroup"
              aria-label="Select an Issue"
              className="mt-4 overflow-hidden rounded-md bg-gray-800/30"
            >
              {issueOptions.map((setting, index) => {
                const checked = values.selectedIssue === setting;
                const focus = focusedIssue === setting;
                return (
                  <Pressable
                    key={`issue-type-${setting.issueType}`}
                    role="radio"
                    aria-checked={checked}
                    onPress={() => setFieldValue('selectedIssue', setting)}
                    onFocus={() => setFocusedIssue(setting)}
                    onBlur={() => setFocusedIssue(undefined)}
                    className={classNames(
                      index > 0 ? '-mt-px' : '',
                      index === 0 ? 'rounded-tl-md rounded-tr-md' : '',
                      index === issueOptions.length - 1
                        ? 'rounded-bl-md rounded-br-md'
                        : '',
                      checked
                        ? 'z-10 border border-indigo-500 bg-indigo-400/20'
                        : 'border-gray-500',
                      'relative flex flex-row border p-4'
                    )}
                  >
                    <View
                      className={`${
                        checked
                          ? 'border-transparent bg-indigo-600'
                          : 'border-gray-300 bg-white'
                      } mt-0.5 flex h-4 w-4 items-center justify-center rounded-full border`}
                      style={
                        focus && {
                          outlineWidth: 2,
                          outlineStyle: 'solid',
                          outlineColor: '#a5b4fc',
                          outlineOffset: 2,
                        }
                      }
                      aria-hidden
                    >
                      <View className="h-1.5 w-1.5 rounded-full bg-white" />
                    </View>
                    <View className="ml-3 flex flex-col">
                      <ThemedText
                        className={`block text-sm font-medium ${
                          checked ? 'text-indigo-100' : 'text-gray-100'
                        }`}
                      >
                        {intl.formatMessage(setting.name)}
                      </ThemedText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <View className="mt-4 flex-col gap-2">
              <View className="flex flex-row">
                <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
                  {intl.formatMessage(messages.whatswrong)}
                </ThemedText>
                <ThemedText className="label-required ml-1 text-red-500">
                  *
                </ThemedText>
              </View>
              <TextInput
                id="message"
                multiline
                textAlignVertical="top"
                className="h-28"
                value={values.message}
                onChangeText={(text) => setFieldValue('message', text)}
                onBlur={handleBlur('message')}
                placeholder={intl.formatMessage(messages.providedetail)}
              />
              {errors.message &&
                touched.message &&
                typeof errors.message === 'string' && (
                  <ThemedText className="error mt-2 text-sm text-red-500">
                    {errors.message}
                  </ThemedText>
                )}
            </View>
          </Modal>
        );
      }}
    </Formik>
  );
};

export default CreateIssueModal;
