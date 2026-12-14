import { EquippedAccessory } from '../mascot/MimoMascot';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRecoilValue } from 'recoil';
import type { Accessory, Rewards } from '@wishper/contracts';
import { isThoughtUpdated } from '../../app/state';
import api from '../../lib/api';

interface Wardrobe {
  wallet: Rewards | null;
  equipped: Accessory | null;
  busy: boolean;
  error: string;
  refresh: () => void;
  apply: (item: Accessory | null) => Promise<void>;
}
const Context = createContext<Wardrobe | null>(null);
export const useWardrobe = () => useContext(Context);

export function WardrobeProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const key = 'mimo:accessory:' + userId;
  const journalUpdated = useRecoilValue(isThoughtUpdated);
  const [wallet, setWallet] = useState<Rewards | null>(null);
  const [selection, setSelection] = useState<string | null>(() => {
    try { return localStorage.getItem(key); } catch { return null; }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  function refresh() {
    setError('');
    setRevision(value => value + 1);
  }
  const pending = useRef(false);
  const equipped = wallet?.owned.find(id => id === selection) ?? null;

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

  async function apply(item: Accessory | null) {
    if (pending.current || !wallet) return;
    setError('');
    if (item && !wallet.owned.includes(item)) {
      pending.current = true;
      setBusy(true);
      try {
        const { data } = await api.post<Rewards>('/api/rewards/purchase', { id: item });
        setWallet(data);
      } catch {
        setError('Couldn’t confirm your purchase. Check your balance and try again.');
        return;
      } finally {
        pending.current = false;
        setBusy(false);
      }
    }
    setSelection(item);
    try {
      if (item) localStorage.setItem(key, item);
      else localStorage.removeItem(key);
    } catch {
      setError('This browser couldn’t save your choice for next time.');
    }
  }

  return <Context.Provider value={{ wallet, equipped, busy, error, apply, refresh }}>
    <EquippedAccessory.Provider value={equipped}>{children}</EquippedAccessory.Provider>
  </Context.Provider>;
}
