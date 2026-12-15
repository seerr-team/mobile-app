import Button from '@app/components/Common/Button';
import FormikValidateOnChange from '@app/components/Common/FormikValidateOnChange';
import useServerUrl from '@app/hooks/useServerUrl';
// import SensitiveInput from '@app/components/Common/SensitiveInput';
import TextInput from '@app/components/Common/TextInput';
import TextLink from '@app/components/Common/TextLink';
import ThemedText from '@app/components/Common/ThemedText';
import useSettings from '@app/hooks/useSettings';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { ArrowLeftOnRectangle } from '@nandorojo/heroicons/24/outline';
import { ExclamationTriangle } from '@nandorojo/heroicons/24/solid';
import { MediaServerType } from '@server/constants/server';
import axios, { isAxiosError } from 'axios';
import { Formik } from 'formik';
import { useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import type { TextInputInstance } from 'react-native';
import { Keyboard, View } from 'react-native';
import * as Yup from 'yup';

const messages = getSeerrMessages('components.Login');

interface LocalLoginProps {
  revalidate: () => void;
}

const LocalLogin = ({ revalidate }: LocalLoginProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const settings = useSettings();
  const [loginError, setLoginError] = useState<string | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const LoginSchema = Yup.object().shape({
    email: Yup.string().required(
      intl.formatMessage(messages.validationemailrequired)
    ),
    password: Yup.string().required(
      intl.formatMessage(messages.validationpasswordrequired)
    ),
  });

  const passwordResetEnabled =
    settings.currentSettings.applicationUrl &&
    settings.currentSettings.emailEnabled;

  return (
    <Formik
      initialValues={{
        email: '',
        password: '',
      }}
      validationSchema={LoginSchema}
      validateOnBlur={false}
      validateOnChange={false}
      onSubmit={async (values) => {
        Keyboard.dismiss();
        try {
          await axios.post(serverUrl + '/api/v1/auth/local', {
            email: values.email,
            password: values.password,
          });
        } catch (e) {
          setLoginError(
            intl.formatMessage(
              isAxiosError(e) && e.response?.status === 403
                ? messages.credentialerror
                : messages.loginerror
            )
          );
        } finally {
          revalidate();
        }
      }}
    >
      {({
        values,
        errors,
        touched,
        isSubmitting,
        isValid,
        handleChange,
        handleBlur,
        handleSubmit,
      }) => {
        return (
          <View>
            <FormikValidateOnChange />
            <View>
              <ThemedText className="-mt-1 mb-6 text-center text-lg font-bold text-neutral-200">
                {intl.formatMessage(messages.loginwithapp, {
                  appName: settings.currentSettings.applicationTitle,
                })}
              </ThemedText>

              <View className="mb-4 mt-1">
                <View className="form-input-field">
                  <TextInput
                    onChangeText={handleChange('email')}
                    onBlur={handleBlur('email')}
                    value={values.email}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="username"
                    placeholder={intl.formatMessage(messages.email)}
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                  />
                </View>
                {touched.email && values.email.match(/\s$/) && (
                  <View className="warning label-tip flex flex-row items-center">
                    <ExclamationTriangle color="#efb100" />
                    <ThemedText className="ml-1 text-sm text-yellow-500">
                      {intl.formatMessage(
                        messages.tipEmailHasTrailingWhitespace
                      )}
                    </ThemedText>
                  </View>
                )}
                {errors.email &&
                  touched.email &&
                  typeof errors.email === 'string' && (
                    <ThemedText className="mt-1.5 text-red-500">
                      {errors.email}
                    </ThemedText>
                  )}
                {(settings.currentSettings.mediaServerType ===
                  MediaServerType.JELLYFIN ||
                  settings.currentSettings.mediaServerType ===
                    MediaServerType.EMBY) && (
                  <ThemedText className="mt-1 text-xs text-gray-400">
                    {intl.formatMessage(messages.jellyfinLocalLoginHint, {
                      mediaServerName:
                        settings.currentSettings.mediaServerType ===
                        MediaServerType.JELLYFIN
                          ? 'Jellyfin'
                          : 'Emby',
                    })}
                  </ThemedText>
                )}
              </View>
              <View className="mb-2 mt-1">
                <View className="form-input-field">
                  <TextInput
                    ref={passwordRef}
                    onChangeText={handleChange('password')}
                    onBlur={handleBlur('password')}
                    value={values.password}
                    autoCapitalize="none"
                    autoComplete="current-password"
                    secureTextEntry
                    placeholder={intl.formatMessage(messages.password)}
                    returnKeyType="done"
                    onSubmitEditing={() => handleSubmit()}
                  />
                </View>
                <View className="flex flex-row">
                  {errors.password &&
                    touched.password &&
                    typeof errors.password === 'string' && (
                      <ThemedText className="mt-1.5 text-red-500">
                        {errors.password}
                      </ThemedText>
                    )}
                  <View className="flex-grow" />
                  {!!passwordResetEnabled && (
                    <TextLink
                      href="/resetpassword"
                      className="pt-2 text-sm text-indigo-500 hover:text-indigo-400"
                    >
                      {intl.formatMessage(messages.forgotpassword)}
                    </TextLink>
                  )}
                </View>
              </View>
              {loginError && (
                <View className="mb-2 mt-1 sm:col-span-2 sm:mt-0">
                  <ThemedText className="mt-1.5 text-red-500">
                    {loginError}
                  </ThemedText>
                </View>
              )}
            </View>

            <Button
              buttonType="primary"
              disabled={isSubmitting || !isValid}
              className="mt-2 flex w-full flex-row items-center justify-center gap-2"
              onClick={handleSubmit}
            >
              <ArrowLeftOnRectangle color="#ffffff" />
              <ThemedText>
                {isSubmitting
                  ? intl.formatMessage(messages.signingin)
                  : intl.formatMessage(messages.signin)}
              </ThemedText>
            </Button>
          </View>
        );
      }}
    </Formik>
  );
};

export default LocalLogin;
