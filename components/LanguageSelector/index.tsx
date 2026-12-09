import ThemedText from '@app/components/Common/ThemedText';
import TvDropdown from '@app/components/Common/TvDropdown';
import useServerUrl from '@app/hooks/useServerUrl';
import { dropdownContainerMargins } from '@app/utils/dropdownHelpers';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import { ChevronDown, XMark } from '@nandorojo/heroicons/24/outline';
import type { Language } from '@server/lib/settings';
import { sortBy } from 'lodash';
import { useMemo, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Pressable, View } from 'react-native';
import {
  type IMultiSelectRef,
  MultiSelect,
} from 'react-native-element-dropdown';
import useSWR from 'swr';

const messages = getSeerrMessages('components.LanguageSelector');
const filterMessages = getSeerrMessages('components.Discover.FilterSlideover');

type OptionType = {
  value: string;
  label: string;
  isFixed?: boolean;
};

interface LanguageSelectorProps {
  value?: string;
  setFieldValue: (property: string, value: string) => void;
  serverValue?: string;
  isUserSettings?: boolean;
  isDisabled?: boolean;
  fieldName?: string;
}

const LanguageSelector = ({
  value,
  setFieldValue,
  serverValue,
  isUserSettings = false,
  isDisabled,
  fieldName = 'originalLanguage',
}: LanguageSelectorProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const { data: languages } = useSWR<Language[]>(
    `${serverUrl}/api/v1/languages`
  );
  const [isFocused, setIsFocused] = useState(false);
  const dropdownRef = useRef<IMultiSelectRef>(null);
  const [search, setSearch] = useState(''); // tv only

  const sortedLanguages = useMemo(() => {
    languages?.forEach((language) => {
      language.name =
        intl.formatDisplayName(language.iso_639_1, {
          type: 'language',
          fallback: 'none',
        }) ?? language.english_name;
    });

    return sortBy(languages, 'name');
  }, [intl, languages]);

  const languageName = (languageCode: string) =>
    sortedLanguages?.find((language) => language.iso_639_1 === languageCode)
      ?.name ?? languageCode;

  const options: OptionType[] =
    sortedLanguages?.map((language) => ({
      label: language.name,
      value: language.iso_639_1,
    })) ?? [];

  const allLanguagesLabel = intl.formatMessage(
    messages.originalLanguageDefault
  );

  // The default (server language in user settings, all languages otherwise)
  // is shown as the placeholder rather than as a selected item
  const defaultLabel = isUserSettings
    ? intl.formatMessage(messages.languageServerDefault, {
        language: serverValue
          ? serverValue
              .split('|')
              .map((value) => languageName(value))
              .reduce((prev, curr) =>
                intl.formatMessage(globalMessages.delimitedlist, {
                  a: prev,
                  b: curr,
                })
              )
          : allLanguagesLabel,
      })
    : allLanguagesLabel;

  if (isUserSettings) {
    options.unshift({
      value: 'all',
      label: allLanguagesLabel,
      isFixed: true,
    });
  }

  const selectedValues =
    isUserSettings && value === 'all'
      ? ['all']
      : !value || value === 'server'
        ? []
        : value
            .split('|')
            .filter((code) =>
              sortedLanguages?.some((lang) => lang.iso_639_1 === code)
            );

  const placeholder =
    selectedValues.length === 0
      ? defaultLabel
      : intl.formatMessage(filterMessages.originalLanguage);

  const handleChange = (selected: string[]) => {
    if (selected.length === 0) {
      return setFieldValue(fieldName, '');
    }

    if (selected.every((v) => v === 'all')) {
      return setFieldValue(fieldName, isUserSettings ? 'all' : '');
    }

    setFieldValue(fieldName, selected.filter((v) => v !== 'all').join('|'));
  };

  if (Platform.isTV) {
    const query = search.trim().toLowerCase();

    return (
      <TvDropdown
        items={options
          .filter((option) => option.label.toLowerCase().includes(query))
          .map((option) => {
            const selected = selectedValues.includes(option.value);

            return {
              key: option.value,
              label: option.label,
              selected,
              onPress: () =>
                handleChange(
                  selected
                    ? selectedValues.filter((v) => v !== option.value)
                    : [...selectedValues, option.value]
                ),
            };
          })}
        placeholder={placeholder}
        search={{ value: search, onChangeText: setSearch, placeholder }}
        onClose={() => setSearch('')}
        chips={selectedValues.map(
          (v) => options.find((option) => option.value === v)?.label ?? v
        )}
        disabled={isDisabled}
      />
    );
  }

  return (
    <Pressable
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      onPress={() => dropdownRef.current?.open()}
      focusable
    >
      <MultiSelect
        ref={dropdownRef}
        data={options}
        alwaysRenderSelectedItem
        labelField="label"
        valueField="value"
        value={selectedValues}
        placeholder={placeholder}
        onChange={handleChange}
        disable={isDisabled}
        renderRightIcon={() => (
          <ChevronDown color="#6b7280" width={20} height={20} />
        )}
        style={{
          backgroundColor: '#374151',
          borderWidth: 1,
          borderRadius: 6,
          borderColor: isFocused ? '#3b82f6' : '#6b7280',
          paddingRight: 8,
          marginBottom: 4,
        }}
        containerStyle={{
          ...dropdownContainerMargins(4),
          backgroundColor: '#1f2937',
          borderWidth: 1,
          borderRadius: 6,
          borderColor: isFocused ? '#3b82f6' : '#6b7280',
        }}
        activeColor="#4f46e5"
        selectedTextStyle={{
          color: '#ffffff',
          fontSize: 12,
          marginLeft: 12,
          lineHeight: 32,
        }}
        placeholderStyle={{
          color: '#6b7280',
          fontSize: 12,
          marginLeft: 12,
          lineHeight: 32,
        }}
        renderItem={(item) => (
          <View
            style={{
              padding: 8,
            }}
          >
            <ThemedText>{item.label}</ThemedText>
          </View>
        )}
        renderSelectedItem={(item, unSelect) => (
          <Pressable onPress={() => unSelect && unSelect(item)}>
            <View className="mt-1 flex flex-row items-center gap-2 rounded border border-gray-500 bg-gray-800 px-2 py-1">
              <ThemedText className="text-xs">{item.label}</ThemedText>
              <XMark color="#ffffff" width={15} height={15} />
            </View>
          </Pressable>
        )}
      />
    </Pressable>
  );
};

export default LanguageSelector;
