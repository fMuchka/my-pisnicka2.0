import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import type { Session as SessionModel, SessionStatusResult } from '../../../lib/session';
import type { Song } from '../../../lib/song';
import { useSessionStore } from '../../../stores/session';
import Session from '../Session';

const mocks = vi.hoisted(() => ({
  getSessionStatus: vi.fn<(pin: string) => Promise<SessionStatusResult>>(),
  fetchActiveSongId: vi.fn<(sessionId: string) => Promise<string | null>>(),
}));

vi.mock('../../../lib/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../lib/session')>()),
  getSessionStatus: mocks.getSessionStatus,
  fetchActiveSongId: mocks.fetchActiveSongId,
}));

const songs: Song[] = [
  { id: 'a', title: 'Kometa', artist: 'Jaromír Nohavica', ownerId: 'h1' },
  { id: 'b', title: 'Danse macabre', artist: 'Jaromír Nohavica', ownerId: 'h1' },
];

vi.mock('../../../hooks/useSongCatalog', () => ({
  useSongCatalog: () => ({ songs, isLoading: false, error: null }),
}));

const session = { id: 's1', hostId: 'h1', pin: '1234', isActive: true } as SessionModel;

const renderSession = (query = '?sessionId=s1&hostId=h1&pin=1234') =>
  render(
    <MemoryRouter initialEntries={[`/session${query}`]}>
      <Session />
    </MemoryRouter>
  );

describe('Session page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSessionStore.getState().clearSession();
    mocks.getSessionStatus.mockResolvedValue({ ok: true, session });
  });

  it('checks the session and lists the songs', async () => {
    renderSession();

    expect(await screen.findByRole('link', { name: /Kometa/ })).toBeInTheDocument();
    expect(mocks.getSessionStatus).toHaveBeenCalledWith('1234');
    expect(useSessionStore.getState().sessionDetails).toMatchObject({ id: 's1', hostId: 'h1' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('trusts a session the store already knows without asking Firestore', async () => {
    useSessionStore.getState().setSessionFromModel(session);

    renderSession();

    expect(await screen.findByRole('link', { name: /Kometa/ })).toBeInTheDocument();
    expect(mocks.getSessionStatus).not.toHaveBeenCalled();
  });

  it('rejects a link with missing details', async () => {
    renderSession('?sessionId=s1');

    expect(await screen.findByRole('alert')).toHaveTextContent('PIN musí být 4-místné číslo.');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows a closed session as closed', async () => {
    mocks.getSessionStatus.mockResolvedValue({ ok: false, errorCode: 'inactive' });

    renderSession();

    expect(await screen.findByRole('alert')).toHaveTextContent('Relace je uzavřena');
    expect(useSessionStore.getState().sessionDetails).toBeNull();
  });

  it('rejects a PIN that now belongs to another session', async () => {
    mocks.getSessionStatus.mockResolvedValue({ ok: true, session: { ...session, id: 's2' } });

    renderSession();

    expect(await screen.findByRole('alert')).toHaveTextContent('Relace s tímto PINem neexistuje.');
  });

  it('narrows the list down to the song being played', async () => {
    mocks.fetchActiveSongId.mockResolvedValue('b');
    const user = userEvent.setup();
    renderSession();

    await user.click(await screen.findByRole('button', { name: 'Co to hraje?' }));

    expect(await screen.findByRole('searchbox')).toHaveValue('Danse macabre');
    expect(screen.queryByRole('link', { name: /Kometa/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Danse macabre/ })).toBeInTheDocument();
  });
});
