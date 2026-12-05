import Alert from '@app/components/Common/Alert';
import Button from '@app/components/Common/Button';
import FormikValidateOnChange from '@app/components/Common/FormikValidateOnChange';
import Modal from '@app/components/Common/Modal';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import { useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { QrCode } from '@nandorojo/heroicons/24/outline';
import { MediaServerType } from '@server/constants/server';
import axios from 'axios';
import { Formik } from 'formik';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import * as Yup from 'yup';

const messages = getSeerrMessages(
  'components.UserProfile.UserSettings.LinkJellyfinModal'
);

interface LinkJellyfinModalProps {
  show: boolean;
  onClose: () => void;
  onSave: () => void;
  onSwitchToQuickConnect: () => void;
}

const LinkJellyfinModal = ({
  show,
  onClose,
  onSave,
  onSwitchToQuickConnect,
}: LinkJellyfinModalProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const settings = useSettings();
  const { user } = useUser();
  const [error, setError] = useState<string | null>(null);

  const JellyfinLoginSchema = Yup.object().shape({
    username: Yup.string().required(
      intl.formatMessage(messages.usernameRequired)
    ),
    password: Yup.string().required(
      intl.formatMessage(messages.passwordRequired)
    ),
  });

  const applicationName = settings.currentSettings.applicationTitle;
  const mediaServerName =
    settings.currentSettings.mediaServerType === MediaServerType.EMBY
      ? 'Emby'
      : 'Jellyfin';

  return (
    <Formik
      initialValues={{
        username: '',
        password: '',
      }}
      validationSchema={JellyfinLoginSchema}
      validateOnChange={false}
      onSubmit={async ({ username, password }) => {
        try {
          setError(null);
          await axios.post(
            `${serverUrl}/api/v1/user/${user?.id}/settings/linked-accounts/jellyfin`,
            {
              username,
              password,
            }
          );
          onSave();
        } catch (e) {
          if (e?.response?.status === 401) {
            setError(
              intl.formatMessage(messages.errorUnauthorized, {
                mediaServerName,
              })
            );
          } else if (e?.response?.status === 422) {
            setError(
              intl.formatMessage(messages.errorExists, { applicationName })
            );
          } else {
            setError(intl.formatMessage(messages.errorUnknown));
          }
        }
      }}
    >
      {({
        values,
        errors,
        touched,
        handleSubmit,
        isSubmitting,
        isValid,
        setFieldValue,
        handleBlur,
      }) => {
        return (
          <Modal
            show={show}
            onCancel={() => {
              setError(null);
              onClose();
            }}
            okButtonType="primary"
            // okButtonProps={{ type: 'submit', form: 'link-jellyfin-account' }}
            okText={
              isSubmitting
                ? intl.formatMessage(messages.saving)
                : intl.formatMessage(messages.save)
            }
            okDisabled={isSubmitting || !isValid}
            onOk={() => handleSubmit()}
            title={intl.formatMessage(messages.title, { mediaServerName })}
            // dialogClass="sm:max-w-lg"
          >
            <FormikValidateOnChange />
            <View id="link-jellyfin-account">
              <ThemedText className="mb-2 text-gray-300">
                {intl.formatMessage(messages.description, {
                  mediaServerName,
                  applicationName,
                })}
              </ThemedText>
              {error && (
                <View className="mt-2">
                  <Alert type="error" title={error} />
                </View>
              )}
              <ThemedText className="text-label mb-1 block text-sm font-bold leading-5 text-gray-400">
                {intl.formatMessage(messages.username)}
              </ThemedText>
              <View className="mb-2 mt-1 sm:col-span-2 sm:mt-0">
                <View className="flex rounded-md shadow-sm">
                  <TextInput
                    placeholder={intl.formatMessage(messages.username)}
                    value={values.username}
                    onChangeText={(text) => setFieldValue('username', text)}
                    onBlur={handleBlur('username')}
                    autoCapitalize="none"
                    autoComplete="username"
                  />
                </View>
                {errors.username && touched.username && (
                  <ThemedText className="error">{errors.username}</ThemedText>
                )}
              </View>
              <ThemedText className="text-label mb-1 block text-sm font-bold leading-5 text-gray-400">
                {intl.formatMessage(messages.password)}
              </ThemedText>
              <ThemedText className="mb-2 mt-1 sm:col-span-2 sm:mt-0">
                <View className="flex rounded-md shadow-sm">
                  <TextInput
                    placeholder={intl.formatMessage(messages.password)}
                    value={values.password}
                    onChangeText={(text) => setFieldValue('password', text)}
                    onBlur={handleBlur('password')}
                    autoComplete="current-password"
                    secureTextEntry
                  />
                </View>
                {errors.password && touched.password && (
                  <ThemedText className="error">{errors.password}</ThemedText>
                )}
              </ThemedText>
              {settings.currentSettings.mediaServerType ===
                MediaServerType.JELLYFIN && (
                <View className="mt-4">
                  <Button
                    buttonType="ghost"
                    onClick={() => {
                      setError(null);
                      onSwitchToQuickConnect();
                    }}
                    className="flex w-full flex-row items-center justify-center gap-2"
                  >
                    <QrCode color="#ffffff" />
                    <ThemedText>
                      {intl.formatMessage(messages.quickConnect)}
                    </ThemedText>
                  </Button>
                </View>
              )}
            </View>
          </Modal>
        );
      }}
    </Formik>
  );
};

export default LinkJellyfinModal;
