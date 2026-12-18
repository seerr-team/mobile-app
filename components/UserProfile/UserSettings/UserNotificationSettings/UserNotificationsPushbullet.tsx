import Button from '@app/components/Common/Button';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import NotificationTypeSelector from '@app/components/NotificationTypeSelector';
import useServerUrl from '@app/hooks/useServerUrl';
import useToasts from '@app/hooks/useToasts';
import { useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { ArrowDownOnSquare } from '@nandorojo/heroicons/24/outline';
import type { UserSettingsNotificationsResponse } from '@server/interfaces/api/userSettingsInterfaces';
import axios from 'axios';
import { useLocalSearchParams } from 'expo-router';
import { Formik } from 'formik';
import { useIntl } from 'react-intl';
import { Linking, View } from 'react-native';
import useSWR from 'swr';
import * as Yup from 'yup';

const messages = getSeerrMessages(
  'components.UserProfile.UserSettings.UserNotificationSettings'
);

const UserPushbulletSettings = () => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const { addToast } = useToasts();
  const searchParams = useLocalSearchParams();
  const { user } = useUser({ id: Number(searchParams.userId) });
  const {
    data,
    error,
    mutate: revalidate,
  } = useSWR<UserSettingsNotificationsResponse>(
    user ? `${serverUrl}/api/v1/user/${user?.id}/settings/notifications` : null
  );

  const UserNotificationsPushbulletSchema = Yup.object().shape({
    pushbulletAccessToken: Yup.string().when('types', {
      is: (types: number) => !!types,
      then: Yup.string()
        .nullable()
        .required(intl.formatMessage(messages.validationPushbulletAccessToken)),
      otherwise: Yup.string().nullable(),
    }),
  });

  if (!data && !error) {
    return <LoadingSpinner />;
  }

  return (
    <Formik
      initialValues={{
        pushbulletAccessToken: data?.pushbulletAccessToken,
        types: data?.notificationTypes.pushbullet ?? 0,
      }}
      validationSchema={UserNotificationsPushbulletSchema}
      enableReinitialize
      onSubmit={async (values) => {
        try {
          await axios.post(
            `${serverUrl}/api/v1/user/${user?.id}/settings/notifications`,
            {
              pgpKey: data?.pgpKey,
              discordIds: data?.discordIds,
              pushbulletAccessToken: values.pushbulletAccessToken,
              pushoverApplicationToken: data?.pushoverApplicationToken,
              pushoverUserKey: data?.pushoverUserKey,
              telegramChatId: data?.telegramChatId,
              telegramSendSilently: data?.telegramSendSilently,
              notificationTypes: {
                pushbullet: values.types,
              },
            }
          );
          addToast(intl.formatMessage(messages.pushbulletsettingssaved), {
            appearance: 'success',
            autoDismiss: true,
          });
        } catch {
          addToast(intl.formatMessage(messages.pushbulletsettingsfailed), {
            appearance: 'error',
            autoDismiss: true,
          });
        } finally {
          revalidate();
        }
      }}
    >
      {({
        errors,
        touched,
        isSubmitting,
        isValid,
        values,
        setFieldValue,
        setFieldTouched,
        handleBlur,
        handleSubmit,
      }) => {
        return (
          <View className="section mt-0">
            <View className="form-row">
              <View className="text-label">
                <View className="flex flex-row items-center">
                  <ThemedText className="mb-1 block text-sm font-bold leading-5 text-gray-400">
                    {intl.formatMessage(messages.pushbulletAccessToken)}
                  </ThemedText>
                  <ThemedText className="label-required ml-1 text-red-500">
                    *
                  </ThemedText>
                </View>
                {data?.pushbulletAccessToken && (
                  <ThemedText className="label-tip mb-1 block font-medium text-gray-500">
                    {intl.formatMessage(messages.pushbulletAccessTokenTip, {
                      PushbulletSettingsLink: (msg: React.ReactNode) => (
                        <ThemedText
                          key="pushbulletSettingsLink"
                          onPress={() =>
                            Linking.openURL(
                              'https://www.pushbullet.com/#settings/account'
                            )
                          }
                        >
                          {msg}
                        </ThemedText>
                      ),
                    })}
                  </ThemedText>
                )}
              </View>
              <View className="form-input-area w-full">
                <View className="form-input-field">
                  <TextInput
                    id="pushbulletAccessToken"
                    value={values.pushbulletAccessToken}
                    onChangeText={(text) =>
                      setFieldValue('pushbulletAccessToken', text)
                    }
                    onBlur={() => handleBlur('pushbulletAccessToken')}
                    autoCapitalize="none"
                  />
                </View>
                {errors.pushbulletAccessToken &&
                  touched.pushbulletAccessToken && (
                    <ThemedText className="error mt-2 text-sm text-red-500">
                      {errors.pushbulletAccessToken}
                    </ThemedText>
                  )}
              </View>
            </View>
            <NotificationTypeSelector
              user={user}
              currentTypes={values.types}
              onUpdate={(newTypes) => {
                setFieldValue('types', newTypes);
                setFieldTouched('types');
              }}
              error={
                errors.types && touched.types
                  ? (errors.types as string)
                  : undefined
              }
            />
            <View className="actions">
              <View className="flex flex-row justify-end">
                <View className="ml-3 inline-flex rounded-md shadow-sm">
                  <Button
                    buttonType="primary"
                    disabled={isSubmitting || !isValid}
                    onClick={() => handleSubmit()}
                    className="flex flex-row items-center gap-2"
                  >
                    <ArrowDownOnSquare color="#ffffff" />
                    <ThemedText>
                      {isSubmitting
                        ? intl.formatMessage(globalMessages.saving)
                        : intl.formatMessage(globalMessages.save)}
                    </ThemedText>
                  </Button>
                </View>
              </View>
            </View>
          </View>
        );
      }}
    </Formik>
  );
};

export default UserPushbulletSettings;
