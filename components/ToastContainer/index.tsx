import Constants from 'expo-constants';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { resolveValue, useToaster } from 'react-hot-toast/headless';
import { useWindowDimensions, View } from 'react-native';

// A React Native Modal opens in its own native window, above the root view and
// the toasts it renders: each visible Modal hosts its own container (see
// Common/NativeModal), and only the most recently shown one renders the toasts,
// the root container when no Modal is visible.
let modalHosts: symbol[] = [];
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const setModalHosts = (hosts: symbol[]) => {
  modalHosts = hosts;
  listeners.forEach((listener) => listener());
};

const ToastList = () => {
  const { toasts, handlers } = useToaster();
  const { width } = useWindowDimensions();
  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
      }}
      pointerEvents="box-none"
    >
      {toasts.map((t) => (
        <View
          key={t.id}
          style={{
            position: 'absolute',
            top: handlers.calculateOffset(t, { reverseOrder: false }),
            left: 0,
            right: 0,
            zIndex: t.visible ? 9999 : undefined,
            alignItems: 'center',
          }}
          pointerEvents="box-none"
        >
          <View
            onLayout={(event) =>
              handlers.updateHeight(t.id, event.nativeEvent.layout.height)
            }
            style={{
              margin: Constants.statusBarHeight + 10,
              width: Math.min(width - 40, 384),
            }}
          >
            {resolveValue(t.message, t)}
          </View>
        </View>
      ))}
    </View>
  );
};

interface ToastContainerProps {
  /** Set when the container is rendered in a Modal: whether it is shown */
  modalVisible?: boolean;
}

export default function ToastContainer({ modalVisible }: ToastContainerProps) {
  const [id] = useState(() => Symbol('ToastContainer'));
  const inModal = modalVisible !== undefined;

  useEffect(() => {
    if (!modalVisible) {
      return;
    }
    setModalHosts([...modalHosts, id]);
    return () => setModalHosts(modalHosts.filter((host) => host !== id));
  }, [id, modalVisible]);

  const active = useSyncExternalStore(subscribe, () =>
    inModal ? modalHosts[modalHosts.length - 1] === id : !modalHosts.length
  );

  return active ? <ToastList /> : null;
}
