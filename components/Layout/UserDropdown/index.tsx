import CachedImage from '@app/components/Common/CachedImage';
import Modal from '@app/components/Common/NativeModal';
import ThemedText from '@app/components/Common/ThemedText';
import useServerUrl from '@app/hooks/useServerUrl';
import { useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { ArrowRightOnRectangle, Clock } from '@nandorojo/heroicons/24/outline';
import { Cog, User } from '@nandorojo/heroicons/24/solid';
import axios from 'axios';
import { BlurView } from 'expo-blur';
import { Link, router } from 'expo-router';
import { type RefObject, useState } from 'react';
import { useIntl } from 'react-intl';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewInstance,
} from 'react-native';
import { mutate } from 'swr';

const messages = getSeerrMessages('components.Layout.UserDropdown');

type UserDropdownProps = {
  blurTarget?: RefObject<ViewInstance | null>;
};

const UserDropdown = ({ blurTarget }: UserDropdownProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const { user, revalidate } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setFocused] = useState(false);

  const logout = async () => {
    const response = await axios.post(serverUrl + '/api/v1/auth/logout');

    if (response.data?.status === 'ok') {
      mutate((_) => true, undefined, { revalidate: false });
      await mutate(`${serverUrl}/api/v1/auth/me`, null, false);
      await revalidate();
    }
  };

  return (
    <View className="relative">
      <View className="flex flex-1 items-center justify-center">
        <Pressable
          // scale-105 like the cards would only grow the avatar by 1px a side
          className={`flex items-center justify-center overflow-hidden rounded-full border border-gray-700 bg-gray-700 transition duration-300 hover:border-gray-500 focus:border-indigo-500 focus:outline-none ${
            isFocused ? 'scale-110' : 'scale-100'
          }`}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onPress={() => {
            if (Platform.isTV) {
              router.push('/profile');
            } else {
              setIsOpen(true);
            }
          }}
        >
          <CachedImage
            type="avatar"
            style={{ width: 40, height: 40 }}
            src={user ? user.avatar : ''}
            contentFit="cover"
            placeholder={null}
            alt=""
          />
        </Pressable>
      </View>
      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <View className="flex flex-1">
          <Pressable
            className="absolute inset-0"
            android_disableSound
            onPress={() => setIsOpen(false)}
          />
        </View>
        <View className="absolute right-6 top-20 z-50 w-72 origin-top-right shadow-lg">
          <BlurView
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: 6, overflow: 'hidden' },
            ]}
            intensity={20}
            tint="regular"
            blurMethod="dimezisBlurView"
            blurTarget={blurTarget}
          />
          <View className="overflow-hidden rounded-md border border-gray-600 bg-gray-800/60">
            <View className="flex flex-row items-center justify-start gap-4 p-6">
              <View className="overflow-hidden rounded-full">
                <CachedImage
                  type="avatar"
                  style={{ width: 40, height: 40 }}
                  src={user ? user.avatar : ''}
                  contentFit="cover"
                  placeholder={null}
                  alt=""
                />
              </View>
              <View className="flex min-w-0 flex-col overflow-hidden">
                <ThemedText className="truncate text-2xl font-semibold text-gray-200">
                  {user?.displayName}
                </ThemedText>
                {user?.displayName?.toLowerCase() !== user?.email && (
                  <ThemedText className="truncate text-gray-400">
                    {user?.email}
                  </ThemedText>
                )}
              </View>
            </View>
            <View className="flex flex-col border-t border-gray-600 py-2">
              <Link href="/profile" asChild>
                <Pressable onPress={() => setIsOpen(false)}>
                  <View className="flex flex-row items-center gap-2 px-4 py-2">
                    <User
                      className="mr-2"
                      width={20}
                      height={20}
                      color="#e5e7eb"
                    />
                    <ThemedText>
                      {intl.formatMessage(messages.myprofile)}
                    </ThemedText>
                  </View>
                </Pressable>
              </Link>
              <Link href="/requests?filter=all" asChild>
                <Pressable onPress={() => setIsOpen(false)}>
                  <View className="flex flex-row items-center gap-2 px-4 py-2">
                    <Clock
                      className="mr-2"
                      width={20}
                      height={20}
                      color="#e5e7eb"
                    />
                    <ThemedText>
                      {intl.formatMessage(messages.requests)}
                    </ThemedText>
                  </View>
                </Pressable>
              </Link>
              <Link href="/profile/settings" asChild>
                <Pressable onPress={() => setIsOpen(false)}>
                  <View className="flex flex-row items-center gap-2 px-4 py-2">
                    <Cog
                      className="mr-2"
                      width={20}
                      height={20}
                      color="#e5e7eb"
                    />
                    <ThemedText>
                      {intl.formatMessage(messages.settings)}
                    </ThemedText>
                  </View>
                </Pressable>
              </Link>
              <Pressable
                onPress={() => {
                  setIsOpen(false);
                  logout();
                }}
              >
                <View className="flex flex-row items-center gap-2 px-4 py-2">
                  <ArrowRightOnRectangle
                    width={20}
                    height={20}
                    color="#e5e7eb"
                  />
                  <ThemedText>
                    {intl.formatMessage(messages.signout)}
                  </ThemedText>
                </View>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default UserDropdown;
