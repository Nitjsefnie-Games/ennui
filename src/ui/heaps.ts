import { MOVED, onAverage } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { cardsHeld, mind, placeOf, roomFor } from '../core/habits.ts';
import { ACT, SURE } from '../core/odds.ts';
import type { DoCard, Habit, Life } from '../core/types.ts';
import { points } from './again.ts';
import { h, reword } from './dom.ts';
import { onlyOnes, sayOnly } from './inname.ts';
import { gainsOf, lastEve, liveOthers, nightAhead, tonight, type Eve } from './odds.ts';
import type { Session } from './session.ts';
import { allOf, harms, idleOnes, ifWithout, keyOf, side, weightOf, type Verdict } from './verdict.ts';
import { capital, sayChoice } from './words.ts';

/** Habits that do the same thing in the same place, by what is on their cards, and which of them nights are no worse without. */

/** So many do the same thing before that is worth a line of its own, and so many habits there are before anybody needs one: with fewer they are read one by one. */
const [LEAST, HEAPED] = [5, 20];
export interface Heap {
  key: string;
  /** What all of them do, in the words of the card: “Put … at the Field”. */
  say: string;
  all: readonly Habit[];
}
/** What a habit does in its place. */
const deedOf = (x: Habit): DoCard => x.dos.find((d) => d.p === placeOf(x)) ?? x.dos[0]!;
/** What a card names itself. Whom or what it looks for once it is called (“@youngest”) is another one each time, and is not what the habit does. */
const fixedOn = ({ args }: DoCard): [string, string][] => Object.entries(args).filter(([, v]) => v !== '' && !v.startsWith('@'));
/** Every some of these. */
const someOf = <T>(all: readonly T[]): T[][] => all.reduce<T[][]>((some, x) => [...some, ...some.map((y) => [...y, x])], [[]]);

/** The card with only these choices on it, and three dots for all others. */
function sayLike(game: Game, life: Life, c: DoCard, fixed: readonly string[]): string {
  const said = game.pastimes.get(c.p)!.deeds[c.key]!.say.replace(/\{(\w+)\}/g, (all, slot: string) => (fixed.includes(slot) ? sayChoice(game, c, slot, life.pastimes[c.p]?.s) : all));
  return said.replace(/( ?\{\w+\},?)+/g, ' …');
}
/** The heaps among these, by the most that at least five of them have in common: those that all say the same place before those that only do the same, and the larger before the smaller. Whoever is in none is `alone`. */
export function heapsOf(game: Game, life: Life, all: readonly Habit[]): { heaps: Heap[]; alone: Habit[] } {
  if (life.habits.length < HEAPED) return { heaps: [], alone: [...all] };
  const kinds = new Map<string, Habit[]>();
  for (const x of all) {
    const { p, key } = deedOf(x);
    if (game.pastimes.get(p)?.deeds[key]) kinds.set(`${p}.${key}`, [...kinds.get(`${p}.${key}`) ?? [], x]);
  }
  const [heaps, others]: [Heap[], Heap[]] = [[], []];
  for (const [kind, those] of kinds) {
    let left: readonly Habit[] = those;
    const count = () => {
      const found = new Map<string, { fixed: [string, string][]; all: Habit[] }>();
      for (const x of left) for (const fixed of someOf(fixedOn(deedOf(x)))) {
        const key = fixed.map((y) => y.join('=')).join(' ');
        const lot = found.get(key) ?? { fixed, all: [] };
        lot.all.push(x);
        found.set(key, lot);
      }
      return [...found].filter(([, lot]) => lot.all.length >= LEAST).sort(([, a], [, b]) => b.fixed.length - a.fixed.length || b.all.length - a.all.length)[0];
    };
    for (let best = count(); best; best = count()) {
      const [key, lot] = best;
      left = left.filter((x) => !lot.all.includes(x));
      const say = sayLike(game, life, deedOf(lot.all[0]!), lot.fixed.map(([slot]) => slot));
      const isRest = lot.fixed.length === 0 && lot.all.length < those.length;
      (isRest ? others : heaps).push({ key: `${kind} ${key}`.trim(), say: isRest ? `Others that ${say}` : capital(say), all: lot.all });
    }
  }
  const [sorted, mine] = [[...heaps.sort((a, b) => b.all.length - a.all.length), ...others], new Set([...heaps, ...others].flatMap((x) => x.all))];
  return { heaps: sorted, alone: all.filter((x) => !mine.has(x)) };
}

/** Which of a heap nights are no worse without, as far as that is known. */
export interface Rests {
  /** Those that do no good by themselves: that is known at once, and says nothing of all of them together. */
  alone: readonly Habit[];
  /** Those that can be left out all together, as far as is known, and, once nights have been asked that they were not chosen by, by how much those are better for it, of 1000. */
  all: readonly Habit[];
  by: number;
  /** Nothing is tried any more. */
  over: boolean;
}
/** Where nobody knows anything, and nobody finds out. */
export const UNKNOWN: Rests = { alone: [], all: [], by: 0, over: true };
/** Whether nothing speaks for one by itself: its page says neither to keep it nor that it can stay for what it waits for, nor how to change it. */
function isSpare(game: Game, x: Habit, v: Verdict | undefined): boolean {
  if (!x.on || x.nature || !v || v.waits || v.blamed || v.word === 'change' || side(game, v) > 0) return false;
  if (v.idle) return idleOnes([x], () => ({ ...v, word: 'leave' })).length > 0;
  return !v.odds.split || v.odds.split.better.n <= v.odds.split.worse.n;
}
/** Those, whoever does the most harm first, then whoever does the least. */
function sparesIn(game: Game, all: readonly Habit[], verdict: (x: Habit) => Verdict | undefined): Habit[] {
  const did = (x: Habit) => verdict(x)!.acts?.did ?? 0;
  return all.filter((x) => isSpare(game, x, verdict(x))).sort((a, b) => weightOf(verdict(a)!) - weightOf(verdict(b)!) || Number(!!verdict(a)!.odds.torn) - Number(!!verdict(b)!.odds.torn) || did(a) - did(b));
}
/** What has been found out in an evening, by the habits that were asked about and all that there were. */
const known = new WeakMap<Life, Map<string, Omit<Rests, 'alone'>>>();
const foundIn = (eve: Life) => known.get(eve) ?? known.set(eve, new Map()).get(eve)!;
const keyIn = (session: Session, those: readonly Habit[]): string => `${those.map(keyOf).join()} ${allOf(session)}`;
export function restsIn(game: Game, session: Session, { all }: Heap, verdict: (x: Habit) => Verdict | undefined): Rests {
  const alone = sparesIn(game, all, verdict);
  // One that is alone in it has been tried already, and says so itself.
  return { alone, ...(foundIn(tonight(game, session)).get(keyIn(session, alone)) ?? { all: [], by: 0, over: alone.length < 2 }) };
}

/** So many times it is tried with others at most, and so many other nights are asked at a time whether it is so. */
const [TRIES, LOT] = [12, 8];
/** From so much on, of 1000, all of those nights together are worse. No lot of them may be worse by as much as is worth doing something about, or one that was lucky hides what the others say. */
const WORSE = 2 * MOVED;
/**
 * Leaves them out together, and where nights are worse for that half of them, and so on: whoever is left out without harm stays out, and the others are tried beside those. Several that make no difference one by one often do the same work, and then one of them has to stay.
 * What has come through that is a guess, since the best of many tries is the luckiest as well: of an old village four that had made eight nights better by 2 made sixteen others worse by 5. So it is held against nights that it was not chosen by, some of them of the
 * evening before, and whoever came last to it goes first where it does not hold. `tell` hears of it each time that more is known.
 */
export function* findRests(game: Game, session: Session, heap: Heap, verdict: (x: Habit) => Verdict | undefined, tell: () => void): Generator<void, void> {
  const { alone, over } = restsIn(game, session, heap, verdict);
  if (over) return;
  const [found, key] = [foundIn(tonight(game, session)), keyIn(session, alone)];
  const says = (all: readonly Habit[], by: number, over = false) => { found.set(key, { all, by, over }); tell(); };
  const chunks: (readonly Habit[])[] = [alone];
  let good: (readonly Habit[])[] = [];
  for (let n = 0; chunks.length > 0 && n < TRIES; n++) {
    const some = chunks.shift()!;
    const all = [...good.flat(), ...some];
    if (!harms(yield* ifWithout(game, session, all))) says((good = [...good, some]).flat(), 0);
    else if (some.length > 1) chunks.unshift(some.slice(0, some.length >> 1), some.slice(some.length >> 1));
  }
  for (; good.length > 0; good = good.length > 1 ? good.slice(0, -1) : good[0]!.length > 1 ? [good[0]!.slice(0, good[0]!.length >> 1)] : []) {
    const by = yield* onOthers(game, session, good.flat());
    if (by !== undefined) return says(good.flat(), by, true);
    says(good.flat(), 0);
  }
  says([], 0, true);
}
/** By how much, of 1000, nights are better without all of these on which nobody has tried that yet, or nothing where they are worse. */
function* onOthers(game: Game, session: Session, all: readonly Habit[]): Generator<void, number | undefined> {
  const [life, last, seconds, { habits }] = [tonight(game, session), lastEve(session), nightAhead(session), session.life];
  const without = habits.filter((x) => !all.some((y) => y.id === x.id));
  const lots: number[] = [];
  for (const { eve, from } of [{ eve: life, from: SURE }, last ? { eve: last, from: 0 } : { eve: life, from: SURE + 2 * LOT }, { eve: life, from: SURE + LOT }]) {
    const both: [Eve, Eve] = [{ life: eve, habits }, { life: eve, habits: without }];
    yield* liveOthers(game, seconds, both, from + LOT, from);
    const by = onAverage(gainsOf(seconds, ...both, from + LOT, from));
    if (by <= -ACT) return undefined;
    lots.push(by);
  }
  const by = onAverage(lots);
  return by > -WORSE ? by : undefined;
}

/** What stands beside the name of a heap, in a few words. Whoever opens it has pressed nothing yet. */
export const sayRestsShort = ({ all, over }: Rests): string => (all.length > 0 ? `${over ? '' : 'perhaps '}${all.length} could rest: see which` : '');
/** The same for whoever has opened it. */
export function sayRests({ all, by, over }: Rests): string {
  if (all.length === 0) return over ? '' : 'The page tries nights without all of them at once.';
  const these = all.length === 1 ? 'this one' : `these ${all.length}`;
  return over ? `Nights are ${by >= WORSE ? `better without ${these}, by ${points(by)}` : `no worse without ${these}`}:` : `A few nights are no worse without ${these}. The page asks others.`;
}

/** What is done with the habits of a heap: `rows` is where some of them stand, and the others hear of a press. */
export interface Hands {
  rows(all: readonly Habit[]): HTMLElement[];
  rests(all: readonly Habit[]): void;
  several(all: readonly Habit[]): void;
  wakes(all: readonly Habit[]): void;
}
export interface HeapDoor {
  el: HTMLDetailsElement;
  /** Those that rest take one line in it. */
  resting: HTMLDetailsElement;
  /** Puts its habits in their places: those that could rest, then whoever else is awake, then those that rest. */
  lay(heap: Heap): void;
  /** Says what is known of it by now, and whether other habits of it could rest than when it was laid out. */
  tell(now: Rests): boolean;
  /** Whether it is known that any of them could rest. */
  spares(): boolean;
}
/** How many habits there are in a place. Those at rest are counted by themselves, or the places add up to more than there are. */
export function sayCount(all: readonly Pick<Habit, 'on'>[]): string {
  const [awake, rest] = [all.filter((x) => x.on).length, all.filter((x) => !x.on).length];
  return [...(awake > 0 ? [`${awake} ${awake === 1 ? 'habit' : 'habits'}`] : []), ...(rest > 0 ? [`${rest} at rest`] : [])].join(', ');
}
/** A heap as one line that opens. */
export function heapDoor(game: Game, session: Session, hands: Hands): HeapDoor {
  const [name, n, does, says] = [h('span', {}), h('small', {}), h('small', { class: 'does', role: 'status' }), h('p', {})];
  const [stay, spare, rested, count] = [h('div', {}), h('div', { class: 'spare' }), h('div', {}), h('summary', {})];
  const resting = h('details', { class: 'by-place' }, count, rested);
  let [heap, rests, laid]: [Heap, Rests, readonly Habit[]] = [{ key: '', say: '', all: [] }, UNKNOWN, []];
  /** Those that somebody has laid to rest together, and all of them from here. */
  const lot = () => session.asleep().find((all) => all.length > 1 && all.every((x) => heap.all.some((y) => y.id === x.id)));
  const rest = h('button', { class: 'main', onclick: () => hands.rests(rests.all) });
  const some = h('button', { onclick: () => hands.several(rests.all) }, 'Only some of them');
  const wake = h('button', { onclick: () => { const all = lot(); if (all) hands.wakes(all); } });
  // Whose work nobody else does is said before the press.
  const only = h('p', { class: 'in-your-name' });
  const row = h('div', { class: 'row' }, rest, some, wake);
  const others = h('h4', {}, 'These stay');
  const el = h('details', { class: 'by-place heap' }, h('summary', {}, h('span', {}, name, ' ', n, does)), says, spare, only, row, others, stay, resting);
  const isIn = (all: readonly Habit[], x: Habit) => all.some((y) => y.id === x.id);
  return { el, resting, spares: () => rests.over && rests.all.length > 0,
    lay(now) {
      heap = now;
      laid = rests.all;
      const [awake, asleep] = [heap.all.filter((x) => x.on), heap.all.filter((x) => !x.on)];
      name.textContent = heap.say;
      n.textContent = sayCount(heap.all);
      stay.replaceChildren(...hands.rows(awake.filter((x) => !isIn(laid, x))));
      spare.replaceChildren(...hands.rows(awake.filter((x) => isIn(laid, x))));
      others.hidden = laid.length === 0 || stay.childElementCount === 0;
      count.textContent = `${asleep.length} that ${asleep.length === 1 ? 'rests' : 'rest'}`;
      resting.hidden = asleep.length === 0;
      rested.replaceChildren(...hands.rows(asleep));
      const all = lot();
      const { life } = session;
      wake.hidden = !all;
      wake.disabled = !!all && all.reduce((sum, x) => sum + roomFor(life, x), cardsHeld(life)) > mind(life);
      if (all) wake.textContent = `Wake the ${all.length} again`;
    },
    tell(now) {
      // What is known stands until something else is, also where another evening has begun, for as long as nothing speaks for any of those. A guess gives way to the next one.
      if (now.over || !rests.over || rests.all.length === 0 || !rests.all.every((x) => isIn(now.alone, x))) rests = now;
      reword(does, sayRestsShort(rests));
      reword(says, sayRests(rests));
      says.hidden = says.textContent === '';
      reword(only, rests.all.length < 2 ? '' : sayOnly(game, session.life, onlyOnes(session.life, rests.all)));
      rest.hidden = some.hidden = rests.all.length === 0;
      rest.textContent = rests.all.length === 1 ? 'Let it rest' : `Let these ${rests.all.length} rest`;
      row.hidden = rest.hidden && wake.hidden;
      return rests.all.length !== laid.length || rests.all.some((x) => !isIn(laid, x));
    } };
}
