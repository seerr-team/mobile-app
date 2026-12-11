import LogoStacked from '@app/assets/images/logo_stacked.png';
import Button from '@app/components/Common/Button';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import Modal from '@app/components/Common/Modal';
import TextInput from '@app/components/Common/TextInput';
import ThemedText from '@app/components/Common/ThemedText';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import { setServerUrl } from '@app/store/appSettingsSlice';
import { setSettings } from '@app/store/serverSettingsSlice';
import {
  ConnectionErrorType,
  getServerSettings,
  minimumServerVersion,
  ServerConnectionError,
} from '@app/utils/serverSettings';
import { ExclamationTriangle } from '@nandorojo/heroicons/24/outline';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useDispatch } from 'react-redux';

export default function Setup() {
  const dimensions = useWindowDimensions();
  const serverUrl = useServerUrl();
  const dispatch = useDispatch();
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState<ConnectionErrorType | null>(null);
  const [errorDescription, setErrorDescription] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [inputUrl, setInputUrl] = useState<string>('');
  const settings = useSettings();

  const checkServer = useCallback(
    async (url: string) => {
      if (!url) return;
      setLoading(true);
      try {
        url = url.trim();
        if (url.endsWith('/')) {
          url = url.slice(0, -1);
        }
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
          url = `https://${url}`;
        }
        const serverSettings = await getServerSettings(url);
        await AsyncStorage.setItem('server-url', url);
        dispatch(setServerUrl(url));
        dispatch(setSettings(serverSettings));
        setError(null);
      } catch (e) {
        if (e instanceof ServerConnectionError) {
          setError(e.type);
        } else {
          setError(ConnectionErrorType.SERVER_NOT_REACHABLE);
        }
        setErrorDescription(e.message);
        setInitialized(true);
        setLoading(false);
      }
    },
    [dispatch]
  );

  useEffect(() => {
    if (serverUrl) {
      setInputUrl(serverUrl);
      checkServer(serverUrl);
    } else {
      setInitialized(true);
    }
  }, [serverUrl, checkServer]);

  useEffect(() => {
    (async () => {
      const url = await AsyncStorage.getItem('server-url');
      if (url) {
        setInputUrl(url);
      }
    })();
  }, []);

  useEffect(() => {
    if (serverUrl && settings.currentSettings) {
      router.replace('/login');
    }
  }, [serverUrl, settings.currentSettings]);

  if (!initialized) {
    return (
      <View className="flex flex-1 items-center justify-center">
        <LoadingSpinner />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="flex-grow justify-center"
      >
        <View className="relative z-40 mt-10 flex flex-col items-center px-4 sm:mx-auto sm:w-full sm:max-w-md md:mt-2">
          <View className="tv:bg-reg-500 relative w-full max-w-full">
            <Image
              style={{
                width: '100%',
                height: dimensions.height * 0.3,
              }}
              contentFit="contain"
              source={LogoStacked}
            />
          </View>
        </View>
        <View className="relative z-50 mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <ThemedText className="mt-12 text-center text-3xl font-bold md:mt-0 md:text-2xl">
            Enter the server address to continue.
          </ThemedText>
          <View className="mt-8 w-full bg-gray-800/50 px-10 py-8 sm:rounded-lg">
            <View className="">
              <ThemedText className="mb-1 text-lg font-bold text-white">
                Server address
              </ThemedText>
              <TextInput
                value={inputUrl}
                onChangeText={setInputUrl}
                placeholder="https://example.com"
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={() => checkServer(inputUrl)}
              />
              {error === ConnectionErrorType.SERVER_NOT_REACHABLE && (
                <ThemedText className="mt-1.5 text-red-500">
                  Unable to connect to server
                </ThemedText>
              )}
              {error === ConnectionErrorType.SERVER_NOT_INITIALIZED && (
                <ThemedText className="mt-1.5 text-red-500">
                  Server not initialized
                </ThemedText>
              )}
              {error === ConnectionErrorType.SERVER_NOT_SEERR && (
                <ThemedText className="mt-1.5 text-red-500">
                  Specified server is not a Seerr server
                </ThemedText>
              )}
              {errorDescription &&
                error !== ConnectionErrorType.SERVER_NOT_UPTODATE && (
                  <ThemedText className="mt-1 text-xs text-red-500">
                    {errorDescription}
                  </ThemedText>
                )}
            </View>
            <View className="mt-8 flex border-t border-gray-700 pt-5">
              <Button
                onClick={() => checkServer(inputUrl)}
                className="self-end"
                disabled={loading}
              >
                {loading ? 'Connecting...' : 'Connect'}
              </Button>
            </View>
          </View>
        </View>
      </ScrollView>
      <NotUpToDateModal
        isOpen={error === ConnectionErrorType.SERVER_NOT_UPTODATE}
        onClose={() => {
          setError(null);
          setErrorDescription(null);
        }}
      />
    </KeyboardAvoidingView>
  );
}

function NotUpToDateModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <Modal show={isOpen} onOk={onClose} title="Server Not Up-to-Date">
      <ExclamationTriangle
        width={32}
        height={32}
        color="#eab308"
        className="mb-2"
      />
      <ThemedText className="mb-4">
        The server you are trying to connect to is not up-to-date.{'\n'}
        Ask your server administrator to update it to the latest version.
      </ThemedText>
      <ThemedText className="text-sm text-gray-400">
        Minimum server version required: {minimumServerVersion}
      </ThemedText>
    </Modal>
  );
}
