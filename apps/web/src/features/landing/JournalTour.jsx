import { useState } from 'react';
import { ArrowRight, Check, Footprints, Heart, Leaf, BookOpen } from 'lucide-react';
import BunnyFace from '../../components/BunnyFace';
import { journalInsights } from '../insights/journalInsights';
import './journal-tour.css';

const entries = [
  { id: 'thu', day: 'Thursday', title: 'The long way home', content: 'Birds sang as I walked home through the park.' },
  { id: 'wed', day: 'Wednesday', title: 'One more minute', content: 'My sister and I sat on a bench in the park until the streetlights came on.' },
  { id: 'mon', day: 'Monday', title: 'After dinner', content: 'My sister came over for dinner. We went for a walk while the pie cooled.' },
];

// Run the illustrated examples through the real matching rules.
const { themes } = journalInsights(entries);
const themeIcons = { Family: Heart, Nature: Leaf, Movement: Footprints };
const moods = ['happy', 'curious', 'playful', 'love'];
const replies = [
  { tone: 'Gentle', face: 'calm', text: 'Just you and the birds for a little while.' },
  { tone: 'Playful', face: 'playful', text: 'A free concert! Did the birds get an encore?' },
  { tone: 'Thoughtful', face: 'curious', text: 'What else did you notice in the park?' },
];

function Doodles({ mood }) {
  return <svg className="tour-doodles" viewBox="0 0 160 160" aria-hidden="true">
    {mood === 'happy' && <>
      <path stroke="#ffd223" strokeWidth="8" strokeLinecap="round" d="M3 70l-12-8M7 55l-6-11M17 49l-1-11" />
      <path fill="#fff" d="M128 32q4-19 8 0 18 5 0 8-4 20-8 1-19-5 0-9Z"/>
      <circle fill="#fff7a7" cx="149" cy="56" r="4"/>
    </>}
    {mood === 'curious' && <g transform="translate(20 -12) rotate(19 130 26)">
      <path stroke="#ffcf16" strokeWidth="10" strokeLinecap="round" fill="none" d="M121 20c-1-22 34-25 30-3-1 11-14 6-14 20" />
      <circle fill="#ffcf16" cx="137" cy="51" r="5" />
    </g>}
    {mood === 'playful' && <>
      <g transform="translate(76 41) rotate(10)">
        <path fill="#ffcc28" d="M-24 0 0-52 24 0Q0 7-24 0Z" />
        <path fill="#ff5265" d="M-19-11l30-17 4 9-38 18ZM-8-34l12-10 3 8-21 16Z" />
        <circle cy="-52" r="8" fill="#ff5a64"/>
      </g>
      <path stroke="#ff6c88" strokeWidth="7" strokeLinecap="round" d="M21 39l-9-10m141 40 12-4" />
      <path fill="#ffcf16" d="M-9 55l21-7-7 20Zm158-30 8-15 7 17Z" />
      <circle cx="13" cy="82" r="5" fill="white"/>
    </>}
    {mood === 'love' && <>
      <path fill="#ff3772" transform="translate(16 -12) rotate(-9 134 6)" d="M134 6c-13-26-41 0 4 24 42-35 4-45-4-24"/>
      <path fill="#fff" d="M13 45c-13-7-18 10 9 12 8-26-9-26-9-12m131 21c-6-11-18-1-2 11 20-5 13-18 2-11"/>
    </>}
  </svg>;
}

function SampleSticker({ mood }) {
  return <span key={mood} className="tour-stamp" role="img" aria-label={mood + ' bunny sticker'}>
    <BunnyFace mood={mood} />
    <Doodles mood={mood} />
  </span>;
}

function JournalExample({ sticker, onChoose }) {
  return <section id="how-it-works" className="tour-write tour-spread" aria-labelledby="tour-write-title">
    <div className="tour-copy">
      <h2 id="tour-write-title">A sticker for every mood</h2>
      <p>A few words are enough to start. Pick a sticker for this sample entry.</p>
      <div className="tour-sample" aria-live="polite" aria-atomic="true">
        <SampleSticker mood={sticker} />
        <div>
          <strong>{entries[0].title}</strong>
          <p>{entries[0].content}</p>
        </div>
      </div>
    </div>
    <fieldset className="tour-stickers">
      <legend className="sr-only">Choose a sticker for the sample entry</legend>
      {moods.map(mood => <label key={mood} data-mood={mood}>
        <input className="sr-only" type="radio" name="tour-sticker" aria-label={mood + ' bunny'}
          value={mood} checked={mood === sticker} onChange={() => onChoose(mood)} />
        <BunnyFace mood={mood} />
        <Doodles mood={mood} />
        {sticker === mood && <Check className="tour-selected" aria-hidden="true" />}
      </label>)}
    </fieldset>
    <a className="tour-arrow" href="#talk"><ArrowRight aria-hidden="true" />See the sample chat</a>
  </section>;
}

function ChatExample({ sticker }) {
  const [reply, setReply] = useState(replies[0]);
  return <section id="talk" className="tour-chat tour-spread" aria-labelledby="tour-chat-title">
    <div className="tour-copy">
      <h2 id="tour-chat-title">Talk it through with Mimo</h2>
      <p>Mimo can bring up details from your journal when you chat. Try a different tone for this reply about the walk home.</p>
    </div>
    <div className="tour-phones">
      <article className="tour-screen tour-journal" aria-label="Sample journal entry">
        <div className="tour-app-title"><BookOpen aria-hidden="true" /> Journal</div>
        <div className="tour-paper">
          <p>{entries[0].day}</p>
          <h3>{entries[0].title}</h3>
          <p>{entries[0].content}</p>
        </div>
        <div className="tour-page-sticker" data-mood={sticker}>
          <SampleSticker mood={sticker} />
        </div>
      </article>
      <article className="tour-screen tour-dialogue" aria-label="Sample conversation">
        <div className="tour-app-title"><BunnyFace mood="happy" />Mimo</div>
        <p className="tour-you"><span className="sr-only">You wrote, </span>I loved my walk home.</p>
        <div className="tour-replies" aria-live="polite" aria-atomic="true">
          {replies.map(option => <p key={option.tone} className="tour-mimo" aria-hidden={option !== reply}>
            <span className="sr-only">Mimo replies, </span>{option.text}
          </p>)}
        </div>
        <div className="tour-chat-bunny" key={reply.tone} aria-hidden="true">
          <svg viewBox="0 0 236 84" fill="#ffb07f">
            <ellipse cx="118" cy="74" rx="49" ry="7" fill="#86c82a" />
            <rect x="83" y="4" width="70" height="64" rx="25" />
            <ellipse cx="118" cy="46" rx="21" ry="17" fill="#ffe8c6" />
            {[-1, 1].map(side => <g key={side} transform={`translate(118 0) scale(${side} 1)`}>
              <ellipse cx="21" cy="66" rx="15" ry="10" />
              <ellipse cx="32" cy="34" rx="18" ry="11" transform="rotate(22 32 34)" />
              <path fill="white" d="M81 55c-5-12 10-13 8-3 9-6 13 8 1 8 6 9-7 13-8 3-6 7-13-6-1-8Z" />
              <circle cx="85" cy="58" r="3.3" fill="#fc5" />
            </g>)}
          </svg>
          <BunnyFace mood={reply.face} />
        </div>
      </article>
      <fieldset className="tour-tones">
        <legend className="sr-only">Sample reply tone</legend>
        {replies.map(option => <label key={option.tone}>
          <input className="sr-only" type="radio" name="tour-tone" checked={reply === option}
            onChange={() => setReply(option)} value={option.tone} />
          {option.tone}
        </label>)}
      </fieldset>
    </div>
    <a className="tour-arrow" href="#insights"><ArrowRight aria-hidden="true" />Explore journal insights</a>
  </section>;
}

function InsightsExample() {
  const [theme, setTheme] = useState(themes.find(option => option.label === 'Nature') ?? themes[0]);
  const [index, setIndex] = useState(0);
  const { entry, text, match } = theme.passages[index];
  const nextIndex = (index + 1) % theme.passages.length;
  return <section id="insights" className="tour-insights tour-spread" aria-labelledby="tour-insights-title">
    <div className="tour-copy">
      <h2 id="tour-insights-title">Spot familiar themes</h2>
      <p>Choose a theme to see how Insights finds connections in the sample journal.</p>
      <div className="tour-passages" aria-live="polite" aria-atomic="true">
        <p key={entry.id + theme.label}><strong>{entry.day}</strong> {text.slice(0, match.index)}<mark>{match.word}</mark>{text.slice(match.index + match.word.length)}</p>
      </div>
    </div>
    <fieldset className="tour-themes">
      <legend className="sr-only">Themes in the sample journal</legend>
      <svg viewBox="0 0 300 250" className="tour-connections" aria-hidden="true">
        <path d="M49 199 150 49 251 199Z" stroke="currentColor" strokeWidth="2.5" fill="none" strokeDasharray="6 6"/>
        <circle cx="100" cy="123" r="5"/><circle cx="200" cy="123" r="5"/><circle cx="150" cy="199" r="5"/>
      </svg>
      {themes.map(option => {
        const Icon = themeIcons[option.label];
        return <label key={option.label} data-theme={option.label}>
          <input className="sr-only" type="radio" name="tour-theme" checked={option === theme}
            onChange={() => { setIndex(0); setTheme(option); }} value={option.label} />
          <Icon aria-hidden="true" />{option.label}
        </label>;
      })}
    </fieldset>
    <button type="button" className="tour-arrow" onClick={() => setIndex(nextIndex)}>
      <ArrowRight aria-hidden="true" />Read {theme.passages[nextIndex].entry.day}’s entry
    </button>
  </section>;
}

export default function JournalTour() {
  const [sticker, setSticker] = useState('happy');
  return <div className="journal-tour">
    <JournalExample sticker={sticker} onChoose={setSticker} />
    <ChatExample sticker={sticker} />
    <InsightsExample />
  </div>;
}
