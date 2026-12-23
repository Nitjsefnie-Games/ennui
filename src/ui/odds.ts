import { again, gain, judge, withDraft } from '../core/again.ts';
import { lastEvening, lastNight, type Said } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import { COUNTS, counts, inBrief, moreOf, oddsOf, OTHERS, withChances, type Brief, type Odds } from '../core/odds.ts';
import type { Habit, HabitDraft, Life, Tick } from '../core/types.ts';
import { points, saidOf, sayChangesShort } from './again.ts';
import type { Session } from './session.ts';
import { capital } from './words.ts';

/** One night does not say much: whatever is said of one is tried on a few others, with other chances. */

/** An evening, and the habits that somebody leaves behind in it. */
export interface Eve {
  life: Life;
  habits: readonly Habit[];
}

/** What other nights came to, by the evening they began with, so that each is lived once. */
const lived = new WeakMap<Life, Map<string, Brief>>();
const nightsFrom = (life: Life) => lived.get(life) ?? lived.set(life, new Map()).get(life)!;
const keyOf = (i: number, seconds: Tick, habits: readonly Habit[]) => `${i} ${seconds} ${livedWith(habits)}`;

/** What is known already of the one evening held against the other. */
export function knownOdds(seconds: Tick, was: Eve, now: Eve): Odds | undefined {
  const all: [Brief, Brief][] = [];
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
    yield* liveOther(game, i, seconds, [was, now]);
  }
}
/** Lives one of the other nights after each of these evenings, where that is not known. */
function* liveOther(game: Pick<Game, 'pastimes' | 'along'>, i: number, seconds: Tick, all: readonly Eve[]): Generator<void, void> {
  for (const { life, habits } of all) {
    const [known, key] = [nightsFrom(life), keyOf(i, seconds, habits)];
    if (known.has(key)) continue;
    const nights = again(game, withChances(life, i), habits, life.now + seconds);
    let next = nights.next();
    for (; !next.done; next = nights.next()) yield;
    known.set(key, inBrief(next.value));
  }
}
/** Lives all of the other nights after each of these evenings, whatever is known of them already. */
export function* allOthers(game: Pick<Game, 'pastimes' | 'along'>, seconds: Tick, all: readonly Eve[]): Generator<void, void> {
  for (let i = 1; i <= OTHERS; i++) yield* liveOther(game, i, seconds, all);
}
/** Those of them that have been lived, each as it goes for either evening. */
function othersSoFar(seconds: Tick, was: Eve, now: Eve): [Brief, Brief][] {
  return Array.from({ length: OTHERS }, (_, i) => [was, now].map(({ life, habits }) => lived.get(life)?.get(keyOf(i + 1, seconds, habits)))).filter((x): x is [Brief, Brief] => !!x[0] && !!x[1]);
}

/** By how much each of the other nights that have been lived so far goes better or worse for it. */
export const gainsSoFar = (seconds: Tick, was: Eve, now: Eve): number[] => othersSoFar(seconds, was, now).map(([a, b]) => gain(a, b));

/** Whether this life has had a night yet. A break in the first evening is none. */
export const hasSlept = (life: Life): boolean => lastEvening(life, undefined) !== undefined;
/** Seconds that a night is taken to last by whoever has had none. */
const NIGHT = 8 * 3600;
/** How long the coming night is taken to be: as long as the last one, whatever short breaks came after it. */
export function nightAhead(session: Session): Tick {
  const night = lastNight(session.life);
  return night ? night.to - night.from : NIGHT;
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

/** The same of a change that was tried on the night to come alone, before there was any that had been. What cannot be counted on was not promised. */
export function foreseenAhead(game: Game, session: Session, before: readonly Habit[], after: readonly Habit[]): Said | undefined {
  if (livedWith(before) === livedWith(after)) return undefined;
  const life = tonight(game, session);
  const odds = knownOdds(nightAhead(session), { life, habits: before }, { life, habits: after });
  const to = hasSlept(session.life) ? session.night()?.to ?? 0 : 0;
  return odds && (odds.torn || counts(odds) ? saidOfOdds(to, odds) : { by: 0, to, on: 'most' });
}

/** One night, held against another. */
export type Came = Pick<ReturnType<typeof judge>, 'better' | 'p'> & { by: number };
/** Whether what came of it in one night comes of it on most of them. */
export const holds = ({ better, p }: Pick<Came, 'better' | 'p'>, odds: Pick<Odds, 'better' | 'torn'> | undefined): boolean => !!odds && !odds.torn && odds.better === (p ? better : 0);
/** Two numbers that somebody would take for the same. */
export const near = (a: number, b: number) => Math.abs(points(a) - points(b)) <= Math.max(2, points(a) / 4);

const did = (better: number) => (better > 0 ? 'good' : 'harm');
/** Whether what came of a night was luck, in a line of a phone. */
export function sayHolds(now: Came, { better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>): string {
  const was = now.p ? now.better : 0;
  if (torn) return 'On other nights it goes either way.';
  if (better === was) return now.better === 0 ? 'Most nights come to the same.' : was === 0 ? 'Mostly it changes nothing.' : near(now.by, by) ? 'So it does on most nights.' : `On most nights it is nearer ${points(by)}.`;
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

/** The same where no night has been yet: only what stands out, since of less nobody can say on a first evening whether it will be so. `gains` is what each of the nights comes to. */
export function sayAhead(game: Game, odds: Odds, gains: readonly number[], own?: string): string {
  if (counts(odds)) return `Most of these nights go ${odds.better > 0 ? 'better' : 'worse'} for it, by about ${points(odds.by)}${sayChangesShort(game, odds.changes, odds.better, odds.changes[0]?.p, own)}.`;
  if (gains.every((by) => by === 0)) return 'It makes no difference to any of these nights.';
  if (gains.every((by) => Math.abs(by) < COUNTS)) return 'None of these nights is much better or worse for it.';
  return odds.torn ? 'These nights go either way. Nobody can say what it will do.' : 'Most of these nights are not much better or worse for it.';
}
/** What happens more or less often on all of them, of what this player has met. */
export function sayMoreOf(game: Game, life: Life, seconds: Tick, was: Eve, now: Eve): string {
  const manyOf = (key: string) => game.pastimes.get(key.slice(0, key.indexOf('.')))?.tales[key.slice(key.indexOf('.') + 1)]?.many;
  const more = moreOf(othersSoFar(seconds, was, now), (key) => `tale:${key}` in life.firsts && !!manyOf(key));
  if (!more) return '';
  return `${capital(manyOf(more.key)!)}: ${more.now === 0 ? 'none' : `${more.now} a night`}, and ${more.was === 0 ? 'none before' : `not ${more.was}`}.`;
}

/** What a habit is worth on most nights to come, and which of its cards decides that. */
export interface Decides {
  without: Odds;
  /** What there is more of or less of without it, in a sentence, where it does not matter by itself. */
  more?: string;
  /** The card without which most nights differ the most, where one of them matters. */
  card?: { at: number; odds: Odds };
}
/** Leaves out the habit, and then each of its cards that it can do without. Where the whole of it does not matter no card of it does. */
export function* whatDecides(game: Game, session: Session, h: HabitDraft & { id: number }): Generator<void, Decides> {
  const { life: { habits }, life } = session;
  const [seconds, eve] = [nightAhead(session), tonight(game, session)];
  const odds = (now: readonly Habit[]) => oddsBetween(game, seconds, { life: eve, habits }, { life: eve, habits: now });
  const without = yield* odds(habits.filter((x) => x.id !== h.id));
  if (!counts(without)) {
    const [was, now]: [Eve, Eve] = [{ life: eve, habits }, { life: eve, habits: habits.filter((x) => x.id !== h.id) }];
    yield* allOthers(game, seconds, [was, now]);
    return { without, more: sayMoreOf(game, life, seconds, was, now) };
  }
  const less = [...h.ifs.map((_, i) => ({ at: i + 1, draft: { ...h, ifs: h.ifs.toSpliced(i, 1) } })), ...(h.dos.length > 1 ? h.dos.map((_, i) => ({ at: h.ifs.length + i + 1, draft: { ...h, dos: h.dos.toSpliced(i, 1) } })) : [])];
  let card: Decides['card'];
  for (const { at, draft: { id, name, when, ifs, dos } } of less) {
    const now = yield* odds(withDraft(life, { id, name, when, ifs, dos }));
    if (counts(now) && Math.abs(now.by) > Math.abs(card?.odds.by ?? 0)) card = { at, odds: now };
  }
  return { without, ...(card && { card }) };
}
/** After so many words on one card of which none has mattered on most nights somebody is told what would help them more. */
const FISHED = 5;
/** The words that somebody has tried on each card of a habit. */
export class Fishing {
  readonly #idle = new Map<number, Set<string>>();
  /** Of these nothing is to be said: a word on it did matter, or it has been said. */
  readonly #settled = new Set<number>();
  /** Whether that is to be said of this card, should this word not matter either. */
  isDue(at: number | undefined, word: string): boolean {
    return at !== undefined && !this.#settled.has(at) && new Set(this.#idle.get(at)).add(word).size >= FISHED;
  }
  /** Notes what came of a word, and gives back how many there are by now that did not matter, where that is to be said. */
  note(at: number, word: string, odds: Odds): number | undefined {
    if (counts(odds)) this.settle(at);
    const due = this.isDue(at, word);
    this.#idle.set(at, (this.#idle.get(at) ?? new Set<string>()).add(word));
    return due ? this.#idle.get(at)!.size : undefined;
  }
  settle(at: number): void {
    this.#settled.add(at);
  }
}
const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
/** So many words on one card have come to nothing much. */
export const sayFished = (n: number, more: boolean): string => `${NUMBERS[n] ?? n} words on ${more ? 'one more' : 'this'} card, and none of them matters much.`;
/** What helps whoever has tried them: what the whole habit is worth, or what decides in it. `at` is the card they were tried on, and `say` says one. */
export function sayDecides({ without, card, more }: Decides, at: number, say: (at: number) => string): string {
  if (!counts(without)) return `${without.torn ? 'Whether the habit itself does is anybody’s guess.' : 'Nor does the habit itself.'} ${more ? `Without it, ${more[0]!.toLowerCase()}${more.slice(1)}` : 'Without it most nights come to about the same.'}`;
  if (without.better > 0) return `Nor would any other: without the whole habit most nights go better, by about ${points(without.by)}.`;
  const worth = `Without the whole habit most nights go worse, by about ${points(without.by)}`;
  if (!card) return `${worth}, whatever this card says.`;
  const how = `most nights go ${card.odds.better > 0 ? 'better' : 'worse'}, by about ${points(card.odds.by)}`;
  return card.at === at ? `What matters is that there is such a card: without it ${how}.` : `${worth}. What decides in it is “${say(card.at)}”.`;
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
