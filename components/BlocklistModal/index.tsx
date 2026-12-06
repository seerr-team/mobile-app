import Modal from '@app/components/Common/Modal';
import useServerUrl from '@app/hooks/useServerUrl';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';

import type { Collection } from '@server/models/Collection';
import type { MovieDetails } from '@server/models/Movie';
import type { TvDetails } from '@server/models/Tv';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';

interface BlocklistModalProps {
  tmdbId: number;
  type: 'movie' | 'tv' | 'collection';
  show: boolean;
  onComplete?: () => void;
  onCancel?: () => void;
  isUpdating?: boolean;
}

const messages = getSeerrMessages('component.BlocklistModal');

const isCollection = (
  data: MovieDetails | TvDetails | Collection | null
): data is Collection => {
  return (
    data !== null &&
    data !== undefined &&
    (data as Collection).parts !== undefined
  );
};

const isMovie = (
  movie: MovieDetails | TvDetails | Collection | null
): movie is MovieDetails => {
  if (!movie) return false;
  return (movie as MovieDetails).title !== undefined;
};

const BlocklistModal = ({
  tmdbId,
  type,
  show,
  onComplete,
  onCancel,
  isUpdating,
}: BlocklistModalProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const [data, setData] = useState<
    TvDetails | MovieDetails | Collection | null
  >(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      if (!show) return;
      try {
        setError(null);
        const response = await axios.get(
          `${serverUrl}/api/v1/${type}/${tmdbId}`
        );
        setData(response.data);
      } catch (err) {
        setError(err);
      }
    })();
  }, [show, tmdbId, type, serverUrl]);

  // don't mount a Modal in every TitleCard before it's shown
  const [wasShown, setWasShown] = useState(show);
  if (show && !wasShown) {
    setWasShown(true);
  }
  if (!wasShown) {
    return null;
  }

  return (
    <Modal
      show={show}
      loading={!data && !error}
      backgroundClickable
      title={`${intl.formatMessage(globalMessages.blocklist)} ${
        type === 'collection'
          ? intl.formatMessage(globalMessages.collection)
          : isMovie(data)
            ? intl.formatMessage(globalMessages.movie)
            : intl.formatMessage(globalMessages.tvshow)
      }`}
      subTitle={`${
        isCollection(data) ? data.name : isMovie(data) ? data.title : data?.name
      }`}
      onCancel={onCancel}
      onOk={onComplete}
      okText={
        isUpdating
          ? intl.formatMessage(messages.blocklisting)
          : intl.formatMessage(globalMessages.blocklist)
      }
      okButtonType="danger"
      okDisabled={isUpdating}
      backdrop={`https://image.tmdb.org/t/p/w1920_and_h800_multi_faces/${data?.backdropPath}`}
    />
  );
};

export default BlocklistModal;
