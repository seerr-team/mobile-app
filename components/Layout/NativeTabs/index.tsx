import { TabBarInsetContext } from '@app/context/TopBarContext';
import {
  type NavigationAction,
  type Router,
  type TabNavigationState,
  useIsFocused,
} from 'expo-router';
import {
  NativeTabs as ExpoNativeTabs,
  type NativeTabsProps,
} from 'expo-router/native-tabs';
import { type ReactElement, useState } from 'react';
import {
  type EdgeInsets,
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

type TabState = TabNavigationState<Record<string, object | undefined>>;

// the native bar navigates without params, which would reset the filters
const keepTabParams = (original: Router<TabState, NavigationAction>) => ({
  getStateForAction: (
    ...[state, action, options]: Parameters<typeof original.getStateForAction>
  ) =>
    original.getStateForAction(
      state,
      action.type === 'NAVIGATE' &&
        action.payload &&
        !('params' in action.payload && action.payload.params)
        ? { ...action, payload: { ...action.payload, merge: true } }
        : action,
      options
    ),
});

interface TabScreenProps {
  windowInsets: EdgeInsets;
  children: ReactElement;
}

const TabScreen = ({ windowInsets, children }: TabScreenProps) => {
  const tabInsets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  // NativeTabs mounts all the tabs at startup
  const [visited, setVisited] = useState(isFocused);
  if (isFocused && !visited) {
    setVisited(true);
  }

  // the insets of a native tab include the tab bar, which the modals cover
  return (
    <SafeAreaInsetsContext.Provider value={windowInsets}>
      <TabBarInsetContext.Provider value={tabInsets.bottom}>
        {visited ? children : null}
      </TabBarInsetContext.Provider>
    </SafeAreaInsetsContext.Provider>
  );
};

const NativeTabs = (props: NativeTabsProps) => {
  const insets = useSafeAreaInsets();

  // not in the types of NativeTabs
  const navigatorProps = {
    screenLayout: ({ children }: { children: ReactElement }) => (
      <TabScreen windowInsets={insets}>{children}</TabScreen>
    ),
    UNSTABLE_router: keepTabParams,
  };

  return (
    <ExpoNativeTabs
      {...navigatorProps}
      disableTransparentOnScrollEdge
      {...props}
    />
  );
};

export default NativeTabs;
