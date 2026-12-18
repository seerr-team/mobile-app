import type { ButtonType } from '@app/components/Common/Button';
import Button from '@app/components/Common/Button';
import CachedImage from '@app/components/Common/CachedImage';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import RNModal from '@app/components/Common/NativeModal';
import ThemedText from '@app/components/Common/ThemedText';
import globalMessages from '@app/utils/globalMessages';
import { LinearGradient } from 'expo-linear-gradient';
import type { MouseEvent } from 'react';
import React, { useEffect, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import {
  Platform,
  Pressable,
  TVFocusGuideView,
  useWindowDimensions,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ModalProps {
  show: boolean;
  title?: string;
  subTitle?: string;
  onCancel?: (e?: MouseEvent<HTMLElement>) => void;
  onOk?: (e?: MouseEvent<HTMLButtonElement>) => void;
  onSecondary?: (e?: MouseEvent<HTMLButtonElement>) => void;
  onTertiary?: (e?: MouseEvent<HTMLButtonElement>) => void;
  cancelText?: string;
  okText?: string;
  secondaryText?: string;
  tertiaryText?: string;
  okDisabled?: boolean;
  cancelButtonType?: ButtonType;
  okButtonType?: ButtonType;
  secondaryButtonType?: ButtonType;
  secondaryDisabled?: boolean;
  tertiaryDisabled?: boolean;
  tertiaryButtonType?: ButtonType;
  disableScrollLock?: boolean;
  backgroundClickable?: boolean;
  loading?: boolean;
  backdrop?: string;
  children?: React.ReactNode;
}

// UIKit drops a modal presented while another one is still being dismissed, so
// on iOS a Modal replacing another one in the same render (like SearchByNameModal
// and TvRequestModal) would never show: hold it back until the other one is
// gone. An unmounted Modal never gets its onDismiss, hence a fixed duration.
const IOS_DISMISS_DURATION = 500;
let lastIosDismissal = 0;

const usePresented = (show: boolean) => {
  const [iosPresented, setIosPresented] = useState(false);
  const presented = Platform.OS === 'ios' ? iosPresented : show;
  const presentedRef = useRef(presented);

  useEffect(() => {
    presentedRef.current = presented;
  }, [presented]);

  useEffect(() => {
    if (Platform.OS !== 'ios') {
      return;
    }
    if (!show) {
      if (presentedRef.current) {
        lastIosDismissal = Date.now();
      }
      setIosPresented(false);
      return;
    }
    // first check after this render's effects, so that a Modal hidden or
    // unmounted in the same render is accounted for
    let timeout = setTimeout(function present() {
      const wait = lastIosDismissal + IOS_DISMISS_DURATION - Date.now();
      if (wait > 0) {
        timeout = setTimeout(present, wait);
      } else {
        setIosPresented(true);
      }
    });
    return () => clearTimeout(timeout);
  }, [show]);

  useEffect(
    () => () => {
      if (Platform.OS === 'ios' && presentedRef.current) {
        lastIosDismissal = Date.now();
      }
    },
    []
  );

  return presented;
};

const Modal = ({
  show,
  title,
  subTitle,
  onCancel,
  onOk,
  cancelText,
  okText,
  okDisabled = false,
  cancelButtonType = 'ghost',
  okButtonType = 'primary',
  children,
  disableScrollLock,
  backgroundClickable = true,
  secondaryButtonType = 'ghost',
  secondaryDisabled = false,
  onSecondary,
  secondaryText,
  tertiaryButtonType = 'ghost',
  tertiaryDisabled = false,
  tertiaryText,
  loading = false,
  onTertiary,
  backdrop,
}: ModalProps) => {
  const intl = useIntl();
  const insets = useSafeAreaInsets();
  const dimensions = useWindowDimensions();
  const presented = usePresented(show);

  const background = (
    <Pressable
      android_disableSound
      className="absolute inset-0 h-full w-screen bg-gray-800/70"
      onPress={() => backgroundClickable && onCancel && onCancel()}
      focusable={false}
    />
  );

  return (
    <View className="relative">
      <RNModal
        visible={presented}
        transparent
        animationType="fade"
        onRequestClose={() => onCancel && onCancel()}
      >
        <View
          className={`flex-1 ${loading ? 'items-center justify-center' : ''}`}
        >
          {loading ? (
            <>
              {background}
              <LoadingSpinner />
            </>
          ) : (
            <KeyboardAwareScrollView
              keyboardShouldPersistTaps="handled"
              bottomOffset={16}
              contentContainerStyle={{
                flexGrow: 1,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              {background}
              <TVFocusGuideView
                autoFocus
                className="hide-scrollbar relative inline-block w-full scale-100 overflow-hidden border border-gray-700 bg-gray-800 text-left opacity-100 transition-all sm:my-8 sm:max-w-3xl sm:rounded-lg"
                style={{
                  paddingTop: insets.top + 16,
                  paddingBottom: insets.bottom + 16,
                }}
              >
                {backdrop && (
                  <View className="absolute left-0 right-0 top-0 z-0 h-64 max-h-full w-full">
                    <CachedImage
                      type="tmdb"
                      alt=""
                      src={backdrop}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        borderRadius: dimensions.width > 640 ? 6 : 0,
                      }}
                    />
                    <LinearGradient
                      colors={['rgba(31, 41, 55, 0.75)', 'rgba(31, 41, 55, 1)']}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        height: '100%',
                      }}
                    />
                  </View>
                )}
                <View className="relative -mx-4 overflow-x-hidden px-4 pt-0.5 sm:flex sm:flex-row sm:items-center">
                  <View
                    className={`mt-3 truncate sm:mt-0 sm:flex-1 sm:px-4 sm:text-left`}
                  >
                    {(title || subTitle) && (
                      <View className="flex flex-col items-center space-y-1 sm:items-start">
                        {title && (
                          <ThemedText className="truncate pb-0.5 text-center text-3xl font-bold text-indigo-400">
                            {title}
                          </ThemedText>
                        )}
                        {subTitle && (
                          <ThemedText className="truncate text-center text-lg font-semibold leading-6 text-gray-200 sm:text-left">
                            {subTitle}
                          </ThemedText>
                        )}
                      </View>
                    )}
                  </View>
                </View>
                {children && (
                  <View
                    className={`relative mx-4 mt-4 text-sm leading-5 ${
                      !(onCancel || onOk || onSecondary || onTertiary)
                        ? 'mb-3'
                        : ''
                    }`}
                  >
                    {children}
                  </View>
                )}
                {(onCancel || onOk || onSecondary || onTertiary) && (
                  <View className="relative mx-4 mt-5 flex flex-row-reverse justify-center sm:mt-4 sm:justify-start">
                    {typeof onOk === 'function' && (
                      <Button
                        buttonType={okButtonType}
                        onClick={onOk}
                        className="ml-3"
                        disabled={okDisabled}
                        data-testid="modal-ok-button"
                        pressableProps={{ hasTVPreferredFocus: true }}
                      >
                        {okText ? okText : 'Ok'}
                      </Button>
                    )}
                    {typeof onSecondary === 'function' && secondaryText && (
                      <Button
                        buttonType={secondaryButtonType}
                        onClick={onSecondary}
                        className="ml-3"
                        disabled={secondaryDisabled}
                        data-testid="modal-secondary-button"
                        pressableProps={{ hasTVPreferredFocus: !onOk }}
                      >
                        {secondaryText}
                      </Button>
                    )}
                    {typeof onTertiary === 'function' && tertiaryText && (
                      <Button
                        buttonType={tertiaryButtonType}
                        onClick={onTertiary}
                        className="ml-3"
                        disabled={tertiaryDisabled}
                        pressableProps={{
                          hasTVPreferredFocus: !onOk && !onSecondary,
                        }}
                      >
                        {tertiaryText}
                      </Button>
                    )}
                    {typeof onCancel === 'function' && (
                      <Button
                        buttonType={cancelButtonType}
                        onClick={onCancel}
                        className="ml-3 sm:ml-0"
                        data-testid="modal-cancel-button"
                        pressableProps={{
                          hasTVPreferredFocus:
                            !onOk && !onSecondary && !onTertiary,
                        }}
                      >
                        {cancelText
                          ? cancelText
                          : intl.formatMessage(globalMessages.cancel)}
                      </Button>
                    )}
                  </View>
                )}
              </TVFocusGuideView>
            </KeyboardAwareScrollView>
          )}
        </View>
      </RNModal>
    </View>
  );
};

export default Modal;
