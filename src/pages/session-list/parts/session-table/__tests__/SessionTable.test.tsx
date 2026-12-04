import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Timestamp } from 'firebase/firestore';
import type { Session } from '../../../../../lib/session';
import { SessionTable } from '../SessionTable';

const session = (overrides: Partial<Session>): Session => ({
  id: 's1',
  name: 'Táborák',
  hostId: 'me',
  hostDisplayName: 'Tom',
  isActive: true,
  pin: '1234',
  joinedBy: [],
  createdAt: Timestamp.now(),
  ...overrides,
});

const renderTable = (sessions: Session[]) => {
  const handlers = { onSort: vi.fn(), onOpen: vi.fn() };
  render(
    <SessionTable
      sessions={sessions}
      userId="me"
      sort={{ field: 'name', direction: 'asc' }}
      {...handlers}
    />
  );
  return handlers;
};

describe('SessionTable', () => {
  it('shows each session with its pin, status and role', () => {
    renderTable([
      session({}),
      session({ id: 's2', name: 'Chata', hostId: 'other', isActive: false }),
    ]);

    const [, own, joined] = screen.getAllByRole('row');
    expect(within(own as HTMLElement).getByText('1234')).toBeInTheDocument();
    expect(within(own as HTMLElement).getByText('Otevřená')).toBeInTheDocument();
    expect(within(own as HTMLElement).getByText('Vlastní')).toBeInTheDocument();
    expect(within(joined as HTMLElement).getByText('Uzavřená')).toBeInTheDocument();
    expect(within(joined as HTMLElement).getByText('Připojená')).toBeInTheDocument();
  });

  it('marks the sorted column and asks to sort by another', async () => {
    const user = userEvent.setup();
    const { onSort } = renderTable([session({})]);

    expect(screen.getByRole('columnheader', { name: /Název/ })).toHaveAttribute(
      'aria-sort',
      'ascending'
    );
    expect(screen.getByRole('columnheader', { name: /PIN/ })).toHaveAttribute('aria-sort', 'none');

    await user.click(screen.getByRole('button', { name: /PIN/ }));

    expect(onSort).toHaveBeenCalledWith('pin');
  });

  it('opens a session from its name or anywhere on its row', async () => {
    const user = userEvent.setup();
    const target = session({});
    const { onOpen } = renderTable([target]);

    await user.click(screen.getByRole('button', { name: 'Táborák' }));
    await user.click(screen.getByText('1234'));

    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onOpen).toHaveBeenCalledWith(target);
  });
});
