// A client can select an opening, but only the server's wording becomes assistant history.
export const mimoCheckIns = {
  morning: 'What would make this morning feel a little easier?',
  intention: 'What’s one thing you’d like to make time for today?',
  afternoon: 'What’s been the most surprising part of your day so far?',
  pause: 'If you had ten minutes to yourself, how would you spend them?',
  evening: 'What’s one moment from today you’d like to keep?',
  unwind: 'What would you like to set down for the night?',
  quiet: 'What’s still on your mind tonight?',
  gentle: 'What would feel like a small kindness to yourself right now?',
  feeling: 'What feeling has been taking up the most room lately?',
  thoughts: 'Which thought would you like to untangle first?',
  memory: 'What’s a little thing you’re glad you noticed lately?',
  habit: 'If you wrote just one line about today, what would it say?',
  reflect: 'What’s something you see a little differently lately?',
  playful: 'If today had a theme song, what would it sound like?',
  nature: 'What’s something you noticed outside lately that made you pause?',
  music: 'What have you been listening to lately?',
  creativity: 'What’s something you’d love to make just for fun?',
  food: 'What’s a meal you’d happily have all over again?',
  movement: 'What kind of movement feels good to you these days?',
  learning: 'What’s something you’ve been curious about lately?',
  interview: 'How are you feeling about that interview now?',
  exam: 'How are you feeling about the exam you mentioned?',
  project: 'What’s new with the project you were telling me about?',
  presentation: 'How are you feeling about that presentation now?',
  walk: 'Have you felt like going for another walk lately?',
  followUp: 'How are things going with what we talked about last time?',
} as const;

export type CheckInId = keyof typeof mimoCheckIns;

export function isCheckInId(value: unknown): value is CheckInId {
  return typeof value === 'string' && Object.hasOwn(mimoCheckIns, value);
}
