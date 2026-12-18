import ExpoCheckbox, { type CheckboxProps } from 'expo-checkbox';
import { useState } from 'react';

const Checkbox = ({ value, onFocus, onBlur, ...props }: CheckboxProps) => {
  const [isFocused, setFocused] = useState(false);

  return (
    <ExpoCheckbox
      value={value}
      hitSlop={10}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={isFocused ? { borderColor: '#4f46e5', borderWidth: 2 } : {}}
      color={isFocused ? '#6366f1' : value ? '#4f46e5' : '#ffffff'}
      {...props}
    />
  );
};

export default Checkbox;
