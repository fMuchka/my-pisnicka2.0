import { CirclePlus } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';
import Button from '../../../../components/_core/button/Button';
import Drawer from '../../../../components/_core/drawer/Drawer';
import ErrorMessage from '../../../../components/_core/error-message/ErrorMessage';
import Input from '../../../../components/_core/input/Input';
import { useAuth } from '../../../../hooks/useAuth';
import { createSession, createSessionRouterQuery } from '../../../../lib/session';
import Routes from '../../../../router/Routes';
import { useSessionStore } from '../../../../stores/session';
import styles from './CreateSessionDrawer.module.css';

const MIN_NAME_LENGTH = 3;

type CreateSessionDrawerProps = {
  onClose: () => void;
};

/** Names a new session, creates it with a fresh PIN and opens it. */
export function CreateSessionDrawer({ onClose }: Readonly<CreateSessionDrawerProps>) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const setSessionFromModel = useSessionStore((state) => state.setSessionFromModel);

  const [name, setName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedName = name.trim();
  const isNameValid = trimmedName.length >= MIN_NAME_LENGTH;
  const showNameError = name.length > 0 && !isNameValid;

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isNameValid || isCreating) return;

    if (!user) {
      setError('Nejprve se přihlas.');
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      const session = await createSession({
        name: trimmedName,
        hostId: user.uid,
        hostDisplayName: user.displayName ?? 'Host',
      });

      setSessionFromModel(session);
      const query = new URLSearchParams(createSessionRouterQuery(session));
      void navigate(`${Routes.Session}?${query.toString()}`);
    } catch {
      setError('Nepodařilo se vytvořit relaci. Zkus to prosím znovu.');
      setIsCreating(false);
    }
  };

  return (
    <Drawer
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title="Vytvořit relaci"
      titleIcon={CirclePlus}
    >
      <form
        className={styles.form}
        onSubmit={(event) => void handleSubmit(event)}
      >
        <p className={styles.description}>Zadej název nové relace pro zahájení společného hraní.</p>

        <Input
          label="Název relace"
          placeholder="Např. Kytarová večeře"
          value={name}
          onValueChange={setName}
          helperText={`Název musí mít alespoň ${MIN_NAME_LENGTH} znaky`}
          errorText={showNameError ? `Název relace musí mít alespoň ${MIN_NAME_LENGTH} znaky` : ''}
          invalid={showNameError}
          required
        />

        {error && <ErrorMessage message={error} />}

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
            label={isCreating ? 'Vytvářím…' : 'Vytvořit'}
            disabled={!isNameValid || isCreating}
          />
        </div>
      </form>
    </Drawer>
  );
}
