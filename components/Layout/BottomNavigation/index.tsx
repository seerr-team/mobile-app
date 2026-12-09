import { Clock, Film, Sparkles, Tv } from '@nandorojo/heroicons/24/outline';
import {
  Clock as ClockFilled,
  Film as FilmFilled,
  Sparkles as SparklesFilled,
  Tv as TvFilled,
} from '@nandorojo/heroicons/24/solid';
import { router, usePathname } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, TVFocusGuideView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const BOTTOM_NAVIGATION_HEIGHT = 56;
const IOS_BOTTOM_INSET_OVERLAP = 30;

export const getBottomNavigationInset = (bottomInset: number) =>
  Platform.OS === 'ios'
    ? Math.max(bottomInset - IOS_BOTTOM_INSET_OVERLAP, 0)
    : bottomInset;

const tintColor = '#6366f1';
const inactiveColor = '#9ca3af';
const focusColor = '#ffffff';

interface NavigationItem {
  path: string;
  icon: React.ComponentType<{ color: string; width: number; height: number }>;
  activeIcon: React.ComponentType<{
    color: string;
    width: number;
    height: number;
  }>;
}

const navigationItems: NavigationItem[] = [
  {
    path: '/',
    icon: Sparkles,
    activeIcon: SparklesFilled,
  },
  {
    path: '/discover/movies',
    icon: Film,
    activeIcon: FilmFilled,
  },
  {
    path: '/discover/tv',
    icon: Tv,
    activeIcon: TvFilled,
  },
  {
    path: '/requests',
    icon: Clock,
    activeIcon: ClockFilled,
  },
];

export default function BottomNavigation() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const bottomInset = getBottomNavigationInset(insets.bottom);
  const [isFocused, setIsFocused] = useState<null | string>(null);

  return (
    <TVFocusGuideView autoFocus>
      <View
        className="flex-row border-t border-gray-600 bg-gray-800"
        style={{
          paddingBottom: bottomInset,
          height: BOTTOM_NAVIGATION_HEIGHT + bottomInset,
        }}
      >
        {navigationItems.map((item) => {
          const active = pathname === item.path;
          const focused = isFocused === item.path;
          const IconComponent = active ? item.activeIcon : item.icon;
          const iconColor = active
            ? tintColor
            : focused
              ? focusColor
              : inactiveColor;

          return (
            <Pressable
              key={item.path}
              onPress={() => {
                if (pathname !== item.path) {
                  if (router.canDismiss()) {
                    router.dismissTo(item.path);
                  } else {
                    router.push(item.path);
                  }
                }
              }}
              className="flex-1 items-center justify-center"
              onFocus={() => setIsFocused(item.path)}
              onBlur={() => setIsFocused(null)}
            >
              <View
                className={`items-center rounded-full border-2 px-5 py-2 transition duration-300 ${
                  focused
                    ? 'scale-110 border-white bg-white/10'
                    : 'scale-100 border-transparent'
                }`}
              >
                <IconComponent color={iconColor} width={24} height={24} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </TVFocusGuideView>
  );
}
