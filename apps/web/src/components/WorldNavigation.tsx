import { useRecoilValue } from 'recoil';
import { userState } from '../app/state';
import { useWardrobe } from '../features/shop/Wardrobe';
import AssetIcon from './AssetIcon';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { Button, Navigation } from './ui/mimo';
import '../features/world/world.css';

interface Props { name?: string; onSignOut: () => Promise<void> }

interface CarrotBalance {
  userId: string;
  value: number;
  revision: number;
  delta: number;
}

export default function WorldNavigation({ name = 'friend', onSignOut }: Props) {
  const { pathname } = useLocation();
  const section = pathname.toLowerCase().split('/')[1];
  const user = useRecoilValue(userState) as { userId?: string };
  const wardrobe = useWardrobe();
  const amount = wardrobe?.wallet?.carrots;
  const [balance, setBalance] = useState<CarrotBalance | null>(null);
  useEffect(() => {
    const userId = user.userId;
    if (!userId || amount == null) return;
    setBalance(previous => {
      if (previous?.userId !== userId) return { userId, value: amount, revision: 0, delta: 0 };
      const delta = amount - previous.value;
      return delta ? { userId, value: amount, revision: previous.revision + 1, delta } : previous;
    });
  }, [user.userId, amount]);

  useEffect(() => {
    if (!balance?.delta) return;
    const timeout = window.setTimeout(() => {
      setBalance(current => current === balance ? { ...balance, delta: 0 } : current);
    }, 1050);
    return () => window.clearTimeout(timeout);
  }, [balance]);

  const currentBalance = balance?.userId === user.userId ? balance : null;
  const carrots = currentBalance?.value;
  const delta = currentBalance?.delta ?? 0;
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : undefined;
  const firstName = name.trim().split(/\s+/)[0] || 'friend';
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  async function signOut() {
    if (signingOut) return;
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
        <div className="world-nav-links">
          <Link className="world-page-link" to="/" aria-current={section === '' ? 'page' : undefined}><AssetIcon name="home" size={26} />Home</Link>
          <Link className="world-page-link" to="/journals" aria-current={section === 'journals' || section === 'vault' ? 'page' : undefined}><AssetIcon name="journal" size={26} />Journals</Link>
          <Link className="world-page-link" to="/talk" aria-current={section === 'talk' || section === 'conversations' ? 'page' : undefined}><AssetIcon name="talk" size={26} />Talk</Link>
          <Link className="world-page-link" to="/insights" aria-current={section === 'insights' ? 'page' : undefined}><AssetIcon name="insights" size={26} />Insights</Link>
        </div>
        <div className="world-account-actions">
          <Link to="/shop" className="world-shop-link" aria-current={section === 'shop' ? 'page' : undefined} aria-label={carrots == null ? 'Open shop' : `Open shop, ${carrots.toLocaleString()} carrots`}>
            <span key={currentBalance?.revision ?? 0} className="world-carrots" data-change={direction} aria-hidden="true">
              <AssetIcon name="carrot" size={28} />
              <span>{carrots?.toLocaleString() ?? '—'}</span>
              {direction && <span className="world-carrot-delta">{delta > 0 ? '+' : '−'}{Math.abs(delta).toLocaleString()}</span>}
            </span>
          </Link>
          <span className="sr-only" role="status">{carrots == null ? 'Carrot balance unavailable' : `Carrot balance: ${carrots.toLocaleString()}`}</span>
          <Dropdown.Root>
            <Dropdown.Trigger asChild>
              <Button variant="secondary" size="icon" className="world-avatar" aria-current={section === 'profile' ? 'page' : undefined} aria-label="Open your account">{firstName.charAt(0).toUpperCase()}<ChevronDown size={14} aria-hidden="true" /></Button>
            </Dropdown.Trigger>
            <Dropdown.Portal>
              <Dropdown.Content className="mimo-ui world-account-menu" sideOffset={10} align="end" collisionPadding={12}>
                <Dropdown.Label className="world-account-label">Hi, {firstName}</Dropdown.Label>
                <Dropdown.Item asChild><Link to="/profile"><AssetIcon name="profile" size={24} />My profile</Link></Dropdown.Item>
                <Dropdown.Item asChild><Link to="/conversations"><AssetIcon name="conversation" size={24} />Conversations</Link></Dropdown.Item>
                <Dropdown.Item asChild><Link to="/shop"><AssetIcon name="shopBag" size={24} />Shop</Link></Dropdown.Item>
                <Dropdown.Separator />
                <Dropdown.Item disabled={signingOut} onSelect={() => { void signOut(); }}><AssetIcon name="signOut" size={24} />{signingOut ? 'Signing out…' : 'Sign out'}</Dropdown.Item>
              </Dropdown.Content>
            </Dropdown.Portal>
          </Dropdown.Root>
        </div>
      </Navigation>
    </header>
    {error && <p className="world-navigation-error" role="alert">{error}</p>}
  </div>;
}
