import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

let appStarted = false;
export function setAppStarted() {
  appStarted = true;
}

export function withAfterInteractions(WrappedComponent: React.ComponentType) {
  return function WithAfterInteractions(
    props: React.ComponentProps<typeof WrappedComponent>
  ) {
    const [isReady, setIsReady] = useState(!appStarted);

    useEffect(() => {
      if (isReady) {
        return;
      }
      const handle = requestIdleCallback(() => {
        setIsReady(true);
      });
      return () => cancelIdleCallback(handle);
    }, [isReady]);

    if (!isReady) {
      return (
        <View className="flex h-full items-center justify-center">
          <ActivityIndicator size="large" color="#ffffff" />
        </View>
      );
    }

    return <WrappedComponent {...props} />;
  };
}
