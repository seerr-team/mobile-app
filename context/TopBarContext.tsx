import { HAS_NATIVE_TABS } from '@app/utils/hasNativeTabs';
import { createContext, useContext, useMemo } from 'react';
import { Platform, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const TOP_BAR_HEIGHT = 64;

export const TopBarHeightContext = createContext(0);

export const useTopBarHeight = () => useContext(TopBarHeightContext);

export const TabBarInsetContext = createContext(0);

type TopBarScrollProps = Pick<
  ScrollViewProps,
  | 'contentInset'
  | 'fadingEdgeLength'
  | 'scrollIndicatorInsets'
  | 'automaticallyAdjustsScrollIndicatorInsets'
>;

export const useTopBarScrollProps = (): TopBarScrollProps => {
  const topBarHeight = useTopBarHeight();
  const tabBarInset = useContext(TabBarInsetContext);
  const insets = useSafeAreaInsets();
  const bottomInset = HAS_NATIVE_TABS ? tabBarInset || insets.bottom : 0;
  return useMemo(() => {
    if (topBarHeight <= 0) {
      return {};
    }
    if (Platform.OS === 'ios') {
      // starts the scroll bar below the top bar
      return {
        automaticallyAdjustsScrollIndicatorInsets: false,
        scrollIndicatorInsets: { top: topBarHeight, bottom: bottomInset },
        ...(bottomInset > 0 && { contentInset: { bottom: bottomInset } }),
      };
    }
    if (Platform.OS === 'android' && Platform.isTV) {
      return { fadingEdgeLength: { start: topBarHeight, end: 0 } };
    }
    return {};
  }, [topBarHeight, bottomInset]);
};
