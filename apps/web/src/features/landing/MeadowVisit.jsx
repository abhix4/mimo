import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { accessories } from '@wishper/contracts';
import BunnyFace from '../../components/BunnyFace';
import { Clover, Pip } from '../../components/FriendsBanner';
import './meadow-visit.css';

function Accessory({ item }) {
  if (!item) return null;
  return <svg className="visit-accessory" data-item={item} viewBox="0 0 64 60" aria-hidden="true">
    {item === 'bow' && <>
      <path fill="#fc386c" d="M33 22C-2-15-7 29 6 47q4 6 26-9c31 23 34 2 29-23-2-11-14-9-28 7Z"/>
      <path stroke="#cc245c" strokeWidth="6" strokeLinecap="round" d="m15 26 12 5m11 0 11-5" />
      <rect fill="#ff799e" x="23" y="19" width="18" height="24" rx="7"/>
    </>}
    {item === 'daisy' && <>
      {[0, 60, 120, 180, 240, 300].map(angle => <ellipse key={angle} cx="32" cy="14" rx="11" ry="14" transform={`rotate(${angle} 32 30)`} fill="white"/>)}
      <circle cx="32" cy="30" r="12" fill="#ffbf09" />
    </>}
    {item === 'crown' && <>
      <path d="M8 48 3 13l17 10L32 4l12 19 17-10-5 35Z" fill="#ffd919"/>
      {[5, 32, 59].map(x => <circle key={x} cx={x} cy={x === 32 ? 6 : 13} r="4.8" fill="#ffbd00"/>)}
      <rect x="7" y="43" width="50" height="11" rx="5" fill="#ffa310"/>
      <path fill="#fd4a72" d="m32 22 7 8-7 9-7-9Z"/>
    </>}
  </svg>;
}

function MeadowFriendsPreview({ accessory, greeting, greet }) {
  return <div className="visit-window" data-greeting={greeting}>
    <div className="visit-friends">
      <button className="visit-bunny" type="button" aria-label="Say hello to Mimo" onClick={() => greet('Mimo')}>
        <BunnyFace mood={greeting ? 'love' : 'playful'} />
        <Accessory key={accessory} item={accessory} />
        <span aria-hidden="true" className="visit-paws" />
      </button>
      <button className="visit-pip" type="button" aria-label="Say hello to Pip the duckling" onClick={() => greet('Pip')}>
        <svg aria-hidden="true" viewBox="614 228 291 202"><Pip /></svg>
      </button>
      <button className="visit-clover" type="button" aria-label="Say hello to Clover the kitten" onClick={() => greet('Clover')}>
        <svg aria-hidden="true" viewBox="174 216 274 224"><Clover /></svg>
      </button>
      <span className="sr-only" role="status">{greeting && greeting + ' says hello!'}</span>
    </div>
  </div>;
}

export default function MeadowVisit() {
  const [accessory, setAccessory] = useState('daisy');
  const [greeting, setGreeting] = useState(null);
  useEffect(() => {
    if (!greeting) return;
    const timer = setTimeout(() => setGreeting(null), 1450);
    return () => clearTimeout(timer);
  }, [greeting]);

  return <>
    <section id="meet-mimo" className="visit-spread" aria-labelledby="visit-title">
      <div className="visit-copy">
        <h2 id="visit-title">Meet Mimo and friends</h2>
        <p>Each new entry earns you five carrots. Spend them on a new look for Mimo or invite Pip the duckling and Clover the kitten to the meadow.</p>
      </div>
      <MeadowFriendsPreview accessory={accessory} greeting={greeting} greet={setGreeting} />
      <fieldset className="visit-looks">
        <legend>Try a look on Mimo</legend>
        <div>
          {accessories.map(({ id, name }) => (
            <button key={id} aria-pressed={id === accessory}
              onClick={() => setAccessory(current => current === id ? null : id)} type="button">
              <Accessory item={id} />{name}
            </button>
          ))}
        </div>
      </fieldset>
    </section>
    <section className="practice-invite" aria-labelledby="practice-title">
      <svg viewBox="165 187 303 273" className="practice-book" aria-hidden="true">
        <Clover />
        <path d="m177 259 21 8m13-31-14-21m213 19 23-22m1 52 23-7" strokeWidth="12" stroke="#ff9c00" strokeLinecap="round"/>
      </svg>
      <div>
        <h2 id="practice-title">Try a page before you sign in</h2>
        <p>Pick a tone for Mimo and try a writing prompt. Your practice entry won’t be saved.</p>
      </div>
      <Link to="/onboarding/preview">Preview setup <ArrowRight size={20} aria-hidden="true" /></Link>
    </section>
  </>;
}
