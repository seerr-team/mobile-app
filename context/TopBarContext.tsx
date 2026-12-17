import { createContext, useContext, useMemo } from 'react';
import { Platform, type ScrollViewProps } from 'react-native';

export const TOP_BAR_HEIGHT = 64;

export const TopBarHeightContext = createContext(0);

export const useTopBarHeight = () => useContext(TopBarHeightContext);

type TopBarScrollProps = Pick<
  ScrollViewProps,
  | 'fadingEdgeLength'
  | 'scrollIndicatorInsets'
  | 'automaticallyAdjustsScrollIndicatorInsets'
>;

export const useTopBarScrollProps = (): TopBarScrollProps => {
  const topBarHeight = useTopBarHeight();
  return useMemo(() => {
    if (topBarHeight <= 0) {
      return {};
    }
    if (Platform.OS === 'ios') {
      // starts the scroll bar below the top bar
      return {
        automaticallyAdjustsScrollIndicatorInsets: false,
        scrollIndicatorInsets: { top: topBarHeight },
      };
    }
    if (Platform.OS === 'android' && Platform.isTV) {
      return { fadingEdgeLength: { start: topBarHeight, end: 0 } };
    }
    return {};
  }, [topBarHeight]);
};
