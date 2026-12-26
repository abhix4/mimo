import { EquippedAccessory } from '../mascot/MimoMascot';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRecoilValue } from 'recoil';
import { accessories, meadowFriends, type Accessory, type FriendId, type Rewards, type ShopItemId } from '@wishper/contracts';
import { isThoughtUpdated } from '../../app/state';
import api from '../../lib/api';

interface Wardrobe {
  wallet: Rewards | null;
  equipped: Accessory | null;
  visiting: FriendId[];
  busy: boolean;
  error: string;
  refresh: () => void;
  apply: (item: Accessory | null) => Promise<void>;
  toggleFriend: (id: FriendId) => Promise<void>;
}
const Context = createContext<Wardrobe | null>(null);
export const useWardrobe = () => useContext(Context);

export function WardrobeProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const key = 'mimo:accessory:' + userId;
  const hiddenKey = 'mimo:hiddenFriends:' + userId;
  const journalUpdated = useRecoilValue(isThoughtUpdated);
  const [wallet, setWallet] = useState<Rewards | null>(null);
  const [selection, setSelection] = useState<string | null>(() => {
    try { return localStorage.getItem(key); } catch { return null; }
  });
  const [hidden, setHidden] = useState<FriendId[]>(() => {
    try {
      const saved = localStorage.getItem(hiddenKey)?.split(',');
      return meadowFriends.map(friend => friend.id).filter(id => saved?.includes(id));
    } catch { return []; }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  function refresh() {
    setError('');
    setRevision(value => value + 1);
  }
  const pending = useRef(false);
  const equipped = accessories.find(item => item.id === selection && wallet?.owned.includes(item.id))?.id ?? null;
  const visiting = meadowFriends.map(friend => friend.id).filter(id => wallet?.owned.includes(id) && !hidden.includes(id));

  useEffect(() => {
    if (busy) return;
    const request = new AbortController();
    api.get<Rewards>('/api/rewards', { signal: request.signal }).then(({ data }) => {
      if (!request.signal.aborted) setWallet({ ...data, owned: data.owned ?? [] });
    }).catch(() => {
      if (!request.signal.aborted) setError('Couldn’t refresh your carrots.');
    });
    return () => request.abort();
  }, [journalUpdated, revision, busy]);

  async function ensureOwned(item: ShopItemId | null) {
    if (pending.current || !wallet) return false;
    setError('');
    if (!item || wallet.owned.includes(item)) return true;
    pending.current = true;
    setBusy(true);
    try {
      const { data } = await api.post<Rewards>('/api/rewards/purchase', { id: item });
      setWallet(data);
      return data.owned.includes(item);
    } catch {
      setError('Couldn’t confirm your purchase. Check your balance and try again.');
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function toggleFriend(id: FriendId) {
    if (!await ensureOwned(id)) return;
    const next = visiting.includes(id) ? [...hidden, id] : hidden.filter(friend => friend !== id);
    setHidden(next);
    try { localStorage.setItem(hiddenKey, next.join(',')); }
    catch { setError('This browser couldn’t save your choice for next time.'); }
  }

  async function apply(item: Accessory | null) {
    if (!await ensureOwned(item)) return;
    setSelection(item);
    try {
      if (item) localStorage.setItem(key, item);
      else localStorage.removeItem(key);
    } catch {
      setError('This browser couldn’t save your choice for next time.');
    }
  }

  return <Context.Provider value={{ wallet, equipped, visiting, busy, error, apply, toggleFriend, refresh }}>
    <EquippedAccessory.Provider value={equipped}>{children}</EquippedAccessory.Provider>
  </Context.Provider>;
}
