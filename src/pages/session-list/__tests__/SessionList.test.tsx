import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Timestamp } from 'firebase/firestore';
import type { Session } from '../../../lib/session';
import Routes from '../../../router/Routes';
import { useSessionStore } from '../../../stores/session';
import SessionList from '../SessionList';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  fetchAllUserSessions: vi.fn(),
  deleteClosedHostedSessions: vi.fn(),
}));

vi.mock('react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({ user: { uid: 'me', displayName: 'Tom' } }),
}));
vi.mock('../../../lib/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../lib/session')>()),
  fetchAllUserSessions: mocks.fetchAllUserSessions,
  deleteClosedHostedSessions: mocks.deleteClosedHostedSessions,
}));

const session = (overrides: Partial<Session>): Session => ({
  id: 's1',
  name: 'Táborák',
  hostId: 'me',
  hostDisplayName: 'Tom',
  isActive: true,
  pin: '1111',
  joinedBy: [],
  createdAt: new Timestamp(300, 0),
  ...overrides,
});

const sessions = [
  session({}),
  session({ id: 's2', name: 'Chata', hostId: 'other', isActive: false, pin: '2222' }),
  session({
    id: 's3',
    name: 'Čajovna',
    isActive: false,
    pin: '3333',
    createdAt: new Timestamp(100, 0),
  }),
];

const rowNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent);

describe('SessionList page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSessionStore.getState().clearSession();
    mocks.fetchAllUserSessions.mockResolvedValue(sessions);
  });

  it("lists the user's sessions, newest first", async () => {
    render(<SessionList />);

    expect(await screen.findByRole('table', { name: 'Seznam relací' })).toBeInTheDocument();
    expect(mocks.fetchAllUserSessions).toHaveBeenCalledWith('me');
    expect(rowNames()).toEqual(['Táborák', 'Chata', 'Čajovna']);
  });

  it('filters and searches', async () => {
    const user = userEvent.setup();
    render(<SessionList />);
    await screen.findByRole('table');

    const status = screen.getByRole('radiogroup', { name: 'Filtrovat podle stavu' });
    await user.click(within(status).getByText('Uzavřené'));
    expect(rowNames()).toEqual(['Chata', 'Čajovna']);

    await user.type(screen.getByRole('searchbox', { name: 'Hledat relace' }), 'xyz');
    expect(screen.getByText('Žádné relace neodpovídají filtru.')).toBeInTheDocument();
  });

  it('sorts by a column', async () => {
    const user = userEvent.setup();
    render(<SessionList />);
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: /^Název/ }));

    expect(rowNames()).toEqual(['Čajovna', 'Chata', 'Táborák']);
  });

  it('opens a session', async () => {
    const user = userEvent.setup();
    render(<SessionList />);

    await user.click(await screen.findByRole('button', { name: 'Chata' }));

    expect(mocks.navigate).toHaveBeenCalledWith(
      `${Routes.Session}?sessionId=s2&hostId=other&pin=2222`
    );
    expect(useSessionStore.getState().sessionDetails).toMatchObject({ id: 's2' });
  });

  it('deletes only the closed sessions the user hosts', async () => {
    mocks.deleteClosedHostedSessions.mockResolvedValue(['s3']);
    const user = userEvent.setup();
    render(<SessionList />);
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Smazat uzavřené (1)' }));
    await user.click(screen.getByRole('button', { name: 'Smazat 1 uzavřenou relaci' }));

    expect(mocks.deleteClosedHostedSessions).toHaveBeenCalledWith('me');
    expect(rowNames()).toEqual(['Táborák', 'Chata']);
    expect(screen.getByRole('button', { name: 'Smazat uzavřené' })).toBeDisabled();
  });

  it('opens the create drawer and the join page', async () => {
    const user = userEvent.setup();
    render(<SessionList />);
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Připojit se' }));
    expect(mocks.navigate).toHaveBeenCalledWith(Routes.Join);

    await user.click(screen.getByRole('button', { name: 'Vytvořit relaci' }));
    expect(screen.getByRole('dialog', { name: 'Vytvořit relaci' })).toBeInTheDocument();
  });

  it('shows a loading error', async () => {
    mocks.fetchAllUserSessions.mockRejectedValue(new Error('denied'));
    render(<SessionList />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Chyba při načítání relací.');
  });

  it('says when there are no sessions yet', async () => {
    mocks.fetchAllUserSessions.mockResolvedValue([]);
    render(<SessionList />);

    expect(await screen.findByText('Zatím nemáš žádné relace.')).toBeInTheDocument();
  });
});
