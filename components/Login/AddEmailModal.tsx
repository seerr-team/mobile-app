import FormikValidateOnChange from '@app/components/Common/FormikValidateOnChange';
import Modal from '@app/components/Common/Modal';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import useServerUrl from '@app/hooks/useServerUrl';
import useToasts from '@app/hooks/useToasts';
import { useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { ApiErrorCode } from '@server/constants/error';
import axios from 'axios';
import { Formik } from 'formik';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import { mutate } from 'swr';
import validator from 'validator';
import * as Yup from 'yup';

const messages = getSeerrMessages('components.Login');

interface AddEmailModalProps {
  onClose: () => void;
  onSave: () => void;
}

const AddEmailModal: React.FC<AddEmailModalProps> = ({ onClose, onSave }) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const { addToast } = useToasts();
  const { user } = useUser();

  const EmailSchema = Yup.object().shape({
    email: Yup.string()
      .test(
        'email',
        intl.formatMessage(messages.validationEmailFormat),
        (value) => !value || validator.isEmail(value, { require_tld: false })
      )
      .required(intl.formatMessage(messages.validationEmailRequired)),
  });

  return (
    <Formik
      initialValues={{ email: '' }}
      validationSchema={EmailSchema}
      validateOnChange={false}
      onSubmit={async (values) => {
        if (!user?.id) {
          addToast(intl.formatMessage(messages.saveFailed), {
            autoDismiss: true,
            appearance: 'error',
          });
          return;
        }

        try {
          const { data: current } = await axios.get(
            `${serverUrl}/api/v1/user/${user.id}/settings/main`
          );
          await axios.post(
            `${serverUrl}/api/v1/user/${user.id}/settings/main`,
            {
              ...current,
              email: values.email,
            }
          );
          await mutate(`${serverUrl}/api/v1/user/${user.id}/settings/main`);
          onSave();
        } catch (e) {
          addToast(
            intl.formatMessage(
              axios.isAxiosError(e) &&
                e.response?.data?.message === ApiErrorCode.InvalidEmail
                ? messages.emailAlreadyTaken
                : messages.saveFailed
            ),
            {
              autoDismiss: true,
              appearance: 'error',
            }
          );
        }
      }}
    >
      {({
        values,
        errors,
        touched,
        handleChange,
        handleBlur,
        handleSubmit,
        isSubmitting,
        isValid,
      }) => (
        <Modal
          show
          onCancel={onClose}
          okButtonType="primary"
          okText={
            isSubmitting
              ? intl.formatMessage(messages.saving)
              : intl.formatMessage(messages.save)
          }
          okDisabled={isSubmitting || !isValid}
          onOk={() => handleSubmit()}
          title={intl.formatMessage(messages.title)}
        >
          <FormikValidateOnChange />
          <ThemedText className="text-gray-300">
            {intl.formatMessage(messages.description)}
          </ThemedText>
          <ThemedText className="text-label mb-1 block text-sm font-bold leading-5 text-gray-400">
            {intl.formatMessage(messages.email)}
          </ThemedText>
          <View className="mb-2 mt-1 sm:col-span-2 sm:mt-0">
            <View className="flex rounded-md shadow-sm">
              <TextInput
                placeholder={intl.formatMessage(messages.email)}
                value={values.email}
                onChangeText={handleChange('email')}
                onBlur={handleBlur('email')}
                inputMode="email"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="done"
                onSubmitEditing={() => handleSubmit()}
              />
            </View>
            {errors.email && touched.email && (
              <ThemedText className="error text-red-500">
                {errors.email}
              </ThemedText>
            )}
          </View>
        </Modal>
      )}
    </Formik>
  );
};

export default AddEmailModal;
