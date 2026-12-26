// Use the same words to rank journal candidates and choose the visible excerpt.
const common = new Set((
  'about again all any anything are can could did does doing entries entry ever find for from had has have how ' +
  'journal journals last lately latest memory memories mention mentioned mimo most new note notes now one please ' +
  'recent recently recall remember said say share show some tell that the them then there these this those today ' +
  'was week were what when where which who why will with would write writing wrote yesterday you your'
).split(' '));

export function asksAboutJournal(query: string) {
  return /\b(?:remember|recall|mention(?:ed)?|journal|entries|writ(?:e|ing)|wrote)\b/i.test(query);
}

export function searchTerms(query: string) {
  const terms = new Set<string>();
  for (const word of query.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) ?? []) {
    if (word.length >= 3 && word.length <= 60 && !common.has(word)) terms.add(word);
    if (terms.size === 6) break;
  }
  return terms;
}

function* hits(text: string, terms: Set<string>) {
  if (!terms.size) return;
  for (const token of text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) {
    const key = token[0].normalize('NFC').toLowerCase();
    if (terms.has(key)) yield { key, index: token.index };
  }
}

export function relevance(text: string, terms: Set<string>) {
  const matched = new Set<string>();
  for (const hit of hits(text, terms)) {
    matched.add(hit.key);
    if (matched.size === terms.size) break;
  }
  return matched.size;
}

export function excerpt(text: string, terms: Set<string>, limit = 1400) {
  if (text.length <= limit) return text;
  // Find a window with the most distinct matches. Keep context on both sides.
  const latest = new Map<string, number>();
  let best = 0, start = 0;
  for (const { key, index } of hits(text, terms)) {
    latest.set(key, index);
    for (const [word, position] of latest) {
      if (index - position > limit * .7) latest.delete(word);
    }
    if (latest.size <= best) continue;
    best = latest.size;
    const center = (Math.min(...latest.values()) + index) / 2;
    start = Math.max(0, Math.min(text.length - limit, Math.floor(center - limit / 2)));
    if (best === terms.size) break;
  }
  // Avoid cutting a surrogate pair at either edge of a passage.
  if (/[\uDC00-\uDFFF]/.test(text[start])) start++;
  return text.slice(start, start + limit).replace(/[\uD800-\uDBFF]$/, '');
}
