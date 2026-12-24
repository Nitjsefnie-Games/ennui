import { fresh, inTurn, livedWith } from './habits.ts';
import type { Habit, Life, Story, Tick } from './types.ts';

/** What the player had made of a habit before they changed it. */
export interface Touched {
  /** None where it was not there. */
  was?: Pick<Habit, 'name' | 'on' | 'when' | 'ifs' | 'dos'>;
  /** Whose turn came after its own, where it has been moved or is gone: 0 for nobody's. */
  next?: number;
  /** The habit whose place it took, with one and the same press. */
  for?: number;
  /** What had been said to come of it before it was done. None where nobody had, or where it was changed more than once: of all of that together nobody has said anything. */
  said?: Said | null;
  /** What it waited for on that evening before it waited for something else, as `pastime.key`: also of one that was written on it. */
  waited?: readonly string[];
  /** Which change of that evening it was that was done to it last, counted from 1. Unknown in a save from before anybody counted. */
  no?: number;
}
/** How much better or worse a night goes for a change, of 1000, and for what most of all. */
export interface Said {
  by: number;
  p?: string;
  key?: string;
  /** When the absence ended after which it was tried. */
  to: Tick;
  /** What most of several nights said, or that they did not agree. Without it that one absence is all it was tried on. */
  on?: 'most' | 'torn';
  /** The line in which that was read. It stands for as long as nothing is changed: other nights have other numbers, and nobody has done anything for that. */
  say?: string;
  /** What was clearly another for it and had a number, whatever nights were better or worse by: “none, and not 93”. The night answers that with a number of its own. */
  clear?: Clearly;
  /** It was asked of the night with what somebody has lent for it: what is lent after that makes another night of it. */
  lent?: true;
}
/** What the page had last said of a habit on the evening before a night, as it was written then. */
export interface Told {
  /** It was to be kept (1) or to be laid to rest (-1), or neither. */
  side: -1 | 0 | 1;
  /** What it is for, where that was clearly another with it than without it. */
  clear?: Clearly;
}
/** Something that is counted in a night, by its tales or by the part of a place that counts it, as `pastime.key`: how often it was to be without a change, and with it. */
export interface Clearly {
  say: string;
  of: readonly string[];
  was: number;
  now: number;
  /** It is a part: so many are there. */
  there?: true;
  /** It is what the player wanted most when that was said. */
  wanted?: true;
}
/** Every habit that the player has changed in some stretch of time, by its id, as it was at the beginning of that. */
export type Evening = Readonly<Record<string, Touched>>;

const isSameWhen = ({ when: a }: Habit, { when: b }: Habit) => a.p === b.p && a.key === b.key;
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
    if (y && x.on && !isSameWhen(x, y)) all[x.id] = { ...all[x.id], waited: [...(all[x.id]!.waited ?? []), `${x.when.p}.${x.when.key}`] };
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
  const no = 1 + Math.max(0, ...Object.values(evening).map((x) => x.no ?? 0));
  for (const [id, x] of Object.entries(all)) if (x !== evening[id]) all[id] = { ...x, no, said: evening[id] ? null : said ?? null };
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

/** Which of these habits was changed last. Where nobody has counted, when they were written says it of those that were. */
export function latest(habits: readonly Habit[], evening: Evening, ids: readonly number[]): number | undefined {
  const at = (id: number): readonly [no: number, made: number] => [evening[id]?.no ?? 0, habits.find((x) => x.id === id)?.made ?? -1];
  return ids.reduce<number | undefined>((a, b) => { const [x, y] = [a === undefined ? [-1, -1] as const : at(a), at(b)]; return y[0] > x[0] || (y[0] === x[0] && y[1] >= x[1]) ? b : a; }, undefined);
}

/** An absence that is as long as this can be a night, but for whoever has just slept for hours. */
const SHORT = 600;
/** One that is as long as this is a night for anybody. */
export const LONG = 7200;
/** Of so many absences the longest says how long a night is. */
const FEW = 3;
/** The absences of a life, for as long as somebody is there: the last story that is over is one, and every other one before it. */
const absences = ({ past }: Pick<Life, 'past'>): Story[] => past.filter((_, i) => (past.length - i) % 2 === 1);
/** Whether an absence of so many seconds, after these, is a night, that says something about habits and ends an evening. A break in the middle of one does neither. */
const isNight = (seconds: number, last: readonly Story[]): boolean =>
  seconds >= Math.max(SHORT, Math.min(LONG, Math.max(0, ...last.slice(-FEW).map((x) => x.to - x.from)) / 4));
export const isNightNow = (life: Pick<Life, 'past'>, seconds: number): boolean => isNight(seconds, absences(life));
/** The last absence that was one, whatever short breaks came after it. */
export function lastNight(life: Pick<Life, 'past'>): Story | undefined {
  const all = absences(life);
  return all.findLast((x, i) => isNight(x.to - x.from, all.slice(0, i)));
}
/** How often something was told since the last night with somebody there, as `pastime.kind`, or how often a signal came up (`unanswered`) that no habit did anything about. */
export function thisEvening({ story, past }: Pick<Life, 'story' | 'past'>, name: string, of: 'counts' | 'unanswered' = 'counts'): number {
  const since = lastNight({ past })?.to ?? 0;
  return [story, ...past.filter((x, i) => (past.length - i) % 2 === 0 && x.from >= since)].reduce((n, x) => n + (x[of][name] ?? 0), 0);
}
/** How often each habit has done something so far, by its number. */
export const actedBy = ({ habits }: Pick<Life, 'habits'>): Readonly<Record<string, number>> => Object.fromEntries(habits.map((x) => [x.id, x.done]));
/** From so many habits on a change is tried on nights like the one to come. With fewer the village is too young for that to come true often enough. */
const ENOUGH = 5;
export const canLookAhead = ({ life }: { life: Life }): boolean => life.habits.filter((x) => x.on).length >= ENOUGH;
/** Whether what comes of a change can be known by now: before the first night only where it is tried on nights to come, and by whoever has come upon that. */
export const isForetold = (life: Life): boolean => !!lastNight(life) || (canLookAhead({ life }) && ('rule:mind.ahead' in life.firsts || 'rule:mind.ahead' in life.known));
/**
 * What is still known of an evening of which nobody took any note, by when habits were written: which are new, or not as they were at the last departure. None
 * where there has been no night: nobody knows any more which of them are of today.
 */
export function lastEvening(life: Life, left: Life | undefined): Evening | undefined {
  const night = lastNight(life);
  return night && Object.fromEntries(life.habits.filter((x) => x.made >= night.to).map((x): [number, Touched] => {
    const old = left?.habits.find((y) => y.id === x.id && y.made < night.to);
    return [x.id, old ? { was: { name: old.name, on: old.on, when: old.when, ifs: old.ifs, dos: old.dos } } : {}];
  }));
}
