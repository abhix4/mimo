import AssetIcon from '../../components/AssetIcon';
import './mimo-guide.css';

const questions = [
  {
    icon: 'journal',
    question: 'What is Mimo?',
    answer: 'A journal with an AI companion that can draw on your entries when you chat.',
  },
  {
    icon: 'sun',
    question: 'Why keep a journal?',
    answer: 'A few entries can reveal patterns, like feeling calmer on days you walk home.',
  },
  {
    icon: 'writing',
    question: 'How does it work?',
    answer: 'Write a few lines. Talk them through with Mimo or see recurring themes in Insights.',
  },
];

export default function MimoGuide() {
  return <dl className="mimo-guide">
    {questions.map(({ icon, question, answer }) => (
      <div key={question}>
        <dt><AssetIcon name={icon} size={44} />{question}</dt>
        <dd>{answer}</dd>
      </div>
    ))}
  </dl>;
}
