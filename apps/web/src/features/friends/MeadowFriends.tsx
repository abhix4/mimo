import { useRef } from 'react';
import { meadowFriends, type FriendId } from '@wishper/contracts';
import { FriendArt, type FriendHandle } from './FriendArt';

interface Props {
  mimoReaction: number;
  listening: boolean;
  reducedMotion?: boolean;
  onHello: () => void;
}

function Visitor({ friend, onHello, ...props }: Props & { friend: typeof meadowFriends[number] }) {
  const character = useRef<FriendHandle>(null);
  return <button className="meadow-friend" type="button" data-visitor={friend.id}
    title={friend.name + ' the ' + friend.species}
    aria-label={'Say hello to ' + friend.name + ' the ' + friend.species}
    onClick={() => { character.current?.tap(); onHello(); }}>
    <FriendArt ref={character} friend={friend.id} {...props} />
  </button>;
}

export function MeadowFriends({ visiting, ...props }: Props & { visiting: FriendId[] }) {
  return <div className="meadow-friends">
    {meadowFriends.map(friend => visiting.includes(friend.id)
      && <Visitor key={friend.id} friend={friend} {...props} />)}
  </div>;
}
