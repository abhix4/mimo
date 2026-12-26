import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAccount } from '../auth/SessionGate';
import { chooseCheckIn, markOffered, offeredToday } from './checkIns';
import { useRecoilValue } from 'recoil';
import { userState } from '../../app/state';
import LittleWorld from './LittleWorld';

export default function WorldHome({ onWriteJournal }: { onWriteJournal: (text: string) => void }) {
  const navigate = useNavigate();
  const { profile, session } = useAccount();
  const key = 'mimo.home.checkIn.' + session?.user.id;
  const [checkIn] = useState(() => typeof window === 'undefined' || offeredToday(key) || window.matchMedia('(max-height: 540px)').matches
    ? undefined : chooseCheckIn(profile));
  useEffect(() => { if (checkIn) markOffered(key); }, [key, checkIn]);
  const user = useRecoilValue(userState) as { name?: string };
  return <LittleWorld
    name={user.name || 'friend'}
    homeCheckIn={checkIn}
    onWriteJournal={onWriteJournal}
    onSendThought={(thought, checkInId) => navigate('/talk', { state: { thought, checkInId } })}
  />;
}
