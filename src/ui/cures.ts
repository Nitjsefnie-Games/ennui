import { again, gain, onlyAt, type Night } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import type { Done, Habit, Life, Tale, Tick, WhenCard } from '../core/types.ts';
import type { Stretch } from './minutes.ts';

/** Whether something that went wrong would have happened with other habits. There is no page in it, so it is found out in a worker as well as here. */

/** Something that is told, or something that came up and that no habit did anything about. */
export type Trouble = { tale: Tale; call?: undefined } | { call: WhenCard & { n: number }; tale?: undefined };
/** One thing that has just gone wrong, with the minutes it did so in. */
export type Matter = { stretch: Stretch } & Trouble;

const nameOf = (c: WhenCard) => `${c.p}.${c.key}`;
export const alike = (a: Tale, b: Tale) => a.p === b.p && a.kind === b.kind;

/** Where it happened. What is said of it is said of that place, and of no other. */
export const placeOfMatter = ({ tale, call }: Trouble): string => (tale ?? call).p;

/** What became of it. */
export interface Outcome {
  how: 'gone' | 'same' | 'later' | 'sooner' | 'fewer';
  /** By how many seconds it was another time, or how often it still came up. */
  by: number;
  /** Something of which more goes wrong instead. */
  instead?: Tale | undefined;
}
type Went = Pick<Night, 'wrongs' | 'unanswered'>;
/** What it brings on is held against other minutes than those that `was`, where something has been changed since: that is not put down to it. */
export function outcome(was: Went, now: Went, { tale, call }: Trouble, against: Pick<Night, 'wrongs'> = was): Outcome {
  const kinds = now.wrongs.filter((t) => !(tale && alike(t, tale)) && now.wrongs.filter((u) => alike(t, u)).length > against.wrongs.filter((u) => alike(t, u)).length);
  const instead = kinds.filter((t) => !against.wrongs.some((u) => u.at === t.at && alike(t, u))).reduce<Tale | undefined>((a, b) => (a && a.w >= b.w ? a : b), undefined);
  if (call) {
    const [had, has] = [was.unanswered[nameOf(call)] ?? 0, now.unanswered[nameOf(call)] ?? 0];
    return { how: has === 0 ? 'gone' : has < had ? 'fewer' : 'same', by: has, instead };
  }
  const has = now.wrongs.filter((t) => alike(t, tale));
  if (has.some((t) => t.at === tale.at)) return { how: 'same', by: 0, instead };
  // One that had happened as well at another moment is not this one.
  const [moved] = has.filter((t) => !was.wrongs.some((u) => u.at === t.at && alike(t, u))).sort((a, b) => Math.abs(a.at - tale.at) - Math.abs(b.at - tale.at));
  return moved ? { how: moved.at > tale.at ? 'later' : 'sooner', by: Math.abs(moved.at - tale.at), instead } : { how: 'gone', by: 0, instead };
}

/** Those minutes as they were, which say whether it happened, and as they are with today's habits, which say what else goes wrong anyway. */
export interface Held { was: Went; now: Pick<Night, 'wrongs' | 'fared' | 'parts' | 'calls'> }

/** Other habits with which it does not happen. */
export interface Cure {
  /** What goes wrong instead. */
  instead: Tale | undefined;
  /** How much better those minutes go. */
  much: number;
  /** Whether the habit that it is about did anything in them. */
  acts: boolean;
}
/** Lives those minutes with these habits, a look at a time, and gives back `so` meanwhile. Nothing comes of it where it happens all the same. */
export function* tryOut<T>(game: Game, matter: Matter, { was, now }: Held, habits: readonly Habit[], so: T, hands: readonly Done[] = matter.stretch.hands, id?: number): Generator<T, Cure | undefined> {
  const { stretch: { left, to }, tale, call } = matter;
  const name = call ? nameOf(call) : '';
  const nights = again(game, left, habits, to, undefined, hands);
  for (;;) {
    const { done, value } = nights.next();
    if (done) {
      const mine = onlyAt(value, placeOfMatter(matter));
      const { how, instead } = outcome(was, mine, matter, now);
      return how === 'gone' ? { instead, much: gain(now, mine), acts: value.calls.some((c) => c.h === id && c.did.length > 0) } : undefined;
    }
    // Once it has happened all the same there is nothing more to know.
    if (tale ? value.wrongs.some((t) => t.at === tale.at && alike(t, tale)) : (value.unanswered[name] ?? 0) > (left.story.unanswered[name] ?? 0)) return undefined;
    yield so;
  }
}

/** Several sets of habits to be tried on the same minutes, with all that has to be known of those but the life that they began with. */
export interface Sought {
  trouble: Trouble;
  held: Held;
  hands: readonly Done[];
  tries: readonly (readonly Habit[])[];
  /** The habit that it is about. */
  id: number;
}
/** What came of each of them. */
export function* cures(game: Game, left: Life, seconds: Tick, { trouble, held, hands, tries, id }: Sought): Generator<void, (Cure | undefined)[]> {
  const matter: Matter = { stretch: { left, to: left.now + seconds, did: [], hands }, ...trouble };
  const all: (Cure | undefined)[] = [];
  for (const habits of tries) all.push(yield* tryOut(game, matter, held, habits, undefined, hands, id));
  return all;
}
