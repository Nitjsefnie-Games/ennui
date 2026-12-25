import { MOVED, withDraft } from '../core/again.ts';
import { changed, undo } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { cardsHeld, livedWith, mind, roomFor, waitsLike } from '../core/habits.ts';
import { OTHERS, SURE } from '../core/odds.ts';
import type { Habit, HabitDraft } from '../core/types.ts';
import type { Most } from './answer.ts';
import { knownThen } from './foremost.ts';
import { changedAt } from './moment.ts';
import { gainsOf, isMostlyIdle, liveOthers, nightAhead, tonight, type Eve, type OtherWay } from './odds.ts';
import type { Session } from './session.ts';
import { sayHadIt } from './since.ts';
import { advises, isSameCards, isSure, keyOf, onLastEve, type Verdict } from './verdict.ts';

/**
 * Something that would make most nights better, for whoever has just come back and will not wait until each of forty habits has been gone through. The likeliest are asked first, a little of each and all of them at once, and the first that is good enough is told. What may be better still stands on the page
 * of habits.
 */

/** So many are thought of, on so many nights, and so many of those that did good there are asked on as many nights and evenings as on the page of habits. */
const [THOUGHT, GLANCE, TRIED] = [10, 2, 3];

/** What could be done, and the habits that there would be then. */
export interface Likely {
  x: Habit;
  now: readonly Habit[];
  /** Another way to write it. Without that it rests, or is woken where it rests. */
  way?: OtherWay;
}
/** The likeliest first: what was to be done last evening and has not been, taking back what was changed in it, and leaving out whoever has done harm. That is each habit behind what went most wrong (`behind`), then those that had been worth least in the evening, and then whoever did most last night, since what hardly does anything hardly does harm. */
export function likeliest(session: Session, behind: readonly Habit[]): Likely[] {
  const { life, left, tried = {} } = session;
  const { habits } = life;
  // Before the first night there is no evening that has said anything.
  const then: ReadonlyMap<string, Verdict> = left ? knownThen(session) : new Map();
  const rest = (x: Habit): Likely[] => (x.on && !x.nature ? [{ x, now: habits.filter((y) => y.id !== x.id) }] : []);
  const other = (x: Habit, way: HabitDraft): Likely[] => { const at = changedAt(x, way); return x.on && !x.nature && at !== undefined ? [{ x, way: { at, draft: way }, now: withDraft(life, way) }] : []; };
  const told = habits.flatMap((x) => { const { word, way } = then.get(keyOf(x)) ?? {}; return word === 'rest' ? rest(x) : word === 'change' && !way!.child ? other(x, way!.draft) : []; });
  const back = !left ? [] : changed(left.habits, tried).flatMap(({ id, how }): Likely[] => {
    const [x, was] = [habits.find((y) => y.id === id), undo(left.habits, tried, id).find((y) => y.id === id)];
    if (!x || (how !== 'new' && !was)) return [];
    if (how === 'new' || how === 'woken') return rest(x);
    if (how === 'rest') return x.on || cardsHeld(life) + roomFor(life, x) > mind(life) ? [] : [{ x, now: habits.map((y) => (y === x ? { ...y, on: true } : y)) }];
    return how === 'rewritten' && waitsLike(was!, x) ? other(x, { id, name: was!.name, when: was!.when, ifs: was!.ifs, dos: was!.dos }) : [];
  });
  const worth = (x: Habit) => { const odds = then.get(keyOf(x))?.odds; return odds && odds.better !== 0 ? odds.by : 0; };
  const did = (x: Habit) => x.done - (left?.habits.find((y) => y.id === x.id)?.done ?? 0);
  const others = [...behind.flatMap((x) => habits.find((y) => y.id === x.id) ?? []), ...habits.filter((x) => worth(x) <= 0).sort((a, b) => worth(a) - worth(b) || did(b) - did(a))].flatMap(rest);
  const all = [...told, ...back, ...others];
  return all.filter((x, i) => livedWith(x.now) !== livedWith(habits) && all.findIndex((y) => livedWith(y.now) === livedWith(x.now)) === i).slice(0, THOUGHT);
}
/**
 * The best of these by a glance that bears out, or nothing. The page of habits says the same of it from then on. Whoever has something against one of them (`bears`), such as last night, hears of the next one, and of the first all the same where that is so of each.
 */
export function* firstHelp(game: Game, session: Session, all: readonly Likely[], bears: (most: Most) => Generator<void, boolean> = function* () { return true; }): Generator<void, Most | undefined> {
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const was: Eve = { life: eve, habits: life.habits };
  const as = ({ now }: Likely): Eve => ({ life: eve, habits: now });
  let left = [...all];
  // All that are left are asked at once, since four can live nights side by side, and whoever has done no good once is asked no more.
  for (let n = 1; n <= GLANCE; n++) {
    yield* liveOthers(game, seconds, [was, ...left.map(as)], n);
    left = left.filter((it) => gainsOf(seconds, was, as(it), n).every((by) => by >= MOVED));
  }
  const good = left.map((it) => ({ it, gains: gainsOf(seconds, was, as(it), GLANCE) })).sort((a, b) => b.gains.reduce((n, by) => n + by, 0) - a.gains.reduce((n, by) => n + by, 0));
  let first: { most: Most; says(): void } | undefined;
  for (const { it } of good.slice(0, TRIED)) {
    yield* liveOthers(game, seconds, [was, as(it)], OTHERS);
    if (gainsOf(seconds, was, as(it)).filter((by) => by < MOVED).length > 1) continue;
    yield* liveOthers(game, seconds, [was, as(it)], SURE);
    const odds = yield* isSure(game, session, life.habits, it.now);
    if (!odds || (it.way && isMostlyIdle(seconds, as(it), it.x.id, SURE))) continue;
    const { x, way } = it;
    const had = session.tried?.[x.id]?.was;
    const then = way && had && isSameCards(had, way.draft) ? yield* onLastEve(game, session, life.habits, it.now) : undefined;
    const found = { word: way ? 'change' as const : 'rest' as const, by: odds.by, ...(way && { way }), ...(then !== undefined && { turned: { then, now: odds.by } }) };
    const most: Most = x.on ? { x, v: { odds: { better: 0, by: 0, changes: [] }, minded: [], idle: false, ...found } }
      : { draft: { id: x.id, name: x.name, when: x.when, ifs: x.ifs, dos: x.dos }, wakes: true, by: odds.by, had: yield* sayHadIt(game, session, x) };
    const told = { most, says: () => { if (x.on) advises(game, session, x, found); } };
    first ??= told;
    if (!(yield* bears(most))) continue;
    first = told;
    break;
  }
  first?.says();
  return first?.most;
}
