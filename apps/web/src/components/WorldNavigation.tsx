import { useRecoilValue } from 'recoil';
import { isThoughtUpdated, userState } from '../app/state';
import api from '../lib/api';
import AssetIcon from './AssetIcon';
import { useEffect, useState, type Ref } from 'react';
import { Link, NavLink } from 'react-router-dom';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { Button, Navigation, Tooltip } from './ui/mimo';
import '../features/world/world.css';

interface Props { name?: string; onSignOut?: () => Promise<void>; onReset?: () => void; resetDisabled?: boolean; onNewEntry?: (button: HTMLButtonElement) => void; newEntryDisabled?: boolean; newEntryRef?: Ref<HTMLButtonElement>; showConversations?: boolean; conversationsDisabled?: boolean; onSearchJournals?: () => void; searchDisabled?: boolean }

interface CarrotBalance {
  userId: string;
  value: number;
  revision: number;
  delta: number;
}

export default function WorldNavigation({ name = 'friend', onSignOut, onReset, resetDisabled, onNewEntry, newEntryDisabled, newEntryRef, showConversations, conversationsDisabled, onSearchJournals, searchDisabled }: Props) {
  const user = useRecoilValue(userState) as { userId?: string };
  const journalUpdated = useRecoilValue(isThoughtUpdated);
  const [balance, setBalance] = useState<CarrotBalance | null>(null);
  const signedIn = Boolean(onSignOut && user.userId);
  useEffect(() => {
    const userId = user.userId;
    if (!signedIn || !userId) return;
    const request = new AbortController();
    api.get<{ carrots: number }>('/api/rewards', { signal: request.signal }).then(({ data }) => {
      if (request.signal.aborted || !Number.isFinite(data.carrots)) return;
      setBalance(previous => {
        if (previous?.userId !== userId) return { userId, value: data.carrots, revision: 0, delta: 0 };
        const delta = data.carrots - previous.value;
        return delta ? { userId, value: data.carrots, revision: previous.revision + 1, delta } : previous;
      });
    }).catch(() => { /* Keep the last known balance on a failed refresh. */ });
    return () => request.abort();
  }, [user.userId, journalUpdated, signedIn]);

  useEffect(() => {
    if (!balance?.delta) return;
    const timeout = window.setTimeout(() => {
      setBalance(current => current === balance ? { ...balance, delta: 0 } : current);
    }, 1050);
    return () => window.clearTimeout(timeout);
  }, [balance]);

  const currentBalance = signedIn && balance?.userId === user.userId ? balance : null;
  const carrots = currentBalance?.value;
  const delta = currentBalance?.delta ?? 0;
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : undefined;
  const firstName = name.trim().split(/\s+/)[0] || 'friend';
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  async function signOut() {
    if (!onSignOut || signingOut) return;
    setSigningOut(true);
    setError('');
    try { await onSignOut(); }
    catch {
      setError('We couldn’t sign you out. Please try again.');
      setSigningOut(false);
    }
  }
  return <div className="mimo-ui">
    <header className="world-header">
      <Navigation brandHref="/">
        <div className="world-nav-links"><NavLink className="world-page-link" to="/journals"><AssetIcon name="journal" />Journals</NavLink><NavLink className="world-page-link" to="/talk"><AssetIcon name="talk" />Talk</NavLink><span className="world-page-link world-page-link--disabled" aria-disabled="true"><AssetIcon name="insights" />Insights<span className="world-nav-soon">Soon</span></span>
          {showConversations && (conversationsDisabled
            ? <span className="world-page-link world-page-link--disabled" aria-disabled="true"><AssetIcon name="conversation" size={24} />Conversations</span>
            : <NavLink className="world-page-link" to="/conversations"><AssetIcon name="conversation" size={24} />Conversations</NavLink>)}
          {(onSearchJournals || onNewEntry) && <div className="world-journal-actions">
          {onSearchJournals && <Tooltip content="Search journals">
            <Button variant="secondary" size="icon" aria-label="Search journals" disabled={searchDisabled} onClick={onSearchJournals}><AssetIcon name="search" size={24} /></Button>
          </Tooltip>}
          {onNewEntry && <Button ref={newEntryRef} variant="secondary" disabled={newEntryDisabled} onClick={event => onNewEntry(event.currentTarget)}>
            <AssetIcon name="newEntry" size={25} />New entry
          </Button>}
          </div>}
          {onReset && <Tooltip content="Start a new conversation">
            <Button variant="secondary" size="icon" aria-label="Start a new conversation" disabled={resetDisabled} onClick={onReset}><AssetIcon name="glitter" size={25} /></Button>
          </Tooltip>}
        </div>
        <div className="world-account-actions">
          <Tooltip content="Your little carrot stash">
            <span key={currentBalance?.revision ?? 0} className="world-carrots" data-change={direction} aria-hidden="true">
              <AssetIcon name="carrot" />
              <span>{carrots?.toLocaleString() ?? '—'}</span>
              {direction && <span className="world-carrot-delta">{delta > 0 ? '+' : '−'}{Math.abs(delta).toLocaleString()}</span>}
            </span>
            <span className="sr-only" role="status">
              {carrots == null ? 'Carrot balance unavailable' : `Carrot balance: ${carrots.toLocaleString()}`}
            </span>
          </Tooltip>
          <Dropdown.Root><Dropdown.Trigger asChild><Button variant="secondary" size="icon" className="world-avatar" aria-label="Open your account">{firstName.charAt(0).toUpperCase()}<ChevronDown size={11} aria-hidden="true" /></Button></Dropdown.Trigger><Dropdown.Portal><Dropdown.Content className="mimo-ui world-account-menu" sideOffset={10} align="end"><Dropdown.Label className="world-account-label">Your little space, {firstName}</Dropdown.Label><Dropdown.Item asChild><Link to="/profile"><AssetIcon name="profile" size={24} />My profile</Link></Dropdown.Item><Dropdown.Item disabled><AssetIcon name="shopBag" size={24} />Shop<span className="world-nav-soon">Soon</span></Dropdown.Item>{onSignOut && <><Dropdown.Separator /><Dropdown.Item disabled={signingOut} onSelect={() => { void signOut(); }}><AssetIcon name="signOut" size={24} />{signingOut ? 'Signing out…' : 'Sign out'}</Dropdown.Item></>}</Dropdown.Content></Dropdown.Portal></Dropdown.Root>
        </div>
      </Navigation>
    </header>
    {error && <p className="world-navigation-error" role="alert">{error}</p>}
  </div>;
}
