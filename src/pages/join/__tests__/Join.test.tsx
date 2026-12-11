import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Session, SessionStatusResult } from '../../../lib/session';
import Routes from '../../../router/Routes';
import { useSessionStore } from '../../../stores/session';
import Join from '../Join';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  getSessionStatus: vi.fn<(pin: string) => Promise<SessionStatusResult>>(),
}));

vi.mock('react-router', () => ({ useNavigate: () => mocks.navigate }));

vi.mock('../../../lib/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../lib/session')>()),
  getSessionStatus: mocks.getSessionStatus,
}));

const session = { id: 's1', hostId: 'h1', pin: '1234', isActive: true } as Session;

const typePin = async (user: ReturnType<typeof userEvent.setup>, pin: string) => {
  const digits = screen.getAllByRole('textbox', { name: /pin číslice/i });
  for (const [index, digit] of [...pin].entries()) {
    await user.type(digits[index] as HTMLElement, digit);
  }
};

describe('Join page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSessionStore.getState().clearSession();
  });

  it('joins the session and opens it', async () => {
    mocks.getSessionStatus.mockResolvedValue({ ok: true, session });
    const user = userEvent.setup();
    render(<Join />);

    await typePin(user, '1234');
    await user.click(screen.getByRole('button', { name: 'Připojit' }));

    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith(
        `${Routes.Session}?sessionId=s1&hostId=h1&pin=1234`
      )
    );
    expect(mocks.getSessionStatus).toHaveBeenCalledWith('1234');
    expect(useSessionStore.getState().sessionDetails).toMatchObject({ id: 's1', pin: '1234' });
  });

  it('shows why the session could not be joined and lets the user retry', async () => {
    mocks.getSessionStatus.mockResolvedValue({ ok: false, errorCode: 'inactive' });
    const user = userEvent.setup();
    render(<Join />);

    await typePin(user, '1234');
    await user.click(screen.getByRole('button', { name: 'Připojit' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Relace je uzavřena nebo již skončila.'
    );
    expect(screen.getByRole('button', { name: 'Připojit' })).toBeEnabled();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('reports an incomplete pin', async () => {
    mocks.getSessionStatus.mockResolvedValue({ ok: false, errorCode: 'invalid-format' });
    const user = userEvent.setup();
    render(<Join />);

    await typePin(user, '12');
    await user.click(screen.getByRole('button', { name: 'Připojit' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('PIN musí být 4-místné číslo.');
    expect(mocks.getSessionStatus).toHaveBeenCalledWith('12');
  });
});
