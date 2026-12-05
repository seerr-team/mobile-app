import Modal from '@app/components/Common/Modal';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import globalMessages from '@app/utils/globalMessages';
import { Calendar, XMark } from '@nandorojo/heroicons/24/outline';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Pressable, View } from 'react-native';
import { twMerge } from 'tailwind-merge';

interface DateInputProps {
  /** Date formatted as YYYY-MM-DD */
  value?: string | null;
  onChange: (value?: string) => void;
  placeholder?: string;
}

// Formats the typed digits as YYYY-MM-DD
const formatDate = (text: string) => {
  const digits = text.replace(/\D/g, '').slice(0, 8);

  return [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)]
    .filter(Boolean)
    .join('-');
};

const isValidDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  !isNaN(Date.parse(date)) &&
  new Date(date).toISOString().slice(0, 10) === date;

// Reads YYYY-MM-DD as a local date: Date.parse reads it as UTC midnight,
// which is the previous day west of UTC.
const parseDate = (value?: string | null) => {
  if (!value || !isValidDate(value)) {
    return undefined;
  }

  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const toDateString = (date: Date) =>
  [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

const ClearButton = ({ onPress }: { onPress: () => void }) => (
  <Pressable
    className="absolute right-2"
    accessibilityLabel="Clear"
    hitSlop={8}
    onPress={onPress}
  >
    <XMark color="#9ca3af" width={20} height={20} />
  </Pressable>
);

/**
 * Native date picker: the system dialog on Android, the inline calendar in a
 * modal on iOS (a compact UIDatePicker can't show an empty value).
 */
const NativeDateInput = ({
  value,
  onChange,
  placeholder = 'YYYY-MM-DD',
}: DateInputProps) => {
  const intl = useIntl();
  const [isFocused, setIsFocused] = useState(false);
  // iOS: the date shown in the open modal, sent once the modal is closed
  const [sheet, setSheet] = useState<{ date: Date; changed: boolean }>();
  const date = parseDate(value);

  const select = (selected: Date) => {
    const dateString = toDateString(selected);

    if (dateString !== value) {
      onChange(dateString);
    }
  };

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: date ?? new Date(),
        mode: 'date',
        onValueChange: (_event, selected) => select(selected),
      });
    } else {
      setSheet({ date: date ?? new Date(), changed: false });
    }
  };

  const close = () => {
    if (sheet?.changed) {
      select(sheet.date);
    }
    setSheet(undefined);
  };

  return (
    <View className="relative justify-center">
      <Pressable
        className={twMerge(
          'h-10 w-full justify-center rounded-md border border-gray-500 bg-gray-700 pl-4 pr-9',
          isFocused && 'border-blue-500'
        )}
        accessibilityRole="button"
        onPress={open}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      >
        <ThemedText
          numberOfLines={1}
          className={twMerge('text-sm leading-5', !value && 'text-gray-500')}
        >
          {date
            ? intl.formatDate(date, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })
            : value || placeholder}
        </ThemedText>
      </Pressable>
      {value ? (
        <ClearButton onPress={() => onChange(undefined)} />
      ) : (
        <View className="absolute right-2" pointerEvents="none">
          <Calendar color="#9ca3af" width={20} height={20} />
        </View>
      )}
      {Platform.OS === 'ios' && (
        <Modal
          show={!!sheet}
          onCancel={close}
          cancelText={intl.formatMessage(globalMessages.close)}
        >
          {sheet && (
            <View className="items-center">
              <DateTimePicker
                value={sheet.date}
                mode="date"
                display="inline"
                themeVariant="dark"
                accentColor="#6366f1"
                locale={intl.locale}
                onValueChange={(_event, selected) =>
                  setSheet({ date: selected, changed: true })
                }
              />
            </View>
          )}
        </Modal>
      )}
    </View>
  );
};

/**
 * tvOS has no UIDatePicker: the date is typed as YYYY-MM-DD and is only sent
 * once it is complete and valid.
 */
const TypedDateInput = ({
  value,
  onChange,
  placeholder = 'YYYY-MM-DD',
}: DateInputProps) => {
  const [text, setText] = useState(value ?? '');
  const [prevValue, setPrevValue] = useState(value);

  if (value !== prevValue) {
    setPrevValue(value);
    setText(value ?? '');
  }

  const commit = (date: string) => {
    if (!date) {
      if (value) {
        onChange(undefined);
      }
    } else if (isValidDate(date)) {
      if (date !== value) {
        onChange(date);
      }
    } else {
      setText(value ?? '');
    }
  };

  return (
    <View className="relative justify-center">
      <TextInput
        className="pr-9"
        value={text}
        placeholder={placeholder}
        keyboardType="number-pad"
        maxLength={10}
        onChangeText={(input) => {
          const date = formatDate(input);
          setText(date);

          if (isValidDate(date)) {
            commit(date);
          }
        }}
        onEndEditing={() => commit(text)}
      />
      {!!text && (
        <ClearButton
          onPress={() => {
            setText('');
            commit('');
          }}
        />
      )}
    </View>
  );
};

/**
 * Mobile replacement for the web date picker
 * (@seerr-team/react-tailwindcss-datepicker, as a single date).
 */
const DateInput = (props: DateInputProps) =>
  Platform.OS === 'ios' && Platform.isTV ? (
    <TypedDateInput {...props} />
  ) : (
    <NativeDateInput {...props} />
  );

export default DateInput;
