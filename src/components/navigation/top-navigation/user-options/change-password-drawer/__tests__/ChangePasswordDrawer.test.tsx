import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { updateCurrentUserPassword } from '../../../../../../lib/authService';
import { ChangePasswordDrawer } from '../ChangePasswordDrawer';

vi.mock('../../../../../../lib/authService', () => ({ updateCurrentUserPassword: vi.fn() }));

const renderDrawer = () => {
  const onClose = vi.fn();
  render(<ChangePasswordDrawer onClose={onClose} />);
  return { onClose };
};

const fill = async (user: ReturnType<typeof userEvent.setup>, password: string, again: string) => {
  await user.type(screen.getByLabelText('Nové heslo'), password);
  await user.type(screen.getByLabelText('Potvrzení nového hesla'), again);
};

const saveButton = () => screen.getByRole('button', { name: 'Uložit heslo' });

describe('ChangePasswordDrawer', () => {
  beforeEach(() => {
    vi.mocked(updateCurrentUserPassword).mockReset();
  });

  it('changes the password, confirms it and closes', async () => {
    vi.mocked(updateCurrentUserPassword).mockResolvedValue();
    const user = userEvent.setup();
    const { onClose } = renderDrawer();

    await fill(user, 'Abcdef1!', 'Abcdef1!');
    expect(screen.getByText('Silné')).toBeInTheDocument();

    await user.click(saveButton());

    expect(updateCurrentUserPassword).toHaveBeenCalledWith('Abcdef1!');
    expect(await screen.findByRole('status')).toHaveTextContent('Heslo bylo úspěšně změněno.');
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('needs the confirmation to match', async () => {
    const user = userEvent.setup();
    renderDrawer();

    expect(saveButton()).toBeDisabled();

    await fill(user, 'secret', 'secreT');

    expect(screen.getByText('Hesla se neshodují.')).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it.each([
    ['auth/requires-recent-login', 'Pro změnu hesla je potřeba se znovu přihlásit.'],
    ['auth/weak-password', 'Zadané heslo je příliš slabé.'],
    ['auth/network-request-failed', 'Heslo se nepodařilo změnit. Zkus to prosím znovu.'],
  ])('explains a %s failure and stays open', async (code, message) => {
    vi.mocked(updateCurrentUserPassword).mockRejectedValue({ code });
    const user = userEvent.setup();
    const { onClose } = renderDrawer();

    await fill(user, 'secret', 'secret');
    await user.click(saveButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(saveButton()).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
