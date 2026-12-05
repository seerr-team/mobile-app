// tvOS builds run iOS autolinking with EXPO_TV=1. tvOS has no UIDatePicker and
// the RNDateTimePicker podspec doesn't declare it: CocoaPods skips the pod, but
// codegen would still register its component class, which is nil on tvOS and
// crashes the app at launch. Android always builds with EXPO_TV=1 and keeps the
// picker (Android TV has the date dialog).
const isTV = process.env.EXPO_TV === '1';

module.exports = {
  dependencies: isTV
    ? {
        '@react-native-community/datetimepicker': {
          platforms: { ios: null },
        },
      }
    : {},
};
