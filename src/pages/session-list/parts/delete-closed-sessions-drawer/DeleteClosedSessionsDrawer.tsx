import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import Button from '../../../../components/_core/button/Button';
import Drawer from '../../../../components/_core/drawer/Drawer';
import ErrorMessage from '../../../../components/_core/error-message/ErrorMessage';
import { formatClosedSessionCount } from '../../format';
import styles from './DeleteClosedSessionsDrawer.module.css';

type DeleteClosedSessionsDrawerProps = {
  sessionCount: number;
  onConfirm: () => Promise<void>;
  onClose: () => void;
};

/** Confirms deleting every closed session the user hosts. */
export function DeleteClosedSessionsDrawer({
  sessionCount,
  onConfirm,
  onClose,
}: Readonly<DeleteClosedSessionsDrawerProps>) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setIsDeleting(true);
    setError(null);

    try {
      await onConfirm();
      onClose();
    } catch {
      setError('Uzavřené relace se nepodařilo smazat. Zkus to prosím znovu.');
      setIsDeleting(false);
    }
  };

  return (
    <Drawer
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title="Smazat uzavřené relace"
      titleIcon={Trash2}
    >
      <p className={styles.description}>
        Tato akce trvale smaže všechny tvoje uzavřené relace. Otevřené relace zůstanou beze změny.
      </p>

      {error && <ErrorMessage message={error} />}

      <div className={styles.actions}>
        <Button
          type="button"
          label="Zrušit"
          colorVariation="secondary"
          styleVariation="outlined"
          disabled={isDeleting}
          onClick={onClose}
        />
        <Button
          type="button"
          icon={Trash2}
          label={isDeleting ? 'Mažu…' : `Smazat ${formatClosedSessionCount(sessionCount)}`}
          className={styles.deleteButton}
          disabled={isDeleting || sessionCount === 0}
          onClick={() => void handleConfirm()}
        />
      </div>
    </Drawer>
  );
}
