import { useEffect, useState } from 'react';
import { meadowFriends, type FriendId } from '@wishper/contracts';
import { Heart } from 'lucide-react';
import { FriendArt } from './FriendArt';

interface Props { mimoReaction: number; onHello: () => void }

function Visitor({ friend, mimoReaction, onHello }: Props & { friend: typeof meadowFriends[number] }) {
  const [taps, setTaps] = useState(0);
  const [happy, setHappy] = useState(false);
  useEffect(() => {
    if (!taps && !mimoReaction) return;
    setHappy(true);
    const timeout = window.setTimeout(() => setHappy(false), 1400);
    return () => window.clearTimeout(timeout);
  }, [mimoReaction, taps]);

  return <button className="meadow-friend" type="button" data-visitor={friend.id} data-happy={happy}
    title={friend.name + ' the ' + friend.species}
    aria-label={'Say hello to ' + friend.name + ' the ' + friend.species}
    onClick={() => { setTaps(value => value + 1); onHello(); }}>
    <FriendArt friend={friend.id} />
    {happy && <span className="friend-heart" key={mimoReaction + '-' + taps} aria-hidden="true">
      <Heart size={21} fill="#ff8882" stroke="#fff9e9" />
    </span>}
  </button>;
}

export function MeadowFriends({ visiting, ...props }: Props & { visiting: FriendId[] }) {
  return <div className="meadow-friends">
    {meadowFriends.map(friend => visiting.includes(friend.id)
      && <Visitor key={friend.id} friend={friend} {...props} />)}
  </div>;
}
