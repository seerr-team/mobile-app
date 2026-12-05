import { StatusBar } from 'react-native';

// react-native-element-dropdown adds StatusBar.currentHeight to the measured
// position of its trigger, as if the window started below the status bar.
// The app is edge-to-edge on Android (edgeToEdgeEnabled), so windows already
// include it and the list opens one status bar too low: cancel it out.
// marginTop applies when the list opens downward, marginBottom upward.
// StatusBar.currentHeight is undefined on iOS.
const statusBarHeight = StatusBar.currentHeight ?? 0;

export const dropdownContainerMargins = (margin: number) => ({
  marginTop: margin - statusBarHeight,
  marginBottom: margin + statusBarHeight,
});
