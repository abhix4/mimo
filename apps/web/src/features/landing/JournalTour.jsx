import { useState } from 'react';
import { ArrowDown, ArrowRight, BookOpen, Check } from 'lucide-react';
import BunnyFace from '../../components/BunnyFace';
import { entryCount, journalInsights } from '../insights/journalInsights';
import JournalSticker from '../onboarding/JournalSticker';
import robin from '../../assets/crumb.svg';
import './journal-tour.css';

const entries = [
  { id: 'thu', day: 'Thursday', title: 'Seat thief', content: 'I walked through the park. Crumb the robin had my seat again.' },
  { id: 'wed', day: 'Wednesday', title: 'Crumb', content: 'My sister named the robin on our park bench Crumb.' },
  { id: 'mon', day: 'Monday', title: 'Our bench', content: 'My sister and I took a walk and claimed a blue bench as ours.' },
];

// Run the illustrated examples through the real matching rules.
const { themes } = journalInsights(entries);
const spokes = {
  Nature: { end: '160 46', word: '160 132' },
  Family: { end: '46 254', word: '122 199' },
  Movement: { end: '274 254', word: '198 199' },
};
const moods = ['happy', 'curious', 'playful', 'love'];
const replies = [
  { tone: 'Gentle', icon: 'flower', face: 'calm', text: 'Crumb’s getting used to you.' },
  { tone: 'Playful', icon: 'stars', face: 'playful', text: 'Crumb’s here to collect the bench rent.' },
  { tone: 'Thoughtful', icon: 'moon', face: 'curious', text: 'What did you do when Crumb came closer?' },
];

function Doodles({ mood }) {
  return <svg className="tour-doodles" viewBox="0 0 160 160" aria-hidden="true">
    {mood === 'happy' && <>
      <path stroke="#ffd223" strokeWidth="8" strokeLinecap="round" d="M3 70l-12-8M7 55l-6-11M17 49l-1-11" />
      <path fill="#fff" d="M128 32q4-19 8 0 18 5 0 8-4 20-8 1-19-5 0-9Z"/>
      <circle fill="#fff7a7" cx="149" cy="56" r="4"/>
      <image href={robin} x="48" y="-2" width="52" height="47" transform="rotate(-7 77 31)"/>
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
      <h2 id="tour-write-title">Two sentences and a sticker</h2>
      <p>Choose a bunny for Thursday’s sample entry.</p>
      <div id="tour-entry" className="tour-sample" data-mood={sticker} aria-live="polite" aria-atomic="true">
        <div>
          <strong>{entries[0].title}</strong>
          <p>{entries[0].content}</p>
        </div>
        <SampleSticker mood={sticker} />
      </div>
    </div>
    <fieldset className="tour-stickers">
      <legend className="sr-only">Choose a sticker for the sample entry</legend>
      {moods.map(mood => <label key={mood} data-mood={mood}>
        <input type="radio" name="tour-sticker" aria-label={mood + ' bunny'}
          aria-controls="tour-entry" value={mood} checked={mood === sticker} onChange={() => onChoose(mood)} />
        <BunnyFace mood={mood} />
        <Doodles mood={mood} />
        {sticker === mood && <Check className="tour-selected" aria-hidden="true" />}
      </label>)}
    </fieldset>
    <a className="tour-arrow" href="#talk"><ArrowDown aria-hidden="true" />Read Mimo’s reply</a>
  </section>;
}

function ChatExample({ sticker }) {
  const [reply, setReply] = useState(replies[0]);
  return <section id="talk" className="tour-chat tour-spread" aria-labelledby="tour-chat-title">
    <div className="tour-copy">
      <h2 id="tour-chat-title">A chat about Crumb</h2>
      <p>Mimo picks up the robin’s name from Thursday’s page. Try another tone.</p>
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
      <article className="tour-screen tour-dialogue" data-tone={reply.tone} aria-label="Sample conversation">
        <div className="tour-app-title"><BunnyFace mood={reply.face} />Mimo</div>
        <p className="tour-you"><span className="sr-only">You wrote, </span>He hopped closer.</p>
        <div id="tour-reply" className="tour-replies" aria-live="polite" aria-atomic="true">
          {replies.map(option => <p key={option.tone} className="tour-mimo" aria-hidden={option !== reply}>
            <span className="sr-only">Mimo replies, </span>{option.text}
          </p>)}
        </div>
        <div className="tour-chat-bunny" aria-hidden="true">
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
          <img src={robin} alt="" className="tour-robin" />
          <BunnyFace mood={reply.face} />
        </div>
      </article>
    </div>
    <fieldset className="tour-tones">
      <legend className="sr-only">Change the sample reply tone</legend>
      {replies.map(option => <label key={option.tone}>
        <input type="radio" name="tour-tone" aria-controls="tour-reply" checked={reply === option}
          onChange={() => setReply(option)} value={option.tone} />
        <JournalSticker name={option.icon} size={30} />
        <span>{option.tone}</span>
      </label>)}
    </fieldset>
    <a className="tour-arrow" href="#insights">Earlier entries <ArrowDown aria-hidden="true" /></a>
  </section>;
}

function ThemeIllustration({ label }) {
  return <svg viewBox="0 0 64 52" aria-hidden="true">
    {label === 'Nature' && <>
      <circle fill="#ffda38" cx="14" cy="12" r="9" />
      <path fill="#f0ffaf" d="M33 40C13 43 6 34 6 20c17 0 27 4 27 20Z" />
      <path fill="#167649" d="M32 33C26 13 40 6 58 5c0 19-9 30-26 28Z" />
      <path d="m18 30 14 10v-8l15-16" stroke="#124133" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path fill="#124133" d="M14 49a18 11 0 0 1 36 0Z" />
    </>}
    {label === 'Family' && <>
      <path fill="#f6395f" d="M21 46C-17 17 14 1 25 17 42 1 58 34 21 46Z"/>
      <path fill="#fff" d="M44 47C14 35 32 13 44 28 59 16 71 39 44 47Z"/>
      <path d="m42 12 1-7m6 10 5-6m0 11 6-2" stroke="currentColor" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </>}
    {label === 'Movement' && <g transform="rotate(15 32 26)">
      <path d="M9 24h8M3 31h12m-6 7h4" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      <path fill="#ffca29" d="M18 36V17c9 1 12 3 13-7 0-3 6-4 8 0L50 23c8 2 11 6 11 13Z" />
      <path fill="currentColor" d="M18 28c7 0 10 2 11 8H18ZM43 36c1-7 6-12 10-11 6 2 9 6 8 11Z" />
      <path d="M36 17l6-3m-2 8 6-3" stroke="currentColor" strokeWidth="3.25" strokeLinecap="round" />
      <rect x="16" y="35" width="46" height="7" rx="3" fill="#fff" />
    </g>}
  </svg>;
}

function ThemeConnections({ theme, index }) {
  return <svg viewBox="0 0 320 300" className="tour-connections" aria-hidden="true">
    <path d="M46 254 160 46 274 254Z" stroke="#dce1ef" strokeWidth="2.5" fill="none" strokeDasharray="4 5" />
    {themes.map(option => {
      const active = option === theme;
      const { end, word } = spokes[option.label];
      return <g key={option.label} className={active ? 'tour-current' : undefined}>
        <path d={`M160 172 L${end}`} stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 5" />
        <g transform={`translate(${word})`}>
          {active ? <>
            <rect x="-28" y="-10" width="56" height="20" rx="4" />
            <text y="5" textAnchor="middle">{theme.passages[index].match.word}</text>
          </> : <circle r="3.5" />}
        </g>
      </g>;
    })}
    <circle cx="160" cy="172" r="8" />
  </svg>;
}

// Start on a related page instead of showing Thursday for the third time.
function firstRelatedPage(theme) {
  return Math.max(0, theme.passages.findIndex(({ entry }) => entry !== entries[0]));
}

function InsightsExample() {
  const [theme, setTheme] = useState(themes.find(option => option.label === 'Nature') ?? themes[0]);
  const [index, setIndex] = useState(() => firstRelatedPage(theme));
  const { entry, text, match } = theme.passages[index];
  const nextIndex = (index + 1) % theme.passages.length;
  return <section id="insights" className="tour-insights tour-spread" data-active-theme={theme.label} aria-labelledby="tour-insights-title">
    <div className="tour-copy">
      <h2 id="tour-insights-title">Three days, one bench</h2>
      <p>Insights shows which words connect your journal entries.</p>
    </div>
    <fieldset className="tour-themes">
      <legend className="sr-only">Themes in the sample journal</legend>
      <ThemeConnections theme={theme} index={index} />
      {themes.map(option => (
        <label key={option.label} data-theme={option.label}>
          <input type="radio" name="tour-theme" aria-controls="tour-passage" checked={option === theme}
            onChange={() => { setIndex(firstRelatedPage(option)); setTheme(option); }} value={option.label} />
          <ThemeIllustration label={option.label} />{option.label}
        </label>
      ))}
    </fieldset>
    <div id="tour-passage" className="tour-passages" aria-live="polite" aria-atomic="true">
      <p key={entry.id + theme.label}>
        <span className="sr-only">{theme.label}, {entryCount(theme.passages.length)}. </span>
        <strong>{entry.title} <span>· {entry.day}</span></strong>
        {text.slice(0, match.index)}<mark>{match.word}</mark>{text.slice(match.index + match.word.length)}
      </p>
    </div>
    <button type="button" className="tour-arrow" aria-controls="tour-passage" onClick={() => setIndex(nextIndex)}>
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
