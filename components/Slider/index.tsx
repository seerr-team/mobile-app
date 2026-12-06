import ThemedText from '@app/components/Common/ThemedText';
import TitleCard from '@app/components/TitleCard';
import globalMessages from '@app/utils/globalMessages';
import React from 'react';
import { useIntl } from 'react-intl';
import { FlatList, TVFocusGuideView, View } from 'react-native';

interface SliderProps {
  sliderKey: string;
  items?: React.JSX.Element[];
  isLoading: boolean;
  isEmpty?: boolean;
  emptyMessage?: React.ReactNode;
  placeholder?: React.ReactNode;
}

const Slider = ({
  sliderKey,
  items,
  isLoading,
  isEmpty = false,
  emptyMessage,
  placeholder = <TitleCard.Placeholder />,
}: SliderProps) => {
  const intl = useIntl();

  return (
    <TVFocusGuideView autoFocus>
      <FlatList
        keyboardShouldPersistTaps="handled"
        horizontal
        data={isLoading ? [...Array(10)] : items}
        keyExtractor={(item, index) =>
          isLoading ? `placeholder-${index}` : `${sliderKey}-${index}`
        }
        renderItem={({ item }) => (
          <View className="inline-block px-2 align-top">
            {isLoading ? placeholder : item}
          </View>
        )}
        ListEmptyComponent={
          isEmpty ? (
            <View className="mb-16 mt-16 px-2">
              <ThemedText className="text-center font-medium text-gray-400">
                {emptyMessage
                  ? emptyMessage
                  : intl.formatMessage(globalMessages.noresults)}
              </ThemedText>
            </View>
          ) : undefined
        }
        className="-my-2"
        contentContainerClassName="px-2 py-2"
        initialNumToRender={5}
        maxToRenderPerBatch={3}
        windowSize={5}
      />
    </TVFocusGuideView>
  );
};

export default Slider;
