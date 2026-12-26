import { daysBeside, daysLeft } from './craft.ts';
import { inDays } from './since.ts';
import { CRADLE } from './cradle.ts';
import { cap } from './tales.ts';
import { teller } from './ears.ts';
import { standing } from './pleas.ts';
import { CRAFT_SAY, crafts, daysOf, fading, grown, learning, PLACE_SAY, urgent, type Craft, type Hamlet, type Person } from './rules.ts';

/** What hangs beside somebody's head, or is said of them. With a mark the same one stands before the sentence that says what it is. */
export interface Said {
  mark?: string;
  says: string;
  /** What a habit has done with them is said right after it. */
  leads?: true;
  /** And after that the way to put them back. */
  asks?: true;
  /** It is left out where there is no room for it. */
  minor?: true;
  /** And before all else. */
  least?: true;
}
/** Whoever has asked about somebody, or for something. */
export const ASKS = '“';
/** Whoever is loved by the one in hand, and whoever they cannot stand. */
export const LOVES = '♥';
export const HATES = '×';
/** The ground under whoever a hand has put there. */
export const GROUND = '_';
/** Whoever has a button off the coat: it is drawn, on them and before what is said of it. */
export const BUTTON = 'o';

/** What somebody who has not long left is the last to know, and whether anybody is learning `it` from them, which is what that is called there. */
export function goesWith(s: Hamlet, p: Person): { craft: Craft; learnt(it: string): string } | undefined {
  const last = fading(s, (x) => x === p, true);
  if (!last) return undefined;
  const beside = s.people.filter((x) => x !== p && x.at === p.at && p.at !== '' && x.trait !== 'goat' && !crafts(x.knows).includes(last.craft)).map((x) => ({ x, lesson: learning(s, x) }));
  const [pupil] = beside.filter(({ lesson }) => lesson?.from === p.name && lesson.what === last.craft).sort((a, b) => b.x.lesson - a.x.lesson);
  // Whoever has only just come to stand there, or has something else to learn first, is no nobody.
  const soon = beside.find(({ lesson }) => !lesson)?.x ?? beside[0]?.x;
  const long = daysBeside(s, p, last.craft);
  return { craft: last.craft, learnt: (it) => `${pupil ? `${pupil.x.name} is learning ${it} beside them, and needs ${inDays(daysLeft(s, pupil.x, last.craft))} yet`
    : soon ? `${soon.name} stands beside them, and has ${learning(s, soon) ? 'something else to learn first' : `not begun with ${it}`}` : `Nobody is learning ${it}, and whoever stood beside them for ${long === undefined ? 'long enough' : inDays(long)} would`}.` };
}
/** The same in a sentence of its own. */
export function lasts(s: Hamlet, p: Person): string | undefined {
  const last = goesWith(s, p);
  return last && `Has not long left, and nobody else knows ${CRAFT_SAY[last.craft]}. ${last.learnt('it')}`;
}

/** Below so many days somebody is said to have not many left, wherever anything is about to be spent on them, and below so many a sign says it as well. */
const [FEW, SEEN] = [8, 3];
const OVERDUE = 'should have died by now';
/** How many days somebody has left, for whoever is about to do something for them: roughly, since only the reckoning knows it to the day. Nothing where there is time. */
export function nears(s: Hamlet, p: Person): string {
  // Of those who would go on one day some go a few days later, so nothing here is said to the day.
  const n = daysOf(s, p);
  if (n > FEW || p.trait === 'goat') return '';
  // Whoever waits for something, or for somebody, does not die on the next day either.
  if (n <= 0 && p.till - s.day > 1) return OVERDUE;
  if (s.customs.includes('reckoning')) return n < 2 ? 'has a day left, if that' : `has ${n} days left`;
  return n < SEEN ? 'could die on any day now' : n < 6 ? 'has a few days left' : 'has about a week left';
}

/** What hangs beside somebody's head, and what it is. `news` is what was signalled about them just now. */
export function signOf(s: Hamlet, p: Person, news = ''): Said | undefined {
  const name = (id: number) => s.people.find((x) => x.id === id)?.name;
  if (standing(s).some((x) => x.who === p.id)) return { mark: ASKS, says: 'Would like something of you.' };
  if (p === teller(s)) return { mark: ASKS, says: 'Has a long story for you.' };
  if (p.id === s.holder) return { mark: '✦', says: 'Has something to show you.' };
  if (p.at === '' && grown(s, p) && p.trait !== 'goat') return { mark: '!', says: 'Waits to hear where to go.' };
  if (p.sulks) return { mark: '–', says: 'Will not work here any more.' };
  if (p.ill > s.day) return { mark: '≈', says: 'Has a cough.' };
  if (p.id === s.word.who && !s.word.given) return { mark: ASKS, says: 'Would like your word.' };
  if (p.id === s.cradle.who) return { mark: CRADLE, says: 'Has the cradle, until the snow goes.' };
  switch (news) {
    case 'wish': return p.at === p.wish ? undefined : { mark: '?', says: `Would like ${PLACE_SAY[p.wish]}.` };
    case 'quarrel': return { mark: HATES, says: name(p.hate) ? `Cannot stand ${name(p.hate)}.` : 'Has fallen out with somebody.' };
    case 'ending': return { mark: '…', says: daysOf(s, p) > 1 ? `Has ${daysOf(s, p)} days left.` : `${cap(nears(s, p))}.` };
    case 'asked': {
      const of = s.asks.who === p.id && s.dead.find((d) => d.id === s.asks.of);
      return of ? { mark: ASKS, says: `Has asked what ${of.name} was like.` } : undefined;
    }
  }
  // Whoever takes something along that would be missed can be told from the others while it is time to learn it, also when something else is said below.
  const says = (news === 'last' || urgent(s, p)) && lasts(s, p);
  if (says) return { mark: '…', says };
  const soon = daysOf(s, p) < SEEN && nears(s, p);
  return soon ? { mark: '…', says: `${cap(soon)}.` } : undefined;
}
