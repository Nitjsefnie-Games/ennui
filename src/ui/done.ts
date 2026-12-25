import { changed, lastEvening, type Evening } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import type { Habit, HabitDraft, Life } from '../core/types.ts';
import { loanOf } from '../twists/tasks.ts';
import type { Session } from './session.ts';
import { nameIn, sayDo, sayIf, sayWhen } from './words.ts';

/** What somebody has done about a habit since the last night. Whoever reads of that night hears what it was, and nothing where there is nothing to name. */

type Asked = Pick<Session, 'life' | 'left' | 'evening'>;
/** What has been changed since the last night. Whoever has a friend's save has an evening of their own, in which nothing has been done yet, and what the friend did after that night is known by when each habit was written. */
function sinceNight({ life, left, evening }: Asked): Evening {
  const own = loanOf(left)?.own;
  return { ...lastEvening(life, left && own ? { ...left, habits: own } : left), ...evening };
}

const lower = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);
const KINDS = ['do', 'when', 'if'] as const;
/** The cards of a habit in words, by what they are for: what it does tells most of it. */
const inWords = (game: Game, life: Life, { when, ifs, dos }: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): Record<(typeof KINDS)[number], string[]> =>
  ({ do: dos.map((d) => sayDo(game, d, life.pastimes[d.p]?.s)), when: [lower(sayWhen(game, when, life))], if: ifs.map((c) => sayIf(game, c, life)) });
/** Which card is another one: that one, and what stood there before. Of several the first, and how many more there are. */
export function sayOtherCards(game: Game, life: Life, was: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>, now: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): string {
  const [a, b] = [inWords(game, life, was), inWords(game, life, now)];
  const all = KINDS.flatMap((kind) => {
    const [gone, come] = [a[kind].filter((x) => !b[kind].includes(x)), b[kind].filter((x) => !a[kind].includes(x))];
    return Array.from({ length: Math.max(gone.length, come.length) }, (_, i) => (!come[i] ? `without “${gone[i]!}”` : gone[i] ? `“${come[i]}”, and not “${gone[i]}”` : `with “${come[i]}”`));
  });
  return all.length === 0 ? '' : `${all[0]!}${all.length > 1 ? `, and ${all.length === 2 ? 'one more card' : `${all.length - 1} more cards`} changed` : ''}`;
}
/** Goes on after the name of a habit, or after “It”. Nothing where it is as it was that night. */
export function sayDone(game: Game, session: Asked, { id }: Pick<Habit, 'id'>): string {
  const [{ life }, evening] = [session, sinceNight(session)];
  const x = life.habits.find((y) => y.id === id);
  if (!x) return 'has been forgotten since';
  if (!x.on) {
    const heir = life.habits.find((y) => y.on && evening[y.id]?.for === id);
    return heir ? `has given its place to “${nameIn(game, life, heir)}” since` : 'is at rest by now';
  }
  const { was } = evening[id] ?? {};
  switch (changed(life.habits, evening).find((y) => y.id === id)?.how) {
    case undefined: return '';
    case 'new': case 'instead': return !was ? 'is new since then' : was.on ? 'has taken the place of another one since' : 'is awake again since';
    case 'woken': return 'is awake again since';
    case 'moved': return 'has another turn since';
    default: {
      const other = was && sayOtherCards(game, life, was, x);
      return `has been rewritten since${other ? `: ${other}` : ''}`;
    }
  }
}
/** Whether somebody has written a habit anew since that night, or laid it to rest, or forgotten it. One that has been changed and changed back is as it was. */
export function isSeenTo(session: Asked, { to }: { to: number }, { id }: Pick<Habit, 'id'>): boolean {
  const { habits } = session.life;
  const x = habits.find((y) => y.id === id);
  return !x?.on || (x.made >= to && changed(habits, sinceNight(session)).some((y) => y.id === id));
}
