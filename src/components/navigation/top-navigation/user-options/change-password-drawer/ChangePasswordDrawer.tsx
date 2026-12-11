import { KeyRound } from 'lucide-react';
import { useEffect, useState, type SubmitEvent } from 'react';
import Button from '../../../../_core/button/Button';
import Drawer from '../../../../_core/drawer/Drawer';
import ErrorMessage from '../../../../_core/error-message/ErrorMessage';
import Input from '../../../../_core/input/Input';
import { updateCurrentUserPassword } from '../../../../../lib/authService';
import { classNames } from '../../../../../lib/classNames';
import { ratePassword, STRENGTH_LABELS } from './passwordStrength';
import styles from './ChangePasswordDrawer.module.css';

// Long enough to read the confirmation before the drawer goes away.
const CLOSE_AFTER_SUCCESS_MS = 800;

const strengthClass = {
  empty: styles.empty,
  weak: styles.weak,
  medium: styles.medium,
  strong: styles.strong,
};

const getErrorMessage = (error: unknown) => {
  const code = (error as { code?: string } | null)?.code;

  if (code === 'auth/requires-recent-login') {
    return 'Pro změnu hesla je potřeba se znovu přihlásit.';
  }
  if (code === 'auth/weak-password') return 'Zadané heslo je příliš slabé.';

  return 'Heslo se nepodařilo změnit. Zkus to prosím znovu.';
};

type ChangePasswordDrawerProps = {
  onClose: () => void;
};

export function ChangePasswordDrawer({ onClose }: Readonly<ChangePasswordDrawerProps>) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { strength, percent } = ratePassword(password);
  const isMismatch = confirmation.length > 0 && password !== confirmation;
  const canSubmit = password.length > 0 && password === confirmation && !isSaving && !isDone;

  useEffect(() => {
    if (!isDone) return;

    const timeout = window.setTimeout(onClose, CLOSE_AFTER_SUCCESS_MS);
    return () => window.clearTimeout(timeout);
  }, [isDone, onClose]);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setIsSaving(true);
    setError(null);

    try {
      await updateCurrentUserPassword(password);
      setIsDone(true);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Drawer
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title="Změnit heslo"
      titleIcon={KeyRound}
    >
      <form
        className={styles.form}
        onSubmit={(event) => void handleSubmit(event)}
      >
        <Input
          type="password"
          label="Nové heslo"
          placeholder="Zadej nové heslo"
          autoComplete="new-password"
          value={password}
          onValueChange={setPassword}
        />

        <div className={styles.strength}>
          <div className={styles.strengthHeader}>
            <span>Síla hesla</span>
            <span className={classNames(styles.strengthLabel, strengthClass[strength])}>
              {STRENGTH_LABELS[strength]}
            </span>
          </div>
          <div
            className={styles.strengthTrack}
            aria-hidden="true"
          >
            <div
              className={classNames(styles.strengthFill, strengthClass[strength])}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <Input
          type="password"
          label="Potvrzení nového hesla"
          placeholder="Zopakuj nové heslo"
          autoComplete="new-password"
          value={confirmation}
          onValueChange={setConfirmation}
          invalid={isMismatch}
          errorText={isMismatch ? 'Hesla se neshodují.' : ''}
        />

        {error && <ErrorMessage message={error} />}
        {isDone && (
          <p
            className={styles.success}
            role="status"
          >
            Heslo bylo úspěšně změněno.
          </p>
        )}

        <div className={styles.actions}>
          <Button
            type="button"
            label="Zrušit"
            colorVariation="secondary"
            styleVariation="outlined"
            onClick={onClose}
          />
          <Button
            type="submit"
            label={isSaving ? 'Ukládám…' : 'Uložit heslo'}
            disabled={!canSubmit}
          />
        </div>
      </form>
    </Drawer>
  );
}
