import Modal from '@app/components/Common/NativeModal';
import ThemedText from '@app/components/Common/ThemedText';
import NativeTabs from '@app/components/Layout/NativeTabs';
import { Permission, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { HAS_NATIVE_TABS } from '@app/utils/hasNativeTabs';
import {
  Clock,
  EllipsisHorizontal,
  ExclamationTriangle,
  EyeSlash,
  Film,
  Sparkles,
  Tv,
  Users,
  XMark,
} from '@nandorojo/heroicons/24/outline';
import {
  Clock as ClockFilled,
  ExclamationTriangle as ExclamationTriangleFilled,
  EyeSlash as EyeSlashFilled,
  Film as FilmFilled,
  Sparkles as SparklesFilled,
  Tv as TvFilled,
  Users as UsersFilled,
} from '@nandorojo/heroicons/24/solid';
import { BlurView } from 'expo-blur';
import {
  type NavigationState,
  router,
  type UnknownInputParams,
  useNavigationContainerRef,
  usePathname,
} from 'expo-router';
import { NativeTabTrigger, type SFSymbolIcon } from 'expo-router/native-tabs';
import { type RefObject, useCallback, useEffect, useState } from 'react';
import { type MessageDescriptor, useIntl } from 'react-intl';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TVFocusGuideView,
  View,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const messages = getSeerrMessages('components.Layout.Sidebar');

export const BOTTOM_NAVIGATION_HEIGHT = HAS_NATIVE_TABS ? 0 : 56;
const IOS_BOTTOM_INSET_OVERLAP = 30;

export const getBottomNavigationInset = (bottomInset: number) => {
  if (HAS_NATIVE_TABS) {
    return 0;
  }
  return Platform.OS === 'ios'
    ? Math.max(bottomInset - IOS_BOTTOM_INSET_OVERLAP, 0)
    : bottomInset;
};

const tintColor = '#6366f1';
const inactiveColor = '#9ca3af';
const focusColor = '#ffffff';
const menuTextColor = '#f3f4f6';

type IconComponent = React.ComponentType<{
  color: string;
  width: number;
  height: number;
}>;

interface NavigationItem {
  path: string;
  message: MessageDescriptor;
  icon: IconComponent;
  activeIcon: IconComponent;
  symbol: SFSymbolIcon['sf'];
  requiredPermission?: Permission | Permission[];
  permissionType?: 'and' | 'or';
}

const navigationItems: NavigationItem[] = [
  {
    path: '/',
    message: messages.dashboard,
    icon: Sparkles,
    activeIcon: SparklesFilled,
    symbol: { default: 'sparkles', selected: 'sparkles' },
  },
  {
    path: '/discover/movies',
    message: messages.browsemovies,
    icon: Film,
    activeIcon: FilmFilled,
    symbol: { default: 'film', selected: 'film.fill' },
  },
  {
    path: '/discover/tv',
    message: messages.browsetv,
    icon: Tv,
    activeIcon: TvFilled,
    symbol: { default: 'tv', selected: 'tv.fill' },
  },
  {
    path: '/requests',
    message: messages.requests,
    icon: Clock,
    activeIcon: ClockFilled,
    symbol: { default: 'clock', selected: 'clock.fill' },
  },
  {
    path: '/blocklist',
    message: messages.blocklist,
    icon: EyeSlash,
    activeIcon: EyeSlashFilled,
    symbol: { default: 'eye.slash', selected: 'eye.slash.fill' },
    requiredPermission: [
      Permission.MANAGE_BLOCKLIST,
      Permission.VIEW_BLOCKLIST,
    ],
    permissionType: 'or',
  },
  {
    path: '/issues',
    message: messages.issues,
    icon: ExclamationTriangle,
    activeIcon: ExclamationTriangleFilled,
    symbol: {
      default: 'exclamationmark.triangle',
      selected: 'exclamationmark.triangle.fill',
    },
    requiredPermission: [
      Permission.MANAGE_ISSUES,
      Permission.CREATE_ISSUES,
      Permission.VIEW_ISSUES,
    ],
    permissionType: 'or',
  },
  {
    path: '/users',
    message: messages.users,
    icon: Users,
    activeIcon: UsersFilled,
    symbol: { default: 'person.2', selected: 'person.2.fill' },
    requiredPermission: Permission.MANAGE_USERS,
  },
];

// tabs are the routes of app/(tabs): '/' and '/tab/...'
const TAB_PREFIX = '/tab';
const getTabPath = (path: string) =>
  path === '/' ? path : `${TAB_PREFIX}${path}`;
const getTabRouteName = (path: string) =>
  path === '/' ? 'index' : getTabPath(path).slice(1);
const isTabPath = (pathname: string) =>
  pathname === '/' || pathname.startsWith(`${TAB_PREFIX}/`);

const nativeTabProps = {
  contentStyle: { backgroundColor: '#111827' },
  disableAutomaticContentInsets: true,
};

const getTabParams = (rootState: NavigationState, tabPath: string) =>
  rootState.routes[0].state?.routes
    .findLast((route) => route.name === '(tabs)')
    ?.state?.routes.find((route) => `/${route.name}` === tabPath)?.params as
    | UnknownInputParams
    | undefined;

type BottomNavigationProps = {
  blurTarget?: RefObject<ViewInstance | null>;
};

export default function BottomNavigation({
  blurTarget,
}: BottomNavigationProps) {
  const intl = useIntl();
  const currentPathname = usePathname();
  const pathname = isTabPath(currentPathname)
    ? currentPathname.replace(TAB_PREFIX, '')
    : currentPathname;
  const navigationRef = useNavigationContainerRef();
  const insets = useSafeAreaInsets();
  const bottomInset = getBottomNavigationInset(insets.bottom);
  const { hasPermission } = useUser();
  const [isFocused, setIsFocused] = useState<null | string>(null);
  const [isMenuFocused, setIsMenuFocused] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const menuIconColor = isOpen
    ? tintColor
    : isMenuFocused
      ? focusColor
      : inactiveColor;

  const filteredItems = navigationItems.filter(
    (item) =>
      !item.requiredPermission ||
      hasPermission(item.requiredPermission, {
        type: item.permissionType ?? 'and',
      })
  );

  const navigate = (path: string) => {
    // only in the menu, no native tab
    if (
      HAS_NATIVE_TABS &&
      filteredItems.slice(4).some((item) => item.path === path)
    ) {
      router.push(path);
      return;
    }
    const tabPath = getTabPath(path);
    if (currentPathname === tabPath) {
      return;
    }
    // keep the params of the tab, its filters are in there
    const href = {
      pathname: tabPath,
      params: getTabParams(navigationRef.getRootState(), tabPath),
    };
    if (isTabPath(currentPathname)) {
      router.navigate(href);
    } else {
      router.dismissTo(href);
    }
  };

  const navigationMenu = (
    <NavigationMenu
      show={isOpen}
      items={filteredItems}
      pathname={pathname}
      bottom={BOTTOM_NAVIGATION_HEIGHT + bottomInset}
      blurTarget={blurTarget}
      onNavigate={(path) => {
        setIsOpen(false);
        navigate(path);
      }}
      onClose={() => setIsOpen(false)}
    />
  );

  if (HAS_NATIVE_TABS) {
    return (
      <>
        <NativeTabs tintColor={tintColor}>
          {filteredItems
            .slice(0, filteredItems.length === 5 ? 5 : 4)
            .map((item) => (
              <NativeTabTrigger
                key={item.path}
                name={getTabRouteName(item.path)}
                {...nativeTabProps}
              >
                <NativeTabTrigger.Icon sf={item.symbol} />
                <NativeTabTrigger.Label>
                  {intl.formatMessage(item.message)}
                </NativeTabTrigger.Label>
              </NativeTabTrigger>
            ))}
          {filteredItems.length > 4 && filteredItems.length !== 5 && (
            // needs a route, but a disabled tab is never selected
            <NativeTabTrigger
              name={getTabRouteName(filteredItems[4].path)}
              {...nativeTabProps}
              disabled
              listeners={{ tabPress: () => setIsOpen(!isOpen) }}
            >
              <NativeTabTrigger.Icon sf="ellipsis" />
              <NativeTabTrigger.Label hidden />
            </NativeTabTrigger>
          )}
        </NativeTabs>
        {navigationMenu}
      </>
    );
  }

  return (
    <TVFocusGuideView autoFocus>
      <View
        className="flex-row border-t border-gray-600 bg-gray-800"
        style={{
          paddingBottom: bottomInset,
          height: BOTTOM_NAVIGATION_HEIGHT + bottomInset,
        }}
      >
        {filteredItems
          .slice(0, filteredItems.length === 5 ? 5 : 4)
          .map((item) => {
            const active = pathname === item.path && !isOpen;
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
                onPress={() => navigate(item.path)}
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
        {filteredItems.length > 4 && filteredItems.length !== 5 && (
          <Pressable
            className="flex-1 items-center justify-center"
            onPress={() => setIsOpen(!isOpen)}
            onFocus={() => setIsMenuFocused(true)}
            onBlur={() => setIsMenuFocused(false)}
          >
            <View
              className={`items-center rounded-full border-2 px-5 py-2 transition duration-300 ${
                isMenuFocused
                  ? 'scale-110 border-white bg-white/10'
                  : 'scale-100 border-transparent'
              }`}
            >
              {isOpen ? (
                <XMark color={menuIconColor} width={24} height={24} />
              ) : (
                <EllipsisHorizontal
                  color={menuIconColor}
                  width={24}
                  height={24}
                />
              )}
            </View>
          </Pressable>
        )}
      </View>
      {navigationMenu}
    </TVFocusGuideView>
  );
}

interface NavigationMenuProps {
  show: boolean;
  items: NavigationItem[];
  pathname: string;
  bottom: number;
  blurTarget?: RefObject<ViewInstance | null>;
  onNavigate: (path: string) => void;
  onClose: () => void;
}

const NavigationMenu = ({ show, ...props }: NavigationMenuProps) => {
  const [visible, setVisible] = useState(show);
  if (show && !visible) {
    setVisible(true);
  }
  const onHidden = useCallback(() => setVisible(false), []);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={props.onClose}
    >
      <NavigationMenuPanel show={show} onHidden={onHidden} {...props} />
    </Modal>
  );
};

const NavigationMenuPanel = ({
  show,
  items,
  pathname,
  bottom,
  blurTarget,
  onNavigate,
  onClose,
  onHidden,
}: NavigationMenuProps & { onHidden: () => void }) => {
  const intl = useIntl();
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));
  const [height, setHeight] = useState<number | null>(null);
  const activeIndex = items.findIndex((item) => item.path === pathname);
  const preferredIndex = activeIndex >= 0 ? activeIndex : 0;

  useEffect(() => {
    if (height === null) {
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: show ? 1 : 0,
      duration: 300,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && !show) {
        onHidden();
      }
    });
    return () => animation.stop();
  }, [show, height, progress, onHidden]);

  return (
    <View className="flex-1">
      <Pressable
        android_disableSound
        className="absolute inset-0"
        onPress={() => onClose()}
        focusable={false}
      />
      <View
        pointerEvents="box-none"
        className="absolute left-0 right-0 justify-end overflow-hidden"
        style={{ top: insets.top, bottom }}
      >
        <Animated.View
          className="shrink overflow-hidden border-t border-gray-600"
          style={{
            opacity: progress,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [height ?? 0, 0],
                }),
              },
            ],
          }}
          onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        >
          <BlurView
            style={StyleSheet.absoluteFill}
            intensity={20}
            tint="dark"
            blurMethod="dimezisBlurView"
            blurTarget={blurTarget}
          />
          <ScrollView
            className="grow-0 bg-gray-900/90"
            contentContainerClassName="px-4 py-4"
            contentContainerStyle={
              HAS_NATIVE_TABS && { paddingBottom: Math.max(insets.bottom, 14) }
            }
          >
            <TVFocusGuideView autoFocus style={{ gap: 7 }}>
              {items.map((item, index) => (
                <NavigationMenuItem
                  key={`mobile-menu-link-${item.path}`}
                  label={intl.formatMessage(item.message)}
                  icon={item.path === pathname ? item.activeIcon : item.icon}
                  active={item.path === pathname}
                  hasTVPreferredFocus={
                    Platform.isTV && index === preferredIndex
                  }
                  onPress={() => onNavigate(item.path)}
                />
              ))}
            </TVFocusGuideView>
          </ScrollView>
        </Animated.View>
      </View>
    </View>
  );
};

interface NavigationMenuItemProps {
  label: string;
  icon: IconComponent;
  active: boolean;
  hasTVPreferredFocus: boolean;
  onPress: () => void;
}

const NavigationMenuItem = ({
  label,
  icon: IconComponent,
  active,
  hasTVPreferredFocus,
  onPress,
}: NavigationMenuItemProps) => {
  const [isFocused, setFocused] = useState(false);

  return (
    <Pressable
      hasTVPreferredFocus={hasTVPreferredFocus}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className={`flex-row items-center gap-2 rounded-md border-2 px-2 py-2 active:bg-white/10 ${
        isFocused ? 'border-white bg-white/10' : 'border-transparent'
      }`}
    >
      <IconComponent
        color={active ? tintColor : menuTextColor}
        width={20}
        height={20}
      />
      <ThemedText
        className={`font-semibold ${
          active ? 'text-indigo-500' : 'text-gray-100'
        }`}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
};
