import Modal from '@app/components/Common/NativeModal';
import ThemedText from '@app/components/Common/ThemedText';
import { XMark } from '@nandorojo/heroicons/24/outline';
import { createContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  TVFocusGuideView,
  View,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface SlideOverProps {
  show?: boolean;
  title: React.ReactNode;
  subText?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Lets a child (e.g. MultiRangeSlider) lock the slideover scroll while it
 * handles a drag: on iOS the native ScrollView would otherwise start scrolling
 * and cancel the child's touches.
 */
export const SlideOverContext = createContext<{
  setScrollEnabled: (enabled: boolean) => void;
}>({ setScrollEnabled: () => {} });

const SlideOver = ({ show = false, onClose, ...props }: SlideOverProps) => {
  return (
    <Modal
      visible={show}
      transparent
      animationType="fade"
      onRequestClose={() => onClose()}
    >
      <SlideOverPanel onClose={onClose} {...props} />
    </Modal>
  );
};

// The modal unmounts its children once hidden, so the panel slides in from
// the right every time it is shown.
const SlideOverPanel = ({
  title,
  subText,
  onClose,
  children,
}: Omit<SlideOverProps, 'show'>) => {
  const insets = useSafeAreaInsets();
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [translateX] = useState(
    () => new Animated.Value(Dimensions.get('window').width)
  );
  const contextValue = useMemo(() => ({ setScrollEnabled }), []);
  // react-native-tvos adds requestTVFocus to View instances (untyped)
  const contentRef = useRef<ViewInstance & { requestTVFocus?: () => void }>(
    null
  );

  useEffect(() => {
    Animated.timing(translateX, {
      toValue: 0,
      duration: 300,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [translateX]);

  useEffect(() => {
    if (Platform.isTV) {
      contentRef.current?.requestTVFocus?.();
    }
  }, []);

  return (
    <View className="flex-1 overflow-hidden bg-gray-800/70">
      <Pressable
        android_disableSound
        className="absolute inset-0"
        onPress={() => onClose()}
        focusable={false}
      />
      <Animated.View
        className="absolute bottom-0 right-0 top-0 w-full p-2 sm:max-w-md sm:p-3"
        style={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 8,
          transform: [{ translateX }],
        }}
      >
        <TVFocusGuideView
          autoFocus
          className="flex flex-1 flex-col overflow-hidden rounded-lg border border-gray-700 bg-gray-800 shadow-xl"
        >
          <View className="gap-1 border-b border-gray-700 px-4 py-4">
            <View className="flex flex-row items-center justify-between gap-3">
              {typeof title === 'string' ? (
                <ThemedText className="flex-1 text-2xl font-bold leading-7 text-indigo-400">
                  {title}
                </ThemedText>
              ) : (
                title
              )}
              <View className="flex h-7 items-center justify-center">
                <Pressable
                  accessibilityLabel="Close panel"
                  onPress={() => onClose()}
                  hitSlop={8}
                >
                  <XMark color="#e5e7eb" width={24} height={24} />
                </Pressable>
              </View>
            </View>
            {subText && (
              <View>
                <ThemedText className="font-semibold leading-5 text-gray-300">
                  {subText}
                </ThemedText>
              </View>
            )}
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            scrollEnabled={scrollEnabled}
            className="flex flex-1 flex-col"
            contentContainerClassName="px-4 py-6"
          >
            <SlideOverContext.Provider value={contextValue}>
              {/* not collapsable: a flattened view can't take focus commands */}
              <View ref={contentRef} collapsable={false}>
                {children}
              </View>
            </SlideOverContext.Provider>
          </ScrollView>
        </TVFocusGuideView>
      </Animated.View>
    </View>
  );
};

export default SlideOver;
