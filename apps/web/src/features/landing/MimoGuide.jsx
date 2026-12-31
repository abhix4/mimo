import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Koala } from '../../components/FriendsBanner';
import './mimo-guide.css';

const questions = [
  {
    question: 'What can I try without an account?',
    answer: <>
      <Link to="/onboarding/preview">Try a journal page</Link> or <Link to="/world/preview">chat with sample replies</Link>.
      Both previews clear your writing when you leave. Sign in with Google to keep entries and conversations.
    </>,
  },
  {
    question: 'Do I have to write every day?',
    answer: 'No. Write whenever you like. You can come back to an entry and add more later.',
  },
  {
    question: 'Can Mimo read my journal?',
    answer: 'Yes. Mimo can use passages from your journal and recent messages when you chat. It can miss entries, especially ones you just wrote.',
  },
  {
    question: 'Does a chat become a journal entry?',
    answer: 'No. Chats stay in Conversations. To save a thought as an entry, choose “Write in journal” in the meadow.',
  },
  {
    question: 'How does Mimo find patterns?',
    answer: 'Choose a date range in Insights. Mimo groups related words in those entries on your device. Select a theme to read the passages it found.',
  },
];

function LibraryFriend() {
  return <svg className="guide-friend" viewBox="590 3 470 380" aria-hidden="true">
    <Koala />
    <g transform="rotate(-4 729 297)">
      <rect x="625" y="265" width="305" height="61" rx="14" fill="#8241e9"/>
      <path fill="white" d="M666 275h250a40 40 0 0 0 0 41H666z"/>
      <path fill="#ff4573" d="M819 295h28v48l-14-11-14 11z"/>
    </g>
    <rect x="678" y="322" width="300" height="60" rx="14" fill="#ffa228"/>
    <path fill="#fff9de" d="M692 333h240v37H692a38 38 0 0 0 0-37"/>
    <ellipse cx="735" cy="271" rx="32" ry="23" transform="rotate(-13 735 271)" fill="#a0c8f3"/>
    <g className="guide-question" transform="translate(980 20) rotate(12)">
      <path d="M-39 41C-41-12 49-12 43 38c-4 28-42 20-42 57" stroke="#1598ff" strokeWidth="25" strokeLinecap="round" fill="none"/>
      <circle cy="135" r="14" fill="#1598ff"/>
    </g>
    <g className="guide-idea" transform="translate(975 80) rotate(12)">
      <path d="M-30 36C-31 17-52 8-52-20a52 52 0 1 1 104 0C52 8 31 17 30 36Z" fill="#ffcf17"/>
      <path stroke="white" strokeWidth="12" strokeLinecap="round" d="M-32-20q1-21 25-31" fill="none"/>
      <path stroke="#843df0" strokeWidth="15" strokeLinecap="round" d="M-23 51h46m-36 22h26"/>
    </g>
  </svg>;
}

export default function MimoGuide() {
  return <section className="mimo-guide" id="faq" aria-labelledby="guide-title">
    <div className="guide-copy">
      <h2 id="guide-title">Questions about Mimo</h2>
      <LibraryFriend />
    </div>
    <div className="guide-questions">
      {questions.map(({ question, answer }) => (
        <details key={question}>
          <summary>{question}<Plus size={24} aria-hidden="true" /></summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  </section>;
}
