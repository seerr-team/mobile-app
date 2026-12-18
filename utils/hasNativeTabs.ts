import { Platform } from 'react-native';

// on iPad and Apple TV, the native tab bar would overlap our search bar
export const HAS_NATIVE_TABS =
  Platform.OS === 'ios' && !Platform.isPad && !Platform.isTV;
