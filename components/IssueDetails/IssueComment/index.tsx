import Button from '@app/components/Common/Button';
import CachedImage from '@app/components/Common/CachedImage';
import FormattedRelativeTime from '@app/components/Common/FormattedRelativeTime';
import Modal from '@app/components/Common/Modal';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import useServerUrl from '@app/hooks/useServerUrl';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { EllipsisVertical } from '@nandorojo/heroicons/24/solid';
import type { default as IssueCommentType } from '@server/entity/IssueComment';
import axios from 'axios';
import { Link } from 'expo-router';
import { Formik } from 'formik';
import { useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, View } from 'react-native';
import Popover, { PopoverPlacement } from 'react-native-popover-view';
// import ReactMarkdown from 'react-markdown';
import * as Yup from 'yup';

const messages = getSeerrMessages('components.IssueDetails.IssueComment');

interface IssueCommentProps {
  comment: IssueCommentType;
  isReversed?: boolean;
  isActiveUser?: boolean;
  onUpdate?: () => void;
}

const IssueComment = ({
  comment,
  isReversed = false,
  isActiveUser = false,
  onUpdate,
}: IssueCommentProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const { hasPermission } = useUser();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuAction = useRef<(() => void) | null>(null);
  const selectMenuItem = (action: () => void) => {
    menuAction.current = action;
    setIsMenuOpen(false);
  };

  const EditCommentSchema = Yup.object().shape({
    newMessage: Yup.string().required(
      intl.formatMessage(messages.validationComment)
    ),
  });

  const deleteComment = async () => {
    try {
      await axios.delete(`${serverUrl}/api/v1/issueComment/${comment.id}`);
    } catch {
      /* empty */
    } finally {
      if (onUpdate) {
        onUpdate();
      }
    }
  };

  return (
    <View
      className={`flex ${
        isReversed ? 'flex-row' : 'flex-row-reverse'
      } mt-4 gap-4`}
    >
      <Modal
        show={showDeleteModal}
        title={intl.formatMessage(messages.delete)}
        onCancel={() => setShowDeleteModal(false)}
        onOk={() => deleteComment()}
        okText={intl.formatMessage(messages.delete)}
        okButtonType="danger"
      >
        <ThemedText className="text-sm leading-5 text-gray-300">
          {intl.formatMessage(messages.areyousuredelete)}
        </ThemedText>
      </Modal>
      <Link
        href={isActiveUser ? '/profile' : `/users/${comment.user.id}`}
        asChild
      >
        <Pressable className="h-10 w-10 overflow-hidden rounded-full border border-gray-500 transition duration-300 focus:scale-110">
          <CachedImage
            type="avatar"
            src={comment.user.avatar}
            alt=""
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
        </Pressable>
      </Link>
      <View className="relative flex-1">
        <View className="w-full rounded-md border border-gray-500 shadow">
          {(isActiveUser || hasPermission(Permission.MANAGE_ISSUES)) && (
            <View className="absolute right-1 top-2 z-40">
              <Popover
                isVisible={isMenuOpen}
                onRequestClose={() => setIsMenuOpen(false)}
                onCloseComplete={() => {
                  menuAction.current?.();
                  menuAction.current = null;
                }}
                placement={PopoverPlacement.BOTTOM}
                from={
                  <Pressable
                    onPress={() => setIsMenuOpen(true)}
                    className="flex items-center rounded-full focus:bg-gray-700"
                    accessibilityLabel="Open options"
                  >
                    {({ focused }) => (
                      <EllipsisVertical
                        color={focused ? '#e5e7eb' : '#9ca3af'}
                        width={20}
                        height={20}
                      />
                    )}
                  </Pressable>
                }
                popoverStyle={{ backgroundColor: 'transparent' }}
                arrowSize={{ width: 0, height: 0 }}
                animationConfig={{ duration: 0 }}
              >
                <View className="mt-2 w-56 rounded-md bg-gray-700 shadow-lg">
                  <View className="py-1">
                    {isActiveUser && (
                      <Pressable
                        hasTVPreferredFocus
                        onPress={() => selectMenuItem(() => setIsEditing(true))}
                        className="block w-full px-4 py-2 focus:bg-gray-600"
                      >
                        <ThemedText className="text-left text-sm text-gray-100">
                          {intl.formatMessage(messages.edit)}
                        </ThemedText>
                      </Pressable>
                    )}
                    <Pressable
                      hasTVPreferredFocus={!isActiveUser}
                      onPress={() =>
                        selectMenuItem(() => setShowDeleteModal(true))
                      }
                      className="block w-full px-4 py-2 focus:bg-gray-600"
                    >
                      <ThemedText className="text-left text-sm text-gray-100">
                        {intl.formatMessage(messages.delete)}
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              </Popover>
            </View>
          )}
          <View
            className={`absolute top-3 z-10 h-3 w-3 rotate-45 border border-gray-500 bg-gray-800 shadow ${
              isReversed ? '-left-1' : '-right-1'
            }`}
          />
          <View className="relative z-20 w-full rounded-md bg-gray-800 py-4 pl-4 pr-8">
            {isEditing ? (
              <Formik
                initialValues={{ newMessage: comment.message }}
                onSubmit={async (values) => {
                  await axios.put(
                    `${serverUrl}/api/v1/issueComment/${comment.id}`,
                    {
                      message: values.newMessage,
                    }
                  );

                  if (onUpdate) {
                    onUpdate();
                  }

                  setIsEditing(false);
                }}
                validationSchema={EditCommentSchema}
              >
                {({
                  isValid,
                  isSubmitting,
                  errors,
                  touched,
                  values,
                  setFieldValue,
                  handleBlur,
                  handleSubmit,
                }) => {
                  return (
                    <View>
                      <TextInput
                        id="newMessage"
                        multiline
                        textAlignVertical="top"
                        className="h-24"
                        value={values.newMessage}
                        onChangeText={(text) =>
                          setFieldValue('newMessage', text)
                        }
                        onBlur={handleBlur('newMessage')}
                      />
                      {errors.newMessage &&
                        touched.newMessage &&
                        typeof errors.newMessage === 'string' && (
                          <ThemedText className="error mt-2 text-sm text-red-500">
                            {errors.newMessage}
                          </ThemedText>
                        )}
                      <View className="mt-4 flex flex-row items-center justify-end gap-2">
                        <Button
                          buttonType="ghost"
                          onClick={() => setIsEditing(false)}
                        >
                          {intl.formatMessage(globalMessages.cancel)}
                        </Button>
                        <Button
                          buttonType="primary"
                          disabled={!isValid || isSubmitting}
                          onClick={() => handleSubmit()}
                        >
                          {intl.formatMessage(globalMessages.save)}
                        </Button>
                      </View>
                    </View>
                  );
                }}
              </Formik>
            ) : (
              <View className="w-full max-w-full">
                {/* <ReactMarkdown
                  skipHtml
                  allowedElements={['p', 'em', 'strong', 'ul', 'ol', 'li']}
                > */}
                <ThemedText className="text-base text-gray-300">
                  {comment.message}
                </ThemedText>
                {/* </ReactMarkdown> */}
              </View>
            )}
          </View>
        </View>
        <View
          className={`flex items-center justify-between pt-2 ${
            isReversed ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          <ThemedText className="flex-shrink text-xs text-gray-300">
            {intl.formatMessage(
              comment.createdAt !== comment.updatedAt
                ? messages.postedbyedited
                : messages.postedby,
              {
                username: (
                  <Link
                    key="username"
                    href={
                      isActiveUser ? '/profile' : `/users/${comment.user.id}`
                    }
                    className="font-semibold text-gray-100"
                  >
                    {comment.user.displayName}
                  </Link>
                ),
                relativeTime: (
                  <FormattedRelativeTime
                    key="relativeTime"
                    value={new Date(comment.createdAt)}
                    updateIntervalInSeconds={1}
                    numeric="auto"
                  />
                ),
              }
            )}
          </ThemedText>
        </View>
      </View>
    </View>
  );
};

export default IssueComment;
