import { again, LOOKS, setBack, type Night } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { inBrief, LATER, withChances, type Brief } from '../core/odds.ts';
import type { Habit, Life, Tale, Tick } from '../core/types.ts';
import { children } from '../twists/children.ts';
import { foretold } from '../twists/foretold.ts';
import { telling } from '../twists/telling.ts';
import { tryOne, type Tried } from './tried.ts';
import { Reasons, type Remembered } from './why.ts';

/** How nights are lived that somebody asks about, with no page in it: so they can be lived in a worker as well as here, and come to the same. */

/** Seconds after which a page can breathe while one of them begins later. */
const BREATH = 15;
const begun = new WeakMap<Life, Map<string, Life>>();
/** The page that somebody was on as an evening ended: a place goes faster while it is looked at. */
const pageOf = new WeakMap<Life, string>();
/** The life as it is once somebody has left it from this page. */
export function leaving(game: Pick<Game, 'step'>, life: Life, page: string): Life {
  return leftFrom(game.step(life, { do: 'leave' }), page);
}
/** Takes note of the page on which an evening ended. */
export function leftFrom(eve: Life, page: string): Life {
  pageOf.set(eve, page);
  return eve;
}
/** The same evening with something else put into it that nobody has done: with the same page before whoever leaves. */
export const sameEve = (eve: Life, as: Life): Life => leftFrom(as, pageOf.get(eve) ?? '');
/**
 * The evening as the `i`th of the other nights begins with it: with other chances, and each of them a little later than the one before, with somebody on the same page until then who does nothing, or on none where that is not known. Nobody knows at which second they
 * will leave, and what is about to happen at that second weighs in the whole night. It is the same for whoever is tried on it.
 */
export function* eveOf(game: Game, life: Life, i: number, later: Tick = LATER * (i - 1)): Generator<void, Life> {
  const all = begun.get(life) ?? begun.set(life, new Map()).get(life)!;
  const known = all.get(`${i} ${later}`);
  if (known) return known;
  let eve = withChances(life, i);
  if (later > 0) {
    const stops = Array.from({ length: Math.ceil(later / BREATH) }, (_, k) => life.now + Math.min(later, BREATH * (k + 1)));
    for (const now of game.along(eve, stops, undefined, [{ input: { do: 'pass', to: life.now + later, here: true, at: pageOf.get(life) ?? '' }, after: 0 }])) { eve = now as Life; yield; }
    // What was told until then is no part of the night.
    eve = game.step(eve, { do: 'leave' });
  }
  all.set(`${i} ${later}`, eve);
  return eve;
}

/** The evening after the night that begins with this one: what lay about that evening is gone by the morning, or something else has come, and somebody was there for as long as it takes to see it. */
function* eveAfter(game: Game, from: Life, page: string, seconds: Tick): Generator<void, Life> {
  let next = from;
  for (const now of game.along(from, Array.from({ length: LOOKS }, (_, k) => from.now + Math.floor((seconds * (k + 1)) / LOOKS)))) { next = now as Life; yield; }
  next = game.step(next, { do: 'return' });
  return leaving(game, game.step(next, { do: 'pass', to: next.now + LATER, here: true, at: page }), page);
}

/** How often a habit did something in a night, and how often another one took that back in the very moment, by the number of that one. */
export interface Undone {
  n: number;
  by: Record<number, number>;
  /** What its place said of it for doing the same too often (`stale`), the first time, and how often that was. */
  stale?: { n: number; tale: Tale };
  /** What is told in the very moment that it does something, as `pastime.kind`: that is what it does, and nothing that comes of it. */
  acts: Set<string>;
  /** What it broke off that nobody else could go on with (`Touch.breaks`), as that is called whoever it happens to, how often, and where it was the first time. */
  broken?: Broken;
}
export interface Broken { ever: string; n: number; p: string; what: string }

/** What a place lacks at one look at an absence. */
export interface Lacking { at: Tick; all: Readonly<Record<string, readonly string[]>> }
/** What there is to know of a night, by what is asked about it. */
export interface Answers {
  brief: Brief;
  undone: { brief: Brief; undone: ReadonlyMap<number, Undone> };
  close: Pick<Night, 'lacked' | 'moved'>;
  night: Night;
  tried: Tried;
  why: { night: Night; why: Remembered; lacked: Lacking[] };
  /** The evening after it. */
  after: Life;
}
/** A night that somebody asks about: the `i`th of the others that begin with this evening, or the one that began with it where there is no `i`. */
export interface Asked<K extends keyof Answers = keyof Answers> {
  what: K;
  life: Life;
  i?: number;
  /** How many seconds after the evening that one begins, where it is not as many as its number says. */
  later?: Tick;
  habits: readonly Habit[];
  seconds: Tick;
  /** The habits whose reasons are asked for, where it is not about all of them. What places lacked is told only with those of all. */
  of?: ReadonlySet<number> | undefined;
  /** Those of `ASIDE` that have a part in it though none of these habits has a card of them. */
  keeps?: readonly string[];
}
/** How a night begins that somebody asks about, whatever is asked about it. */
export type Begins = Pick<Asked, 'life' | 'i' | 'later'>;
export function* eveFrom(game: Game, { life, i, later }: Begins): Generator<void, Life> { return i === undefined ? life : yield* eveOf(game, life, i, later); }
/** The page on which its evening ended, which goes with a life that is sent elsewhere. */
export const pageBefore = (life: Life): string => pageOf.get(life) ?? '';

/** What there is to know of these is what becomes of places. */
const OF_PLACES: readonly (keyof Answers)[] = ['brief', 'undone', 'close'];
/** What nothing comes of with nobody there but what it tells itself, unless a habit has a card of it: children touch nothing, what is written beforehand is read by nobody, and whoever is to tell of the night only takes notes. */
export const ASIDE: readonly string[] = [children.id, foretold.id, telling.id];
/** The places and rules that these habits have a card of. */
export const placesOn = (habits: readonly Habit[]): Set<string> => new Set(habits.filter((h) => h.on).flatMap((h) => [h.when, ...h.ifs, ...h.dos].map((c) => c.p)));
/** The evening without those of them that these habits have nothing to do with, but for what is to be told of as well (`keeps`): a night of a long life takes a quarter less without anybody thinking of children. */
const withoutAside = (eve: Life, habits: readonly Habit[], keeps: readonly string[]): Life => {
  const all = placesOn(habits);
  const stays = (id: string) => !ASIDE.includes(id) || all.has(id) || keeps.includes(id);
  return { ...eve, twists: eve.twists.filter(stays), pastimes: Object.fromEntries(Object.entries(eve.pastimes).filter(([id]) => stays(id))) };
};

/** Lives it, a little at a time. */
export const live = <K extends keyof Answers>(game: Game, asked: Asked<K>): Generator<void, Answers[K]> => goThrough(game, asked) as Generator<void, Answers[K]>;
function* goThrough(game: Game, { what, life, i, later, habits, seconds, of, keeps = [] }: Asked): Generator<void, Answers[keyof Answers]> {
  const eve = yield* eveFrom(game, { life, i, later });
  const from = OF_PLACES.includes(what) ? withoutAside(eve, habits, keeps) : eve;
  if (what === 'tried') return yield* tryOne(game, from, habits, seconds);
  if (what === 'after') return yield* eveAfter(game, { ...from, habits: setBack(from, habits), nextHabit: habits.reduce((n, h) => Math.max(n, h.id + 1), from.nextHabit) }, pageBefore(life), seconds);
  const to = from.now + seconds;
  const why = what === 'why' ? new Reasons(game, of) : undefined;
  const lacked: Lacking[] = [];
  const undoes = what === 'undone' ? undoing(game) : undefined;
  const nights = again(why && !of ? looking(game, lacked) : game, from, habits, to, undoes?.hears ?? why ?? (what === 'close' ? { closely: true } : undefined));
  let next = nights.next();
  for (; !next.done; next = nights.next()) yield;
  const night = next.value;
  switch (what) {
    case 'brief': return inBrief(night);
    case 'undone': return { brief: inBrief(night), undone: undoes!.all };
    case 'close': return { lacked: night.lacked, moved: night.moved };
    case 'night': return night;
    case 'why': return { night, why: why!.remembered(), lacked };
  }
}

/** The same game, with a note of what places lack at each look at a life that is lived in it. */
const looking = (game: Pick<Game, 'pastimes' | 'along'>, lacked: Lacking[]): Pick<Game, 'pastimes' | 'along'> => ({ pastimes: game.pastimes, *along(...how) {
  for (const life of game.along(...how)) {
    lacked.push({ at: life.now, all: Object.fromEntries(Object.entries(life.pastimes).map(([p, { s }]) => [p, (game.pastimes.get(p)?.fares?.lacks?.(s) ?? []).map((x) => x.what)])) });
    yield life;
  }
} });

/** Listens to a night for who takes back what of whom, of all habits at once. */
function undoing(game: Pick<Game, 'pastimes'>): { all: ReadonlyMap<number, Undone>; hears: Parameters<typeof again>[4] } {
  const all = new Map<number, Undone>();
  /** Who was the last to do something to a thing in this moment. */
  const last = new Map<string, number>();
  let at = -1;
  const mineOf = (id: number): Undone => all.get(id) ?? all.set(id, { n: 0, by: {}, acts: new Set() }).get(id)!;
  /** What has been told in this moment of the doing of habits. */
  let now: { at: Tick; told: Tale[]; did: Set<number> } = { at: -1, told: [], did: new Set() };
  return { all, hears: { tale(tale) {
    if (tale.h <= 0) return;
    if (now.at !== tale.at) now = { at: tale.at, told: [], did: new Set() };
    now.told.push(tale);
    if (now.did.has(tale.h)) mineOf(tale.h).acts.add(`${tale.p}.${tale.kind}`);
    if (!game.pastimes.get(tale.p)?.tales[tale.kind]?.stale) return;
    const mine = mineOf(tale.h);
    if (!mine.stale) mine.stale = { n: 1, tale: { ...tale } };
    else if (mine.stale.tale.kind === tale.kind) mine.stale.n += 1;
  }, touched(h, moment, p, touches) {
    if (moment !== at) last.clear();
    at = moment;
    const mine = mineOf(h.id);
    mine.n += 1;
    if (now.at !== moment) now = { at: moment, told: [], did: new Set() };
    now.did.add(h.id);
    for (const t of now.told) if (t.h === h.id) mine.acts.add(`${t.p}.${t.kind}`);
    const from = touches.map((x) => (x.less === undefined ? undefined : last.get(`${p} ${x.less}`))).find((id) => id !== undefined && id !== h.id);
    if (from !== undefined) all.get(from)!.by[h.id] = (all.get(from)!.by[h.id] ?? 0) + 1;
    for (const { what, breaks } of touches) if (breaks) mine.broken = { ever: breaks.ever, p, what, ...mine.broken, n: (mine.broken?.n ?? 0) + 1 };
    for (const { what } of touches) last.set(`${p} ${what}`, h.id);
  } } };
}
