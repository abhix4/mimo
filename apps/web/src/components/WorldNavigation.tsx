import AssetIcon from './AssetIcon';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { ShoppingBag, ChevronDown, LogOut, RotateCcw } from 'lucide-react';
import { Button, Navigation, Tooltip } from './ui/mimo';
import '../features/world/world.css';

interface Props { name?: string; onSignOut?: () => Promise<void>; onReset?: () => void; resetDisabled?: boolean }

export default function WorldNavigation({ name = 'friend', onSignOut, onReset, resetDisabled }: Props) {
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
        <div className="world-nav-links"><NavLink className="world-page-link" to="/journals"><AssetIcon name="journal" />Journals</NavLink><NavLink className="world-page-link" to="/talk"><AssetIcon name="talk" />Talk</NavLink><span className="world-page-link world-page-link--disabled" aria-disabled="true"><AssetIcon name="insights" />Insights<span className="world-nav-soon">Soon</span></span>{onReset && <Tooltip content="Start a new conversation"><Button variant="secondary" size="icon" aria-label="Start a new conversation" disabled={resetDisabled} onClick={onReset}><RotateCcw size={18} /></Button></Tooltip>}</div>
        <div className="world-account-actions"><Tooltip content="Your little carrot stash"><span className="world-carrots" aria-label="Carrot balance: 12"><AssetIcon name="carrot" /><span>12</span></span></Tooltip>
          <Dropdown.Root><Dropdown.Trigger asChild><Button variant="secondary" size="icon" className="world-avatar" aria-label="Open your account">{firstName.charAt(0).toUpperCase()}<ChevronDown size={11} aria-hidden="true" /></Button></Dropdown.Trigger><Dropdown.Portal><Dropdown.Content className="mimo-ui world-account-menu" sideOffset={10} align="end"><Dropdown.Label className="world-account-label">Your little space, {firstName}</Dropdown.Label><Dropdown.Item asChild><Link to="/profile"><AssetIcon name="profile" size={24} />My profile</Link></Dropdown.Item><Dropdown.Item disabled><ShoppingBag size={17} aria-hidden="true" />Shop<span className="world-nav-soon">Soon</span></Dropdown.Item>{onSignOut && <><Dropdown.Separator /><Dropdown.Item disabled={signingOut} onSelect={() => { void signOut(); }}><LogOut size={17} />{signingOut ? 'Signing out…' : 'Sign out'}</Dropdown.Item></>}</Dropdown.Content></Dropdown.Portal></Dropdown.Root>
        </div>
      </Navigation>
    </header>
    {error && <p className="world-navigation-error" role="alert">{error}</p>}
  </div>;
}
