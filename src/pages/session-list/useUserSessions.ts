import { useEffect, useState } from 'react';
import { fetchAllUserSessions, type Session } from '../../lib/session';

type Loaded = { userId: string; sessions: Session[]; error: string | null };

/** Every session the user hosts or joined, loaded once per user. */
export function useUserSessions(userId: string | undefined) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!userId) return;

    let isCurrent = true;

    fetchAllUserSessions(userId)
      .then((sessions) => {
        if (isCurrent) setLoaded({ userId, sessions, error: null });
      })
      .catch(() => {
        if (isCurrent) setLoaded({ userId, sessions: [], error: 'Chyba při načítání relací.' });
      });

    return () => {
      isCurrent = false;
    };
  }, [userId]);

  // Tagged with the user, so a different user never sees the previous one's sessions meanwhile.
  const current = loaded?.userId === userId ? loaded : null;

  const removeSessions = (ids: string[]) => {
    const removed = new Set(ids);
    setLoaded(
      (previous) =>
        previous && {
          ...previous,
          sessions: previous.sessions.filter((session) => !removed.has(session.id)),
        }
    );
  };

  return {
    sessions: current?.sessions ?? [],
    isLoading: Boolean(userId) && current == null,
    error: current?.error ?? null,
    removeSessions,
  };
}
