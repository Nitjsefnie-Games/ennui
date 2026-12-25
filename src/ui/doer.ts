import { changed, type How } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { OTHERS, plainness, SURE, type Brief } from '../core/odds.ts';
import type { Habit } from '../core/types.ts';
import { wasLent } from '../twists/tasks.ts';
import type { Outcome } from './foremost.ts';
import { harmsIn } from './harm.ts';
import { liveOthers, nightAhead, nightsSoFar, tonight, type Eve } from './odds.ts';
import type { Session } from './session.ts';
import type { Did } from './why.ts';
import { capital, sayTime } from './words.ts';
import { times, type Book } from './worth.ts';

/** Whose doing something was that no single deed has brought about: a barn is empty for all that took from it, and for all that wore out its field. */

/** Whether it is something wrong that can be helped at a place on its page which can lack what is behind it: then no one deed is to blame. Known at once. */
export const isShared = ({ pastimes }: Pick<Game, 'pastimes'>, { p, vain, kinds }: Pick<Outcome, 'p' | 'vain' | 'kinds'>): boolean =>
  vain === undefined && !!pastimes.get(p)?.fares?.lacks && kinds.some((kind) => { const { bad, help } = pastimes.get(p)!.tales[kind.slice(p.length + 1)] ?? {}; return !!bad && !!help; });

/** What the place lacked when it was told, by its name on the page: of several whatever it lacked then and seldom else. Nothing where it mostly lacked nothing. */
export function lackedAt({ was, lacked }: Pick<Book, 'was' | 'lacked'>, { p, kinds }: Pick<Outcome, 'p' | 'kinds'>): string | undefined {
  const told = was!.wrongs.filter((t) => kinds.includes(`${t.p}.${t.kind}`)).map((t) => lacked.find((x) => x.at >= t.at)?.all[p] ?? []);
  const often = (what: string) => told.filter((all) => all.includes(what)).length / told.length;
  const ever = (what: string) => lacked.filter((x) => x.all[p]?.includes(what)).length / lacked.length;
  return [...new Set(told.flat())].filter((x) => often(x) >= 0.5).sort((a, b) => often(b) - ever(b) - (often(a) - ever(a)))[0];
}

/** One that had a hand in it, as it was written that night, and what it took there. */
export interface Had {
  x: Habit;
  did: Did;
  /** What had been done to it in the evening before that night. */
  how?: How;
  /** What it took is what the place says that habits take from there. */
  moves?: true;
}
/** What is known of whose doing it was. */
export interface Doer {
  /** All that took anything there that night: first what had been changed in the evening, unless it hardly did, and then whoever did so oftenest. None where all that were there only brought something. */
  hands: readonly Had[];
  /** The one without which there is least of it on nights to come, and how often it is told in a night with that one and without. */
  h?: Habit;
  now: number;
  without: number;
}
/** So many of them are asked about, and so many of those first of whom the page says that they took what is missing at this moment. */
const [ASKED, MISSED] = [6, 3];
/** So large a part of it has to be missing without a habit for that one to be named: 14 a night against 13 is nobody's doing. */
const WORTH = 0.2;
export const isDoing = (now: number, without: number, least = 1): boolean => now - without >= Math.max(least, Math.abs(now) * WORTH, Math.abs(without) * WORTH);
/** So often in a night, on average, it has to be missing, and by so many times what chance makes of it. */
const [HALF, CLEAR] = [0.5, 2.5];
const mean = (all: readonly number[]): number => all.reduce((sum, n) => sum + n, 0) / Math.max(1, all.length);
/** Whether nights that have been lived with something and without it can still come to say that it is behind what is counted: one of eight may say the opposite. */
export const mayBeDoing = (times: readonly (readonly [now: number, without: number])[]): boolean => times.filter(([a, b]) => b > a).length <= 1;
/**
 * Whether they do. A village is never twice the same: of 273 things that a habit was blamed for, since three nights after the one had had no more of them without it, half were none of its doing on 27 others. By this it is one of eleven, and of ten that were its doing it finds nearly nine.
 * What there never is without it is so where half of the nights have it.
 */
export function isTheirDoing(times: readonly (readonly [now: number, without: number])[]): boolean {
  const [a, b] = [0, 1].map((k) => mean(times.map((x) => x[k]!))) as [number, number];
  if (!mayBeDoing(times) || !isDoing(a, b, HALF)) return false;
  return b === 0 ? times.filter(([x]) => x > 0).length * 2 >= times.length : plainness(times.map(([x, y]) => x - y)) >= CLEAR;
}
/** Whether somebody has written a habit anew since that night, or laid it to rest, or forgotten it. */
export const isSeenTo = ({ life }: Pick<Session, 'life'>, { to }: { to: number }, { id }: Pick<Habit, 'id'>): boolean => { const x = life.habits.find((y) => y.id === id); return !x?.on || x.made >= to; };
/** Of these the one without which there is least of what is counted on nights like the one to come, where that is its doing: how often it is so with that one, and without. `isTheirs` says of the nights with one and without whether it can be called its doing at all. */
export function* mostTowards(game: Game, session: Session, asked: readonly Habit[], count: (night: Brief) => number, isTheirs: (nights: readonly [Brief, Brief][]) => boolean = () => true): Generator<void, Pick<Doer, 'h' | 'now' | 'without'>> {
  const [eve, seconds, { habits }] = [tonight(game, session), nightAhead(session), session.life];
  const now: Eve = { life: eve, habits };
  const found: { h: Habit; without: Eve; now: number; n: number }[] = [];
  const timesOf = (without: Eve, n: number) => nightsSoFar(seconds, now, without, n).map((pair) => pair.map(count) as [number, number]);
  for (const x of asked) {
    const without: Eve = { life: eve, habits: habits.filter((y) => y !== x) };
    const times = (n: number) => timesOf(without, n);
    let n = 0;
    // One night may come to the same, and none to more.
    const may = () => { const all = times(n); return all.every(([a, b]) => b <= a) && all.filter(([a, b]) => a === b).length <= 1; };
    while (n < OTHERS && may()) yield* liveOthers(game, seconds, [now, without], ++n);
    if (!may() || !isTheirs(nightsSoFar(seconds, now, without))) continue;
    const [a, b] = [0, 1].map((k) => Math.round(times(OTHERS).reduce((sum, pair) => sum + pair[k]!, 0) / OTHERS)) as [number, number];
    if (isDoing(a, b)) found.push({ h: x, without, now: a, n: b });
  }
  // The most of several is the luckiest as well, so it is asked of more nights, and the next one after it.
  for (const { h, without, now: a, n } of found.sort((x, y) => x.n - y.n)) {
    for (let i = OTHERS + 1; i <= SURE && mayBeDoing(timesOf(without, i - 1)); i++) yield* liveOthers(game, seconds, [now, without], i);
    const all = timesOf(without, SURE);
    if (all.length === SURE && isTheirDoing(all)) return { h, now: a, without: n };
  }
  return { now: 0, without: 0 };
}
/**
 * Finds whoever did most towards it, on the nights by which every habit is judged: the one without which there is least of it, and on none of them more. One that makes next to no difference has only been there. It is found once for a night, and stays
 * found whatever is done about it. What has been changed before anybody asked cannot be asked about any more.
 */
export function* doerOf(game: Game, session: Session, book: Book, m: Pick<Outcome, 'p' | 'kinds'>): Generator<void, Doer | undefined> {
  if (book.doer) return book.doer;
  const what = lackedAt(book, m);
  if (what === undefined) return undefined;
  const [{ life }, left, night] = [session, session.left!, book.was!];
  const did = [...(book.why.did(m.p, what) ?? [])];
  if (did.length === 0) return undefined;
  const evening = new Map(changed(left.habits, session.tried ?? {}).map(({ id, how }) => [id, how]));
  const moves = game.pastimes.get(m.p)!.fares!.moves?.[what];
  const all = did.flatMap(([id, { took, ...did }]): Had[] => {
    const [x, how] = [left.habits.find((y) => y.id === id), evening.get(id)];
    return x && took && !wasLent(left, id) ? [{ x, did: { ...did, n: took.n, say: took.say }, ...(how && { how }), ...(moves?.is(took.less) && { moves: true as const }) }] : [];
  });
  const most = Math.max(...all.map((x) => x.did.n));
  const isFirst = (x: Had) => Number(!!x.how && x.did.n >= most * WORTH);
  const hands = all.sort((a, b) => isFirst(b) - isFirst(a) || b.did.n - a.did.n);
  const missed = harmsIn(game, life, m.p).filter((x) => x.what === what).flatMap(({ all }) => all.map((x) => x.h.id)).slice(0, MISSED);
  const asked = [...new Set([...hands.filter(isFirst).map(({ x }) => x.id), ...missed, ...hands.map(({ x }) => x.id)])].slice(0, ASKED).flatMap((id) => life.habits.find((x) => x.id === id && !x.nature && !isSeenTo(session, night, x)) ?? []);
  const found = yield* mostTowards(game, session, asked, ({ counts }) => m.kinds.reduce((sum, kind) => sum + (counts[kind] ?? 0), 0));
  return (book.doer = { hands, ...found });
}
/** Since when it is as it was that night, for a sentence that goes on after its name. */
const SINCE: Partial<Record<How, string>> = { new: 'new since last evening', instead: 'new since last evening', rewritten: 'rewritten last evening', woken: 'awake since last evening', moved: 'with another turn since last evening' };
/** The `name` of a habit with that after it. */
export const sinceWhen = (name: string, { made }: Pick<Habit, 'made'>, how: How | undefined, now: number): string => `${name}, ${(how && SINCE[how]) ?? `written ${sayTime(now - made)} ago`},`;
const sayTook = ({ did: { n, say }, moves }: Had, take: string | undefined): string => `${moves && take ? `took ${take}` : say}${n > 1 ? `${moves && take ? '' : ', the last of'} ${times(n)}` : ''}`;
/**
 * In a line, by the `names` of habits: the first of them with what it took, how often, and since when it is there, and beside it the one that did most towards that, or that was at it oftenest, where that is another one. `take` is what the
 * place says that habits take from there, and `now` when somebody was back.
 */
export function sayDoerOf(names: (x: Habit) => string, { h, hands }: Pick<Doer, 'h' | 'hands'>, now: number, take?: string): string {
  const [first, ...others] = hands;
  if (!first) return `None of your habits took ${take ?? 'anything from there'}.`;
  const nameOf = ({ x, how }: Had) => sinceWhen(names(x), x, how, now);
  const oftenest = others.reduce<Had>((a, b) => (b.did.n > a.did.n ? b : a), first);
  const [lead, most] = [nameOf(first), h && others.find((x) => x.x.id === h.id)];
  if (h?.id === first.x.id) return `${lead} did most towards that: it ${sayTook(first, take)}.`;
  return `${lead} ${sayTook(first, take)}${h ? `. ${most ? `${nameOf(most)} did most towards that, ${times(most.did.n)}.` : `${names(h)} did most towards that.`}` : oftenest !== first ? `, and ${names(oftenest.x)} ${times(oftenest.did.n)}.` : others.some((x) => x.did.n < first.did.n) ? ', more often than any other.' : '.'}`;
}
/** What that goes by. Two numbers say what they are of: what a lot of it is called (`many`), or how often it is told. */
export const sayProof = ({ h, hands, now, without }: Doer, many?: string): string => (hands.length === 0 ? '' : h ? many ? `${capital(many)} on nights like this one: ${now} a night, and ${without === 0 ? 'none' : without} without that one.` : `On nights like this one that is told ${times(now)}, and ${without === 0 ? 'never' : times(without)} without that one.`
  : hands.length > ASKED ? `Without any one of the ${ASKED} that were at it most it is much the same.` : `Without ${hands.length > 1 ? 'any one of them' : 'it'} it is much the same.`);
/** Whoever was behind it by what was told of it, the one that was so oftenest first. */
export function behindIt({ was }: Pick<Book, 'was'>, kinds: readonly string[], habits: readonly Habit[]): Habit[] {
  const often = new Map<number, number>();
  for (const { p, kind, h } of was!.wrongs) if (kinds.includes(`${p}.${kind}`)) often.set(h, (often.get(h) ?? 0) + 1);
  return [...often].sort((a, b) => b[1] - a[1]).flatMap(([id]) => habits.find((x) => x.id === id) ?? []);
}
