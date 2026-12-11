import { useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';
import Button from '../../components/_core/button/Button';
import ErrorMessage from '../../components/_core/error-message/ErrorMessage';
import PinCodeInput from '../../components/_core/pin-code-input/PinCodeInput';
import { emptyPin, type PIN } from '../../lib/pin';
import {
  createSessionRouterQuery,
  getSessionErrorMessage,
  getSessionStatus,
  type SessionErrorCode,
} from '../../lib/session';
import Routes from '../../router/Routes';
import { useSessionStore } from '../../stores/session';
import styles from './Join.module.css';

export default function Join() {
  const navigate = useNavigate();
  const setSessionFromModel = useSessionStore((state) => state.setSessionFromModel);

  const [pin, setPin] = useState<PIN>(emptyPin);
  const [isJoining, setIsJoining] = useState(false);
  const [errorCode, setErrorCode] = useState<SessionErrorCode>();

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isJoining) return;

    setIsJoining(true);
    setErrorCode(undefined);

    const result = await getSessionStatus(pin.join(''));

    if (!result.ok || !result.session) {
      setErrorCode(result.errorCode);
      setIsJoining(false);
      return;
    }

    setSessionFromModel(result.session);
    const query = new URLSearchParams(createSessionRouterQuery(result.session));
    void navigate(`${Routes.Session}?${query.toString()}`);
  };

  const errorMessage = getSessionErrorMessage(errorCode);

  return (
    <form
      className={styles.container}
      data-testid="join-view"
      onSubmit={(event) => void handleSubmit(event)}
    >
      <header className={styles.header}>
        <h1 className={styles.title}>Připojit se k partě</h1>
        <p className={styles.tagline}>Ne každý kdo bloudí, je ztracený.</p>
      </header>

      <PinCodeInput
        value={pin}
        onValueChange={setPin}
      />

      <Button
        type="submit"
        label={isJoining ? 'Připojuji…' : 'Připojit'}
        disabled={isJoining}
      />

      {errorMessage && <ErrorMessage message={errorMessage} />}
    </form>
  );
}
