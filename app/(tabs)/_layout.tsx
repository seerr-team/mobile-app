import BottomNavigation from '@app/components/Layout/BottomNavigation';
import { HAS_NATIVE_TABS } from '@app/utils/hasNativeTabs';
import Tabs from 'expo-router/js-tabs';

export default function TabsLayout() {
  if (HAS_NATIVE_TABS) {
    return <BottomNavigation />;
  }

  return (
    <Tabs
      tabBar={() => null}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: '#111827' },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="tab/discover/movies" />
      <Tabs.Screen name="tab/discover/tv" />
      <Tabs.Screen name="tab/requests" />
      <Tabs.Screen name="tab/blocklist" />
      <Tabs.Screen name="tab/issues" />
      <Tabs.Screen name="tab/users" />
    </Tabs>
  );
}
