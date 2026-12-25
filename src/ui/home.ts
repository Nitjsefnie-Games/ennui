import type { Game } from '../core/game.ts';
import type { Odds } from '../core/odds.ts';
import type { Habit, Tick } from '../core/types.ts';
import { withSlate, type Slate } from '../twists/tasks.ts';
import { points, sayFor } from './again.ts';
import { asTold, mindedOf, nightsSoFar, oddsBetween, tonight, type Eve, type Minded } from './odds.ts';
import type { Session } from './session.ts';
import { sayMuch, subjectOf, weigh } from './wish.ts';
import type { Tried } from './tried.ts';
import { capital } from './words.ts';

/** What a night that somebody asks for costs at home. The place that asks says whether it is what is wanted, and this what becomes of everything else meanwhile: by what is minded there, and never by a number that nobody would miss. */

export interface AtHome {
  odds: Odds;
  /** What there is less of that is dear to somebody, or more of that had better never happen, the dearest first. */
  lost: readonly Minded[];
}
/** The nights of this evening with these habits (`now`), against the same with those (`was`). */
export function* atHome(game: Game, session: Session, seconds: Tick, was: readonly Habit[], now: readonly Habit[]): Generator<void, AtHome> {
  const { life, wish } = session;
  const eve = tonight(game, session);
  const [a, b]: [Eve, Eve] = [{ life: eve, habits: was }, { life: eve, habits: now }];
  const odds = asTold(life, yield* oddsBetween(game, seconds, a, b));
  const lost = mindedOf(game, life, seconds, a, b).filter((x) => !x.good);
  // What they want most themselves comes before what anybody would.
  const wished = wish && weigh(game, subjectOf(wish), nightsSoFar(seconds, a, b));
  const of = wish && `${wish.p}.${'part' in wish ? wish.part : wish.tale}`;
  if (!wished || wished.way > 0) return { odds, lost };
  const first = lost.find((x) => x.of === of) ?? { say: sayMuch(game, wished), good: false, of: of! };
  return { odds, lost: [first, ...lost.filter((x) => x !== first)] };
}

/** For so many more of a hundred hours a place has to be without something for that to be told, and on all of these nights but one. */
const HOURS = 3;
/** Something that a place will be without, in its own words, and for how many of a hundred hours, with the slate and without it. */
export interface Lacking { key: string; say: string; now: number; was: number }
/** What will be missing at home, the longest first: `now` and `was` are the same nights with the slate and without it. */
export function lackingIn(was: readonly Tried[], now: readonly Tried[]): Lacking[] {
  const of = (x: Tried, key: string) => (100 * (x.lacked.get(key)?.n ?? 0)) / Math.max(1, x.looks);
  const mean = (all: readonly Tried[], key: string) => all.reduce((sum, x) => sum + of(x, key), 0) / Math.max(1, all.length);
  return [...new Map(now.flatMap((x) => [...x.lacked].map(([key, { say }]) => [key, say] as const)))]
    .filter(([key]) => mean(now, key) - mean(was, key) >= HOURS && now.filter((x, i) => of(x, key) > of(was[i]!, key)).length >= now.length - 1)
    .map(([key, say]) => ({ key, say, now: Math.round(mean(now, key)), was: Math.round(mean(was, key)) })).sort((a, b) => b.now - b.was - (a.now - a.was));
}

/** So much of it is named. */
const NAMED = 2;
const count = (n: number): string => (n === 0 ? 'none' : String(n));
/** It in one sentence, or what will be missing there by name. `other` is what the second number of each is of. */
export function sayHome(game: Game, { odds, lost }: AtHome, other = 'without it', lacking: readonly Lacking[] = []): string {
  const each = ({ say, often }: Minded) => (often ? `${often.say}, ${count(often.now)}${often.there ? '' : ' a night'} and ${count(often.was)} ${other}` : say);
  const [gone, too] = lacking;
  // That there is less of something says nothing beside what there will be none of.
  if (gone) { const [more] = lost.filter((x) => x.often); return `At home: “${gone.say}” So it will be for ${gone.now} of a hundred hours, and for ${count(gone.was)} ${other}.${too ? ` “${too.say}” For ${too.now}, and for ${count(too.was)} ${other}.` : more ? ` ${capital(each(more))}.` : ''}`; }
  if (lost.length > 0) return `At home it costs this: ${lost.slice(0, NAMED).map((x) => each(x).replace(/^./, (y) => y.toLowerCase())).join('; ')}.`;
  if (odds.torn) return 'At home some nights are better for it, and some are worse.';
  if (odds.better === 0) return `At home it is no worse than ${other}.`;
  const [why] = sayFor(game, odds.changes, odds.better);
  return `At home most nights are ${odds.better > 0 ? 'better' : 'worse'} for it, by ${points(odds.by)}${why ? `: ${why}` : ''}.`;
}

/** So many of what is on a slate are looked at one by one for whose doing it is. */
const LOOKED = 4;
type OnIt = { id: number } | { at: number };
/** Which of the things on a slate something is owed to: with that one alone taken back (`rest`) it is not there any more. `id` is one that was struck out, and `at` the place of one that is written there. */
function* theOne(slate: Pick<Slate, 'drafts' | 'struck'>, isThere: (rest: Pick<Slate, 'drafts' | 'struck'>) => Generator<void, boolean>): Generator<void, OnIt | undefined> {
  const all: OnIt[] = [...slate.struck.map((id) => ({ id })), ...slate.drafts.map((_, at) => ({ at }))];
  if (all.length < 2) return all[0];
  for (const x of all.slice(0, LOOKED)) {
    const rest = { drafts: slate.drafts.filter((_, i) => !('at' in x) || i !== x.at), struck: slate.struck.filter((id) => !('id' in x) || id !== x.id) };
    if (!(yield* isThere(rest))) return x;
  }
  return undefined;
}
/** Which of them that is for the first of what is lacking, by the nights without the slate (`was`) and those with `rest` alone. */
export const lackOwedTo = (slate: Pick<Slate, 'drafts' | 'struck'>, [first]: readonly Lacking[], was: readonly Tried[], live: (rest: Pick<Slate, 'drafts' | 'struck'>) => Generator<void, readonly Tried[]>): Generator<void, OnIt | undefined> =>
  theOne(slate, function* (rest) { return lackingIn(was, yield* live(rest)).some((y) => y.key === first!.key); });
/** The same for the first of what is lost. */
export function* owedTo(game: Game, session: Session, seconds: Tick, slate: Pick<Slate, 'drafts' | 'struck'>, { lost: [first] }: AtHome): Generator<void, OnIt | undefined> {
  const { habits, now } = session.life;
  return first && (yield* theOne(slate, function* (rest) { return (yield* atHome(game, session, seconds, habits, withSlate(habits, rest, now))).lost.some((y) => y.of === first.of); }));
}
export const sayOwed = (name: string, isStruck: boolean): string => capital(isStruck ? `what they will miss is ${name}.` : `that comes of ${name}.`);
