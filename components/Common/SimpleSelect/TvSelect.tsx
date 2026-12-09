import type {
  BaseOption,
  SimpleSelectProps,
} from '@app/components/Common/SimpleSelect';
import TvDropdown from '@app/components/Common/TvDropdown';

export default function TvSelect<T extends BaseOption>({
  data,
  value,
  onChange,
  placeholder,
  renderItem,
  disabled,
  style,
}: SimpleSelectProps<T>) {
  const selectedValue = typeof value === 'string' ? value : value?.value;
  const selectedItem = data.find((item) => item.value === selectedValue);

  return (
    <TvDropdown
      label={selectedItem?.label}
      placeholder={placeholder}
      disabled={disabled}
      style={style}
      items={data.map((item, index) => {
        const selected = item === selectedItem;

        return {
          key: `${item.value}-${index}`,
          label: item.label,
          selected,
          onPress: () => onChange(item),
          content: renderItem?.(item, selected),
        };
      })}
    />
  );
}
