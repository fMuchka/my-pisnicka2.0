import { AudioLines, Share2 } from 'lucide-react';
import { useState } from 'react';
import Button from '../../../../components/_core/button/Button';
import type { PIN } from '../../../../lib/pin';
import { fetchActiveSongId } from '../../../../lib/session';
import { ShareSessionDrawer } from '../share-session-drawer/ShareSessionDrawer';
import styles from './SessionControls.module.css';

type SessionControlsProps = {
  sessionId: string;
  pin: PIN;
  url: string;
  /** Gets the id of the song the host last started playing. */
  onNowPlaying: (songId: string) => void;
};

/** "What's playing?" and sharing, above the session's song list. */
export function SessionControls({
  sessionId,
  pin,
  url,
  onNowPlaying,
}: Readonly<SessionControlsProps>) {
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState('');

  const findNowPlaying = async () => {
    setIsLoading(true);
    setStatus('');

    try {
      const songId = await fetchActiveSongId(sessionId);

      if (songId) {
        onNowPlaying(songId);
      } else {
        setStatus('Zatím se nic nehraje.');
      }
    } catch {
      setStatus('Nepodařilo se zjistit, co se hraje.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.controls}>
      <div className={styles.buttons}>
        <Button
          type="button"
          icon={AudioLines}
          label={isLoading ? 'Načítám…' : 'Co to hraje?'}
          disabled={isLoading}
          onClick={() => void findNowPlaying()}
        />
        <Button
          type="button"
          icon={Share2}
          label="Sdílet"
          colorVariation="secondary"
          styleVariation="outlined"
          onClick={() => setIsShareOpen(true)}
        />
      </div>

      <p
        className={styles.status}
        aria-live="polite"
      >
        {status}
      </p>

      {isShareOpen && (
        <ShareSessionDrawer
          pin={pin}
          url={url}
          onClose={() => setIsShareOpen(false)}
        />
      )}
    </div>
  );
}
