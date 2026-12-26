import { useLayoutEffect, useRef } from 'react';
import { accessories, meadowFriends, type Accessory } from '@wishper/contracts';
import AssetIcon from '../../components/AssetIcon';
import { Button } from '../../components/ui/mimo';
import { FriendArt } from '../friends/FriendArt';
import { createMimo } from '../mascot/engine/mimo';
import { sampleMimoPose } from '../mascot/engine/mimo/pose';
import { useWardrobe } from './Wardrobe';
import './shop.css';

function Preview({ item }: { item: Accessory }) {
  const host = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const character = createMimo();
    character.svg.setAttribute('viewBox', '-100 -269 200 200');
    character.update(sampleMimoPose('idle', 'idle', 0, 0, true), item);
    host.current!.replaceChildren(character.svg);
    return () => character.svg.remove();
  }, [item]);
  return <span ref={host} className="shop-preview" aria-hidden="true" />;
}

export default function Shop() {
  const wardrobe = useWardrobe();
  if (!wardrobe) return null;
  const { wallet, equipped, visiting, busy, error, apply, toggleFriend, refresh } = wardrobe;
  return <main className="mimo-ui mimo-page-container shop-page" aria-labelledby="shop-title">
    <header className="page-heading shop-heading">
      <h1 id="shop-title"><AssetIcon name="shopBag" size={40} />Mimo’s shop</h1>
      <p>Each new journal entry earns 5 carrots. Friends join Mimo at home.</p>
    </header>
    {error && <div role="alert">{error} <Button size="small" variant="ghost" onClick={refresh}>Refresh</Button></div>}
    {busy && <span className="sr-only" role="status">Saving purchase…</span>}
    {wallet ? <>
      <h2 id="shop-friends">Meadow friends</h2>
      <ul className="shop-items shop-friends" aria-labelledby="shop-friends">
        {meadowFriends.map(friend => {
          const owned = wallet.owned.includes(friend.id);
          const here = visiting.includes(friend.id);
          const shortfall = friend.price - wallet.carrots;
          const action = !owned ? 'Unlock' : here ? 'Hide' : 'Invite back';
          return <li key={friend.id} data-visitor={friend.id} data-wearing={here}>
            <FriendArt friend={friend.id} />
            <div>
              <strong>{friend.name} the {friend.species}</strong>
              {owned ? <small>{here ? 'With Mimo at home' : 'Unlocked'}</small>
                : <small><AssetIcon name="carrot" size={20} /> {friend.price} carrots</small>}
            </div>
            <Button size="small" variant={here ? 'secondary' : 'primary'} disabled={busy || (!owned && shortfall > 0)}
              aria-label={action + ' ' + friend.name + (owned ? '' : ' for ' + friend.price + ' carrots' + (shortfall > 0 ? ', need ' + shortfall + ' more' : ''))}
              onClick={() => void toggleFriend(friend.id)}>{!owned && shortfall > 0 ? 'Need ' + shortfall + ' more' : action}</Button>
          </li>;
        })}
      </ul>
      <h2 id="shop-accessories">Accessories</h2>
      <ul className="shop-items" aria-labelledby="shop-accessories">
        {accessories.map(item => {
          const owned = wallet.owned.includes(item.id);
          const wearing = equipped === item.id;
          const shortfall = item.price - wallet.carrots;
          const action = wearing ? 'Remove' : owned ? 'Wear' : 'Buy & wear';
          return <li key={item.id} data-wearing={wearing}>
            <Preview item={item.id} />
            <div>
              <strong>{item.name}</strong>
              <small>{wearing ? 'Wearing now' : owned ? 'Owned' : <><AssetIcon name="carrot" size={20} /> {item.price} carrots</>}</small>
              {!owned && shortfall > 0 && <small>Need {shortfall} more</small>}
            </div>
            <Button size="small" variant={wearing ? 'secondary' : 'primary'}
              aria-label={action + ' ' + item.name + (owned ? '' : ' for ' + item.price + ' carrots')}
              disabled={busy || (!owned && shortfall > 0)}
              onClick={() => void apply(wearing ? null : item.id)}>{action}</Button>
          </li>;
        })}
      </ul>
    </> : !error && <p role="status">Counting carrots…</p>}
  </main>;
}
