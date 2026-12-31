import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { accessories, meadowFriends } from '@wishper/contracts';
import { EquippedAccessory, MimoMascot } from '../mascot/MimoMascot';
import { MeadowFriends } from '../friends/MeadowFriends';
import JournalSticker from '../thoughts/JournalSticker';
import MeadowScene from '../../components/MeadowScene';
import './meadow-visit.css';

const visitors = meadowFriends.map(friend => friend.id);

export default function MeadowVisit() {
  const [accessory, setAccessory] = useState('daisy');
  const [reaction, setReaction] = useState(0);
  const mimo = useRef(null);

  function tryOn(id) {
    setAccessory(current => current === id ? null : id);
    mimo.current?.play('happy');
  }

  return (
    <>
      <section id="meet-mimo" className="meadow-visit" aria-labelledby="visit-title">
        <MeadowScene />
        <div className="visit-spread">
          <div className="visit-copy">
            <h2 id="visit-title">Meet Mimo and friends.</h2>
            <p>Each new entry earns you five carrots. Use them to dress up Mimo or invite Pip the duckling and Clover the kitten to the meadow.</p>
            <fieldset>
              <legend>Try a look on Mimo</legend>
              {accessories.map(({ id, name }) => (
                <button key={id} aria-pressed={id === accessory} onClick={() => tryOn(id)} type="button">
                  {name}
                </button>
              ))}
            </fieldset>
          </div>
          <div className="visit-friends">
            <button className="visit-bunny" type="button" aria-label="Say hello to Mimo"
              onClick={() => { mimo.current?.tap(); setReaction(value => value + 1); }}>
              <EquippedAccessory.Provider value={accessory}>
                <MimoMascot ref={mimo} />
              </EquippedAccessory.Provider>
            </button>
            <MeadowFriends visiting={visitors} mimoReaction={reaction} listening={false}
              onHello={() => mimo.current?.play('happy')} />
          </div>
        </div>
      </section>
      <section className="practice-invite" aria-labelledby="practice-title">
        <JournalSticker value="📔" />
        <div>
          <h2 id="practice-title">Try a page before you sign in.</h2>
          <p>Choose how Mimo talks to you and try a writing prompt. Your practice entry stays unsaved.</p>
        </div>
        <Link to="/onboarding/preview">Try the setup <ArrowRight size={20} aria-hidden="true" /></Link>
      </section>
    </>
  );
}
