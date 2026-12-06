import Alert from '@app/components/Common/Alert';
import CachedImage from '@app/components/Common/CachedImage';
import Modal from '@app/components/Common/Modal';
import ThemedText from '@app/components/Common/ThemedText';
import useServerUrl from '@app/hooks/useServerUrl';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import type { SonarrSeries } from '@server/api/servarr/sonarr';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, View } from 'react-native';
import useSWR from 'swr';

const messages = getSeerrMessages('components.RequestModal.SearchByNameModal');

interface SearchByNameModalProps {
  show: boolean;
  setTvdbId: (id: number) => void;
  tvdbId: number | undefined;
  onCancel?: () => void;
  closeModal: () => void;
  modalTitle: string;
  modalSubTitle: string;
  tmdbId: number;
  backdrop?: string;
}

const SearchByNameModal = ({
  show,
  setTvdbId,
  tvdbId,
  onCancel,
  closeModal,
  modalTitle,
  modalSubTitle,
  tmdbId,
  backdrop,
}: SearchByNameModalProps) => {
  const intl = useIntl();
  const serverUrl = useServerUrl();
  const [focusedTvdbId, setFocusedTvdbId] = useState<number | undefined>();
  const { data, error } = useSWR<SonarrSeries[]>(
    `${serverUrl}/api/v1/service/sonarr/lookup/${tmdbId}`
  );

  const handleClick = (tvdbId: number) => {
    setTvdbId(tvdbId);
  };

  if ((data ?? []).length === 0 || error) {
    return (
      <Modal
        show={show}
        loading={!data && !error}
        backgroundClickable
        onOk={onCancel}
        title={modalTitle}
        subTitle={modalSubTitle}
        okText={intl.formatMessage(globalMessages.close)}
        okButtonType="primary"
        backdrop={backdrop}
      >
        <Alert title={intl.formatMessage(messages.nomatches)} type="info" />
      </Modal>
    );
  }

  return (
    <Modal
      show={show}
      backgroundClickable
      onCancel={onCancel}
      onOk={closeModal}
      title={modalTitle}
      subTitle={modalSubTitle}
      okText={intl.formatMessage(globalMessages.next)}
      okDisabled={!tvdbId}
      okButtonType="primary"
      backdrop={backdrop}
    >
      <Alert
        title={intl.formatMessage(messages.notvdbiddescription)}
        type="info"
      />
      <View className="-m-2 flex flex-row flex-wrap pb-2">
        {data?.slice(0, 6).map((item) => (
          <View key={item.tvdbId} className="w-full p-2 md:w-1/2">
            <Pressable
              className="flex h-40 flex-col items-center justify-center rounded-xl"
              style={
                focusedTvdbId === item.tvdbId && {
                  transform: [{ scale: 1.05 }],
                  outlineWidth: 3,
                  outlineStyle: 'solid',
                  outlineColor: 'rgba(99, 102, 241, 0.7)',
                }
              }
              onFocus={() => setFocusedTvdbId(item.tvdbId)}
              onBlur={() => setFocusedTvdbId(undefined)}
              onPress={() => handleClick(item.tvdbId)}
            >
              <View
                className="flex h-40 w-full flex-row items-center overflow-hidden rounded-xl border border-gray-700 bg-gray-700/20 p-2"
                style={
                  tvdbId === item.tvdbId && {
                    outlineWidth: 3,
                    outlineStyle: 'solid',
                    outlineColor: '#6366f1',
                  }
                }
              >
                <View className="relative flex w-24 flex-none items-center self-stretch">
                  <CachedImage
                    type="tvdb"
                    src={
                      item.remotePoster ?? '/images/seerr_poster_not_found.png'
                    }
                    alt={item.title}
                    className="rounded-md"
                    style={{ width: '100%', height: '100%' }}
                    contentFit="fill"
                  />
                </View>
                <View className="flex-1 self-start p-3 text-left">
                  <ThemedText className="text-sm font-medium leading-tight text-gray-300">
                    {item.year}
                  </ThemedText>
                  <ThemedText
                    className="text-xl font-bold leading-tight text-gray-300"
                    numberOfLines={1}
                  >
                    {item.title}
                  </ThemedText>
                  {!!item.overview && (
                    <ThemedText
                      className="text-xs text-gray-400"
                      numberOfLines={5}
                    >
                      {item.overview}
                    </ThemedText>
                  )}
                </View>
              </View>
            </Pressable>
          </View>
        ))}
      </View>
    </Modal>
  );
};

export default SearchByNameModal;
