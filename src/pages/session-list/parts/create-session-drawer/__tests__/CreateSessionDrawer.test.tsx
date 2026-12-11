import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Session } from '../../../../../lib/session';
import Routes from '../../../../../router/Routes';
import { useSessionStore } from '../../../../../stores/session';
import { CreateSessionDrawer } from '../CreateSessionDrawer';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  createSession: vi.fn(),
  user: { uid: 'h1', displayName: 'Tom' } as { uid: string; displayName: string | null } | null,
}));

vi.mock('react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('../../../../../hooks/useAuth', () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock('../../../../../lib/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../../lib/session')>()),
  createSession: mocks.createSession,
}));

const created = { id: 's9', hostId: 'h1', pin: '0042', name: 'Táborák', isActive: true } as Session;

const renderDrawer = () => {
  const onClose = vi.fn();
  render(<CreateSessionDrawer onClose={onClose} />);
  return { onClose };
};

const nameField = () => screen.getByRole('textbox', { name: /Název relace/ });

describe('CreateSessionDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { uid: 'h1', displayName: 'Tom' };
    useSessionStore.getState().clearSession();
  });

  it('creates the session with the trimmed name and opens it', async () => {
    mocks.createSession.mockResolvedValue(created);
    const user = userEvent.setup();
    renderDrawer();

    await user.type(nameField(), '  Táborák {Enter}');

    expect(mocks.createSession).toHaveBeenCalledWith({
      name: 'Táborák',
      hostId: 'h1',
      hostDisplayName: 'Tom',
    });
    expect(mocks.navigate).toHaveBeenCalledWith(
      `${Routes.Session}?sessionId=s9&hostId=h1&pin=0042`
    );
    expect(useSessionStore.getState().sessionDetails).toMatchObject({ id: 's9', name: 'Táborák' });
  });

  it('needs a name of at least three characters', async () => {
    const user = userEvent.setup();
    renderDrawer();

    expect(screen.getByRole('button', { name: 'Vytvořit' })).toBeDisabled();

    await user.type(nameField(), 'ab');

    expect(screen.getByText('Název relace musí mít alespoň 3 znaky')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Vytvořit' })).toBeDisabled();

    await user.type(nameField(), 'c');

    expect(screen.getByRole('button', { name: 'Vytvořit' })).toBeEnabled();
  });

  it('shows an error and stays open when creating fails', async () => {
    mocks.createSession.mockRejectedValue(new Error('offline'));
    const user = userEvent.setup();
    const { onClose } = renderDrawer();

    await user.type(nameField(), 'Táborák{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent('Nepodařilo se vytvořit relaci.');
    expect(screen.getByRole('button', { name: 'Vytvořit' })).toBeEnabled();
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('cancels', async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer();

    await user.click(screen.getByRole('button', { name: 'Zrušit' }));

    expect(onClose).toHaveBeenCalled();
  });
});
