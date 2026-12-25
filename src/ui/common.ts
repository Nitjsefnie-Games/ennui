import type { Game } from '../core/game.ts';
import { NAGGING } from '../core/game.ts';
import { withDraft } from '../core/again.ts';
import { lastNight } from '../core/evening.ts';
import { written } from '../core/habits.ts';
import type { Habit, HabitDraft, Life } from '../core/types.ts';
import { wordsIn } from '../core/vary.ts';
import { isMostlyIdle, liveOthers, mindedOf, nightAhead, nightsSoFar, oddsBetween, purposeSoFar, takes, tonight, twinOf, type Eve } from './odds.ts';
import { countedBy, helps, isSameCount, nameSubject, subjectsOf, timesOf, wayOf, type Subject } from './purpose.ts';
import type { Session } from './session.ts';
import { sayWhen } from './words.ts';

/** Several habits tried against one trouble, one after the other: what they have in common, and whether the same would do on another occasion, or as another word on a habit that is there. It is an idea for the next one, and never says which that is. */

/** One of them, and how often the thing still goes wrong with it, and without it. */
interface Try {
  draft: HabitDraft;
  /** The evening that the numbers are of. */
  eve: Life;
  was: number;
  now: number;
  /** Nights are better for it, all in all. */
  good: boolean;
}
/** What has been tried since the last night, by what it was tried against, the last of these at the end, and of which cards it was said first that something comes of them that nobody has seen yet, by what that is. An evening gives way to another every few minutes, and whoever tries goes on. */
interface Tonight { since: string; lots: Map<string, { of: Subject; tries: Map<string, Try> }>; comes: Map<string, string> }
const tried = new WeakMap<Session, Tonight>();
const triedIn = (session: Session): Tonight => {
  const { life } = session;
  const since = `${life.seed} ${life.no} ${lastNight(life)?.to ?? 0}`;
  const old = tried.get(session);
  return old?.since === since ? old : tried.set(session, { since, lots: new Map(), comes: new Map() }).get(session)!;
};
const lotsOf = (session: Session) => triedIn(session).lots;
const cardsOf = ({ when, ifs, dos }: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): string => JSON.stringify([when, ifs, dos]);

/** Whether any of what comes of these cards, and has not been seen yet, has been said of no others since the last night. Whoever comes back to them reads it again. */
export const isNews = (session: Session, unmet: readonly string[], draft: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): boolean => { const [{ comes }, cards] = [triedIn(session), cardsOf(draft)]; return unmet.some((key) => (comes.get(key) ?? cards) === cards); };
/** Takes note that it has been said of these, where somebody could read it. */
export function notesNews(session: Session, unmet: readonly string[], draft: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): void {
  const { comes } = triedIn(session);
  for (const key of unmet) if (!comes.has(key)) comes.set(key, cardsOf(draft));
}

/** What a draft is for that goes wrong and is counted. Of what there had better be more of nobody looks for less. */
const troubleOf = (game: Game, draft: Pick<HabitDraft, 'when' | 'dos'>): Subject | undefined => subjectsOf(game, draft).find(({ of: { p }, shows }) => shows?.every((key) => wayOf(game, p, key) < 0));
/** Takes note of a draft whose nights have been lived, where it is for something that goes wrong. */
export function notesTry(game: Game, session: Session, draft: HabitDraft, habits: readonly Habit[], good: boolean): void {
  const of = troubleOf(game, draft);
  const life = tonight(game, session);
  const x = of && purposeSoFar(game, nightAhead(session), { life, habits: session.life.habits }, { life, habits }, { when: of.of, dos: [] });
  if (!of || !x) return;
  const [lots, key] = [lotsOf(session), countedBy(of).join()];
  const lot = lots.get(key) ?? { of, tries: new Map<string, Try>() };
  lots.delete(key);
  lots.set(key, lot);
  lot.tries.set(cardsOf(draft), { draft, eve: life, was: x.was, now: x.now, good });
}
/** So many against one thing say that somebody is after it. */
const AFTER = 2;
/** What somebody is after this evening, where a draft waits for something else: whether it does anything about that is what they want to know of it first. */
export const isAfter = (game: Game, session: Session, draft: Pick<HabitDraft, 'when' | 'dos'>): Subject | undefined => {
  const last = [...lotsOf(session).values()].findLast((x) => x.tries.size >= AFTER);
  return last && !subjectsOf(game, draft).some((x) => isSameCount(x, last.of)) ? last.of : undefined;
};
/** What somebody looks at first who tries this one: what they are after, or else what it is for. */
export const aimOf = (game: Game, session: Session, draft: Pick<HabitDraft, 'when' | 'dos'>): Subject | undefined => isAfter(game, session, draft) ?? troubleOf(game, draft);

/** Where the same does more, and how much is left with that: on another occasion (`when`), there with one other word on it as well (`word`), or as another word on a habit that they have (`own`). */
export interface Elsewhere {
  was: number;
  when?: number;
  word?: number;
  own?: number;
}
export const leastOf = ({ when, word, own }: Elsewhere): number => Math.min(when ?? word ?? Infinity, own ?? Infinity);
/** One way to do it elsewhere: all habits with that, and the number of the one that is another. */
interface Way { id: number; habits: readonly Habit[]; draft?: HabitDraft }
/** Only what leaves no more of it than such a share is worth looking for. */
const MUCH = 0.6;
/** So many deeds are tried elsewhere, and of all that comes of that so many on more than one night. */
const [DEEDS, FINALS] = [2, 3];
/** A slot with more choices than these is about whom, and not about where. */
const SMALL = 16;

/** Does the same (`deeds`) on every other occasion that comes up there, and in the place of what the habits do that are there already, and says where it leaves less than `most` of a thing. The first night of each says which of them are asked further. */
export function* elsewhere(game: Game, session: Session, of: Subject, deeds: readonly HabitDraft['dos'][], most: number): Generator<void, Elsewhere | undefined> {
  const { life } = session;
  const [eve, seconds, p] = [tonight(game, session), nightAhead(session), of.of.p];
  const was: Eve = { life: eve, habits: life.habits };
  yield* liveOthers(game, seconds, [was]);
  const [[base] = []] = nightsSoFar(seconds, was, was, 1);
  const some = deeds.filter((dos, i) => !takes(game, life, dos).any && deeds.findIndex((x) => JSON.stringify(x) === JSON.stringify(dos)) === i).slice(0, DEEDS);
  const spec = game.pastimes.get(p)!;
  const whens = wordsIn(game.pastimes, life).signals.filter((when) => when.p === p && !spec.signals[when.key]?.quiet && !spec.signals[when.key]?.once
    && !isSameCount(subjectsOf(game, { when, dos: [] })[0]!, of) && (base?.signals[`${p}.${when.key}`] ?? 0) >= NAGGING);
  const choices = (key: string, name: string) => spec.deeds[key]?.slots?.find((x) => x.name === name)?.options(life.pastimes[p]!.s, true) ?? [];
  const isSmall = (n: number) => n > 0 && n <= SMALL;
  const first = ({ habits }: Way) => { const [[, night] = []] = nightsSoFar(seconds, was, { life: eve, habits }, 1); return night ? timesOf(game, of, night) : Infinity; };
  const isNew = (x: HabitDraft) => !twinOf(life, x)?.on;
  const asWay = (draft: HabitDraft): Way => ({ id: life.nextHabit, habits: withDraft(life, draft), draft });
  /** The least that any of them leaves, those first that do so on the first night. */
  const least = function* (all: readonly Way[]): Generator<void, number | undefined> {
    const good: number[] = [];
    for (const { way: { id, habits } } of all.map((way) => ({ way, n: first(way) })).filter((x) => x.n < most).sort((a, b) => a.n - b.n).slice(0, FINALS)) {
      const now: Eve = { life: eve, habits };
      const odds = yield* oddsBetween(game, seconds, was, now);
      const x = purposeSoFar(game, seconds, was, now, { when: of.of, dos: [] })!;
      const isWorse = odds.better < 0 || (!!odds.split && odds.split.worse.n > odds.split.better.n);
      if (isWorse || helps(game, x) <= 0 || x.now > most * MUCH || isMostlyIdle(seconds, now, id) || mindedOf(game, life, seconds, was, now).some((y) => y.loss)) continue;
      good.push(x.now);
    }
    return good.length > 0 ? Math.min(...good) : undefined;
  };
  const late = some.flatMap((dos) => whens.map((when): HabitDraft => ({ name: '', when, ifs: [], dos }))).filter(isNew).map(asWay);
  const mine = some.flatMap((dos) => life.habits.filter((x) => x.on && !x.nature).flatMap((x) => x.dos.flatMap((d, i) => dos.filter((y) => y.p === p && y.p === d.p && y.key === d.key).flatMap((y) => Object.keys(y.args)
    .filter((name) => y.args[name] !== d.args[name] && isSmall(choices(d.key, name).length)).map((name): Way => {
      const now = { ...x, dos: x.dos.map((z, k) => (k === i ? { ...z, args: { ...z.args, [name]: y.args[name]! } } : z)) };
      return { id: x.id, habits: written(life.habits, now, x) };
    })))));
  const glance = (all: readonly Way[]) => liveOthers(game, seconds, all.map(({ habits }) => ({ life: eve, habits })), 1);
  yield* glance([...late, ...mine]);
  const [when, own] = [yield* least(late), yield* least(mine)];
  let word: number | undefined;
  if (when === undefined && own === undefined) {
    // Where the very same does not do, it may be the right moment for somebody else.
    const [best] = late.toSorted((a, b) => first(a) - first(b));
    const [d] = best?.draft?.dos ?? [];
    const others = !d || d.p !== p ? [] : Object.keys(d.args).flatMap((name) => choices(d.key, name).filter((o) => o.value !== d.args[name]).map((o): HabitDraft => ({ ...best!.draft!, dos: [{ ...d, args: { ...d.args, [name]: o.value } }] }))).filter(isNew).map(asWay);
    yield* glance(others);
    word = yield* least(others);
  }
  const x = purposeSoFar(game, seconds, was, was, { when: of.of, dos: [] })!;
  return when === undefined && word === undefined && own === undefined ? undefined : { was: x.was, ...(when !== undefined && { when }), ...(word !== undefined && { word }), ...(own !== undefined && { own }) };
}

/** So many have to be tried against one thing before somebody is told what they have in common. */
const FEW = 3;
/** Of what goes wrong no more often than such a share of it there is nothing left to find out. */
const REST = 0.25;
/** Which of them that is about, by the last that was tried: nothing before there are a few, or once one of them is good. */
export function triesAt(game: Game, session: Session, draft: Pick<HabitDraft, 'when' | 'dos'>): { of: Subject; tries: readonly Try[] } | undefined {
  const lot = [...lotsOf(session).values()].find((x) => subjectsOf(game, draft).some((y) => isSameCount(x.of, y)));
  // The best of them is one of this evening: a number of another one says nothing beside those that are asked now.
  const eve = tonight(game, session);
  const tries = [...lot?.tries.values() ?? []].sort((a, b) => Number(b.eve === eve) - Number(a.eve === eve) || a.now - b.now);
  return lot && tries.length >= FEW && !tries.some((x) => x.good) && tries[0]!.now > Math.max(NAGGING, tries[0]!.was * REST) ? { of: lot.of, tries } : undefined;
}
/** What all of them have in common, and what that says of the next. `instead` is how much would be left of it with something else done on the same occasion, where the same does not do anywhere. */
export function sayCommon(game: Game, life: Life, { of, tries }: NonNullable<ReturnType<typeof triesAt>>, { when, word, own }: Partial<Elsewhere> = {}, instead?: number): string {
  const whens = [...new Set(tries.map((x) => sayWhen(game, x.draft.when, life).replace(/^When /, 'until ')))];
  const wait = whens.length <= 2 ? `all of these wait ${whens.join(', or ')}` : 'each of these waits for something else';
  const [left, best] = [(n: number) => (n === 0 ? 'none' : `${n} a night`), `The best of these leaves ${tries[0]!.now}.`];
  const other = when ?? word;
  const say = other !== undefined ? `${wait}, and ${whens.length <= 2 ? 'that is not the moment for it' : 'none of that is the moment for it'}. The same on another occasion${when === undefined ? ', and with one other word,' : ''} would leave ${left(other)}${own === undefined ? '' : `, and as another word on a habit that you have already ${left(own)}`}. ${best}`
    : own !== undefined ? `${tries.some((x) => x.draft.id !== undefined) ? `${wait}. The same, as another word on a habit that you have already,` : 'all of these add a habit to those that you have. The same, as another word on one of those,'} would leave ${left(own)}. ${best}`
      : instead !== undefined ? `${wait}, and it is not when, but what. Something else done then would leave ${left(instead)}. ${best}`
        : `${wait}. The page has tried the same on other occasions, and as another word on the habits that you have, and none of that does much about it.`;
  return `${nameSubject(game, life, of)}: ${say}`;
}
