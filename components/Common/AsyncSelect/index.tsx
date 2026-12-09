import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import TvDropdown from '@app/components/Common/TvDropdown';
import useDebouncedState from '@app/hooks/useDebouncedState';
import { dropdownContainerMargins } from '@app/utils/dropdownHelpers';
import { ChevronDown, XMark } from '@nandorojo/heroicons/24/outline';
import uniqBy from 'lodash.uniqby';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import {
  Dropdown,
  type IDropdownRef,
  type IMultiSelectRef,
  MultiSelect,
} from 'react-native-element-dropdown';

export type MultiValue<Option> = readonly Option[];
export type SingleValue<Option> = Option | null;

type BaseOption = {
  label: string;
  value: number | string;
};

type Item<Option> = {
  label: string;
  value: string;
  option: Option;
};

interface AsyncSelectProps<Option extends BaseOption> {
  isMulti?: boolean;
  isDisabled?: boolean;
  isClearable?: boolean;
  value?: MultiValue<Option> | SingleValue<Option>;
  defaultValue?: MultiValue<Option> | SingleValue<Option>;
  defaultOptions?: boolean;
  cacheOptions?: boolean;
  loadOptions: (inputValue: string) => Promise<Option[]>;
  noOptionsMessage?: (obj: { inputValue: string }) => string | null;
  placeholder?: string;
  onChange: (value: MultiValue<Option> | SingleValue<Option>) => void;
}

const toArray = <Option,>(
  value: MultiValue<Option> | SingleValue<Option> | undefined
): readonly Option[] => {
  if (!value) {
    return [];
  }

  return Array.isArray(value)
    ? (value as readonly Option[])
    : [value as Option];
};

/**
 * Mobile counterpart of react-select's AsyncSelect (used by the web app),
 * built on react-native-element-dropdown (Common/TvDropdown on TV). Only the
 * props used by Seerr are supported.
 */
export default function AsyncSelect<Option extends BaseOption>({
  isMulti = false,
  isDisabled,
  isClearable,
  value,
  defaultValue,
  defaultOptions,
  cacheOptions,
  loadOptions,
  noOptionsMessage,
  placeholder,
  onChange,
}: AsyncSelectProps<Option>) {
  const [isFocused, setIsFocused] = useState(false);
  const dropdownRef = useRef<IDropdownRef & IMultiSelectRef>(null);
  const [internalValue, setInternalValue] = useState(() =>
    toArray(defaultValue)
  );
  const [inputValue, debouncedInputValue, setInputValue] =
    useDebouncedState('');
  const [options, setOptions] = useState<Option[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const cache = useRef(new Map<string, Option[]>());

  const selected = useMemo(
    () => (value !== undefined ? toArray(value) : internalValue),
    [value, internalValue]
  );

  useEffect(() => {
    if (!debouncedInputValue && !defaultOptions) {
      setOptions([]);
      setIsLoading(false);
      return;
    }

    const cached = cacheOptions
      ? cache.current.get(debouncedInputValue)
      : undefined;

    if (cached) {
      setOptions(cached);
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);

    loadOptions(debouncedInputValue)
      .then((results) => {
        if (!active) {
          return;
        }

        if (cacheOptions) {
          cache.current.set(debouncedInputValue, results);
        }

        setOptions(results);
      })
      .catch(() => {
        if (active) {
          setOptions([]);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
    // loadOptions is recreated on every render of the parent: only load
    // options again when the search input changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedInputValue, defaultOptions, cacheOptions]);

  // The dropdown can only render the selected values that are in its data,
  // so they are kept in it, but only the loaded options are listed.
  const [data, excludeItems] = useMemo(() => {
    const items: Item<Option>[] = uniqBy([...selected, ...options], (o) =>
      String(o.value)
    ).map((o) => ({ label: o.label, value: String(o.value), option: o }));
    const optionValues = options.map((o) => String(o.value));

    return [items, items.filter((item) => !optionValues.includes(item.value))];
  }, [selected, options]);

  const handleChange = (next: Option[]) => {
    if (value === undefined) {
      setInternalValue(next);
    }

    onChange(isMulti ? next : (next[0] ?? null));
  };

  const findOptions = (values: string[]) =>
    data.filter((item) => values.includes(item.value)).map((i) => i.option);

  const isSearching = isLoading || inputValue !== debouncedInputValue;
  const emptyMessage = noOptionsMessage?.({ inputValue });

  if (Platform.isTV) {
    const isSelected = (option: Option) =>
      selected.some((o) => String(o.value) === String(option.value));
    const optionValues = options.map((o) => String(o.value));
    // The chips can't take the focus, so without a search all the selected
    // values are listed, to be removed from the list
    const items = uniqBy(
      [
        ...(debouncedInputValue
          ? selected.filter((o) => optionValues.includes(String(o.value)))
          : selected),
        ...options,
      ],
      (o) => String(o.value)
    );

    const toggle = (option: Option) => {
      if (isMulti) {
        handleChange(
          isSelected(option)
            ? selected.filter((o) => String(o.value) !== String(option.value))
            : [...selected, option]
        );
      } else if (!isSelected(option)) {
        handleChange([option]);
      } else if (isClearable) {
        handleChange([]);
      }
    };

    return (
      <TvDropdown
        items={items.map((option) => ({
          key: String(option.value),
          label: option.label,
          selected: isSelected(option),
          onPress: () => toggle(option),
        }))}
        label={isMulti ? undefined : selected[0]?.label}
        placeholder={placeholder}
        chips={isMulti ? selected.map((o) => o.label) : undefined}
        search={{ value: inputValue, onChangeText: setInputValue, placeholder }}
        loading={isSearching}
        emptyMessage={emptyMessage}
        onClose={() => setInputValue('')}
        disabled={isDisabled}
      />
    );
  }

  const commonProps = {
    data,
    excludeItems,
    labelField: 'label' as const,
    valueField: 'value' as const,
    disable: isDisabled,
    placeholder,
    search: true,
    renderInputSearch: () => (
      <View className="p-2">
        <TextInput
          value={inputValue}
          onChangeText={setInputValue}
          placeholder={placeholder}
          autoCorrect={false}
          autoCapitalize="none"
        />
      </View>
    ),
    onBlur: () => setInputValue(''),
    flatListProps: {
      keyboardShouldPersistTaps: 'handled' as const,
      ListEmptyComponent: isSearching ? (
        <View className="p-2">
          <LoadingSpinner size={20} />
        </View>
      ) : emptyMessage ? (
        <View className="p-2">
          <ThemedText className="text-center text-gray-400">
            {emptyMessage}
          </ThemedText>
        </View>
      ) : undefined,
    },
    style: {
      backgroundColor: '#374151',
      borderWidth: 1,
      borderRadius: 6,
      borderColor: isFocused ? '#3b82f6' : '#6b7280',
      paddingRight: 8,
    },
    containerStyle: {
      ...dropdownContainerMargins(4),
      backgroundColor: '#1f2937',
      borderWidth: 1,
      borderRadius: 6,
      borderColor: isFocused ? '#3b82f6' : '#6b7280',
    },
    activeColor: '#4f46e5',
    selectedTextStyle: {
      color: '#ffffff',
      fontSize: 12,
      marginLeft: 12,
      lineHeight: 32,
    },
    placeholderStyle: {
      color: '#6b7280',
      fontSize: 12,
      marginLeft: 12,
      lineHeight: 32,
    },
    renderItem: (item: Item<Option>) => (
      <View style={{ padding: 8 }}>
        <ThemedText>{item.label}</ThemedText>
      </View>
    ),
  };

  return (
    <Pressable
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      onPress={() => dropdownRef.current?.open()}
      focusable
    >
      {isMulti ? (
        <MultiSelect
          {...commonProps}
          ref={dropdownRef}
          value={selected.map((o) => String(o.value))}
          alwaysRenderSelectedItem
          onChange={(values) => handleChange(findOptions(values))}
          renderRightIcon={() => (
            <ChevronDown color="#6b7280" width={20} height={20} />
          )}
          renderSelectedItem={(item, unSelect) => (
            <Pressable onPress={() => unSelect && unSelect(item)}>
              <View className="mr-2 mt-2 flex flex-row items-center gap-2 rounded border border-gray-500 bg-gray-800 px-2 py-1">
                <ThemedText className="text-xs">{item.label}</ThemedText>
                <XMark color="#ffffff" width={15} height={15} />
              </View>
            </Pressable>
          )}
        />
      ) : (
        <Dropdown
          {...commonProps}
          ref={dropdownRef}
          value={selected[0] ? String(selected[0].value) : null}
          onChange={(item) => handleChange([item.option])}
          renderRightIcon={() =>
            isClearable && selected.length > 0 ? (
              <Pressable onPress={() => handleChange([])} hitSlop={8}>
                <XMark color="#6b7280" width={20} height={20} />
              </Pressable>
            ) : (
              <ChevronDown color="#6b7280" width={20} height={20} />
            )
          }
        />
      )}
    </Pressable>
  );
}
