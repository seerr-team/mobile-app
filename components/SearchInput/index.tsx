import getSeerrMessages from '@app/utils/getSeerrMessages';
import { MagnifyingGlass } from '@nandorojo/heroicons/24/solid';
import { router, usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { TextInput, type TextInputInstance, View } from 'react-native';

const messages = getSeerrMessages('components.Layout.SearchInput');

const SearchInput = () => {
  const intl = useIntl();
  const inputRef = useRef<TextInputInstance>(null);
  const [searchValue, setSearchValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  // isOpen stays set after a blur with a query, the border follows the focus
  const [isFocused, setFocused] = useState(false);
  const pathname = usePathname();

  // Navigate from the change handler rather than an effect: an effect that
  // also depends on `pathname` would fire when a search result is opened and
  // send the user straight back to /search with the stale query.
  const onChangeText = (text: string) => {
    setSearchValue(text);
    if (text !== '') {
      if (pathname === '/search') {
        router.setParams({ query: text });
      } else {
        // not replace: it would unmount the tabs
        router.navigate({ pathname: '/search', params: { query: text } });
      }
    } else {
      inputRef.current?.blur();
    }
  };

  useEffect(() => {
    if (pathname !== '/search') {
      setSearchValue('');
      inputRef.current?.blur();
    }
  }, [pathname]);

  return (
    <View
      className={`flex flex-1 flex-row items-center gap-2 rounded-full border bg-gray-900 bg-opacity-80 pl-4 pr-2 transition-colors duration-300 hover:border-gray-500 ${isFocused ? 'border-white' : isOpen ? 'border-gray-500' : 'border-gray-600'}`}
      focusable={false}
    >
      <View className="pointer-events-none flex justify-center">
        <MagnifyingGlass width={20} height={20} color="#ffffff" />
      </View>
      <TextInput
        ref={inputRef}
        className="block h-12 flex-1 py-2 text-[18px] text-white placeholder:text-gray-300 focus-within:text-gray-200 focus:placeholder:text-gray-400"
        style={{ borderRadius: 24 }}
        placeholder={intl.formatMessage(messages.searchPlaceholder)}
        autoComplete="off"
        value={searchValue}
        onChangeText={onChangeText}
        onFocus={() => {
          setIsOpen(true);
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
          if (searchValue === '' && pathname === '/search') {
            setIsOpen(false);
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }
        }}
      />
    </View>
  );
};

export default SearchInput;
