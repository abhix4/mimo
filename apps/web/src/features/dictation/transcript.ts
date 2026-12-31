interface Word { text: string; join?: boolean }
export type SpeechEvent =
  | { type: 'commit' | 'replace'; words: Word[] }
  | { type: 'partial'; open: Word[]; tail: Word[] };

// Only committed words survive a new hypothesis. TinyASR can revise even
// those words in its final, full-context pass.
export class Transcript {
  private committed: Word[] = [];
  private pending: Word[] = [];

  update(events: SpeechEvent[]) {
    for (const event of events) {
      if (event.type === 'partial') {
        this.pending = event.open.concat(event.tail);
      } else if (event.type === 'commit' || event.type === 'replace') {
        this.committed = event.type === 'replace' ? event.words : this.committed.concat(event.words);
        this.pending = [];
      }
    }
    return this.committed.concat(this.pending)
      .map((word, index) => (index && !word.join ? ' ' : '') + word.text).join('').trim();
  }
}

export function speechInsertion(before: string, after: string, speech: string, remaining = Infinity) {
  const words = speech.trim();
  if (!words) return { insert: '', full: false };
  const prefix = before && !/\s$/.test(before) ? ' ' : '';
  const suffix = after && !/^[\s.,!?;:]/.test(after) ? ' ' : '';
  const space = remaining - prefix.length - suffix.length;
  // The field limit is in UTF-16 units. Never split a surrogate pair.
  const text = words.slice(0, Math.max(0, space)).replace(/[\uD800-\uDBFF]$/, '').trimEnd();
  return { insert: text ? prefix + text + suffix : '', full: words.length > space };
}
