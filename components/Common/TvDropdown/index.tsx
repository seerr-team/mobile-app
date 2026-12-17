import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import Modal from '@app/components/Common/NativeModal';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import { ChevronDown } from '@nandorojo/heroicons/24/solid';
import { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type LayoutRectangle,
  type ScrollViewInstance,
  type ViewInstance,
} from 'react-native';

const MARGIN = 4;
const MIN_ROOM_BELOW = 100;

export interface TvDropdownItem {
  key: string;
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Replaces the label in the list */
  content?: React.ReactNode;
}

export interface TvDropdownSearch {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

interface TvDropdownProps {
  items: TvDropdownItem[];
  /** Text of the closed select, the placeholder is shown without it */
  label?: string;
  placeholder?: string;
  /** Left of the label */
  icon?: React.ReactNode;
  /** Selected values of a multi select, shown under the select */
  chips?: string[];
  /** Search input above the list */
  search?: TvDropdownSearch;
  /** The items are being loaded */
  loading?: boolean;
  /** Shown when there are no items */
  emptyMessage?: string | null;
  onClose?: () => void;
  disabled?: boolean;
  style?: object;
}

interface OptionProps {
  selected: boolean;
  hasTVPreferredFocus: boolean;
  onFocus: () => void;
  onPress: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
  children: React.ReactNode;
}

const Option = ({
  selected,
  hasTVPreferredFocus,
  onFocus,
  onPress,
  onLayout,
  children,
}: OptionProps) => {
  const [isFocused, setFocused] = useState(false);

  return (
    <Pressable
      hasTVPreferredFocus={hasTVPreferredFocus}
      onFocus={() => {
        setFocused(true);
        onFocus();
      }}
      onBlur={() => setFocused(false)}
      onPress={onPress}
      onLayout={onLayout}
      className={`rounded-md border-2 ${
        isFocused ? 'border-white' : 'border-transparent'
      } ${selected ? 'bg-indigo-600' : isFocused ? 'bg-white/10' : ''}`}
    >
      {children}
    </Pressable>
  );
};

type MenuProps = Pick<
  TvDropdownProps,
  'items' | 'search' | 'loading' | 'emptyMessage'
> & {
  onSelect: (item: TvDropdownItem) => void;
};

// Mounted on each opening (RN Modal unmounts hidden children), so that the
// initial focus is given once per opening
const Menu = ({
  items,
  search,
  loading,
  emptyMessage,
  onSelect,
}: MenuProps) => {
  // hasTVPreferredFocus takes the focus whenever a view is created with it:
  // once something has the focus, options loaded by a search must not take
  // it from the search input
  const [hasFocus, setHasFocus] = useState(false);
  const preferredItem = items.find((item) => item.selected) ?? items[0];

  // The preferred option takes the focus before it is laid out, when Android
  // can't scroll to it yet (RN's ScrollView skips the scroll of the native
  // ScrollView's layout): center it once both sizes are known
  const scrollRef = useRef<ScrollViewInstance>(null);
  const initialScroll = useRef<{
    viewportHeight?: number;
    item?: LayoutRectangle;
    done?: boolean;
  }>({});
  const scrollToPreferredItem = () => {
    const { viewportHeight, item, done } = initialScroll.current;
    if (done || viewportHeight === undefined || !item) {
      return;
    }
    initialScroll.current.done = true;
    scrollRef.current?.scrollTo({
      y: Math.max(0, item.y - (viewportHeight - item.height) / 2),
      animated: false,
    });
  };

  return (
    <>
      {search && (
        <View className="p-2">
          <TextInput
            value={search.value}
            onChangeText={search.onChangeText}
            placeholder={search.placeholder}
            autoCorrect={false}
            autoCapitalize="none"
            // nothing to pick yet: the search is the only way forward
            autoFocus={!items.length && !loading}
            onFocus={() => setHasFocus(true)}
          />
        </View>
      )}
      {items.length > 0 ? (
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          onLayout={(event) => {
            initialScroll.current.viewportHeight =
              event.nativeEvent.layout.height;
            scrollToPreferredItem();
          }}
        >
          {items.map((item) => (
            <Option
              key={item.key}
              selected={item.selected}
              hasTVPreferredFocus={!hasFocus && item === preferredItem}
              onFocus={() => setHasFocus(true)}
              onPress={() => onSelect(item)}
              onLayout={
                item === preferredItem
                  ? (event) => {
                      initialScroll.current.item = event.nativeEvent.layout;
                      scrollToPreferredItem();
                    }
                  : undefined
              }
            >
              {item.content ?? (
                <ThemedText className="p-2">{item.label}</ThemedText>
              )}
            </Option>
          ))}
        </ScrollView>
      ) : loading ? (
        <View className="p-2">
          <LoadingSpinner size={20} />
        </View>
      ) : emptyMessage ? (
        <ThemedText className="p-2 text-center text-gray-400">
          {emptyMessage}
        </ThemedText>
      ) : null}
    </>
  );
};

/**
 * Select for TV remotes, as react-native-element-dropdown can't be used with a
 * D-pad: its backdrop takes the focus and wraps the options. A press opens the
 * options in a modal anchored to the select, and picking one closes it, like
 * react-select on the web (closeMenuOnSelect), multi selects included.
 */
export default function TvDropdown({
  items,
  label,
  placeholder,
  icon,
  chips,
  search,
  loading,
  emptyMessage,
  onClose,
  disabled,
  style,
}: TvDropdownProps) {
  const { height: windowHeight } = useWindowDimensions();
  const selectRef = useRef<ViewInstance>(null);
  const [isFocused, setFocused] = useState(false);
  const [layout, setLayout] = useState<LayoutRectangle | null>(null);

  const roomBelow = layout ? windowHeight - layout.y - layout.height : 0;
  // A menu with a search opens toward the larger side: the TV keyboard covers
  // the bottom half of the screen, and the results come in as the user types
  const openUpward =
    !!layout &&
    layout.y > roomBelow &&
    (!!search || roomBelow < MIN_ROOM_BELOW);

  const close = () => {
    setLayout(null);
    onClose?.();
  };

  return (
    <View>
      <Pressable
        ref={selectRef}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPress={() =>
          selectRef.current?.measureInWindow((x, y, width, height) =>
            setLayout({ x, y, width, height })
          )
        }
        className={`flex-row items-center justify-between rounded-md border bg-gray-700 pr-2 ${
          isFocused || layout ? 'border-blue-500' : 'border-gray-500'
        }`}
        style={style}
      >
        {icon}
        <ThemedText
          className={`flex-1 text-sm leading-9 ${icon ? '' : 'ml-3.5'} ${
            label ? '' : 'text-gray-500'
          }`}
          numberOfLines={1}
        >
          {label ?? placeholder}
        </ThemedText>
        <ChevronDown color="#6b7280" width={20} height={20} />
      </Pressable>
      {!!chips?.length && (
        <View className="flex flex-row flex-wrap">
          {chips.map((chip, index) => (
            <View
              key={`${chip}-${index}`}
              className="mr-2 mt-2 rounded border border-gray-500 bg-gray-800 px-2 py-1"
            >
              <ThemedText className="text-xs">{chip}</ThemedText>
            </View>
          ))}
        </View>
      )}
      <Modal
        visible={!!layout}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={close}
      >
        {layout && (
          <View
            className="absolute overflow-hidden rounded-md border border-blue-500 bg-gray-800"
            style={{
              left: layout.x,
              width: layout.width,
              ...(openUpward
                ? {
                    bottom: windowHeight - layout.y + MARGIN,
                    maxHeight: layout.y - 2 * MARGIN,
                  }
                : {
                    top: layout.y + layout.height + MARGIN,
                    maxHeight: roomBelow - 2 * MARGIN,
                  }),
            }}
          >
            <Menu
              items={items}
              search={search}
              loading={loading}
              emptyMessage={emptyMessage}
              onSelect={(item) => {
                close();
                item.onPress();
              }}
            />
          </View>
        )}
      </Modal>
    </View>
  );
}
