import TvSelect from '@app/components/Common/SimpleSelect/TvSelect';
import ThemedText from '@app/components/Common/ThemedText';
import { dropdownContainerMargins } from '@app/utils/dropdownHelpers';
import { ChevronDown } from '@nandorojo/heroicons/24/solid';
import { useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Dropdown, type IDropdownRef } from 'react-native-element-dropdown';

export type BaseOption = { label: string; value: string };

export interface SimpleSelectProps<T extends BaseOption = BaseOption> {
  data: T[];
  value: T | string | null | undefined;
  onChange: (value: T) => void;
  placeholder?: string;
  renderItem?: (item: T, selected?: boolean) => React.ReactElement | null;
  disabled?: boolean;
  style?: object;
}

function DropdownSelect<T extends BaseOption>({
  data,
  value,
  onChange,
  placeholder,
  renderItem,
  disabled,
  style,
}: SimpleSelectProps<T>) {
  const [isFocused, setIsFocused] = useState(false);
  const dropdownRef = useRef<IDropdownRef>(null);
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
        onChange={onChange}
        disable={disabled}
        placeholder={placeholder}
        labelField="label"
        valueField="value"
        autoScroll={false}
        renderRightIcon={() => (
          <ChevronDown color="#6b7280" width={20} height={20} />
        )}
        style={{
          backgroundColor: '#374151',
          borderWidth: 1,
          borderRadius: 6,
          borderColor: isFocused ? '#3b82f6' : '#6b7280',
          paddingRight: 8,
          ...style,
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
        renderItem={
          renderItem
            ? renderItem
            : (item) => (
                <View
                  style={{
                    padding: 8,
                  }}
                >
                  <ThemedText>{item.label}</ThemedText>
                </View>
              )
        }
      />
    </Pressable>
  );
}

export default Platform.isTV ? TvSelect : DropdownSelect;
