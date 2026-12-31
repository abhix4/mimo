import { Plus } from 'lucide-react';
import './mimo-guide.css';

const questions = [
  {
    question: 'What can I try without an account?',
    answer: 'You can try a writing prompt or chat with sample replies. Neither preview saves your words. Sign in with Google when you want to keep your entries and conversations.',
  },
  {
    question: 'Do I have to write every day?',
    answer: 'Write whenever you want. A few words are enough to save an entry, and you can come back later to add more.',
  },
  {
    question: 'Can Mimo read my journal?',
    answer: 'Yes. When you chat, Mimo can use relevant passages from your own journal and recent messages to shape a reply. New entries can take a little time to appear, and Mimo may miss things.',
  },
  {
    question: 'Does a chat become a journal entry?',
    answer: 'Your chats stay in Conversations. To keep a thought in your journal, choose “Write in journal” in the meadow and save the entry.',
  },
  {
    question: 'How does Mimo find patterns?',
    answer: 'Insights looks for related words across entries in the time period you choose. You can read the passages behind each theme and decide what they mean to you.',
  },
];

export default function MimoGuide() {
  return <section className="mimo-guide" id="faq" aria-labelledby="guide-title">
    <div className="guide-copy">
      <h2 id="guide-title">A few questions.</h2>
      <p>Here’s how your journal, chats, and insights fit together.</p>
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
