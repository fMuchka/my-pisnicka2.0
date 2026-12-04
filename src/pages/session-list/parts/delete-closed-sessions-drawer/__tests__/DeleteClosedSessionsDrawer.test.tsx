import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeleteClosedSessionsDrawer } from '../DeleteClosedSessionsDrawer';

const renderDrawer = (sessionCount = 3) => {
  const handlers = { onConfirm: vi.fn().mockResolvedValue(undefined), onClose: vi.fn() };
  render(
    <DeleteClosedSessionsDrawer
      sessionCount={sessionCount}
      {...handlers}
    />
  );
  return handlers;
};

describe('DeleteClosedSessionsDrawer', () => {
  it('deletes the closed sessions, then closes', async () => {
    const user = userEvent.setup();
    const { onConfirm, onClose } = renderDrawer();

    await user.click(screen.getByRole('button', { name: 'Smazat 3 uzavřené relace' }));

    expect(onConfirm).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('shows an error and stays open when deleting fails', async () => {
    const user = userEvent.setup();
    const { onConfirm, onClose } = renderDrawer();
    onConfirm.mockRejectedValue(new Error('denied'));

    await user.click(screen.getByRole('button', { name: 'Smazat 3 uzavřené relace' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('nepodařilo smazat');
    expect(screen.getByRole('button', { name: 'Smazat 3 uzavřené relace' })).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('has nothing to delete without closed sessions', () => {
    renderDrawer(0);

    expect(screen.getByRole('button', { name: 'Smazat 0 uzavřených relací' })).toBeDisabled();
  });

  it('cancels', async () => {
    const user = userEvent.setup();
    const { onConfirm, onClose } = renderDrawer();

    await user.click(screen.getByRole('button', { name: 'Zrušit' }));

    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
