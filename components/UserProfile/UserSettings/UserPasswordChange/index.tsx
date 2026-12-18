import Alert from '@app/components/Common/Alert';
import Button from '@app/components/Common/Button';
import FormikValidateOnChange from '@app/components/Common/FormikValidateOnChange';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import ErrorPage from '@app/components/ErrorPage';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import useToasts from '@app/hooks/useToasts';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { ArrowDownOnSquare } from '@nandorojo/heroicons/24/outline';
import axios from 'axios';
import { useLocalSearchParams } from 'expo-router';
import { Formik } from 'formik';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import useSWR from 'swr';
import * as Yup from 'yup';

const messages = getSeerrMessages(
  'components.UserProfile.UserSettings.UserPasswordChange'
);

const UserPasswordChange = () => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const settings = useSettings();
  const { addToast } = useToasts();
  const searchParams = useLocalSearchParams();
  const { user: currentUser } = useUser();
  const { user, hasPermission } = useUser({
    id: Number(searchParams.userId),
  });
  const {
    data,
    error,
    mutate: revalidate,
  } = useSWR<{ hasPassword: boolean }>(
    user ? `${serverUrl}/api/v1/user/${user?.id}/settings/password` : null
  );

  const PasswordChangeSchema = Yup.object().shape({
    currentPassword: Yup.lazy(() =>
      data?.hasPassword && currentUser?.id === user?.id
        ? Yup.string().required(
            intl.formatMessage(messages.validationCurrentPassword)
          )
        : Yup.mixed().optional()
    ),
    newPassword: Yup.string()
      .required(intl.formatMessage(messages.validationNewPassword))
      .min(8, intl.formatMessage(messages.validationNewPasswordLength)),
    confirmPassword: Yup.string()
      .required(intl.formatMessage(messages.validationConfirmPassword))
      .oneOf(
        [Yup.ref('newPassword'), null],
        intl.formatMessage(messages.validationConfirmPasswordSame)
      ),
  });

  if (!data && !error) {
    return <LoadingSpinner />;
  }

  if (!data) {
    return <ErrorPage statusCode={500} />;
  }

  if (
    currentUser?.id !== user?.id &&
    hasPermission(Permission.ADMIN) &&
    currentUser?.id !== 1
  ) {
    return (
      <>
        <View className="mb-6">
          <ThemedText className="heading">
            {intl.formatMessage(messages.password)}
          </ThemedText>
        </View>
        <Alert
          title={intl.formatMessage(messages.nopermissionDescription)}
          type="error"
        />
      </>
    );
  }

  return (
    <View className="px-4">
      <View className="mb-6">
        <ThemedText className="heading">
          {intl.formatMessage(messages.password)}
        </ThemedText>
        <ThemedText className="mt-1 text-sm text-gray-400">
          {intl.formatMessage(messages.localPasswordDescription, {
            applicationTitle: settings.currentSettings.applicationTitle,
          })}
        </ThemedText>
      </View>
      <Formik
        initialValues={{
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        }}
        validationSchema={PasswordChangeSchema}
        validateOnChange={false}
        enableReinitialize
        onSubmit={async (values, { resetForm }) => {
          try {
            await axios.post(
              `${serverUrl}/api/v1/user/${user?.id}/settings/password`,
              {
                currentPassword: values.currentPassword,
                newPassword: values.newPassword,
                confirmPassword: values.confirmPassword,
              }
            );

            addToast(intl.formatMessage(messages.toastSettingsSuccess), {
              autoDismiss: true,
              appearance: 'success',
            });
          } catch {
            addToast(
              intl.formatMessage(
                data.hasPassword && user?.id === currentUser?.id
                  ? messages.toastSettingsFailureVerifyCurrent
                  : messages.toastSettingsFailure
              ),
              { autoDismiss: true, appearance: 'error' }
            );
          } finally {
            revalidate();
            resetForm();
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
            <View className="section">
              <FormikValidateOnChange />
              {!data.hasPassword && (
                <Alert
                  type="warning"
                  title={intl.formatMessage(
                    user?.id === currentUser?.id
                      ? messages.noPasswordSetOwnAccount
                      : messages.noPasswordSet
                  )}
                />
              )}
              {data.hasPassword && user?.id === currentUser?.id && (
                <View className="form-row pb-6">
                  <ThemedText className="text-label mb-1 font-bold text-gray-400">
                    {intl.formatMessage(messages.currentpassword)}
                  </ThemedText>
                  <View className="form-input-area w-full">
                    <View className="form-input-field">
                      <TextInput
                        onChangeText={handleChange('currentPassword')}
                        onBlur={handleBlur('currentPassword')}
                        value={values.currentPassword}
                        autoCapitalize="none"
                        autoComplete="current-password"
                        secureTextEntry
                      />
                    </View>
                    {errors.currentPassword &&
                      touched.currentPassword &&
                      typeof errors.currentPassword === 'string' && (
                        <ThemedText className="mt-1.5 text-red-500">
                          {errors.currentPassword}
                        </ThemedText>
                      )}
                  </View>
                </View>
              )}
              <View className="form-row">
                <ThemedText className="text-label mb-1 font-bold text-gray-400">
                  {intl.formatMessage(messages.newpassword)}
                </ThemedText>
                <View className="form-input-area w-full">
                  <View className="form-input-field">
                    <TextInput
                      onChangeText={handleChange('newPassword')}
                      onBlur={handleBlur('newPassword')}
                      value={values.newPassword}
                      autoCapitalize="none"
                      autoComplete="new-password"
                      secureTextEntry
                    />
                  </View>
                  {errors.newPassword &&
                    touched.newPassword &&
                    typeof errors.newPassword === 'string' && (
                      <ThemedText className="mt-1.5 text-red-500">
                        {errors.newPassword}
                      </ThemedText>
                    )}
                </View>
              </View>
              <View className="form-row">
                <ThemedText className="text-label mb-1 font-bold text-gray-400">
                  {intl.formatMessage(messages.confirmpassword)}
                </ThemedText>
                <View className="form-input-area w-full">
                  <View className="form-input-field">
                    <TextInput
                      onChangeText={handleChange('confirmPassword')}
                      onBlur={handleBlur('confirmPassword')}
                      value={values.confirmPassword}
                      autoCapitalize="none"
                      autoComplete="new-password"
                      secureTextEntry
                    />
                  </View>
                  {errors.confirmPassword &&
                    touched.confirmPassword &&
                    typeof errors.confirmPassword === 'string' && (
                      <ThemedText className="mt-1.5 text-red-500">
                        {errors.confirmPassword}
                      </ThemedText>
                    )}
                </View>
              </View>
              <View className="actions">
                <View className="flex flex-row justify-end">
                  <View className="ml-3 inline-flex flex-row rounded-md shadow-sm">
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
    </View>
  );
};

export default UserPasswordChange;
