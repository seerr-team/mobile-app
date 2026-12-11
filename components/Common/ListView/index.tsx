import ThemedText from '@app/components/Common/ThemedText';
import PersonCard from '@app/components/PersonCard';
import TitleCard from '@app/components/TitleCard';
import TmdbTitleCard from '@app/components/TitleCard/TmdbTitleCard';
import {
  useTopBarFadingEdge,
  useTopBarHeight,
} from '@app/context/TopBarContext';
import { Permission, useUser } from '@app/hooks/useUser';
import globalMessages from '@app/utils/globalMessages';
import { MediaStatus } from '@server/constants/media';
import type { WatchlistItem } from '@server/interfaces/api/discoverInterfaces';
import type {
  CollectionResult,
  MovieResult,
  PersonResult,
  TvResult,
} from '@server/models/Search';
import { cloneElement, useState } from 'react';
import { useIntl } from 'react-intl';
import {
  FlatList,
  Platform,
  TVFocusGuideView,
  useWindowDimensions,
  View,
} from 'react-native';

// Like the web's `repeat(auto-fill, minmax(9.375rem, 1fr))`: as many columns
// as fit with cards at least this wide, so a card (and its fixed-size badges)
// keeps about the same proportions on every screen
const MIN_CARD_WIDTH = 140;
// px-2 around the list, m-2 around each card (rem is 14 in NativeWind)
const LIST_PADDING = 14;
const CARD_MARGIN = 14;

type ListViewProps = {
  items?: (TvResult | MovieResult | PersonResult | CollectionResult)[];
  plexItems?: WatchlistItem[];
  isEmpty?: boolean;
  isLoading?: boolean;
  isReachingEnd?: boolean;
  onScrollBottom?: () => void;
  mutateParent?: () => void;
  header?: React.ReactElement;
  focusFirstItem?: boolean;
  scrollEnabled?: boolean;
  children?: React.ReactElement<{
    hasTVPreferredFocus?: boolean;
    onFocus?: () => void;
  }>[];
};

const ListView = ({
  items,
  isEmpty,
  isLoading,
  onScrollBottom,
  isReachingEnd,
  plexItems,
  mutateParent,
  header,
  focusFirstItem = false,
  scrollEnabled = true,
  children,
}: ListViewProps) => {
  const intl = useIntl();
  const topBarHeight = useTopBarHeight();
  const topBarFadingEdge = useTopBarFadingEdge();
  const { hasPermission } = useUser();
  // useVerticalScroll(onScrollBottom, !isLoading && !isEmpty && !isReachingEnd);
  const { width, height } = useWindowDimensions();
  const portrait = width < height;
  const numColumns = Math.max(
    2,
    Math.floor((width - LIST_PADDING) / (MIN_CARD_WIDTH + CARD_MARGIN))
  );
  // a lingering hasTVPreferredFocus steals focus back on remount
  const [preferFirstItem, setPreferFirstItem] = useState(
    focusFirstItem && Platform.isTV
  );
  const firstItemFocusProps = (index: number) =>
    preferFirstItem && index === 0
      ? {
          hasTVPreferredFocus: true,
          onFocus: () => setPreferFirstItem(false),
        }
      : {};

  const blocklistVisibility = hasPermission(
    [Permission.MANAGE_BLOCKLIST, Permission.VIEW_BLOCKLIST],
    { type: 'or' }
  );

  const cards = [
    ...(plexItems || []).map((title, index) => {
      return (
        <View className="m-2 flex-1" key={`${title.ratingKey}-${index}`}>
          <TmdbTitleCard
            id={title.tmdbId}
            tmdbId={title.tmdbId}
            type={title.mediaType}
            isAddedToWatchlist={true}
            canExpand
            mutateParent={mutateParent}
            {...firstItemFocusProps(index)}
          />
        </View>
      );
    }),
    ...(items || [])
      .filter((title) => {
        if (!blocklistVisibility)
          return (
            (title as TvResult | MovieResult).mediaInfo?.status !==
            MediaStatus.BLOCKLISTED
          );
        return title;
      })
      .map((title, index) => {
        let titleCard: React.ReactNode;
        const focusProps = firstItemFocusProps(
          (plexItems?.length ?? 0) + index
        );

        switch (title.mediaType) {
          case 'movie':
            titleCard = (
              <TitleCard
                key={title.id}
                id={title.id}
                isAddedToWatchlist={title.mediaInfo?.watchlists?.length ?? 0}
                image={title.posterPath}
                status={title.mediaInfo?.status}
                summary={title.overview}
                title={title.title}
                userScore={title.voteAverage}
                year={title.releaseDate}
                mediaType={title.mediaType}
                inProgress={(title.mediaInfo?.downloadStatus ?? []).length > 0}
                canExpand
                {...focusProps}
              />
            );
            break;
          case 'tv':
            titleCard = (
              <TitleCard
                key={title.id}
                id={title.id}
                isAddedToWatchlist={title.mediaInfo?.watchlists?.length ?? 0}
                image={title.posterPath}
                status={title.mediaInfo?.status}
                summary={title.overview}
                title={title.name}
                userScore={title.voteAverage}
                year={title.firstAirDate}
                mediaType={title.mediaType}
                inProgress={(title.mediaInfo?.downloadStatus ?? []).length > 0}
                canExpand
                {...focusProps}
              />
            );
            break;
          case 'collection':
            titleCard = (
              <TitleCard
                id={title.id}
                image={title.posterPath}
                summary={title.overview}
                title={title.title}
                mediaType={title.mediaType}
                canExpand
                {...focusProps}
              />
            );
            break;
          case 'person':
            titleCard = (
              <PersonCard
                personId={title.id}
                name={title.name}
                profilePath={title.profilePath}
                canExpand
                {...focusProps}
              />
            );
            break;
        }

        return (
          <View className="m-2 flex-1" key={`${title.id}-${index}`}>
            {titleCard}
          </View>
        );
      }),
    ...(children || []).map((card, index) => (
      <View className="m-2 flex-1" key={card.key ?? index}>
        {cloneElement(card, firstItemFocusProps(index))}
      </View>
    )),
  ];

  return (
    <View className="px-2">
      <TVFocusGuideView autoFocus>
        <FlatList
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          // FlatList can't change numColumns on the fly
          key={numColumns}
          ListHeaderComponent={
            header
              ? () => {
                  return (
                    <>
                      {header}
                      <View />
                    </>
                  );
                }
              : undefined
          }
          ListEmptyComponent={
            isEmpty && !isLoading ? (
              <ThemedText className="mt-64 w-full text-center text-2xl text-gray-400">
                {intl.formatMessage(globalMessages.noresults)}
              </ThemedText>
            ) : undefined
          }
          renderItem={({ item }) => item}
          keyExtractor={(_, index) => String(index)}
          numColumns={numColumns}
          horizontal={false}
          scrollEnabled={scrollEnabled}
          contentContainerStyle={{
            alignItems: 'stretch',
            paddingTop: scrollEnabled ? topBarHeight : 0,
          }}
          fadingEdgeLength={scrollEnabled ? topBarFadingEdge : undefined}
          initialNumToRender={portrait ? 10 : 3}
          maxToRenderPerBatch={portrait ? 10 : 2}
          onEndReached={isLoading ? undefined : onScrollBottom}
          onEndReachedThreshold={portrait ? 0.8 : 1.2}
          // every row must be full: flex-1 stretches the cards of a short row
          data={[
            ...cards,
            ...(!isReachingEnd && !isEmpty
              ? new Array(numColumns * 3 - (cards.length % numColumns))
                  .fill(null)
                  .map((_, i) => (
                    <View className="m-2 flex-1" key={`placeholder-fill-${i}`}>
                      <TitleCard.Placeholder canExpand />
                    </View>
                  ))
              : []),
            ...(isReachingEnd && !isEmpty
              ? new Array(
                  (numColumns - (cards.length % numColumns)) % numColumns
                )
                  .fill(null)
                  .map((_, i) => (
                    <View
                      className="m-2 flex-1"
                      key={`placeholder-fill-${i}`}
                    />
                  ))
              : []),
          ]}
        />
      </TVFocusGuideView>
    </View>
  );
};

export default ListView;
