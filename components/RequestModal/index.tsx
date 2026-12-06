import CollectionRequestModal from '@app/components/RequestModal/CollectionRequestModal';
import MovieRequestModal from '@app/components/RequestModal/MovieRequestModal';
import TvRequestModal from '@app/components/RequestModal/TvRequestModal';
import type { MediaStatus } from '@server/constants/media';
import type { MediaRequest } from '@server/entity/MediaRequest';
import type { NonFunctionProperties } from '@server/interfaces/api/common';
import { useState } from 'react';

interface RequestModalProps {
  show: boolean;
  type: 'movie' | 'tv' | 'collection';
  tmdbId: number;
  is4k?: boolean;
  editRequest?: NonFunctionProperties<MediaRequest>;
  onComplete?: (newStatus: MediaStatus) => void;
  onCancel?: () => void;
  onUpdating?: (isUpdating: boolean) => void;
}

const RequestModal = ({
  type,
  show,
  tmdbId,
  is4k,
  editRequest,
  onComplete,
  onUpdating,
  onCancel,
}: RequestModalProps) => {
  // force remount on each open to reset internal state
  const [prevShow, setPrevShow] = useState(show);
  const [openCount, setOpenCount] = useState(show ? 1 : 0);
  if (show !== prevShow) {
    setPrevShow(show);
    if (show) {
      setOpenCount((count) => count + 1);
    }
  }

  // don't mount (and fetch) a modal never shown
  if (!openCount) {
    return null;
  }

  return type === 'movie' ? (
    <MovieRequestModal
      key={openCount}
      show={show}
      onComplete={onComplete}
      onCancel={onCancel}
      tmdbId={tmdbId}
      onUpdating={onUpdating}
      is4k={is4k}
      editRequest={editRequest}
    />
  ) : type === 'tv' ? (
    <TvRequestModal
      key={openCount}
      show={show}
      onComplete={onComplete}
      onCancel={onCancel}
      tmdbId={tmdbId}
      onUpdating={onUpdating}
      is4k={is4k}
      editRequest={editRequest}
    />
  ) : (
    <CollectionRequestModal
      key={openCount}
      show={show}
      onComplete={onComplete}
      onCancel={onCancel}
      tmdbId={tmdbId}
      onUpdating={onUpdating}
      is4k={is4k}
    />
  );
};

export default RequestModal;
