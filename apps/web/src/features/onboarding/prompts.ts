export const reasons = [
  {
    value: 'calm', title: 'Find some calm', icon: 'leaf',
    example: 'I’d draw my quiet place.',
    prompts: [
      { question: 'When did you feel most at ease today?', starter: 'I felt most at ease when…' },
      { question: 'Where do you go when you need a little quiet?', starter: 'My quiet place is…' },
      { question: 'What sound helps you slow down?', starter: 'I like to listen to…' },
    ],
  },
  {
    value: 'feelings', title: 'Name my feelings', icon: 'heart',
    example: 'I paint how I feel.',
    prompts: [
      { question: 'What feeling stayed with you today?', starter: 'I kept feeling…' },
      { question: 'When did your mood change today?', starter: 'I noticed a change when…' },
      { question: 'If your mood were a color, what would it be?', starter: 'My color today is…' },
    ],
  },
  {
    value: 'memories', title: 'Keep a memory', icon: 'sun',
    example: 'I sketch the places I visit.',
    prompts: [
      { question: 'What small detail from today would you like to remember?', starter: 'One detail I want to remember…' },
      { question: 'What did someone say that stuck with you?', starter: 'I keep thinking about the words…' },
      { question: 'What would you put in a photo of today?', starter: 'In my photo you’d see…' },
    ],
  },
] as const;
export const openPrompts = [
  { question: 'What’s one moment from today that stands out to you?', starter: 'Today…' },
  { question: 'What caught your eye today?', starter: 'I noticed…' },
  { question: 'What are you looking forward to?', starter: 'I’m looking forward to…' },
];

export const practicePrompts = reasons.map(({ value, prompts }) => ({ id: value, ...prompts[0] }));
