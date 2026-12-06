import CreateIssueModal from '@app/components/IssueModal/CreateIssueModal';
import { useState } from 'react';

interface IssueModalProps {
  show?: boolean;
  onCancel: () => void;
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  issueId?: never;
}

const IssueModal = ({ show, mediaType, onCancel, tmdbId }: IssueModalProps) => {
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

  return (
    <CreateIssueModal
      key={openCount}
      show={!!show}
      mediaType={mediaType}
      onCancel={onCancel}
      tmdbId={tmdbId}
    />
  );
};

export default IssueModal;
