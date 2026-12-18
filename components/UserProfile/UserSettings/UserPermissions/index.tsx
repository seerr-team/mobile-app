import Alert from '@app/components/Common/Alert';
import Button from '@app/components/Common/Button';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import ThemedText from '@app/components/Common/ThemedText';
import ErrorPage from '@app/components/ErrorPage';
import PermissionEdit from '@app/components/PermissionEdit';
import useServerUrl from '@app/hooks/useServerUrl';
import useToasts from '@app/hooks/useToasts';
import { useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { ArrowDownOnSquare } from '@nandorojo/heroicons/24/outline';
import axios from 'axios';
import { useLocalSearchParams } from 'expo-router';
import { Formik } from 'formik';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import useSWR from 'swr';

const messages = getSeerrMessages(
  'components.UserProfile.UserSettings.UserPermissions'
);

const UserPermissions = () => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const { addToast } = useToasts();
  const searchParams = useLocalSearchParams();
  const { user: currentUser } = useUser();
  const { user, revalidate: revalidateUser } = useUser({
    id: Number(searchParams.userId),
  });
  const {
    data,
    error,
    mutate: revalidate,
  } = useSWR<{ permissions?: number }>(
    user ? `${serverUrl}/api/v1/user/${user?.id}/settings/permissions` : null
  );

  if (!data && !error) {
    return <LoadingSpinner />;
  }

  if (!data) {
    return <ErrorPage statusCode={500} />;
  }

  if (currentUser?.id !== 1 && currentUser?.id === user?.id) {
    return (
      <View className="px-4">
        <View className="mb-6">
          <ThemedText className="heading">
            {intl.formatMessage(messages.permissions)}
          </ThemedText>
        </View>
        <Alert
          title={intl.formatMessage(messages.unauthorizedDescription)}
          type="error"
        />
      </View>
    );
  }

  return (
    <View className="px-4">
      <View className="mb-6">
        <ThemedText className="heading">
          {intl.formatMessage(messages.permissions)}
        </ThemedText>
      </View>
      <Formik
        initialValues={{
          currentPermissions: data?.permissions,
        }}
        enableReinitialize
        onSubmit={async (values) => {
          try {
            await axios.post(
              `${serverUrl}/api/v1/user/${user?.id}/settings/permissions`,
              {
                permissions: values.currentPermissions ?? 0,
              }
            );

            addToast(intl.formatMessage(messages.toastSettingsSuccess), {
              autoDismiss: true,
              appearance: 'success',
            });
          } catch {
            addToast(intl.formatMessage(messages.toastSettingsFailure), {
              autoDismiss: true,
              appearance: 'error',
            });
          } finally {
            revalidate();
            revalidateUser();
          }
        }}
      >
        {({ isSubmitting, setFieldValue, values, handleSubmit }) => {
          return (
            <View className="section">
              <View className="max-w-3xl">
                <PermissionEdit
                  actingUser={currentUser}
                  currentUser={user}
                  currentPermission={values.currentPermissions ?? 0}
                  onUpdate={(newPermission) =>
                    setFieldValue('currentPermissions', newPermission)
                  }
                />
              </View>
              <View className="actions">
                <View className="flex flex-row justify-end">
                  <View className="ml-3 inline-flex rounded-md shadow-sm">
                    <Button
                      buttonType="primary"
                      disabled={isSubmitting}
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

export default UserPermissions;
