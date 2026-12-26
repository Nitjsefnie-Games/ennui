import type { Night } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { livedWith, placeOf } from '../core/habits.ts';
import { OTHERS, type Brief } from '../core/odds.ts';
import type { Habit, Life, Source, WhenCard } from '../core/types.ts';
import { liveAll, type Wanted } from './frames.ts';
import { nightAhead, nightsSoFar, tonight } from './odds.ts';
import type { Session } from './session.ts';
import { capital } from './words.ts';
import { times, type Book } from './worth.ts';

/** Where something that goes wrong comes from, where that is another place, and what all habits do together where something is lacking: what somebody needs to know to write a rule against it, and never the rule. */

const mean = (all: readonly number[]): number => all.reduce((sum, n) => sum + n, 0) / Math.max(1, all.length);
/** Nights like the one to come with the habits there are now, as far as they have been lived. */
export function nightsNow(game: Game, session: Session): Brief[] {
  const eve = { life: tonight(game, session), habits: session.life.habits };
  return nightsSoFar(nightAhead(session), eve, eve).map(([x]) => x);
}
/** What was lacking in a night, and what each habit moved. */
export type Close = Pick<Night, 'lacked' | 'moved'>;
const close = new WeakMap<Life, Map<string, readonly Close[]>>();
const keyOf = (session: Session): string => `${nightAhead(session)} ${livedWith(session.life.habits)}`;
/** The same nights once more, closely: only of these does anybody want to know what every habit moved. Nothing until they have been lived. */
export const closelyNow = (game: Game, session: Session): readonly Close[] => close.get(tonight(game, session))?.get(keyOf(session)) ?? [];
export function* liveClosely(game: Game, session: Session): Generator<void, void> {
  const [eve, key, { habits }] = [tonight(game, session), keyOf(session), session.life];
  const known = close.get(eve) ?? close.set(eve, new Map()).get(eve)!;
  if (known.has(key)) return;
  const all: Close[] = [];
  yield* liveAll(game, Array.from({ length: OTHERS }, (_, k): Wanted<'close'> => ({ key: `${k} ${key}`, asked: { what: 'close', life: eve, i: k + 1, habits, seconds: nightAhead(session) }, then: (x) => { all[k] = x; } })));
  known.set(key, all);
}

/** The place that something comes from. */
export interface Cause {
  p: string;
  source: Source;
  /** Hardly any of it comes from anywhere else. */
  all: boolean;
}
/** More than such a share of it is most of it, and so much nearly all. */
const [MOST, ALL] = [0.5, 0.9];
/** What most of a signal comes of on these nights, where that is sent from another place that says where it is made. */
export function causeOf(game: Pick<Game, 'pastimes'>, nights: readonly Brief[], { p, key }: WhenCard): Cause | undefined {
  const name = `${p}.${key}`;
  const [often, by] = [nights.reduce((n, x) => n + (x.signals[name] ?? 0), 0), new Map<string, number>()];
  for (const x of nights) for (const [from, n] of Object.entries(x.came[name] ?? {})) by.set(from, (by.get(from) ?? 0) + n);
  const [most] = [...by].sort((a, b) => b[1] - a[1]);
  if (!most || most[1] <= often * MOST) return undefined;
  const dot = most[0].indexOf('.');
  const source = game.pastimes.get(most[0].slice(0, dot))?.sends?.[most[0].slice(dot + 1)];
  return source && { p: most[0].slice(0, dot), source, all: most[1] >= often * ALL };
}
export const sayCause = (game: Pick<Game, 'pastimes'>, { p, all }: Cause): string => `${all ? 'It' : 'Most of it'} comes from the ${game.pastimes.get(p)!.name}.`;

/**
 * How a habit of another place has come to do harm in this one, by what happened that night and by nothing else: how often what was sent from there brought about an occasion (`keys`) for the trouble, where that is made, and what the habit did there. Where there was too little of it, that the habit took somebody away from
 * there. The fullest first.
 * Where the night does not show it, that is said. Nothing of one that is of this place, or was at something here itself.
 */
export function sayStep(game: Pick<Game, 'pastimes'>, { was, why }: Pick<Book, 'was' | 'why'>, { p, kinds }: { p: string; kinds: readonly string[] }, keys: readonly string[], h: Pick<Habit, 'id' | 'when' | 'dos'>, name: string): string[] {
  const from = placeOf(h);
  if (from === p || why.mostAt(h.id, p)) return [];
  const [there, here] = [game.pastimes.get(from)!, game.pastimes.get(p)!];
  const came = new Map<string, number>();
  for (const key of keys) for (const [by, n] of Object.entries(was!.came[`${p}.${key}`] ?? {})) if (by.startsWith(`${from}.`)) came.set(by, (came.get(by) ?? 0) + n);
  const [most] = [...came].sort((a, b) => b[1] - a[1]);
  /** What it did where that is made, by what its place calls that. By whom it was only where it did so once and `only` that: what it says of itself is what it did there last. */
  const does = (first: string, what: string, way: 'take' | 'put', say: string, n: number, only = true) => {
    const moves = there.fares?.moves?.[what];
    return `${first.replace(/\.$/, '')}: ${name} ${(n > 1 || !only) && moves ? `${way === 'take' ? 'took' : 'put'} ${moves[way]} ${times(n)}` : say}.`;
  };
  if (!most) {
    // The trouble is that there is none of what is sent where it is called that: “times that there was no tallow left”.
    const [, less] = Object.entries(there.sends ?? {}).find(([key]) => kinds.some((x) => here.tales[x.slice(p.length + 1)]?.many?.includes(` no ${key} `))) ?? [];
    const { n = 0, took } = (less && why.did(from, less.what)?.get(h.id)) ?? {};
    return took && took.n * 2 > n ? [does(less!.say, less!.what, 'take', took.say, took.n)] : [`How ${name} comes to do that in the ${here.name} the night does not show.`];
  }
  const source = there.sends?.[most[0].slice(from.length + 1)];
  const did = source && why.did(from, source.what)?.get(h.id);
  // Whoever has only taken something away from there has not made more of it.
  const n = did ? did.n - (did.took?.n ?? 0) : 0;
  const comes = `came from the ${there.name} ${times(most[1])}`;
  return n <= 0 ? [`It ${comes}, and what ${name} has to do with that the night does not show.`]
    : [`What was too much ${comes}. `, `It came from the ${there.name}. `, ''].map((first) => does(first + source!.say, source!.what, 'put', did!.say, n, !did!.took));
}

/** What habits do together to a thing on such a night, those that do the most of it first. One that takes people away and puts others there does both. */
export interface Moved {
  takes: readonly { x: Habit; n: number }[];
  puts: readonly { x: Habit; n: number }[];
}
/** What a habit does less than so often in a night is not worth a word. */
const ONCE = 1;
export function movedAt({ habits }: Pick<Life, 'habits'>, nights: readonly Close[], p: string, what: string): Moved {
  const those = (way: 0 | 1) => habits.filter((x) => x.on).map((x) => ({ x, n: mean(nights.map((y) => y.moved[`${p}.${what}`]?.[x.id]?.[way] ?? 0)) }))
    .filter(({ n }) => n >= ONCE).map(({ x, n }) => ({ x, n: Math.round(n) })).sort((a, b) => b.n - a.n);
  return { takes: those(0), puts: those(1) };
}
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** “Seven of your habits take people out of the Field, 48 times a night, and none puts people there.” `first` is what somebody has too much of. */
export function sayMoved(game: Pick<Game, 'pastimes'>, p: string, what: string, { takes, puts }: Moved, first: 'take' | 'put' = 'take'): string {
  const moves = game.pastimes.get(p)?.fares?.moves?.[what];
  if (!moves || takes.length + puts.length === 0) return '';
  const side = (verb: 'take' | 'put', all: Moved['takes'], whose = '') => {
    const times = Math.round(all.reduce((sum, { n }) => sum + n, 0));
    return `${COUNT[all.length] ?? all.length}${whose} ${verb}${all.length < 2 ? 's' : ''} ${moves[verb]}${times === 0 ? '' : `, ${times === 1 ? 'once' : `${times} times`} a night`}`;
  };
  const [a, b] = [side('take', takes, first === 'take' ? ' of your habits' : ''), side('put', puts, first === 'put' ? ' of your habits' : '')];
  return `${capital(first === 'take' ? a : b)}, and ${first === 'take' ? b : a}.`;
}

/** Something that is lacking for a good part of such a night, and what habits do where it is. */
export interface Short extends Moved {
  p: string;
  what: string;
  say: string;
  when?: WhenCard;
  /** For how much of the night it is so. */
  share: number;
}
/** For less than such a share of a night a lack comes and goes, and what fewer habits do is said of each of them. */
const [LONG, SEVERAL] = [0.2, 2];
/** What is lacking for long on these nights at a thing that habits take from, the longest first. */
export function shortagesIn(game: Pick<Game, 'pastimes'>, life: Life, nights: readonly Close[]): Short[] {
  const all = [...new Set(nights.flatMap((x) => Object.keys(x.lacked)))].map((name): Short => {
    const p = name.slice(0, name.indexOf('.'));
    const { what, say, when } = nights.find((x) => x.lacked[name])!.lacked[name]!;
    return { p, what, say, ...(when !== undefined && { when: { p, key: when } }), share: mean(nights.map((x) => x.lacked[name]?.share ?? 0)), ...movedAt(life, nights, p, what) };
  }).filter((x) => x.share >= LONG && x.takes.length >= SEVERAL && !!game.pastimes.get(x.p)!.fares!.moves?.[x.what]).sort((a, b) => b.share - a.share);
  // Of one thing the longest says it.
  return all.filter((x, i) => all.findIndex((y) => y.p === x.p && y.what === x.what) === i);
}
const sayShare = (share: number): string => (share < 0.3 ? 'about a quarter' : share < 0.42 ? 'about a third' : share < 0.6 ? 'about half' : share < 0.85 ? 'most' : 'nearly all');
export const sayShort = (game: Pick<Game, 'pastimes'>, x: Short): string => `“${x.say}” That is so for ${sayShare(x.share)} of a night like this one. ${sayMoved(game, x.p, x.what, x)}`;
