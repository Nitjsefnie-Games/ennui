import { fresh, inTurn, livedWith } from './habits.ts';
import type { Habit, Tick } from './types.ts';

/** What the player had made of a habit before they changed it. */
export interface Touched {
  /** None where it was not there. */
  was?: Pick<Habit, 'name' | 'on' | 'when' | 'ifs' | 'dos'>;
  /** Whose turn came after its own, where it has been moved or is gone: 0 for nobody's. */
  next?: number;
  /** The habit whose place it took, with one and the same press. */
  for?: number;
}
/** Every habit that the player has changed in some stretch of time, by its id, as it was at the beginning of that. */
export type Evening = Readonly<Record<string, Touched>>;

const isSame = (x: Habit, y: Habit) => x.when === y.when && x.ifs === y.ifs && x.dos === y.dos && x.on === y.on;

/** Adds what one thing that the player did has changed. `moved` is the habit it was done to, if it was one. */
export function touch(evening: Evening, before: readonly Habit[], after: readonly Habit[], moved?: number): Evening {
  const all: Record<string, Touched> = { ...evening };
  const now = new Map(after.map((x) => [x.id, x]));
  const [come, gone]: [number[], number[]] = [[], []];
  const nextOf = (id: number) => before[before.findIndex((x) => x.id === id) + 1]?.id ?? 0;
  const had = ({ name, on, when, ifs, dos }: Habit): Touched => ({ was: { name, on, when, ifs, dos } });
  for (const x of before) {
    const y = now.get(x.id);
    if (y && isSame(x, y)) continue;
    all[x.id] ??= had(x);
    if (!y) all[x.id] = { next: nextOf(x.id), ...all[x.id] };
    if (x.on && !y?.on) gone.push(x.id);
    if (!x.on && y?.on) come.push(x.id);
  }
  const old = new Set(before.map((x) => x.id));
  for (const { id } of after) if (!old.has(id)) {
    all[id] = {};
    come.push(id);
  }
  const both = (some: readonly Habit[], others: { has(id: number): boolean }) => some.flatMap((x) => (others.has(x.id) ? [x.id] : [])).join();
  const mover = before.find((x) => x.id === moved);
  if (mover && both(before, now) !== both(after, old)) all[mover.id] = { next: nextOf(mover.id), ...(all[mover.id] ?? had(mover)) };
  if (come.length === 1 && gone.length === 1) all[come[0]!] = { ...all[come[0]!], for: gone[0]! };
  return all;
}

/** The habits as they would be if this one had not been touched, nor the one whose place it took. */
export function undo(habits: readonly Habit[], evening: Evening, id: number): readonly Habit[] {
  const { was, next, for: other } = evening[id]!;
  const is = habits.find((x) => x.id === id);
  const others = habits.filter((x) => x !== is);
  const old = was && { ...(is ?? fresh(was, id, 0)), ...was };
  const all = !old ? others : is && next === undefined ? habits.map((x) => (x === is ? old : x)) : inTurn(others, old, others.find((x) => x.id === next));
  return other !== undefined && evening[other] ? undo(all, evening, other) : all;
}
export const undoAll = (habits: readonly Habit[], evening: Evening): readonly Habit[] => Object.keys(evening).reduce((all, id) => undo(all, evening, Number(id)), habits);

/** What was done to a habit. `instead`: it took the place of another. */
export type How = 'new' | 'rewritten' | 'instead' | 'rest' | 'woken' | 'forgotten' | 'moved';
/** Everything that makes another night of it. What was changed and changed back is nothing, and two that changed places are one change. */
export function changed(habits: readonly Habit[], evening: Evening): { id: number; how: How }[] {
  const is = (id: number) => habits.find((x) => x.id === id);
  const partners = new Set(Object.entries(evening).flatMap(([id, x]) => (is(Number(id))?.on && x.for !== undefined ? [x.for] : [])));
  return Object.entries(evening).flatMap(([key, { was, for: other }]): { id: number; how: How }[] => {
    const id = Number(key);
    const x = is(id);
    if (partners.has(id) || livedWith(undo(habits, evening, id)) === livedWith(habits)) return [];
    if (x?.on && other !== undefined) return [{ id, how: 'instead' }];
    if (!x?.on) return [{ id, how: x ? 'rest' : 'forgotten' }];
    return [{ id, how: !was ? 'new' : !was.on ? 'woken' : livedWith([x]) === livedWith([{ ...x, ...was }]) ? 'moved' : 'rewritten' }];
  });
}

/** What is still known of an evening of which nobody took any note: which habits were written in it, or written anew. */
export const writtenSince = (habits: readonly Habit[], from: Tick): Evening => Object.fromEntries(habits.filter((x) => x.made >= from).map((x) => [x.id, {}]));
