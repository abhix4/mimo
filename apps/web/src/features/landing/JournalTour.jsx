import { useState } from 'react';
import { journalInsights } from '../insights/journalInsights';
import { MimoMascot } from '../mascot/MimoMascot';
import JournalSticker, { getJournalSticker } from '../thoughts/JournalSticker';
import './journal-tour.css';

const entries = [
  { id: 'thu', day: 'Thursday', title: 'The long way home', content: 'I walked home through the park without my headphones. I’d forgotten how loud the birds are.' },
  { id: 'wed', day: 'Wednesday', title: 'One more minute', content: 'My sister and I sat on a bench in the park until the streetlights came on.' },
  { id: 'mon', day: 'Monday', title: 'After dinner', content: 'My sister came over for dinner. We went for a walk around the block while the pie cooled.' },
];

// Use the same matching and highlighting rules as a signed-in journal.
const { themes } = journalInsights(entries);
const stickers = ['🎵', '💚', '🚶', '🌳', '😊'];
const replies = [
  { tone: 'Gentle', face: 'listening', text: 'Even with those loud birds in the park, it felt quiet. Just you and them for a little while.' },
  { tone: 'Playful', face: 'happy', text: 'A whole concert in the park and you didn’t even need tickets. Did the birds earn an encore?' },
  { tone: 'Thoughtful', face: 'thinking', text: 'You wrote about the birds in the park. What felt different about hearing them instead of music?' },
];

function JournalExample() {
  const [sticker, setSticker] = useState('🌳');
  const entry = entries[0];
  return <section className="tour-write tour-spread" id="how-it-works" aria-labelledby="tour-write-title">
    <div className="tour-copy">
      <h2 id="tour-write-title">Start with one moment.</h2>
      <p>Write down a few words while they’re fresh. Add a title or a sticker if you like.</p>
      <fieldset className="tour-stickers">
        <legend>Try a sticker</legend>
        {stickers.map(value => <label key={value}>
          <input className="sr-only" type="radio" name="tour-sticker" aria-label={getJournalSticker(value).label}
            value={value} checked={value === sticker} onChange={() => setSticker(value)} />
          <JournalSticker value={value} />
        </label>)}
      </fieldset>
    </div>
    <article className="tour-notebook" aria-label="Sample journal entry">
      <div className="tour-sheet">
        <div className="tour-rings" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
        <p className="tour-annotation">Sample entry · {entry.day}</p>
        <h3>{entry.title}</h3>
        <p className="tour-lines">{entry.content}</p>
        <JournalSticker key={sticker} className="tour-page-sticker" value={sticker} />
        <span className="tour-pencil" aria-hidden="true" />
      </div>
    </article>
  </section>;
}

function ChatExample() {
  const [reply, setReply] = useState(replies[0]);
  return <section className="tour-chat" id="talk" aria-labelledby="tour-chat-title">
    <div className="tour-spread">
      <div className="tour-copy">
        <h2 id="tour-chat-title">Talk it through with Mimo.</h2>
        <p>Mimo can draw on your journal entries when you chat. Choose a tone for your AI companion’s reply.</p>
        <fieldset className="tour-tones">
          <legend className="sr-only">Sample reply tone</legend>
          {replies.map(option => <label key={option.tone}>
            <input className="sr-only" type="radio" name="tour-tone" checked={reply === option}
              onChange={() => setReply(option)} value={option.tone} />
            {option.tone}
          </label>)}
        </fieldset>
      </div>
      <figure className="tour-dialogue">
        <figcaption className="tour-annotation">Sample conversation</figcaption>
        <p className="tour-you"><span className="sr-only">You wrote, </span>I liked how quiet it was on my walk home.</p>
        <div className="tour-replies" aria-live="polite" aria-atomic="true">
          {replies.map(option => <p className="tour-mimo" key={option.tone} aria-hidden={option !== reply}>
            <span className="sr-only">Mimo replies, </span>{option.text}
          </p>)}
        </div>
        <div className="tour-park" aria-hidden="true"><MimoMascot expression={reply.face} /></div>
      </figure>
    </div>
  </section>;
}

function InsightsExample() {
  const [theme, setTheme] = useState(themes.find(option => option.label === 'Nature') ?? themes[0]);
  return <section className="tour-insights" id="insights" aria-labelledby="tour-insights-title">
    <div className="tour-copy">
      <h2 id="tour-insights-title">What keeps coming up?</h2>
      <p>Insights finds themes in your entries. Pick one to see the words that brought those moments together.</p>
    </div>
    <fieldset className="tour-themes">
      <legend className="sr-only">Themes in the sample journal</legend>
      {themes.map(option => <label key={option.label}>
        <input className="sr-only" type="radio" name="tour-theme" checked={option === theme}
          onChange={() => setTheme(option)} value={option.label} />
        <JournalSticker value={option.sticker} />{option.label}
      </label>)}
    </fieldset>
    <div className="tour-passages" aria-live="polite" aria-atomic="true">
      {theme.passages.map(({ entry, match, text }) => <article key={entry.id + theme.label}>
        <p className="tour-annotation">Sample entry · {entry.day}</p>
        <h3>{entry.title}</h3>
        <p>{text.slice(0, match.index)}<mark>{match.word}</mark>{text.slice(match.index + match.word.length)}</p>
      </article>)}
    </div>
  </section>;
}

export default function JournalTour() {
  return <div className="journal-tour">
    <JournalExample />
    <ChatExample />
    <InsightsExample />
  </div>;
}
