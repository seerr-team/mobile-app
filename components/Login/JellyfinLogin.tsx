import Button from '@app/components/Common/Button';
import FormikValidateOnChange from '@app/components/Common/FormikValidateOnChange';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import JellyfinQuickConnectModal from '@app/components/Login/JellyfinQuickConnectModal';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import useToasts from '@app/hooks/useToasts';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { ArrowLeftOnRectangle, QrCode } from '@nandorojo/heroicons/24/outline';
import { ExclamationTriangle } from '@nandorojo/heroicons/24/solid';
import { ApiErrorCode } from '@server/constants/error';
import { MediaServerType, ServerType } from '@server/constants/server';
import axios from 'axios';
import { Formik } from 'formik';
import { useCallback, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import type { TextInputInstance } from 'react-native';
import { Keyboard, Linking, Pressable, View } from 'react-native';
import * as Yup from 'yup';

const messages = getSeerrMessages('components.Login');

interface JellyfinLoginProps {
  revalidate: () => void;
  serverType?: MediaServerType;
}

const JellyfinLogin = ({ revalidate, serverType }: JellyfinLoginProps) => {
  const serverUrl = useServerUrl();
  const toasts = useToasts();
  const intl = useIntl();
  const settings = useSettings();
  const [showQuickConnect, setShowQuickConnect] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  const mediaServerFormatValues = {
    mediaServerName:
      serverType === MediaServerType.JELLYFIN
        ? ServerType.JELLYFIN
        : serverType === MediaServerType.EMBY
          ? ServerType.EMBY
          : 'Media Server',
  };

  const handleQuickConnectError = useCallback(
    (error: string) => {
      toasts.addToast(error, { autoDismiss: true, appearance: 'error' });
    },
    [toasts]
  );

  const LoginSchema = Yup.object().shape({
    username: Yup.string().required(
      intl.formatMessage(messages.validationusernamerequired)
    ),
    password: Yup.string(),
  });
  const baseUrl = settings.currentSettings.jellyfinExternalHost
    ? settings.currentSettings.jellyfinExternalHost
    : settings.currentSettings.jellyfinHost;
  const jellyfinForgotPasswordUrl =
    settings.currentSettings.jellyfinForgotPasswordUrl;

  return (
    <View>
      <Formik
        initialValues={{
          username: '',
          password: '',
        }}
        validationSchema={LoginSchema}
        validateOnBlur={false}
        validateOnChange={false}
        onSubmit={async (values) => {
          Keyboard.dismiss();
          try {
            await axios.post(serverUrl + '/api/v1/auth/jellyfin', {
              username: values.username,
              password: values.password,
              email: values.username,
            });
          } catch (e) {
            let errorMessage = messages.loginerror;
            switch (e?.response?.data?.message) {
              case ApiErrorCode.InvalidUrl:
              case ApiErrorCode.ConnectionError:
                errorMessage = messages.invalidurlerror;
                break;
              case ApiErrorCode.InvalidCredentials:
                errorMessage = messages.credentialerror;
                break;
              case ApiErrorCode.NotAdmin:
                errorMessage = messages.adminerror;
                break;
              case ApiErrorCode.NoAdminUser:
                errorMessage = messages.noadminerror;
                break;
            }
            toasts.addToast(
              intl.formatMessage(errorMessage, mediaServerFormatValues),
              { autoDismiss: true, appearance: 'error' }
            );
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
          handleChange,
          handleBlur,
          handleSubmit,
        }) => {
          return (
            <>
              <FormikValidateOnChange />
              <View>
                <ThemedText className="-mt-1 mb-6 text-center text-lg font-bold text-neutral-200">
                  {intl.formatMessage(messages.loginwithapp, {
                    appName: mediaServerFormatValues.mediaServerName,
                  })}
                </ThemedText>

                <View className="mb-4 mt-1">
                  <View className="flex max-w-lg rounded-md shadow-sm">
                    <TextInput
                      onChangeText={handleChange('username')}
                      onBlur={handleBlur('username')}
                      value={values.username}
                      placeholder={intl.formatMessage(messages.username)}
                      autoCapitalize="none"
                      autoComplete="username"
                      returnKeyType="next"
                      onSubmitEditing={() => passwordRef.current?.focus()}
                    />
                  </View>
                  {touched.username && values.username.match(/\s$/) && (
                    <View className="warning label-tip flex flex-row items-center">
                      <ExclamationTriangle color="#efb100" />
                      <ThemedText className="ml-1 text-sm text-yellow-500">
                        {intl.formatMessage(
                          messages.tipUsernameHasTrailingWhitespace
                        )}
                      </ThemedText>
                    </View>
                  )}
                  {errors.username && touched.username && (
                    <ThemedText className="mt-1.5 text-red-500">
                      {errors.username}
                    </ThemedText>
                  )}
                </View>

                <View className="mb-2 mt-1">
                  <View className="flex max-w-lg rounded-md shadow-sm">
                    <TextInput
                      ref={passwordRef}
                      onChangeText={handleChange('password')}
                      onBlur={handleBlur('password')}
                      value={values.password}
                      placeholder={intl.formatMessage(messages.password)}
                      autoCapitalize="none"
                      autoComplete="current-password"
                      secureTextEntry
                      returnKeyType="done"
                      onSubmitEditing={() => handleSubmit()}
                    />
                  </View>
                  <View className="flex flex-row">
                    {errors.password && touched.password && (
                      <ThemedText className="mt-1.5 text-red-500">
                        {errors.password}
                      </ThemedText>
                    )}
                    <View className="flex-grow" />
                    {baseUrl && (
                      <Pressable
                        onPress={() => {
                          Linking.openURL(
                            jellyfinForgotPasswordUrl
                              ? `${jellyfinForgotPasswordUrl}`
                              : `${baseUrl}/web/index.html#!/${
                                  settings.currentSettings.mediaServerType ===
                                  MediaServerType.EMBY
                                    ? 'startup/'
                                    : ''
                                }forgotpassword.html`
                          );
                        }}
                        className="group pt-2 text-sm"
                      >
                        <ThemedText className="text-indigo-500 group-hover:text-indigo-400 group-focus:text-indigo-400">
                          {intl.formatMessage(messages.forgotpassword)}
                        </ThemedText>
                      </Pressable>
                    )}
                  </View>
                </View>
              </View>

              <Button
                buttonType="primary"
                disabled={isSubmitting || !isValid}
                className="mt-2 flex w-full flex-row items-center justify-center gap-2"
                onClick={() => handleSubmit()}
              >
                <ArrowLeftOnRectangle color="#ffffff" />
                <ThemedText>
                  {isSubmitting
                    ? intl.formatMessage(messages.signingin)
                    : intl.formatMessage(messages.signin)}
                </ThemedText>
              </Button>
            </>
          );
        }}
      </Formik>

      {serverType === MediaServerType.JELLYFIN && (
        <View className="mt-4">
          <Button
            buttonType="ghost"
            onClick={() => setShowQuickConnect(true)}
            className="flex w-full flex-row items-center justify-center gap-2"
          >
            <QrCode color="#ffffff" />
            <ThemedText>{intl.formatMessage(messages.quickconnect)}</ThemedText>
          </Button>
        </View>
      )}

      {showQuickConnect && (
        <JellyfinQuickConnectModal
          onClose={() => setShowQuickConnect(false)}
          onAuthenticated={() => {
            setShowQuickConnect(false);
            revalidate();
          }}
          onError={handleQuickConnectError}
          mediaServerName={mediaServerFormatValues.mediaServerName}
        />
      )}
    </View>
  );
};

export default JellyfinLogin;
