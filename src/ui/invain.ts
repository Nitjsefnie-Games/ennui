import type { Game } from '../core/game.ts';
import type { Habit, Life, Story } from '../core/types.ts';
import { athome } from '../twists/past.ts';
import type { Session } from './session.ts';
import { sayDo, sayIf, saySeen } from './words.ts';

/** So often a habit is called without ever having done anything before it says so itself. */
const IN_VAIN = 24;

/** Whether a habit has been called again and again, and has never done anything. */
export const inVain = (life: Life, x: Habit): boolean => x.on && !x.nature && x.done === 0 && x.heard >= IN_VAIN && athome(life, x);

/** The card that was in its way the last few times, most often of all. */
export function hurdle({ calls }: Pick<Habit, 'calls'>): number {
  const cards = calls.filter((c) => c.card > 0).map((c) => c.card);
  return cards.reduce((a, b) => (cards.filter((x) => x === b).length > cards.filter((x) => x === a).length ? b : a), cards.at(-1) ?? 0);
}

/** The card that was last in its way in a story. Time stands still while somebody reads of a night, so what they write over it is as old as its end, and had no part in it. */
export const stoppedIn = ({ made, calls }: Pick<Habit, 'made' | 'calls'>, { to }: Pick<Story, 'to'>): number | undefined =>
  (made < to ? calls.findLast((c) => c.card > 0 && c.at <= to)?.card : undefined);

/** What is in its way, in words. */
export function sayHurdle(game: Game, session: Pick<Session, 'life' | 'why'>, x: Habit): string {
  const { life } = session;
  const card = hurdle(x);
  const last = x.calls.findLast((c) => c.card === card);
  const check = x.ifs[card - 1];
  if (!last || card === 0) return '';
  if (check) return `It only does it ${sayIf(game, check, life)}${last.saw === undefined ? '' : `. The last time it was ${saySeen(game, { ...check, v: last.saw })}`}.`;
  const deed = x.dos[card - x.ifs.length - 1];
  return session.why.at(x.id, last.at) ?? (deed ? `The last time it could not ${sayDo(game, deed, life.pastimes[deed.p]?.s)}.` : '');
}
