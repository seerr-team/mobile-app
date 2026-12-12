import Button from '@app/components/Common/Button';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { EllipsisVertical } from '@nandorojo/heroicons/24/solid';
import { Formik } from 'formik';
import { useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, View } from 'react-native';
import Popover, { PopoverPlacement } from 'react-native-popover-view';
// import ReactMarkdown from 'react-markdown';

const messages = getSeerrMessages('components.IssueDetails.IssueDescription');

interface IssueDescriptionProps {
  description: string;
  belongsToUser: boolean;
  commentCount: number;
  onEdit: (newDescription: string) => void;
  onDelete: () => void;
}

const IssueDescription = ({
  description,
  belongsToUser,
  commentCount,
  onEdit,
  onDelete,
}: IssueDescriptionProps) => {
  const intl = useIntl();
  const { hasPermission } = useUser();
  const [isEditing, setIsEditing] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuAction = useRef<(() => void) | null>(null);
  const selectMenuItem = (action: () => void) => {
    menuAction.current = action;
    setIsMenuOpen(false);
  };

  return (
    <View className="relative">
      <View className="flex flex-row items-center justify-between">
        <ThemedText className="font-semibold text-gray-100 lg:text-xl">
          {intl.formatMessage(messages.description)}
        </ThemedText>
        {(hasPermission(Permission.MANAGE_ISSUES) || belongsToUser) && (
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
                {belongsToUser && (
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
                {(hasPermission(Permission.MANAGE_ISSUES) || !commentCount) && (
                  <Pressable
                    hasTVPreferredFocus={!belongsToUser}
                    onPress={() => selectMenuItem(onDelete)}
                    className="block w-full px-4 py-2 focus:bg-gray-600"
                  >
                    <ThemedText className="text-left text-sm text-gray-100">
                      {intl.formatMessage(messages.deleteissue)}
                    </ThemedText>
                  </Pressable>
                )}
              </View>
            </View>
          </Popover>
        )}
      </View>
      {isEditing ? (
        <Formik
          initialValues={{ newMessage: description }}
          onSubmit={(values) => {
            onEdit(values.newMessage);
            setIsEditing(false);
          }}
        >
          {({ values, setFieldValue, handleBlur, handleSubmit }) => {
            return (
              <View className="mt-4">
                <TextInput
                  id="newMessage"
                  multiline
                  textAlignVertical="top"
                  className="h-40"
                  value={values.newMessage}
                  onChangeText={(text) => setFieldValue('newMessage', text)}
                  onBlur={handleBlur('newMessage')}
                />
                <View className="mt-2 flex flex-row justify-end">
                  <Button
                    buttonType="ghost"
                    className="mr-2"
                    onClick={() => setIsEditing(false)}
                  >
                    {intl.formatMessage(globalMessages.cancel)}
                  </Button>
                  <Button buttonType="primary" onClick={() => handleSubmit()}>
                    {intl.formatMessage(globalMessages.save)}
                  </Button>
                </View>
              </View>
            );
          }}
        </Formik>
      ) : (
        <View className="mt-4">
          {/* <ReactMarkdown
            allowedElements={['p', 'em', 'strong', 'ul', 'ol', 'li']}
            skipHtml
          > */}
          <ThemedText className="text-base text-gray-300">
            {description}
          </ThemedText>
          {/* </ReactMarkdown> */}
        </View>
      )}
    </View>
  );
};

export default IssueDescription;
