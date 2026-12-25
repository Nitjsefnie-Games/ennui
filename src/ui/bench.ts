import { withDraft } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { hasGap, livedWith } from '../core/habits.ts';
import type { Odds } from '../core/odds.ts';
import type { Habit, HabitDraft, IfCard, Life } from '../core/types.ts';
import { points, sayFor } from './again.ts';
import { weigh, type Answer } from './ahead.ts';
import { aimOf } from './common.ts';
import { nightAhead, onceFor, purposeSoFar, tonight, twinOf, undoneSoFar } from './odds.ts';
import { AS_IT_IS, countedBy, isOfDays, isSameCount, listOf, nameSubject } from './purpose.ts';
import type { Session } from './session.ts';
import type { Broken } from './sleeper.ts';
import type { Soon } from './soon.ts';
import { changesOn } from './verdict.ts';
import { sayMuch, type Wished } from './wish.ts';
import { capital, listed, nameIn, sayIf, sayTime } from './words.ts';
import { times } from './worth.ts';

/** The bench on which a habit is written: what they have already that says the same, what this one would take from whom, and what each word would come to that could stand on a card, tried in the list itself. */

const cardsOf = ({ when, ifs, dos }: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): string => JSON.stringify([when, ifs, dos]);

/** One that they have already and that says the same. */
export interface Alike {
  x: Habit;
  /** Word for word. Otherwise it waits for the same and does the same, and asks something else before. */
  same: boolean;
  say: string;
}
const sayTwin = (game: Game, life: Life, x: Habit): string => `You have that already${x.on ? '' : ', and it rests'}: “${nameIn(game, life, x)}”.`;
/** The habit that says what this one would, or nearly so. Of those that only ask something else no more is told than is so of one that is awake, and the one that asks least comes first. */
export function alikeTo(game: Game, life: Life, draft: Pick<HabitDraft, 'id' | 'when' | 'ifs' | 'dos'>): Alike | undefined {
  const twin = twinOf(life, draft);
  if (twin) return { x: twin, same: true, say: sayTwin(game, life, twin) };
  const plain = JSON.stringify([draft.when, draft.dos]);
  const [x] = life.habits.filter((y) => y.on && y.id !== draft.id && JSON.stringify([y.when, y.dos]) === plain).sort((a, b) => a.ifs.length - b.ifs.length);
  if (!x) return undefined;
  const only = (some: readonly IfCard[], but: readonly IfCard[]) => some.filter((c) => !but.some((y) => JSON.stringify(y) === JSON.stringify(c))).map((c) => sayIf(game, c, life));
  const [theirs, mine] = [only(x.ifs, draft.ifs), only(draft.ifs, x.ifs)];
  return { x, same: false, say: `“${nameIn(game, life, x)}” does the same then, ${theirs.length > 0 ? `but only ${listed(theirs)}` : `and never asks ${listed(mine)}`}.` };
}

/** Fewer than so many in a night are chance: habits that have nothing to do with it come to one as well. */
const OFTEN = 2;
const isOften = (x: Broken | null | undefined): boolean => !!x && x.n >= OFTEN;
/** What it would break off that nobody else could go on with, and where: in the minutes to come by name, and else on the one night that was listened to, by how often. Nothing where it breaks nothing off. `had` is the same of the habit that they have, and null where that breaks off nothing. */
export function sayBroken(next: readonly Soon[], mine: Broken | undefined, had?: Broken | null): { say: string; p?: string; what?: string } | undefined {
  const now = next.find((x) => x.breaks);
  if (now) return { say: `${now.after < 60 ? 'In a moment' : `In ${sayTime(now.after)}`} it would ${now.breaks!.say}.`, p: now.breaks!.p, what: now.breaks!.what };
  if (mine && isOften(mine)) return { say: `On one night like this it took ${mine.ever}, ${times(mine.n)}${had === undefined ? '' : had?.n === mine.n ? ', and as often as you have it' : `, and ${had ? times(had.n) : 'never'} as you have it`}.`, p: mine.p, what: mine.what };
  return had && isOften(had) ? { say: `On one night like this it took ${had.ever} ${mine ? times(mine.n) : 'no more'}, and ${times(had.n)} as you have it.` } : undefined;
}

/** The same in a list, where it stands with word after word. */
export const sayTaken = (x: Broken | undefined): string | undefined => (x && isOften(x) ? `On one night it took ${x.ever}, ${times(x.n)}.` : undefined);

/** How much of a trouble there still is in a night with a word, which stands in the place of a number where nights come to none, `over` what is counted and how much of it there is as they have it, which is said once over the list, and `of` what that is counted by. */
export interface Left {
  of: string;
  n: number;
  over: string;
}
/** What a wording came to that has been tried in a list. */
export interface Trial {
  number: string;
  /** Better than what they have (1), or worse (-1). */
  way: -1 | 0 | 1;
  /** For the order of several. */
  by: number;
  say: string;
  /** What it takes from whom, where it does. */
  takes?: string | undefined;
  left?: Left | undefined;
  /** What it says where something is counted over the list. */
  under?: Answer['under'];
}
/** The best of them first, and of those that leave a night the same whatever leaves less of the trouble. */
export const inTurn = (a: Trial, b: Trial): number => b.way - a.way || (a.left?.n ?? Infinity) - (b.left?.n ?? Infinity) || b.by - a.by;
/** That they come to the same, and that they do not agree. */
const [EVEN, TORN] = ['0', '±'];
/** What an answer over the cards is in a list. Every word that has been tried has something in the place of a number there: that it never does anything, that nights do not agree, or that they come to the same. */
export const asTrial = ({ number, way, by, say, of, under }: Answer, idle: boolean): Trial => ({ number: number || (idle ? '–' : of.odds.torn ? TORN : EVEN), way, by, say, under });
/** What has been tried, by the evening that it was tried on, with all that goes into the answer: so nothing that was so of other cards, of other habits or of another evening is ever shown. */
const tried = new WeakMap<Life, Map<string, Trial>>();
const keyOf = ({ life, wish }: Pick<Session, 'life' | 'wish'>, draft: HabitDraft): string => `${livedWith(life.habits)} ${JSON.stringify(wish ?? '')} ${life.habits.some((x) => x.id === draft.id) ? draft.id : ''} ${cardsOf(draft)}`;
/** All habits by their cards, those that are awake before those that rest: it is asked for every word of a list. */
const byCards = onceFor((habits: readonly Habit[]) => new Map(habits.toSorted((a, b) => Number(a.on) - Number(b.on)).map((x) => [cardsOf(x), x])));
/** What stands in the place of a number where they have just that already: nothing has to be tried for it. */
export const SAME = '=';
function twinTrial(game: Game, { life }: Pick<Session, 'life'>, draft: HabitDraft): Trial | undefined {
  const twin = byCards(life.habits).get(cardsOf(draft));
  return twin && twin.id !== draft.id ? { number: SAME, way: 0, by: 0, say: sayTwin(game, life, twin) } : undefined;
}
export const trialOf = (game: Game, session: Session, draft: HabitDraft): Trial | undefined =>
  twinTrial(game, session, draft) ?? tried.get(tonight(game, session))?.get(keyOf(session, draft));
export function notes(game: Game, session: Session, draft: HabitDraft, trial: Trial): void {
  const eve = tonight(game, session);
  (tried.get(eve) ?? tried.set(eve, new Map()).get(eve)!).set(keyOf(session, draft), trial);
}

/** Lives the nights of a wording that somebody wants to know of in a list: the same as over the cards once it is on them, and no more. */
export function* tryWords(game: Game, session: Session, draft: HabitDraft): Generator<void, Trial> {
  const { life } = session;
  const known = trialOf(game, session, draft);
  if (known) return known;
  const habits = withDraft(life, draft);
  const it = habits.find((x) => x.id === (draft.id ?? life.nextHabit))!;
  const { worth, answer } = yield* weigh(game, session, habits, it, life.habits.find((x) => x.id === draft.id));
  const came = asTrial(answer(worth), worth.idle);
  // That night is one of those that have just been lived.
  const trial: Trial = { ...came, takes: sayTaken(brokenBy(game, session, habits, it.id)) };
  notes(game, session, draft, trial);
  return trial;
}
/** What a habit among these breaks off, as far as the night has been lived that says so. */
export const brokenBy = (game: Game, session: Session, habits: readonly Habit[], id: number): Broken | undefined => undoneSoFar(nightAhead(session), { life: tonight(game, session), habits })?.get(id)?.broken;

/** The words of a list that can be tried where they stand. */
export interface Tries {
  /** Whether a habit with that on its card is whole. */
  can(value: string): boolean;
  known(value: string): Trial | undefined;
  ask(value: string): Generator<void, Trial>;
}
/** The same for the nights that somebody asks for, or nothing where it is not those that they are at work on. */
export type Wanted = (d: HabitDraft) => { known?: Trial | undefined; ask(): Generator<void, Trial> } | undefined;
/** What is left with each, by what is counted: a list asks for it at every opening, and in each place where the word stands. */
const lefts = new WeakMap<Trial, Map<string, Left | undefined>>();
/** `put` lays a word on the card of a copy, and `wanted` tries it for a night that somebody asks for, where that is what they are at work on. */
export function triesOf(game: Game, session: Session, draft: HabitDraft, put: (d: HabitDraft, value: string) => void, wanted?: Wanted): Tries {
  const like = (value: string): HabitDraft => { const d = structuredClone(draft); put(d, value); return d; };
  /** All words of a list are counted by one thing, and one that is for something else has no count there. It is of the nights that have been lived for the word. */
  const leftWith = (d: HabitDraft, trial: Trial): Left | undefined => {
    if (trial.number !== EVEN && trial.number !== TORN) return undefined;
    const [aim, mine] = [draft, d].map((y) => aimOf(game, session, y));
    if (!aim || !mine || !isSameCount(aim, mine)) return undefined;
    const [known, key] = [lefts.get(trial) ?? lefts.set(trial, new Map()).get(trial)!, countedBy(aim).join()];
    if (known.has(key)) return known.get(key);
    const [{ life }, eve] = [session, tonight(game, session)];
    const x = purposeSoFar(game, nightAhead(session), { life: eve, habits: life.habits }, { life: eve, habits: withDraft(life, d) }, { when: aim.of, dos: [] });
    const left = !x || x.never || isOfDays(life, x) ? undefined : { of: key, n: x.now, over: `${nameSubject(game, life, x)}: ${listOf(x, [[x.was, AS_IT_IS[1]]])}.` };
    known.set(key, left);
    return left;
  };
  const counted = (d: HabitDraft, x: Trial): Trial => { const left = leftWith(d, x); return left ? { ...x, left } : x; };
  return {
    can: (value) => isWhole(game, session.life, like(value)),
    known: (value) => { const d = like(value); const it = wanted?.(d); const known = it ? twinTrial(game, session, d) ?? it.known : trialOf(game, session, d); return known && counted(d, known); },
    ask: function* (value) { const d = like(value); return counted(d, yield* wanted?.(d)?.ask() ?? tryWords(game, session, d)); },
  };
}
/** Whether it says when, and what to do, with nothing left open. */
export const isWhole = (game: Game, life: Life, draft: HabitDraft): boolean => draft.when.key !== '' && draft.dos.length > 0 && !hasGap(life, game.pastimes, draft);

/** What the points beside a habit are made of, in one sentence for somebody who has never seen one. What they want most is counted by itself, and in no points. */
export function sayPoints(game: Game, { better, by, changes, split }: Pick<Odds, 'better' | 'by' | 'changes' | 'split'>, wish?: Wished): string {
  if (wish) return `${capital(sayMuch(game, wish))} in a night: that is what you want most, so it is counted by that, and not in points.`;
  const all = split ? changesOn(split, better || 1) : changes;
  const [mine, against] = [sayFor(game, all, better, undefined, 2), sayFor(game, all, -better)];
  const what = `100 points are one whole place at its best all night, and not at its worst`;
  return better === 0 || mine.length === 0 ? `${what}.` : `${what}; ${points(by) === 1 ? 'this one comes' : 'these come'} mostly of ${listed(mine)}${against.length > 0 ? `, with ${against[0]} against ${points(by) === 1 ? 'it' : 'them'}` : ''}.`;
}
