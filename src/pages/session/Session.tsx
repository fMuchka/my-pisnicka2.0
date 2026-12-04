import { Search } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import ErrorMessage from '../../components/_core/error-message/ErrorMessage';
import Input from '../../components/_core/input/Input';
import LoadingSpinner from '../../components/_core/loading-spinner/LoadingSpinner';
import { SongList } from '../../components/song-list/SongList';
import { usePageNavigation } from '../../hooks/usePageNavigation';
import { useSongCatalog } from '../../hooks/useSongCatalog';
import { stringToPin } from '../../lib/pin';
import { getSessionErrorMessage } from '../../lib/session';
import { useSessionStore } from '../../stores/session';
import { formatResultCount, matchesQuery } from '../song-library/filter';
import { SessionControls } from './parts/session-controls/SessionControls';
import { useSessionCheck } from './useSessionCheck';
import styles from './Session.module.css';

export default function Session() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('sessionId') ?? '';
  const hostId = searchParams.get('hostId') ?? '';
  const pin = searchParams.get('pin') ?? '';

  const sessionName = useSessionStore((state) =>
    state.sessionDetails?.id === sessionId ? state.sessionDetails.name : undefined
  );
  usePageNavigation({ pageTitle: sessionName || 'Relace' });

  const errorCode = useSessionCheck({ sessionId, hostId, pin });
  const { songs: allSongs, isLoading, error } = useSongCatalog();
  const [query, setQuery] = useState('');

  const songs = allSongs.filter((song) => matchesQuery(song, query));

  const showNowPlaying = (songId: string) => {
    const song = allSongs.find((candidate) => candidate.id === songId);
    if (song) setQuery(song.title);
  };

  const renderSongs = () => {
    if (isLoading) return <LoadingSpinner label="Načítám písně…" />;
    if (error) return <ErrorMessage message={error} />;

    return (
      <>
        <Input
          type="search"
          value={query}
          onValueChange={setQuery}
          prependIcon={Search}
          placeholder="Hledat interpreta nebo píseň…"
          aria-label="Hledat interpreta nebo píseň"
        />
        <p
          className={styles.resultCount}
          aria-live="polite"
        >
          {formatResultCount(songs.length, query)}
        </p>
        <SongList songs={songs} />
      </>
    );
  };

  return (
    <section
      className={styles.container}
      data-testid="session-view"
    >
      {errorCode ? (
        <ErrorMessage message={getSessionErrorMessage(errorCode)} />
      ) : (
        <>
          <SessionControls
            sessionId={sessionId}
            pin={stringToPin(pin)}
            url={window.location.href}
            onNowPlaying={showNowPlaying}
          />
          {renderSongs()}
        </>
      )}
    </section>
  );
}
