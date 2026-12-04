import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import ErrorMessage from '../../components/_core/error-message/ErrorMessage';
import LoadingSpinner from '../../components/_core/loading-spinner/LoadingSpinner';
import type { SongDraft } from './parts/song-editor/types';
import { SongEditorView } from './parts/song-editor-view/SongEditorView';
import { SongPlaylistsDrawer } from './parts/song-playlists-drawer/SongPlaylistsDrawer';
import { SongView } from './parts/song-view/SongView';
import { useAuth } from '../../hooks/useAuth';
import { useSongDetail } from '../../hooks/useSongDetail';
import { updateActiveSongId } from '../../lib/session';
import Routes from '../../router/Routes';
import { useSessionStore } from '../../stores/session';
import { useSongSave } from './useSongSave';
import styles from './Song.module.css';

export default function Song() {
  const { songId } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isGuest } = useAuth();

  const isCreate = pathname === Routes.SongCreate;
  const { song, songError, songLoading } = useSongDetail(isCreate ? null : (songId ?? null));
  const { isSaving, saveError, clearSaveError, save } = useSongSave(isCreate);

  const [isEditing, setIsEditing] = useState(false);
  const [transpose, setTranspose] = useState(0);
  const [isPlaylistsOpen, setIsPlaylistsOpen] = useState(false);

  const canEdit = song?.ownerId === user?.uid;

  // The Firestore rules let only the host set the session's playing song.
  const hostedSessionId = useSessionStore((state) => {
    const session = state.sessionDetails;
    return session && session.isActive !== false && session.hostId === user?.uid
      ? session.id
      : null;
  });

  const leaveEditor = () => {
    clearSaveError();

    if (isCreate) {
      void navigate(Routes.SongLibrary);
      return;
    }

    setIsEditing(false);
  };

  const handleSubmit = async (draft: SongDraft) => {
    if (await save(draft, song?.id)) setIsEditing(false);
  };

  if (isCreate || (isEditing && song)) {
    return (
      <section className={styles.container}>
        <SongEditorView
          song={isCreate ? null : song}
          onSubmit={(draft) => void handleSubmit(draft)}
          onCancel={leaveEditor}
          isSaving={isSaving}
          error={saveError}
        />
      </section>
    );
  }

  if (songError) {
    return (
      <section className={styles.container}>
        <ErrorMessage message={songError} />
      </section>
    );
  }

  if (song == null) {
    return songLoading ? (
      <LoadingSpinner label="Načítám píseň…" />
    ) : (
      <section className={styles.container}>
        <ErrorMessage message="Píseň nebyla nalezena." />
      </section>
    );
  }

  return (
    <section className={styles.container}>
      <SongView
        song={song}
        transpose={transpose}
        onTransposeChange={setTranspose}
        onEdit={canEdit ? () => setIsEditing(true) : undefined}
        onManagePlaylists={user != null && !isGuest ? () => setIsPlaylistsOpen(true) : undefined}
        onStartPlay={
          hostedSessionId
            ? // A failure only leaves guests' "Co to hraje?" behind; not worth interrupting play.
              () => void updateActiveSongId(song.id, hostedSessionId).catch(() => {})
            : undefined
        }
      />

      {isPlaylistsOpen && (
        <SongPlaylistsDrawer
          song={song}
          onClose={() => setIsPlaylistsOpen(false)}
        />
      )}
    </section>
  );
}
