export const homeGreetings = [
  'Oh, hello! I saved you a sunny little spot.',
  'A tiny hello, just for you. I’m glad you’re here.',
  'Some days are for growing. Some are just for being.',
  'Did you know? You’re very good company.',
  'There you are! Come sit with me for a little while.',
  'Hello, you. What’s been on your mind lately?',
  'Welcome back to our little patch of calm.',
  'No rush today. We can start with one small thought.',
  'I was just watching the clouds. Want to join me?',
  'A little pause, a deep breath, and a hello from me.',
  'Big feelings or tiny stories, I’m here for all of them.',
  'Pull up a patch of grass. How has your day been?',
  'Got a thought wandering around? We can follow it together.',
  'Your little corner of the meadow is waiting for you.',
  'Anything make you smile today? I’d love to hear about it.',
  'It’s lovely to see you. Shall we take a moment together?',
] as const;

export function pickHomeGreeting(previous: string | null = null, random = Math.random): string {
  const choices = homeGreetings.filter(greeting => greeting !== previous);
  return choices[Math.floor(random() * choices.length)];
}
