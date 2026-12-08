import Header from '@app/components/Common/Header';
import ListView from '@app/components/Common/ListView';
import ThemedText from '@app/components/Common/ThemedText';
import ErrorPage from '@app/components/ErrorPage';
import useDiscover from '@app/hooks/useDiscover';
import { useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import type { WatchlistItem } from '@server/interfaces/api/discoverInterfaces';
import { Link, useLocalSearchParams, usePathname } from 'expo-router';
import { useIntl } from 'react-intl';

const messages = getSeerrMessages('components.Discover.DiscoverWatchlist');

const DiscoverWatchlist = () => {
  const intl = useIntl();
  const pathname = usePathname();
  const searchParams = useLocalSearchParams();
  const { user } = useUser({
    id: Number(searchParams.userId),
  });
  const { user: currentUser } = useUser();

  const {
    isLoadingInitialData,
    isEmpty,
    isLoadingMore,
    isReachingEnd,
    titles,
    fetchMore,
    error,
    mutate,
  } = useDiscover<WatchlistItem>(
    `/api/v1/${
      pathname.startsWith('/profile')
        ? `user/${currentUser?.id}`
        : searchParams.userId
          ? `user/${searchParams.userId}`
          : 'discover'
    }/watchlist`
  );

  if (error) {
    return <ErrorPage statusCode={500} />;
  }

  const title = intl.formatMessage(
    searchParams.userId ? messages.watchlist : messages.discoverwatchlist
  );

  return (
    <>
      <ListView
        header={
          <Header
            subtext={
              searchParams.userId ? (
                <Link href={`/users/${user?.id}`} className="hover:underline">
                  <ThemedText>{user?.displayName}</ThemedText>
                </Link>
              ) : (
                ''
              )
            }
          >
            {title}
          </Header>
        }
        plexItems={titles}
        focusFirstItem
        isEmpty={isEmpty}
        isLoading={
          isLoadingInitialData || (isLoadingMore && (titles?.length ?? 0) > 0)
        }
        isReachingEnd={isReachingEnd}
        onScrollBottom={fetchMore}
        mutateParent={mutate}
      />
    </>
  );
};

export default DiscoverWatchlist;
