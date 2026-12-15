import LogoStacked from '@app/assets/images/logo_stacked.png';
import Button from '@app/components/Common/Button';
import FormikValidateOnChange from '@app/components/Common/FormikValidateOnChange';
import ImageFader from '@app/components/Common/ImageFader';
// import SensitiveInput from '@app/components/Common/SensitiveInput';
// import LanguagePicker from '@app/components/Layout/LanguagePicker';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import useServerUrl from '@app/hooks/useServerUrl';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { Lifebuoy } from '@nandorojo/heroicons/24/outline';
import axios from 'axios';
import { router, useLocalSearchParams } from 'expo-router';
import { Formik } from 'formik';
import { useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import type { TextInputInstance } from 'react-native';
import { Image, Keyboard, ScrollView, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import * as Yup from 'yup';

const messages = getSeerrMessages('components.ResetPassword');

const ResetPassword = () => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  // const router = useRouter();
  const searchParams = useLocalSearchParams();
  const [hasSubmitted, setSubmitted] = useState(false);
  const confirmPasswordRef = useRef<TextInputInstance>(null);

  // const guid = router.query.guid;
  const guid = searchParams.guid;

  const ResetSchema = Yup.object().shape({
    password: Yup.string()
      .required(intl.formatMessage(messages.validationpasswordrequired))
      .min(8, intl.formatMessage(messages.validationpasswordminchars)),
    confirmPassword: Yup.string()
      .required(intl.formatMessage(messages.validationpasswordmatch))
      .test(
        'passwords-match',
        intl.formatMessage(messages.validationpasswordmatch),
        function (value) {
          return this.parent.password === value;
        }
      ),
  });

  return (
    <View className="flex-1">
      <ImageFader
        forceOptimize
        backgroundImages={[
          '/images/rotate1.jpg',
          '/images/rotate2.jpg',
          '/images/rotate3.jpg',
          '/images/rotate4.jpg',
          '/images/rotate5.jpg',
          '/images/rotate6.jpg',
        ]}
      />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow justify-center py-4"
        >
          {/* <View className="absolute right-4 top-4 z-50">
            <LanguagePicker />
          </View> */}
          <View className="relative z-40 flex flex-col items-center px-4 sm:mx-auto sm:w-full sm:max-w-md">
            <View className="relative h-48 w-full max-w-full">
              <Image
                className="h-full w-full"
                style={{ objectFit: 'contain' }}
                source={LogoStacked}
              />
            </View>
            <ThemedText className="mt-12 text-center text-3xl font-extrabold leading-9 text-gray-100">
              {intl.formatMessage(messages.resetpassword)}
            </ThemedText>
          </View>
          <View className="relative z-50 mt-8 sm:mx-auto sm:w-full sm:max-w-md">
            <View className="bg-gray-800/80 shadow sm:rounded-lg">
              <View className="px-10 py-8">
                {hasSubmitted ? (
                  <>
                    <ThemedText className="text-md text-gray-300">
                      {intl.formatMessage(messages.resetpasswordsuccessmessage)}
                    </ThemedText>
                    <View className="mt-4 flex flex-row justify-center rounded-md shadow-sm">
                      <Button
                        buttonType="ghost"
                        onClick={() => router.dismissTo('/login')}
                      >
                        <ThemedText>
                          {intl.formatMessage(messages.gobacklogin)}
                        </ThemedText>
                      </Button>
                    </View>
                  </>
                ) : (
                  <Formik
                    initialValues={{
                      confirmPassword: '',
                      password: '',
                    }}
                    validationSchema={ResetSchema}
                    validateOnChange={false}
                    onSubmit={async (values) => {
                      Keyboard.dismiss();
                      const response = await axios.post(
                        `${serverUrl}/api/v1/auth/reset-password/${guid}`,
                        {
                          password: values.password,
                        }
                      );

                      if (response.status === 200) {
                        setSubmitted(true);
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
                            <ThemedText className="my-1 text-sm font-medium leading-5 text-gray-400 sm:mt-px">
                              {intl.formatMessage(messages.password)}
                            </ThemedText>
                            <View className="mb-2 mt-1 sm:col-span-2 sm:mt-0">
                              <View className="form-input-field">
                                <TextInput
                                  onChangeText={handleChange('password')}
                                  onBlur={handleBlur('password')}
                                  value={values.password}
                                  autoCapitalize="none"
                                  autoComplete="new-password"
                                  secureTextEntry
                                  returnKeyType="next"
                                  onSubmitEditing={() =>
                                    confirmPasswordRef.current?.focus()
                                  }
                                />
                              </View>
                              {errors.password &&
                                touched.password &&
                                typeof errors.password === 'string' && (
                                  <ThemedText className="mt-1.5 text-red-500">
                                    {errors.password}
                                  </ThemedText>
                                )}
                            </View>
                            <ThemedText className="my-1 text-sm font-medium leading-5 text-gray-400 sm:mt-px">
                              {intl.formatMessage(messages.confirmpassword)}
                            </ThemedText>
                            <View className="mb-2 mt-1 sm:col-span-2 sm:mt-0">
                              <View className="form-input-field">
                                <TextInput
                                  ref={confirmPasswordRef}
                                  onChangeText={handleChange('confirmPassword')}
                                  onBlur={handleBlur('confirmPassword')}
                                  value={values.confirmPassword}
                                  autoCapitalize="none"
                                  autoComplete="new-password"
                                  secureTextEntry
                                  returnKeyType="done"
                                  onSubmitEditing={() => handleSubmit()}
                                />
                              </View>
                              {errors.confirmPassword &&
                                touched.confirmPassword && (
                                  <ThemedText className="mt-1.5 text-red-500">
                                    {errors.confirmPassword}
                                  </ThemedText>
                                )}
                            </View>
                          </View>
                          <View className="mt-4 border-t border-gray-700 pt-5">
                            <View className="flex flex-row justify-end">
                              <View className="inline-flex flex-row rounded-md shadow-sm">
                                <Button
                                  buttonType="primary"
                                  disabled={isSubmitting || !isValid}
                                  onClick={() => handleSubmit()}
                                  className="flex flex-row items-center gap-2"
                                >
                                  <Lifebuoy color="#ffffff" />
                                  <ThemedText>
                                    {isSubmitting
                                      ? intl.formatMessage(
                                          globalMessages.saving
                                        )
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
                )}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default ResetPassword;
