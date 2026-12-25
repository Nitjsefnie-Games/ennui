import type { Game } from '../core/game.ts';
import type { Habit, Life, Story } from '../core/types.ts';
import { athome } from '../twists/past.ts';
import type { Session } from './session.ts';
import { sayDo, sayIf, sayNever, saySeen } from './words.ts';
import { bookOf } from './worth.ts';

/** So often a habit is called without ever having done anything before it says so itself, or so often in so many seconds: what comes seldom is to be heard of in the same evening. */
const IN_VAIN = 24;
const [SELDOM, LONG] = [8, 600];
/** So often where it was too dear each time: that does not get better by waiting. */
const TOO_DEAR = 3;

/** Whether a habit has been called again and again, and has never done anything. With a `session` it is known as well whether there was too little ennui for it. */
export const inVain = (life: Life, x: Habit, session?: Reader): boolean =>
  x.on && !x.nature && x.done === 0 && (x.heard >= IN_VAIN || (x.heard >= SELDOM && life.now - x.made >= LONG) || (!!session && tooDear(session, x) !== undefined)) && athome(life, x);
type Reader = Pick<Session, 'life' | 'left' | 'why'>;
/** How much ennui it takes, where there was less than that each of the last few times. */
export function tooDear(session: Reader, { id, heard, calls }: Pick<Habit, 'id' | 'heard' | 'calls'>): number | undefined {
  const last = calls.filter((c) => c.by === undefined).slice(-TOO_DEAR);
  if (heard < TOO_DEAR || last.length < TOO_DEAR) return undefined;
  const takes = last.map((c) => Number(/\btakes (\d+) ennui\b.*less than that/.exec((c.card > 0 && (session.why.at(id, c.at) ?? bookOf(session)?.why.at(id, c.at))) || '')?.[1] ?? NaN));
  return takes.every((n) => n > 0) ? takes.at(-1) : undefined;
}
/** How often it was called for nothing, and why, where that is in a word. */
export function sayInVain(session: Reader, x: Habit): string {
  const takes = tooDear(session, x);
  return `called ${x.heard} times, and ${takes === undefined ? `it ${sayNever(x)}` : `${x.heard === TOO_DEAR ? 'each time' : 'lately each time'} there was less than the ${takes} ennui it takes`}`;
}

/** The card that was in its way the last few times, most often of all. */
export function hurdle({ calls }: Pick<Habit, 'calls'>): number {
  const cards = calls.filter((c) => c.card > 0).map((c) => c.card);
  return cards.reduce((a, b) => (cards.filter((x) => x === b).length > cards.filter((x) => x === a).length ? b : a), cards.at(-1) ?? 0);
}

/** The card that was last in its way in a story. Time stands still while somebody reads of a night, so what they write over it is as old as its end, and had no part in it. */
export const stoppedIn = ({ made, calls }: Pick<Habit, 'made' | 'calls'>, { to }: Pick<Story, 'to'>): number | undefined =>
  (made < to ? calls.findLast((c) => c.card > 0 && c.at <= to)?.card : undefined);

/** What is in its way, in words. */
export function sayHurdle(game: Game, session: Pick<Session, 'life' | 'why'> & Partial<Pick<Session, 'left'>>, x: Habit): string {
  const { life } = session;
  const card = hurdle(x);
  const last = x.calls.findLast((c) => c.card === card);
  const check = x.ifs[card - 1];
  if (!last || card === 0) return '';
  if (check) return `It only does it ${sayIf(game, check, life)}${last.saw === undefined ? '' : `. The last time it was ${saySeen(game, { ...check, v: last.saw })}`}.`;
  const deed = x.dos[card - x.ifs.length - 1];
  // Of an evening before this page was opened nobody remembers why, but of the night before it.
  return session.why.at(x.id, last.at) ?? bookOf({ left: session.left })?.why.mostly(x.id, card) ?? (deed ? `The last time it could not ${sayDo(game, deed, life.pastimes[deed.p]?.s)}.` : '');
}
