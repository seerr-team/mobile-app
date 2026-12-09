import Flag from '@app/components/Common/Flag';
import ThemedText from '@app/components/Common/ThemedText';
import TvDropdown from '@app/components/Common/TvDropdown';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import { dropdownContainerMargins } from '@app/utils/dropdownHelpers';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { ChevronDown } from '@nandorojo/heroicons/24/solid';
import type { Region } from '@server/lib/settings';
import { countries } from 'country-flag-icons';
import { sortBy } from 'lodash';
import { useMemo, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Pressable, View } from 'react-native';
import { Dropdown, type IDropdownRef } from 'react-native-element-dropdown';
import useSWR from 'swr';

const messages = getSeerrMessages('components.RegionSelector');

interface RegionSelectorProps {
  value: string;
  name: string;
  isUserSetting?: boolean;
  disableAll?: boolean;
  watchProviders?: boolean;
  regionType?: 'discover' | 'streaming';
  onChange?: (fieldName: string, region: string) => void;
}

const RegionSelector = ({
  name,
  value,
  isUserSetting = false,
  disableAll = false,
  watchProviders = false,
  regionType = 'discover',
  onChange,
}: RegionSelectorProps) => {
  const serverUrl = useServerUrl();
  const { currentSettings } = useSettings();
  const intl = useIntl();
  const { data: regions } = useSWR<Region[]>(
    watchProviders
      ? `${serverUrl}/api/v1/watchproviders/regions`
      : `${serverUrl}/api/v1/regions`
  );
  const [isFocused, setIsFocused] = useState(false);
  const dropdownRef = useRef<IDropdownRef>(null);

  const allRegion: Region = useMemo(
    () => ({
      iso_3166_1: 'all',
      english_name: 'All',
    }),
    []
  );

  const sortedRegions = useMemo(() => {
    regions?.forEach((region) => {
      region.name = region.name || region.english_name;
      // region.name = region.name
      //   ? `${getUnicodeFlagIcon(region.iso_3166_1)} ${region.name}`
      //   : `${getUnicodeFlagIcon(region.iso_3166_1)} ${region.english_name}`;
      // intl.formatDisplayName(region.iso_3166_1, {
      //   type: 'region',
      //   fallback: 'none',
      // }) ?? region.english_name;
    });

    return sortBy(regions, 'name');
  }, [regions]);

  const regionName = (regionCode: string) =>
    sortedRegions?.find((region) => region.iso_3166_1 === regionCode)?.name ??
    regionCode;

  const regionValue =
    regionType === 'discover'
      ? currentSettings.discoverRegion
      : currentSettings.streamingRegion;

  const hasSelectedFlag =
    (!!value && countries.includes(value)) ||
    (isUserSetting &&
      !value &&
      !!regionValue &&
      countries.includes(regionValue));

  const handleRegionSelect = (region: Region | null) => {
    onChange?.(name, region?.iso_3166_1 ?? '');
  };

  const data: { label: string; value: string | null; flag?: string }[] =
    // isUserSetting && !disableAll
    //   ? [allRegion, ...(sortedRegions ?? [])]
    //   : sortedRegions
    [
      ...(isUserSetting
        ? [
            {
              label: intl.formatMessage(messages.regionServerDefault, {
                region: regionValue
                  ? regionName(regionValue)
                  : intl.formatMessage(messages.regionDefault),
              }),
              value: null,
              flag: regionValue,
            },
          ]
        : []),
      ...(!disableAll
        ? [
            {
              label: intl.formatMessage(messages.regionDefault),
              value: isUserSetting ? 'all' : null,
              flag: undefined,
            },
          ]
        : []),
      ...sortedRegions.map((region) => ({
        label: region.name ?? region.english_name,
        value: region.iso_3166_1,
        flag: region.iso_3166_1,
      })),
    ];

  const handleItemSelect = (item: (typeof data)[number]) => {
    if (item.value === 'all') {
      handleRegionSelect(allRegion);
    } else {
      const matchedRegion = regions?.find(
        (region) => region.iso_3166_1 === item.value
      );
      handleRegionSelect(matchedRegion ?? null);
    }
  };

  const placeholder = intl.formatMessage(messages.regionServerDefault, {
    region: regionValue
      ? regionName(regionValue)
      : intl.formatMessage(messages.regionDefault),
  });

  const renderItem = (item: (typeof data)[number]) => (
    <View
      style={{
        padding: 8,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <View className="mr-2">
        <Flag
          className={
            item.flag && countries.includes(item.flag)
              ? `text-base flag:${item.flag}`
              : 'pr-6'
          }
        />
      </View>
      <ThemedText>{item.label}</ThemedText>
    </View>
  );

  const selectedFlag = hasSelectedFlag ? (
    <View className="ml-3 mr-2 h-4 overflow-hidden">
      <Flag className={`text-base flag:${value || regionValue}`} />
    </View>
  ) : null;

  if (Platform.isTV) {
    // The default entry (null) stands for an empty value
    const isSelected = (item: (typeof data)[number]) =>
      (item.value ?? '') === (value ?? '');

    return (
      <TvDropdown
        items={data.map((item) => ({
          key: item.value ?? '',
          label: item.label,
          selected: isSelected(item),
          onPress: () => handleItemSelect(item),
          content: renderItem(item),
        }))}
        label={data.find(isSelected)?.label}
        placeholder={placeholder}
        icon={selectedFlag ?? undefined}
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
      <Dropdown
        ref={dropdownRef}
        data={data}
        value={value}
        onChange={handleItemSelect}
        labelField="label"
        valueField="value"
        autoScroll={false}
        renderLeftIcon={() => selectedFlag}
        renderRightIcon={() => (
          <ChevronDown color="#6b7280" width={20} height={20} />
        )}
        style={{
          backgroundColor: '#374151',
          borderWidth: 1,
          borderRadius: 6,
          borderColor: isFocused ? '#3b82f6' : '#6b7280',
          paddingRight: 8,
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
          marginLeft: hasSelectedFlag ? 0 : 12,
          lineHeight: 32,
        }}
        placeholderStyle={{
          color: '#6b7280',
          fontSize: 12,
          marginLeft: hasSelectedFlag ? 0 : 12,
          lineHeight: 32,
        }}
        renderItem={renderItem}
        placeholder={placeholder}
      />
    </Pressable>
  );
};

export default RegionSelector;
