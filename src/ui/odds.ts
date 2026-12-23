import { again, judge, withDraft, type Fare } from '../core/again.ts';
import type { Said } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import { inBrief, oddsOf, OTHERS, withChances, type Odds } from '../core/odds.ts';
import type { Habit, HabitDraft, Life, Tick } from '../core/types.ts';
import { points, saidOf, sayChangesShort } from './again.ts';
import type { Session } from './session.ts';

/** One night does not say much: whatever is said of one is tried on a few others, with other chances. */

/** An evening, and the habits that somebody leaves behind in it. */
export interface Eve {
  life: Life;
  habits: readonly Habit[];
}

/** What other nights came to, by the evening they began with, so that each is lived once. */
const lived = new WeakMap<Life, Map<string, Fare>>();
const nightsFrom = (life: Life) => lived.get(life) ?? lived.set(life, new Map()).get(life)!;
const keyOf = (i: number, seconds: Tick, habits: readonly Habit[]) => `${i} ${seconds} ${livedWith(habits)}`;

/** What is known already of the one evening held against the other. */
export function knownOdds(seconds: Tick, was: Eve, now: Eve): Odds | undefined {
  const all: [Fare, Fare][] = [];
  for (let i = 1; i <= OTHERS; i++) {
    const [a, b] = [was, now].map(({ life, habits }) => lived.get(life)?.get(keyOf(i, seconds, habits)));
    if (!a || !b) return undefined;
    all.push([a, b]);
    const odds = oddsOf(all);
    if (odds) return odds;
  }
  return undefined;
}

/** Lives as many other nights as it takes to say what comes of having left in the second of these evenings and not in the first, a little at a time. */
export function* oddsBetween(game: Pick<Game, 'pastimes' | 'along'>, seconds: Tick, was: Eve, now: Eve): Generator<void, Odds> {
  for (let i = 1; ; i++) {
    const odds = knownOdds(seconds, was, now);
    if (odds) return odds;
    for (const { life, habits } of [was, now]) {
      const [known, key] = [nightsFrom(life), keyOf(i, seconds, habits)];
      if (known.has(key)) continue;
      const nights = again(game, withChances(life, i), habits, life.now + seconds);
      let next = nights.next();
      for (; !next.done; next = nights.next()) yield;
      known.set(key, inBrief(next.value));
    }
  }
}

/** For so many seconds the evening is taken for the same one, as long as no hand does anything in it. */
const SAME = 600;
const eves = new WeakMap<Session, { life: Life; handed: number }>();
/** The life as somebody would leave it now: what a night can be expected to come to is asked of this one, and not of the last. */
export function tonight(game: Game, session: Session): Life {
  const { life } = session;
  const old = eves.get(session);
  if (old && old.handed === session.handed && life.now >= old.life.now && life.now - old.life.now <= SAME) return old.life;
  const now = game.step(life, { do: 'leave' });
  eves.set(session, { life: now, handed: session.handed });
  return now;
}

/** What can be expected of a change, for whoever is told in the morning what they had been promised. */
export const saidOfOdds = (to: Tick, { better, by, torn, changes }: Odds): Said => ({ ...(better === 0 ? { by: 0, to } : saidOf(to, by, changes)), on: torn ? 'torn' : 'most' });

/** One night, held against another. */
export type Came = Pick<ReturnType<typeof judge>, 'better' | 'p'> & { by: number };
/** Whether what came of it in one night comes of it on most of them. */
export const holds = ({ better, p }: Pick<Came, 'better' | 'p'>, odds: Pick<Odds, 'better' | 'torn'> | undefined): boolean => !!odds && !odds.torn && odds.better === (p ? better : 0);
/** Two numbers that somebody would take for the same. */
const near = (a: number, b: number) => Math.abs(points(a) - points(b)) <= Math.max(2, points(a) / 4);

const did = (better: number) => (better > 0 ? 'good' : 'harm');
/** Whether what came of a night was luck, in a line of a phone. */
export function sayHolds(now: Came, { better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>): string {
  const was = now.p ? now.better : 0;
  if (torn) return 'On other nights it goes either way.';
  if (better === was) return now.better === 0 ? 'Nor does it on most other nights.' : was === 0 ? 'Mostly it changes nothing.' : near(now.by, by) ? 'So it does on most nights.' : `On most nights it is nearer ${points(by)}.`;
  const luck = was > 0 ? 'That was luck. ' : was < 0 ? 'Bad luck. ' : '';
  if (better === 0) return `${luck}Mostly it changes nothing.`;
  return `${luck}${luck ? 'Mostly' : 'On most nights'} it does ${did(better)}, by ${points(by)}.`;
}
/** The same of a habit, about the night `without` it. */
export function sayLasts(without: Came, odds: Odds): string {
  const [was, { better, by, torn }] = [without.p ? without.better : 0, odds];
  if (torn) return 'Other nights go either way.';
  if (better === was) return was === 0 ? '' : near(without.by, by) ? 'So do most nights.' : `Most nights by about ${points(by)}.`;
  const luck = was < 0 ? 'Luck: most' : was > 0 ? 'Bad luck: most' : 'Most';
  return better === 0 ? `${luck} nights go the same.` : `${luck} nights go ${better > 0 ? 'better' : 'worse'}, by about ${points(by)}.`;
}

/** What can be expected of a change before it is made, after what the last night says to it. `own` is the place that whoever reads has in mind. */
export function sayExpected(game: Game, last: Came, { better, by, torn, changes }: Odds, own?: string): string {
  const was = last.p ? last.better : 0;
  if (torn) return 'Other nights go either way. Nobody can say what it will do.';
  const luck = was !== 0 && was !== better ? ` The last one was ${was > 0 ? '' : 'bad '}luck.` : '';
  if (better === 0) return `Most nights come to the same${was === 0 ? ' as well' : ''}.${luck}`;
  const [p] = changes.map((x) => x.p);
  return `Most nights go ${better > 0 ? 'better' : 'worse'} for it${was === better ? ' too' : ''}, by about ${points(by)}${sayChangesShort(game, changes, better, p, own)}.${luck}`;
}

/** Something that the game offers to do about a complaint, and whoever wants to know what comes of it. */
export interface Cure {
  draft: HabitDraft;
  tell(odds: Odds): void;
}
/** Tries on other nights what is offered, the first of them first. More may be added on the way. Where nobody has been away yet there is no night to try it on. */
export function* tryCures(game: Game, session: Session, cures: Cure[]): Generator<void, void> {
  const night = session.night();
  for (let next = cures.shift(); night && next; next = cures.shift()) {
    const [life, { habits }] = [tonight(game, session), session.life];
    next.tell(yield* oddsBetween(game, night.to - night.from, { life, habits }, { life, habits: withDraft(session.life, next.draft) }));
  }
}
/** What came of trying something that is offered, in a line. */
export const sayCure = ({ better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>): string =>
  `Tried on a few nights, it ${torn ? 'goes either way' : better === 0 ? 'changes little' : `does ${did(better)}, by ${points(by)}`}.`;
