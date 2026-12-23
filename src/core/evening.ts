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
  /** What the last absence had promised of it, tried on that before it was done. None where nobody had, or not of all that was done to it. */
  said?: Said | null;
}
/** How much better or worse a night goes for a change, of 1000, and for what most of all. */
export interface Said {
  by: number;
  p?: string;
  key?: string;
}
/** Every habit that the player has changed in some stretch of time, by its id, as it was at the beginning of that. */
export type Evening = Readonly<Record<string, Touched>>;

const isSame = (x: Habit, y: Habit) => x.when === y.when && x.ifs === y.ifs && x.dos === y.dos && x.on === y.on;

/** Adds what one thing that the player did has changed. `moved` is the habit it was done to, if it was one. */
export function touch(evening: Evening, before: readonly Habit[], after: readonly Habit[], moved?: number, said?: Said): Evening {
  const all: Record<string, Touched> = { ...evening };
  const now = new Map(after.map((x) => [x.id, x]));
  const [come, gone]: [number[], number[]] = [[], []];
  const nextOf = (id: number) => before[before.findIndex((x) => x.id === id) + 1]?.id ?? 0;
  const had = ({ name, on, when, ifs, dos }: Habit): Touched => ({ was: { name, on, when, ifs, dos } });
  for (const x of before) {
    const y = now.get(x.id);
    if (y && isSame(x, y)) continue;
    all[x.id] = all[x.id] ? { ...all[x.id]! } : had(x);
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
  // One change after the other adds up, as long as each was tried.
  for (const [id, x] of Object.entries(all)) if (x !== evening[id]) {
    const old = evening[id] ? evening[id].said : { by: 0 };
    all[id] = { ...x, said: old && said ? { ...said, by: old.by + said.by } : null };
  }
  return all;
}

/** This habit, the one whose place it took, the one whose place that had taken, and so on. Two may have taken each other's, one after the other, and then it ends with them. */
function line(evening: Evening, id: number): number[] {
  const all: number[] = [];
  for (let x: number | undefined = id; x !== undefined && evening[x] && !all.includes(x); x = evening[x]?.for) all.push(x);
  return all;
}
function undoOne(habits: readonly Habit[], { was, next }: Touched, id: number): readonly Habit[] {
  const is = habits.find((x) => x.id === id);
  const others = habits.filter((x) => x !== is);
  if (!was) return others;
  const old = { ...(is ?? fresh(was, id, 0)), ...was };
  return is && next === undefined ? habits.map((x) => (x === is ? old : x)) : inTurn(others, old, others.find((x) => x.id === next));
}
/** The habits as they would be if this one had not been touched, nor any whose place it took. */
export const undo = (habits: readonly Habit[], evening: Evening, id: number): readonly Habit[] => line(evening, id).reduce((all, x) => undoOne(all, evening[x]!, x), habits);
export function undoAll(habits: readonly Habit[], evening: Evening): readonly Habit[] {
  const ids = Object.keys(evening).map(Number);
  let all = habits;
  // Whose turn came after one of them may have been moved as well, and is back in its place only the next time round.
  for (const _ of ids) {
    const next = ids.reduce((x, id) => undo(x, evening, id), all);
    if (livedWith(next) === livedWith(all)) break;
    all = next;
  }
  return all;
}

/** What was done to a habit. `instead`: it took the place of another. */
export type How = 'new' | 'rewritten' | 'instead' | 'rest' | 'woken' | 'forgotten' | 'moved';
/** Everything that makes another night of it. What was changed and changed back is nothing, and two that changed places are one change. */
export function changed(habits: readonly Habit[], evening: Evening): { id: number; how: How }[] {
  const is = (id: number) => habits.find((x) => x.id === id);
  // Whoever gave way to one that is in force goes with that one.
  const partners = new Set(Object.keys(evening).flatMap((id) => (is(Number(id))?.on ? line(evening, Number(id)).slice(1).filter((x) => !is(x)?.on) : [])));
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
