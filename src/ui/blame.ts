import type { Night } from '../core/again.ts';
import { changed, undo, undoAll, type How } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import { SURE } from '../core/odds.ts';
import type { Wish } from '../core/save.ts';
import type { Habit, Life } from '../core/types.ts';
import { loanOf, wasLent } from '../twists/tasks.ts';
import { nightsOf } from './again.ts';
import { isDoing, isTheirDoing, mayBeDoing } from './doer.ts';
import { spared, type Suspect } from './ebb.ts';
import type { Outcome } from './foremost.ts';
import { liveOne } from './frames.ts';
import { liveOthers, nightsSoFar, sameEve, type Eve } from './odds.ts';
import { timesOf, wayOf } from './purpose.ts';
import type { Session } from './session.ts';
import { subjectOf } from './wish.ts';
import { nameIn } from './words.ts';
import { times, type Book } from './worth.ts';

/** Whether what went wrong in a night was the doing of the habit that did it last, of something that the player has won or chosen, of what they had changed in the evening, or of none of that. The night is lived again without each, and nobody is blamed without whom it would have been as bad. */
export interface Proof {
  /** The one without which there would have been least of it. */
  by?: Suspect;
  /** It is what was done to that one in the evening, and it is held against the habit as it was before. */
  how?: How;
  /** It is what had been lent for that night, or left out for it. */
  lent?: true;
  /** So many changes of the evening are behind it together, and none of those that were asked about alone. */
  all?: number;
  /** How often it was, and how often it would have been without that one, or without the habit that was there. */
  was: number;
  without: number;
  /** There would have been less of it that night without the habit that was there, and on other nights that is not so. */
  once?: true;
}

/** So many of the changes of an evening are asked about one by one, those in the same place first. */
const CHANGES = 6;

type Asked = Pick<Session, 'left' | 'night' | 'tried'>;
/** How much there was of something in a night of which there had better be less. */
type Count = (night: Pick<Night, 'counts' | 'signals' | 'parts'>) => number;
const timesOn = (session: Asked, without: Eve, count: Count, n: number = SURE): [number, number][] => { const { left } = session; return nightsSoFar(session.night()!.to - left!.now, { life: left!, habits: left!.habits }, without, n).map((pair) => pair.map(count) as [number, number]); };
/** Whether other nights that begin as that one did say the same: what there is less of in one night without something is chance as often as not. No more of them are lived than it takes to know that they do not. */
function* isSo(game: Game, session: Asked, count: Count, without: Eve): Generator<void, boolean> {
  const left = session.left!;
  for (let n = 1; n <= SURE; n++) {
    yield* liveOthers(game, session.night()!.to - left.now, [{ life: left, habits: left.habits }, without], n);
    if (!mayBeDoing(timesOn(session, without, count, n))) return false;
  }
  return isTheirDoing(timesOn(session, without, count));
}
const countOf = (kinds: readonly string[]): Count => ({ counts }) => kinds.reduce((n, x) => n + (counts[x] ?? 0), 0);

/** Whether something is the doing of what was changed in the evening: all of it first, and only where that makes a difference, on that night and on others, one after the other, those in the place `p` first. Undefined where nothing was changed, or that night had as much of it without that. */
export function* proofOfChanges(game: Game, session: Asked, book: Book, p: string, count: Count): Generator<void, Proof | undefined> {
  const [left, evening, was] = [session.left!, session.tried ?? {}, count(book.was!)];
  const all = changed(left.habits, evening);
  if (all.length === 0) return undefined;
  const without = function* (some: readonly Habit[]): Generator<void, number> { return count((yield* nightsOf(game, left, session.night()!.to, [some], book.was))[0]!); };
  const undone = undoAll(left.habits, evening);
  const n = yield* without(undone);
  if (!isDoing(was, n)) return undefined;
  if (!(yield* isSo(game, session, count, { life: left, habits: undone }))) return { all: all.length, was, without: n, once: true };
  const as = (id: number): Habit => left.habits.find((x) => x.id === id) ?? { ...left.habits[0]!, ...evening[id]!.was!, id };
  const here = ({ id }: { id: number }) => Number(as(id).dos.some((d) => d.p === p));
  let one: Proof | undefined;
  for (const { id, how } of all.sort((a, b) => here(b) - here(a)).slice(0, CHANGES)) {
    const before = undo(left.habits, evening, id);
    const m = yield* without(before);
    if (isDoing(was, m) && !(one && one.without <= m) && (yield* isSo(game, session, count, { life: left, habits: before }))) one = { by: { h: as(id) }, how, was, without: m };
  }
  return one ?? { all: all.length, was, without: n };
}

/** Lives the night without what was lent for it, which made it another one than the night before, then without each thing that was won or chosen, and without each of these habits. Where none of those is behind it, and somebody asks for that, it is lived without what was changed in the evening. */
export function* proofOf(game: Game, session: Asked, book: Book, { p, kinds }: Pick<Outcome, 'p' | 'kinds'>, habits: readonly Habit[], changes = habits.length > 0): Generator<void, Proof> {
  const key = JSON.stringify([p, kinds, habits.map((x) => x.id), changes]);
  const known = (book.proofs ??= new Map()).get(key);
  if (known) return known;
  const [left, to] = [session.left!, session.night()!.to];
  const count = countOf(kinds);
  const was = count(book.was!);
  const own = loanOf(left)?.own;
  const gone = own ? count((yield* nightsOf(game, left, to, [own], book.was))[0]!) : was;
  if (own && isDoing(was, gone) && (yield* isSo(game, session, count, { life: left, habits: own }))) {
    const lent: Proof = { lent: true, was, without: gone };
    book.proofs.set(key, lent);
    return lent;
  }
  const chosen = left.pastimes[p] ? game.pastimes.get(p)!.chosen?.(left.pastimes[p].s) ?? [] : [];
  let [most, last, once]: [Proof | undefined, number, boolean] = [undefined, was, false];
  for (const x of [...chosen.map((c): Suspect => ({ c })), ...habits.map((h): Suspect => ({ h }))]) {
    // It is the same evening, with somebody on the same page.
    const life = sameEve(left, spared(left, p, [x]));
    // Of a habit the night is known already where anybody has asked what it would be without it.
    const n = x.h ? count((yield* nightsOf(game, left, to, [life.habits], book.was))[0]!) : count(yield* liveOne(game, livedWith(life.habits), { what: 'brief', life, habits: life.habits, seconds: to - life.now }));
    if (x.h) last = n;
    if (!isDoing(was, n) || (most && most.without <= n)) continue;
    if (yield* isSo(game, session, count, x.h ? { life: left, habits: life.habits } : { life, habits: life.habits })) most = { by: x, was, without: n };
    else if (x.h) once = true;
  }
  if (!most && !once && changes) { const x = yield* proofOfChanges(game, session, book, p, count); if (!x?.once) most = x; }
  const found = most ?? { was, without: last, ...(once && { once: true as const }) };
  book.proofs.set(key, found);
  return found;
}

/** What has become of what somebody had wanted most, for what they changed: in a few words, which are about `by` where one change did most towards it, and in full. */
export interface WantedBy {
  brief: (name: string) => string;
  full: string;
  by?: Habit;
}
/** What did most towards something, by what was done to it, and what that is held against. */
const MOSTLY: Record<How, [what: (name: string) => string, than: string]> = {
  new: [(x) => `${x}, which is new,`, 'without it'], rewritten: [(x) => `${x}, as it is since last evening,`, 'as you had it'], instead: [(x) => `${x}, in the place of the old one,`, 'with the old one'],
  rest: [(x) => `Laying ${x} to rest`, 'with it'], woken: [(x) => `Waking ${x}`, 'without it'], forgotten: [(x) => `Forgetting ${x}`, 'with it'], moved: [(x) => `The other turn that ${x} has`, 'as it was'],
};
/**
 * Whether it was their changes, and which of them, that made of what was `wished` in the evening what that night had of it, or whether it was that one night. One player read “6 last night, and none without your changes”, and took it for their doing: eight nights like it had as many
 * without. Undefined where the night makes no difference worth a word.
 */
export function* wantedBy(game: Game, session: Asked, book: Book, wished: Wish): Generator<void, WantedBy | undefined> {
  const [x, left, undone] = [subjectOf(wished), session.left!, { life: session.left!, habits: undoAll(session.left!.habits, session.tried ?? {}) }];
  // More of a part is always better.
  const worse = x.part !== undefined ? -1 : -wayOf(game, wished.p, x.shows![0]!);
  const [many, all] = [(night: Parameters<Count>[0]) => Math.round(timesOf(game, x, night)), changed(left.habits, session.tried ?? {}).length];
  if (all === 0 || !book.undone) return undefined;
  const [has, had] = [many(book.was!), many(book.undone)];
  const way = Math.sign(has - had);
  const count: Count = (night) => way * many(night);
  if (!isDoing(count(book.was!), count(book.undone))) return undefined;
  const harm = way === worse ? yield* proofOfChanges(game, session, book, wished.p, count) : undefined;
  if (!(harm ? !harm.once : yield* isSo(game, session, count, undone))) {
    yield* liveOthers(game, session.night()!.to - left.now, [{ life: left, habits: left.habits }, undone], SURE);
    const [a, b] = [0, 1].map((k) => Math.round(timesOn(session, undone, many).reduce((sum, y) => sum + y[k]!, 0) / SURE)) as [number, number];
    const [maybe, some] = [isDoing(way * a, way * b), (n: number) => (n === 0 ? 'none' : String(n))];
    return { brief: () => (maybe ? 'That may be chance.' : 'That was chance.'), full: `Eight other nights that begin like it have ${some(a)} on average with your changes, and ${some(b)} without${maybe ? ', and they do not agree' : ''}.` };
  }
  const so = 'So it is on other nights that begin like it.';
  if (!harm) return { brief: () => 'So it is on most nights.', full: '' };
  if (!harm.by) return { brief: () => `That comes of ${all === 2 ? 'both' : `all ${all}`} together.`, full: `To take back any one of ${all > CHANGES ? `the ${CHANGES} that were tried` : 'them'} makes no clear difference. ${so}` };
  const [what, than] = MOSTLY[harm.how!];
  return { brief: (name) => `${what(name)} did ${all === 1 ? 'that' : 'most towards that'}.`, full: `${harm.without === 0 ? 'None' : Math.abs(harm.without)} last night ${than}, and not ${has}. ${so}`, by: harm.by.h! };
}

const often = (n: number): string => (n === 0 ? 'none of it' : times(n));
/** What it is held against, for each thing that can be done to a habit in an evening. */
const DONE: Record<How, (name: string, n: string) => string> = {
  new: (x, n) => `${x} is new, and did that: ${n} without it`, rewritten: (x, n) => `${x} does that since you rewrote it: ${n} as you had it`, instead: (x, n) => `${x} does that in the place of the old one: ${n} with that`,
  rest: (x, n) => `It comes of laying ${x} to rest: ${n} with it`, woken: (x, n) => `It comes of waking ${x}: ${n} without it`, forgotten: (x, n) => `It comes of forgetting ${x}: ${n} with it`, moved: (x, n) => `It comes of the other turn that ${x} has: ${n} as it was`,
};
/** What was lent for a night and what was left out for it, as something that things can come of: by its name where that was one habit. */
export function sayLoan(game: Game, left: Life): string {
  const loan = loanOf(left);
  if (!loan) return '';
  const { drafts, struck } = loan;
  const [it] = drafts.length + struck.length === 1 ? left.habits.filter((x) => wasLent(left, x.id) || struck.includes(x.id)) : [];
  return it ? (struck.length > 0 ? `leaving out “${nameIn(game, left, it)}” for the night that was asked for` : `“${nameIn(game, left, it)}”, lent for the night that was asked for`)
    : `what was ${struck.length === 0 ? 'lent' : drafts.length === 0 ? 'left out' : 'lent and left out'} for the night that was asked for`;
}
/** `name` is the one that is behind it, or the habit that was there last: “the wheelbarrow over your table”. What it goes by stands before a name that is not to blame, or nobody would come to read it. */
export function sayProven(name: string, { by, how, all, was, without, once, lent }: Proof): string {
  if (lent) return `That comes of ${name}: ${often(without)} without that, and not ${was}.`;
  if (all) return `That comes of ${all === 2 ? 'both things' : `all ${all} things`} that you changed last evening, together: ${often(without)} without that, and not ${was}.`;
  if (by && how) return `${DONE[how](name, often(without))}, and not ${was}.`;
  if (by) return `${by.c ? `That comes of ${name}` : `${name} did that`}: ${often(without)} without it, and not ${was}.`;
  if (once) return `That night there would have been ${without === 0 ? 'none' : without}, and not ${was}, without ${name}. On other nights that is not so.`;
  return without > was && isDoing(without, was) ? `That night it would have been ${times(without)}, and not ${was}, without ${name}.` : `Much the same without ${name}.`;
}
/** Of one night, for whoever has read in the morning what a habit did in it, and goes from there to what most nights say of the same: how much there was with it and without it, and whether that was only that night. Nothing of one that has been written anew since. */
export function sayThatNight(game: Pick<Game, 'pastimes'>, session: Asked, proofs: Book['proofs'], { id, made }: Pick<Habit, 'id' | 'made'>): string {
  const night = session.night();
  if (!night || made >= night.to) return '';
  for (const [key, { by, how, once, was, without }] of proofs ?? []) {
    const [p, [kind = ''], ids] = JSON.parse(key) as [string, string[], number[]];
    const many = game.pastimes.get(p)?.tales[kind.slice(p.length + 1)]?.many;
    if (!many || (how && how !== 'new' && how !== 'rewritten') || (once ? ids[0] : by?.h?.id) !== id) continue;
    return `Last night, ${many}: ${was}, and ${without === 0 ? 'none' : without} ${how === 'rewritten' ? 'as you had it' : 'without it'}. ${once ? 'On other nights that is not so.' : 'So it is on other nights that begin as that one did.'}`;
  }
  return '';
}
