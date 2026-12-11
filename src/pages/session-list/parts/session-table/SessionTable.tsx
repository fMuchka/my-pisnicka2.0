import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { formatSessionAge } from '../../../../lib/formatter';
import type { Session } from '../../../../lib/session';
import { classNames } from '../../../../lib/classNames';
import type { SessionSort, SortField } from '../../types';
import styles from './SessionTable.module.css';

type SessionTableProps = {
  sessions: Session[];
  userId: string;
  sort: SessionSort;
  onSort: (field: SortField) => void;
  onOpen: (session: Session) => void;
};

type SortableHeaderProps = {
  field: SortField;
  label: string;
  sort: SessionSort;
  onSort: (field: SortField) => void;
};

function SortableHeader({ field, label, sort, onSort }: Readonly<SortableHeaderProps>) {
  const isSorted = sort.field === field;
  const SortIcon = !isSorted ? ArrowUpDown : sort.direction === 'asc' ? ArrowUp : ArrowDown;
  const ariaSort = !isSorted ? 'none' : sort.direction === 'asc' ? 'ascending' : 'descending';

  return (
    <th
      scope="col"
      aria-sort={ariaSort}
    >
      <button
        type="button"
        className={styles.sortButton}
        onClick={() => onSort(field)}
      >
        {label}
        <SortIcon
          className={styles.sortIcon}
          aria-hidden="true"
        />
      </button>
    </th>
  );
}

/** Sessions as rows; a row opens its session. */
export function SessionTable({
  sessions,
  userId,
  sort,
  onSort,
  onOpen,
}: Readonly<SessionTableProps>) {
  return (
    <div className={styles.scroll}>
      <table
        className={styles.table}
        aria-label="Seznam relací"
      >
        <thead>
          <tr>
            <SortableHeader
              field="name"
              label="Název"
              sort={sort}
              onSort={onSort}
            />
            <SortableHeader
              field="pin"
              label="PIN"
              sort={sort}
              onSort={onSort}
            />
            <th scope="col">Stav</th>
            <th scope="col">Role</th>
            <SortableHeader
              field="createdAt"
              label="Vytvořeno"
              sort={sort}
              onSort={onSort}
            />
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => {
            const isOwned = session.hostId === userId;

            return (
              <tr
                key={session.id}
                className={styles.row}
                onClick={() => onOpen(session)}
              >
                <td className={styles.name}>
                  {/* The row is clickable for pointers; the button gives keyboards and screen readers one target. */}
                  <button
                    type="button"
                    className={styles.openButton}
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen(session);
                    }}
                  >
                    {session.name}
                  </button>
                </td>
                <td>
                  <code className={styles.pin}>{session.pin}</code>
                </td>
                <td>
                  <span
                    className={classNames(
                      styles.tag,
                      session.isActive ? styles.open : styles.closed
                    )}
                  >
                    {session.isActive ? 'Otevřená' : 'Uzavřená'}
                  </span>
                </td>
                <td>
                  <span className={classNames(styles.tag, isOwned ? styles.owned : styles.joined)}>
                    {isOwned ? 'Vlastní' : 'Připojená'}
                  </span>
                </td>
                <td className={styles.age}>{formatSessionAge(session.createdAt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
