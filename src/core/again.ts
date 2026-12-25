import type { Game, Witness } from './game.ts';
import { fresh, isLeave, written } from './habits.ts';
import type { Call, DoCard, Doing, Done, Habit, HabitDraft, Lack, Life, Part, Pastime, Tale, Tick, WhenCard, IfCard } from './types.ts';

const sumOf = (parts: readonly Part[]): number => parts.reduce((sum, { n }) => sum + n, 0);
/** How well it goes in a pastime at this moment, 0 … 1000. */
export const fareOf = ({ parts }: Pick<NonNullable<Pastime['fares']>, 'parts'>, s: unknown): number => sumOf(parts(s));

/** How many looks are taken at an absence while it is lived. */
export const LOOKS = 120;

/** One habit called on: `card` is as in `Habit.calls`. */
export interface Heard {
  at: Tick;
  h: number;
  card: number;
  /** The deeds that could be done. */
  did: readonly DoCard[];
  /** It was not asked, because this one had left it be. */
  by?: number;
  /** The ennui that it used up by them, where it did. */
  took?: number;
}

/** What was lacking in a night, and at what share of the looks. */
export interface Lacked extends Pick<Lack, 'what' | 'say' | 'when'> {
  share: number;
}

/** An absence as it went, or as it would have gone. */
export interface Night {
  from: Tick;
  to: Tick;
  /** The habits it was lived with. */
  habits: readonly Habit[];
  /** For each pastime, how it fared at each look so far. */
  fared: Record<string, number[]>;
  /** The same for each of the parts that this is made of. What a limit takes from them is under ''. */
  parts: Record<string, Record<string, number[]>>;
  /** For each pastime, how many things went wrong between each look so far and the one before. */
  wrong: Record<string, (number | undefined)[]>;
  calls: Heard[];
  counts: Readonly<Record<string, number>>;
  /** As in `Story`. */
  unanswered: Readonly<Record<string, number>>;
  /** How often each thing that habits wait for came up, as `pastime.key`, whether or not anybody did anything about it. */
  signals: Readonly<Record<string, number>>;
  /** How often each of those came of what another pastime had just sent, by that one and the name it is sent under. */
  came: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** What a place lacked, as `pastime.key`, as it said so last, and at what share of the looks. Only of a night lived `closely`, like what comes after it. */
  lacked: Readonly<Record<string, Lacked>>;
  /** What each habit took away from a thing and what it added, as `pastime.name`, where its pastime says of that thing that habits do so. */
  moved: Readonly<Record<string, Readonly<Record<number, readonly [took: number, put: number]>>>>;
  /** The first of each kind, by `pastime.kind`: it has names in it to tell the rest by. */
  told: Record<string, Tale>;
  wrongs: Tale[];
  /** What a hand had done that could not be done this time, and what was in the way. */
  late: { at: Tick; card: DoCard; because?: string | undefined }[];
}

/**
 * These habits as they would have stood when it began. One that was there as it is now has nothing behind it but what it had then, and
 * one that was not is taken to have been there for as long as the last of the others: whatever waits calls once more after a habit has just been written, all
 * who wait for it would do something, and that would be put down to this one.
 */
export function setBack(left: Life, habits: readonly Habit[]): Habit[] {
  const cards = ({ when, ifs, dos }: Habit) => JSON.stringify([when, ifs, dos]);
  const last = left.habits.reduce((at, h) => Math.max(at, h.made), 0);
  return habits.map((h) => {
    const was = left.habits.find((x) => x === h || (x.id === h.id && cards(x) === cards(h))) ?? { ...fresh(h, h.id, left.now), made: last };
    return { ...h, made: was.made, wear: was.wear, heard: was.heard, done: was.done, calls: was.calls };
  });
}

const added = (was: Readonly<Record<string, number>>, is: Readonly<Record<string, number>>): Readonly<Record<string, number>> =>
  Object.keys(was).length === 0 ? is : Object.fromEntries(Object.entries(is).map(([key, n]) => [key, n - (was[key] ?? 0)] as const).filter(([, n]) => n > 0));

/**
 * Lives through an absence again from the life as it was when it began, with other habits. Chance never depends on what
 * anybody does, so whatever differs is the habits' doing. It yields after each look, so that a page can breathe. `also` hears
 * what is told, why a card did no good, what was done to which thing, and what it took of ennui. `doings` are done or sent on the way: in a night that is not one of the player's, or as somebody
 * who was there did them. Lived `closely` it is counted as well what was lacking and what each habit moved: that takes time, and hundreds of nights are only held against each other.
 */
export function* again(
  game: Pick<Game, 'pastimes' | 'along'>, left: Life, habits: readonly Habit[], to: Tick, also?: Partial<Pick<Witness, 'tale' | 'stuck' | 'touched' | 'spent'>> & { closely?: true }, doings?: readonly (Doing | Done)[],
): Generator<Night, Night> {
  const night: Night = { from: left.now, to, habits, fared: {}, parts: {}, wrong: {}, calls: [], counts: {}, unanswered: {}, signals: {}, came: {}, lacked: {}, moved: {}, told: {}, wrongs: [], late: [] };
  const signals: Record<string, number> = {};
  const came: Record<string, Record<string, number>> = {};
  const lacked: Record<string, Lacked> = {};
  const moved: Record<string, Record<number, [number, number]>> = {};
  Object.assign(night, { signals, came, lacked, moved });
  /** What was sent last, and where and when: its signals are heard in the same moment. */
  let sent = { at: -1, to: '', by: '' };
  /** What has been used up since the last call was over: a call is heard of once all of it has been done. */
  let took = 0;
  /** The habits that are written down in it. */
  const there = new Set(habits.map((h) => h.id));
  const witness: Witness = {
    ...(also?.stuck && { stuck: also.stuck.bind(also) }),
    ...((also?.touched || also?.closely) && { touched: (h, at, p, all) => {
      also.touched?.(h, at, p, all);
      const moves = also.closely && game.pastimes.get(p)?.fares?.moves;
      if (moves) for (const { what, less } of all) {
        const x = moves[what];
        if (!x || (less !== undefined && !x.is(less))) continue;
        const mine = ((moved[`${p}.${what}`] ??= {})[h.id] ??= [0, 0]);
        mine[less === undefined ? 1 : 0] += 1;
      }
    } }),
    sent: (at, from, key, to) => { sent = { at, to, by: `${from}.${key}` }; },
    spent: (h, n, what) => { also?.spent?.(h, n, what); took += n; },
    call: (h: Habit, { at, card, by }: Call, did: readonly DoCard[]) => {
      night.calls.push({ at, h: h.id, card, did, ...(by !== undefined && { by }), ...(took > 0 && { took }) });
      took = 0;
      // Where habits come and go by themselves, one may turn up that was not there at the beginning.
      if (there.has(h.id)) return;
      there.add(h.id);
      night.habits = [...night.habits, { ...h }];
    },
    signal: (at, p, _key, _s, _ctx, name) => {
      signals[name] = (signals[name] ?? 0) + 1;
      if (sent.at === at && sent.to === p) { const of = (came[name] ??= {}); of[sent.by] = (of[sent.by] ?? 0) + 1; }
    },
    late: (at, card, because) => { night.late.push({ at, card, because }); },
    tale: (t: Tale, worth: number, name: string) => {
      also?.tale?.(t, worth, name);
      night.told[name] ??= t;
      if (!game.pastimes.get(t.p)?.tales[t.kind]?.bad) return;
      night.wrongs.push(t);
      (night.wrong[t.p] ??= [])[look - 1] = (night.wrong[t.p]![look - 1] ?? 0) + 1;
    },
  };
  const attended = doings?.some((x) => 'input' in x);
  const stops = Array.from({ length: LOOKS }, (_, i) => left.now + Math.floor(((to - left.now) * (i + 1)) / LOOKS));
  let look = 1;
  // Whoever comes into being on the way is nobody who was written since.
  const nextHabit = habits.reduce((n, h) => Math.max(n, h.id + 1), left.nextHabit);
  for (const life of game.along({ ...left, habits: setBack(left, habits), nextHabit }, stops, witness, doings)) {
    for (const [id, place] of Object.entries(life.pastimes)) {
      const fares = game.pastimes.get(id)?.fares;
      if (!fares) continue;
      // One that opened on the way fared like nothing until then.
      const until = () => Array<number>(look - 1).fill(0);
      const parts = fares.parts(place.s);
      (night.fared[id] ??= until()).push(sumOf(parts));
      if (also?.closely) for (const { key, what, say, when } of fares.lacks?.(place.s) ?? []) lacked[`${id}.${key}`] = { share: (lacked[`${id}.${key}`]?.share ?? 0) + 1 / LOOKS, what, say, ...(when !== undefined && { when }) };
      const mine = (night.parts[id] ??= {});
      for (const { key = '', n } of parts) (mine[key] ??= until()).push(n);
    }
    const { counts, unanswered } = life.story;
    // Where somebody was there it is part of a story that had begun before, and only what was added counts, which is told at the end.
    [night.counts, night.unanswered] = look < LOOKS || !attended ? [counts, unanswered] : [added(left.story.counts, counts), added(left.story.unanswered, unanswered)];
    look += 1;
    yield night;
  }
  return night;
}

/** What of a night belongs to one place. Everything hangs together, and a few minutes are too short for that to mean anything elsewhere. */
export function onlyAt(night: Night, p: string): Night {
  const mine = <T>(of: Readonly<Record<string, T>>) => Object.fromEntries(Object.entries(of).filter(([key]) => key === p || key.startsWith(`${p}.`)));
  return { ...night, fared: mine(night.fared), parts: mine(night.parts), wrong: mine(night.wrong), counts: mine(night.counts), wrongs: night.wrongs.filter((t) => t.p === p) };
}

export interface Parting {
  at: Tick;
  /** What was being answered. */
  when: WhenCard;
  /** The habit that did something on one night which was not done on the other. */
  h: number;
  /** `freed`: only the second night let it act. `held`: only the first did. `other`: both did, but not the same. */
  how: 'freed' | 'held' | 'other';
  /** The card that kept it from acting on the other night. None when it was not even called then. */
  card?: IfCard;
  /** It was called on the other night as well, and there was nobody and nothing to do it to. */
  none?: true;
  /** On the other night this one had left it be, itself perhaps. */
  by?: number;
  /** Whether another habit did something at that moment on the other night. */
  others: boolean;
  /** Where both acted: the first thing done on each night that was not done on the other. */
  before?: DoCard;
  after?: DoCard;
}

/**
 * Where two nights first went different ways, and by which card. A habit that could do nothing changed nothing, and one that left
 * something be did so only where another one would have done something.
 */
export function parting(a: Night, b: Night): Parting | undefined {
  const deeds = (c: Heard): Heard => (c.did.some(isLeave) ? { ...c, did: c.did.filter((d) => !isLeave(d)) } : c);
  const [x, y] = [a, b].map((night) => night.calls.map(deeds).filter((c) => c.did.length > 0)) as [Heard[], Heard[]];
  const same = (d: DoCard | undefined, e: DoCard | undefined) => JSON.stringify(d) === JSON.stringify(e);
  let i = 0;
  while (i < x.length && i < y.length && x[i]!.at === y[i]!.at && x[i]!.h === y[i]!.h && JSON.stringify(x[i]!.did) === JSON.stringify(y[i]!.did)) i++;
  const [p, q] = [x[i], y[i]];
  if (!p && !q) return undefined;
  if (p && q && p.at === q.at && p.h === q.h) {
    let n = 0;
    while (same(p.did[n], q.did[n])) n++;
    const [before, after] = [p.did[n], q.did[n]];
    return { at: q.at, when: habitOf(b, q.h).when, h: q.h, how: 'other', others: false, ...(before && { before }), ...(after && { after }) };
  }
  // Within one moment habits answer in the order they stand in.
  const freed = !p || (!!q && (q.at < p.at || (q.at === p.at && order(b, q.h) <= order(b, p.h))));
  const act = (freed ? q : p)!;
  const other = freed ? a : b;
  const then = other.calls.filter((c) => c.at === act.at);
  const call = then.find((c) => c.h === act.h);
  const by = call?.by ?? (call?.did.some(isLeave) ? act.h : undefined);
  const card = call && habitOf(other, act.h).ifs[call.card - 1];
  return {
    at: act.at, when: habitOf(freed ? b : a, act.h).when, h: act.h, how: freed ? 'freed' : 'held',
    others: then.some((c) => c.h !== act.h && deeds(c).did.length > 0), ...(card ? { card } : by !== undefined ? { by } : call && { none: true as const }),
  };
}

const habitOf = (night: Night, id: number): Habit => night.habits.find((h) => h.id === id)!;
const order = (night: Night, id: number) => night.habits.findIndex((h) => h.id === id);

/** The habits there would be with this one written: it stays at rest if it is. */
export function withDraft(life: Life, draft: HabitDraft): Habit[] {
  const was = life.habits.find((h) => h.id === draft.id);
  return written(life.habits, was ? { ...fresh(draft, was.id, life.now), on: was.on } : fresh(draft, life.nextHabit, life.now), was);
}

/** The first thing to go wrong on one of the nights and not on the other. */
export function firstWrong(a: Night, b: Night): { tale: Tale; again: boolean } | undefined {
  let i = 0;
  const same = (t: Tale | undefined, u: Tale | undefined) => t && u && t.at === u.at && t.p === u.p && t.kind === u.kind;
  while (same(a.wrongs[i], b.wrongs[i])) i++;
  const [p, q] = [a.wrongs[i], b.wrongs[i]];
  if (!p && !q) return undefined;
  return q && (!p || q.at < p.at) ? { tale: q, again: true } : { tale: p!, again: false };
}

/** How a pastime fared over a whole night. */
export const onAverage = (list: readonly number[]): number =>
  Math.round(list.reduce((sum, v) => sum + v, 0) / Math.max(1, list.length));

/** What there is to know of a night to hold it against another. */
export type Fare = Pick<Night, 'fared' | 'parts'> & { wrongs: { readonly length: number } };

/** How much better the second of two nights fared than the first, all pastimes taken together. */
export const gain = (a: Fare, b: Fare): number => gains(a, b).reduce((sum, x) => sum + x.by, 0);
export const gains = (a: Fare, b: Fare): { p: string; by: number }[] =>
  Object.keys({ ...a.fared, ...b.fared }).map((p) => ({ p, by: onAverage(b.fared[p] ?? []) - onAverage(a.fared[p] ?? []) }));

/** How far, of 1000, a night has to fare better or worse before it counts as having moved at all. */
export const MOVED = 5;

/**
 * Whether the second of two nights went better (1) or worse (-1), whether as much goes wrong in it as that suggests, and
 * the pastime that decided it, if it was not what went wrong.
 */
export function judge(a: Fare, b: Fare): { better: -1 | 0 | 1; mixed: boolean; p?: string } {
  const by = gain(a, b);
  const fewer = Math.sign(a.wrongs.length - b.wrongs.length) as -1 | 0 | 1;
  if (Math.abs(by) < MOVED) return { better: fewer, mixed: false };
  const better = by > 0 ? 1 : -1;
  return { better, mixed: fewer === -better, p: gains(a, b).reduce((x, y) => (y.by * better > x.by * better ? y : x)).p };
}

/** One thing that is not the same in two nights: a part of what a place fares by. */
export interface Change {
  p: string;
  /** None where a place has moved and nothing of it stands out. */
  key?: string;
  /** How much better or worse the second night is for it, of 1000. Of any place but the one that decided it, that is how much all of the place is, and the part is the one that weighs most in that. */
  by: number;
  /** In the morning there is nothing of that to be seen any more. */
  gone: boolean;
}
const sumUp = (x: readonly number[]) => x.reduce((sum, v) => sum + v, 0);
const mean = (x: readonly number[]) => sumUp(x) / Math.max(1, x.length);
/** Whether the part without a name has done nothing but add to the others all night, and has not made up for what they lacked either. */
const addsTo = ({ fared, parts }: Fare, p: string): boolean => !!parts[p]?.['']?.every((n, i) => n >= 0 && fared[p]![i]! >= n);
/** What the second of two nights is better and worse in in one place, by its parts. */
function partsOf(a: Fare, b: Fare, p: string): (Change & { key: string })[] {
  const [mine, theirs] = [a.parts[p] ?? {}, b.parts[p] ?? {}];
  const all = Object.keys({ ...mine, ...theirs }).map((key) => {
    const [x, y] = [mine[key] ?? [], theirs[key] ?? []];
    const by = mean(y) - mean(x);
    return { p, key, by, gone: ((y.at(-1) ?? 0) - (x.at(-1) ?? 0)) * by <= 0 };
  });
  const parts = all.filter((x) => x.key !== '');
  // What a limit takes is taken from what would have been better by it, so that nothing is called better that came to nothing, and any more of it is worse by what is worse.
  let limit = all.find((x) => x.key === '')?.by ?? 0;
  // What is no limit, and only adds to whatever there is, belongs to all of them alike, and hides nothing.
  const adds = addsTo(a, p) && addsTo(b, p);
  if (adds) {
    const rest = sumUp([...(mine[''] ?? []), ...(theirs[''] ?? [])]);
    const lift = rest / Math.max(1, sumUp([...a.fared[p]!, ...b.fared[p]!]) - rest);
    limit -= lift * parts.reduce((n, x) => n + x.by, 0);
    for (const x of parts) x.by *= 1 + lift;
  }
  for (const way of adds ? [Math.sign(limit), -Math.sign(limit)] : [-Math.sign(limit), Math.sign(limit)]) {
    const those = parts.filter((x) => x.by * way > 0);
    const sum = those.reduce((n, x) => n + x.by, 0);
    if (sum === 0) continue;
    const share = Math.max(0, 1 + limit / sum);
    for (const x of those) x.by *= share;
    limit += sum * (1 - share);
  }
  return parts;
}
/**
 * What the second of two nights is better and worse in, by how much it matters: what the place `p` fares by, which is the one that decided it, and
 * every other place as one. Whatever comes to less than `least` is left out. All of them add up to `gain`.
 */
export function changes(a: Fare, b: Fare, p = judge(a, b).p, least = MOVED): Change[] {
  if (!p) return [];
  const others = gains(a, b).filter((x) => x.p !== p && x.by !== 0).map((x): Change => {
    const most = partsOf(a, b, x.p).reduce<Change | undefined>((y, z) => (z.by * x.by > 0 && Math.abs(z.by) > Math.abs(y?.by ?? 0) ? z : y), undefined);
    return { ...(most ?? { gone: false }), ...x };
  });
  return [...partsOf(a, b, p), ...others].filter((x) => x.by !== 0 && Math.abs(x.by) >= least).sort((x, y) => Math.abs(y.by) - Math.abs(x.by));
}

/** How far, of 1000, a place has to be better or worse in the morning for somebody who goes and looks to see it. */
const SEEN = 50;
/** How the second of two nights ended in this pastime, where that speaks against how it went: with a better morning (1), or a worse one (-1). */
export function morning(a: Pick<Night, 'fared'>, b: Pick<Night, 'fared'>, p: string, better: number): -1 | 0 | 1 {
  const by = (b.fared[p]?.at(-1) ?? 0) - (a.fared[p]?.at(-1) ?? 0);
  return by * better < 0 && Math.abs(by) >= SEEN ? (by > 0 ? 1 : -1) : 0;
}
