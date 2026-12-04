import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { stringToPin } from '../../../../../lib/pin';
import { SessionControls } from '../SessionControls';

const mocks = vi.hoisted(() => ({ fetchActiveSongId: vi.fn() }));

vi.mock('../../../../../lib/session', () => ({ fetchActiveSongId: mocks.fetchActiveSongId }));

const renderControls = () => {
  const onNowPlaying = vi.fn();
  render(
    <SessionControls
      sessionId="s1"
      pin={stringToPin('1234')}
      url="https://mypisnicka.cz/session"
      onNowPlaying={onNowPlaying}
    />
  );
  return { onNowPlaying };
};

describe('SessionControls', () => {
  beforeEach(() => {
    mocks.fetchActiveSongId.mockReset();
  });

  it('reports the song the host is playing', async () => {
    mocks.fetchActiveSongId.mockResolvedValue('song-7');
    const user = userEvent.setup();
    const { onNowPlaying } = renderControls();

    await user.click(screen.getByRole('button', { name: 'Co to hraje?' }));

    expect(mocks.fetchActiveSongId).toHaveBeenCalledWith('s1');
    expect(onNowPlaying).toHaveBeenCalledWith('song-7');
  });

  it('says so when nothing is playing yet', async () => {
    mocks.fetchActiveSongId.mockResolvedValue(null);
    const user = userEvent.setup();
    const { onNowPlaying } = renderControls();

    await user.click(screen.getByRole('button', { name: 'Co to hraje?' }));

    expect(await screen.findByText('Zatím se nic nehraje.')).toBeInTheDocument();
    expect(onNowPlaying).not.toHaveBeenCalled();
  });

  it('says so when the lookup fails', async () => {
    mocks.fetchActiveSongId.mockRejectedValue(new Error('offline'));
    const user = userEvent.setup();
    renderControls();

    await user.click(screen.getByRole('button', { name: 'Co to hraje?' }));

    expect(await screen.findByText('Nepodařilo se zjistit, co se hraje.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Co to hraje?' })).toBeEnabled();
  });

  it('opens the share drawer', async () => {
    const user = userEvent.setup();
    renderControls();

    await user.click(screen.getByRole('button', { name: 'Sdílet' }));

    expect(screen.getByRole('dialog', { name: 'Sdílet relaci' })).toBeInTheDocument();
  });
});
