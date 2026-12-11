import { useEffect, useState } from 'react';
import {
  getSessionStatus,
  type SessionErrorCode,
  type SessionRouterQuery,
} from '../../lib/session';
import { useSessionStore } from '../../stores/session';

/**
 * Checks the session named in the URL against Firestore and keeps the session store in step.
 * Returns why the session can't be shown, or undefined while it's fine (or still being checked).
 */
export function useSessionCheck({ sessionId, hostId, pin }: SessionRouterQuery) {
  const [errorCode, setErrorCode] = useState<SessionErrorCode>();

  useEffect(() => {
    let isCurrent = true;
    const store = useSessionStore.getState();

    const fail = (code: SessionErrorCode) => {
      if (!isCurrent) return;
      store.clearSession();
      setErrorCode(code);
    };

    const check = async () => {
      setErrorCode(undefined);

      if (!sessionId || !hostId || !pin) {
        fail('invalid-format');
        return;
      }

      // A session restored after reload may be stale until the store has rechecked it.
      await store.whenValidated();
      const known = useSessionStore.getState().sessionDetails;

      if (known?.id === sessionId && known.hostId === hostId && known.pin === pin) {
        if (isCurrent && known.isActive === false) setErrorCode('inactive');
        return;
      }

      const status = await getSessionStatus(pin);

      if (!status.ok || !status.session) {
        fail(status.errorCode ?? 'firestore-error');
        return;
      }

      // The PIN may have been reused by a newer session than the one this link was made for.
      if (status.session.id !== sessionId || status.session.hostId !== hostId) {
        fail('not-found');
        return;
      }

      if (isCurrent) store.setSessionFromModel(status.session);
    };

    void check();

    return () => {
      isCurrent = false;
    };
  }, [sessionId, hostId, pin]);

  return errorCode;
}
