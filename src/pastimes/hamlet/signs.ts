import { CRAFT_SAY, crafts, grown, PLACE_SAY, type Hamlet, type Person } from './rules.ts';

/** What hangs beside somebody's head, or is said of them. With a mark the same one stands before the sentence that says what it is. */
export interface Said {
  mark?: string;
  says: string;
}
/** Whoever has asked about somebody, or for something. */
export const ASKS = '“';
/** Whoever is loved by the one in hand, and whoever they cannot stand. */
export const LOVES = '♥';
export const HATES = '×';
/** The ground under whoever a hand has put there. */
export const GROUND = '_';

/** What hangs beside somebody's head, and what it is. `news` is what was signalled about them just now. */
export function signOf(s: Hamlet, p: Person, news = ''): Said | undefined {
  const name = (id: number) => s.people.find((x) => x.id === id)?.name;
  if (p.id === s.holder) return { mark: '✦', says: 'Has something to show you.' };
  if (p.at === '' && grown(s, p) && p.trait !== 'goat') return { mark: '!', says: 'Waits to hear where to go.' };
  if (p.sulks) return { mark: '–', says: 'Will not work here any more.' };
  if (p.ill > s.day) return { mark: '≈', says: 'Has a cough.' };
  if (p.id === s.word.who && !s.word.given) return { mark: ASKS, says: 'Would like your word.' };
  switch (news) {
    case 'wish': return p.at === p.wish ? undefined : { mark: '?', says: `Would like ${PLACE_SAY[p.wish]}.` };
    case 'quarrel': return { mark: HATES, says: name(p.hate) ? `Cannot stand ${name(p.hate)}.` : 'Has fallen out with somebody.' };
    case 'ending': return { mark: '…', says: p.till - s.day < 2 ? 'Has a day left, if that.' : `Has ${p.till - s.day} days left.` };
    case 'last': {
      const alone = crafts(p.knows).find((c) => s.people.every((x) => x === p || !crafts(x.knows).includes(c)));
      return alone && { mark: '…', says: `Is getting old, and nobody else knows ${CRAFT_SAY[alone]}.` };
    }
    case 'asked': {
      const of = s.asks.who === p.id && s.dead.find((d) => d.id === s.asks.of);
      return of ? { mark: ASKS, says: `Has asked what ${of.name} was like.` } : undefined;
    }
  }
  return undefined;
}
