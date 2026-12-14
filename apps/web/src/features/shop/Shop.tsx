import { useLayoutEffect, useRef } from 'react';
import { accessories, type Accessory } from '@wishper/contracts';
import AssetIcon from '../../components/AssetIcon';
import { Button } from '../../components/ui/mimo';
import { drawMimo } from '../mascot/engine/mimo';
import { sampleMimoPose } from '../mascot/engine/mimo/pose';
import { useWardrobe } from './Wardrobe';
import './shop.css';

function Preview({ item }: { item: Accessory }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 200, 200);
    drawMimo(ctx, sampleMimoPose('idle', 'idle', 0, 0, true), 100, 269, 1, item);
  }, [item]);
  return <canvas ref={canvas} className="shop-preview" width="200" height="200" aria-hidden="true" />;
}

export default function Shop() {
  const wardrobe = useWardrobe();
  if (!wardrobe) return null;
  const { wallet, equipped, busy, error, apply, refresh } = wardrobe;
  return <main className="mimo-ui mimo-page-container shop-page" aria-labelledby="shop-title">
    <header className="shop-heading">
      <div className="shop-title"><AssetIcon name="shopBag" size={48} /><h1 id="shop-title">Mimo’s shop</h1></div>
      <p>Earn 5 carrots for each new journal entry. Buy once and switch looks anytime.</p>
    </header>
    {wallet ? <>
      <ul className="shop-items">
        {accessories.map(item => {
          const owned = wallet.owned.includes(item.id);
          const wearing = equipped === item.id;
          const shortfall = item.price - wallet.carrots;
          const action = wearing ? 'Remove' : owned ? 'Wear' : 'Buy & wear';
          return <li key={item.id} data-wearing={wearing}>
            <Preview item={item.id} />
            <div>
              <strong>{item.name}</strong>
              <small>{wearing ? 'Wearing now' : owned ? 'Owned' : item.price + ' carrots'}</small>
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
    {busy && <span role="status">Saving purchase…</span>}
    {error && <div role="alert">{error} <Button size="small" variant="ghost" onClick={refresh}>Refresh</Button></div>}
  </main>;
}
