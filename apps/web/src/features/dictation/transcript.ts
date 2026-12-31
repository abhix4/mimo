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

export function speechPrefix(draft: string) {
  return draft && !/\s$/.test(draft) ? draft + ' ' : draft;
}
