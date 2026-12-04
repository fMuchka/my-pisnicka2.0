import { Plus, Search, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import Button from '../../components/_core/button/Button';
import ErrorMessage from '../../components/_core/error-message/ErrorMessage';
import Input from '../../components/_core/input/Input';
import LoadingSpinner from '../../components/_core/loading-spinner/LoadingSpinner';
import SegmentGroup from '../../components/_core/segment-group/SegmentGroup';
import { useAuth } from '../../hooks/useAuth';
import { usePageNavigation } from '../../hooks/usePageNavigation';
import {
  createSessionRouterQuery,
  deleteClosedHostedSessions,
  type Session,
} from '../../lib/session';
import Routes from '../../router/Routes';
import { useSessionStore } from '../../stores/session';
import { DEFAULT_FILTERS, DEFAULT_SORT, roleOptions, statusOptions } from './constants';
import { filterAndSortSessions, toggleSort } from './filter';
import { CreateSessionDrawer } from './parts/create-session-drawer/CreateSessionDrawer';
import { DeleteClosedSessionsDrawer } from './parts/delete-closed-sessions-drawer/DeleteClosedSessionsDrawer';
import { SessionTable } from './parts/session-table/SessionTable';
import type { RoleFilter, SessionFilters, StatusFilter } from './types';
import { useUserSessions } from './useUserSessions';
import styles from './SessionList.module.css';

type OpenDrawer = 'create' | 'delete-closed' | null;

export default function SessionList() {
  usePageNavigation({ pageTitle: 'Seznam relací' });
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.uid ?? '';
  const setSessionFromModel = useSessionStore((state) => state.setSessionFromModel);

  const { sessions, isLoading, error, removeSessions } = useUserSessions(user?.uid);
  const [filters, setFilters] = useState<SessionFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [openDrawer, setOpenDrawer] = useState<OpenDrawer>(null);

  const visibleSessions = filterAndSortSessions(sessions, filters, sort, userId);
  const closedHostedCount = sessions.filter(
    (session) => session.hostId === userId && !session.isActive
  ).length;

  const updateFilters = (changes: Partial<SessionFilters>) =>
    setFilters((current) => ({ ...current, ...changes }));

  const openSession = (session: Session) => {
    setSessionFromModel(session);
    const query = new URLSearchParams(createSessionRouterQuery(session));
    void navigate(`${Routes.Session}?${query.toString()}`);
  };

  const deleteClosedSessions = async () => {
    removeSessions(await deleteClosedHostedSessions(userId));
  };

  const renderSessions = () => {
    if (isLoading) return <LoadingSpinner label="Načítám relace…" />;
    if (error) return <ErrorMessage message={error} />;

    if (visibleSessions.length === 0) {
      return (
        <p className={styles.empty}>
          {sessions.length === 0
            ? 'Zatím nemáš žádné relace.'
            : 'Žádné relace neodpovídají filtru.'}
        </p>
      );
    }

    return (
      <SessionTable
        sessions={visibleSessions}
        userId={userId}
        sort={sort}
        onSort={(field) => setSort((current) => toggleSort(current, field))}
        onOpen={openSession}
      />
    );
  };

  return (
    <section
      className={styles.container}
      data-testid="session-list-view"
    >
      <div className={styles.actions}>
        <Button
          type="button"
          icon={Plus}
          label="Vytvořit relaci"
          onClick={() => setOpenDrawer('create')}
        />
        <Button
          type="button"
          icon={UserPlus}
          label="Připojit se"
          colorVariation="secondary"
          styleVariation="outlined"
          onClick={() => void navigate(Routes.Join)}
        />
        <Button
          type="button"
          icon={Trash2}
          label={
            closedHostedCount > 0 ? `Smazat uzavřené (${closedHostedCount})` : 'Smazat uzavřené'
          }
          colorVariation="secondary"
          styleVariation="outlined"
          disabled={isLoading || closedHostedCount === 0}
          onClick={() => setOpenDrawer('delete-closed')}
        />
      </div>

      <Input
        type="search"
        value={filters.query}
        onValueChange={(query) => updateFilters({ query })}
        prependIcon={Search}
        placeholder="Hledat podle názvu…"
        aria-label="Hledat relace"
      />

      <div className={styles.filters}>
        <SegmentGroup
          aria-label="Filtrovat podle role"
          options={roleOptions}
          value={filters.role}
          onValueChange={(role) => updateFilters({ role: role as RoleFilter })}
        />
        <SegmentGroup
          aria-label="Filtrovat podle stavu"
          options={statusOptions}
          value={filters.status}
          onValueChange={(status) => updateFilters({ status: status as StatusFilter })}
        />
      </div>

      {renderSessions()}

      {openDrawer === 'create' && <CreateSessionDrawer onClose={() => setOpenDrawer(null)} />}
      {openDrawer === 'delete-closed' && (
        <DeleteClosedSessionsDrawer
          sessionCount={closedHostedCount}
          onConfirm={deleteClosedSessions}
          onClose={() => setOpenDrawer(null)}
        />
      )}
    </section>
  );
}
