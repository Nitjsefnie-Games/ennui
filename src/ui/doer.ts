import type { Game } from '../core/game.ts';
import { OTHERS, type Brief } from '../core/odds.ts';
import type { Habit } from '../core/types.ts';
import { wasLent } from '../twists/tasks.ts';
import type { Outcome } from './foremost.ts';
import { harmsIn } from './harm.ts';
import type { Hand } from './many.ts';
import { liveOthers, nightAhead, nightsSoFar, tonight, type Eve } from './odds.ts';
import type { Session } from './session.ts';
import { capital } from './words.ts';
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

/** One that had a hand in it, as it was written that night, and what it did there. */
export type Had = Required<Pick<Hand, 'x' | 'did'>>;
/** What is known of whose doing it was. */
export interface Doer {
  /** All that had a hand in it that night, whoever had it in there oftenest first. */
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
export const isDoing = (now: number, without: number): boolean => now - without >= Math.max(1, now * WORTH);
/** Whether somebody has written a habit anew since that night, or laid it to rest, or forgotten it. */
export const isSeenTo = ({ life }: Pick<Session, 'life'>, { to }: { to: number }, { id }: Pick<Habit, 'id'>): boolean => { const x = life.habits.find((y) => y.id === id); return !x?.on || x.made >= to; };
/** Of these the one without which there is least of what is counted on nights like the one to come, and on none of them more: how often it is so with that one, and without. `isTheirs` says of the nights with one and without whether it can be called its doing at all. */
export function* mostTowards(game: Game, session: Session, asked: readonly Habit[], count: (night: Brief) => number, isTheirs: (nights: readonly [Brief, Brief][]) => boolean = () => true): Generator<void, Pick<Doer, 'h' | 'now' | 'without'>> {
  const [eve, seconds, { habits }] = [tonight(game, session), nightAhead(session), session.life];
  const now: Eve = { life: eve, habits };
  let most: Pick<Doer, 'h' | 'now' | 'without'> = { now: 0, without: 0 };
  for (const x of asked) {
    const without: Eve = { life: eve, habits: habits.filter((y) => y !== x) };
    const times = (n: number) => nightsSoFar(seconds, now, without, n).map((pair) => pair.map(count) as [number, number]);
    let n = 0;
    // One night may come to the same, and none to more.
    const may = () => { const all = times(n); return all.every(([a, b]) => b <= a) && all.filter(([a, b]) => a === b).length <= 1; };
    while (n < OTHERS && may()) yield* liveOthers(game, seconds, [now, without], ++n);
    if (!may() || !isTheirs(nightsSoFar(seconds, now, without))) continue;
    const [a, b] = [0, 1].map((k) => Math.round(times(OTHERS).reduce((sum, pair) => sum + pair[k]!, 0) / OTHERS)) as [number, number];
    if (isDoing(a, b) && (!most.h || b < most.without)) most = { h: x, now: a, without: b };
  }
  return most;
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
  const hands = [...(book.why.did(m.p, what) ?? [])].flatMap(([id, did]): Had[] => { const x = left.habits.find((y) => y.id === id); return x && !wasLent(left, id) ? [{ x, did }] : []; }).sort((a, b) => b.did!.n - a.did!.n);
  if (hands.length === 0) return undefined;
  const missed = harmsIn(game, life, m.p).filter((x) => x.what === what).flatMap(({ all }) => all.map((x) => x.h.id)).slice(0, MISSED);
  const asked = [...new Set([...missed, ...hands.map(({ x }) => x.id)])].slice(0, ASKED).flatMap((id) => life.habits.find((x) => x.id === id && !x.nature && !isSeenTo(session, night, x)) ?? []);
  const most = yield* mostTowards(game, session, asked, ({ counts }) => m.kinds.reduce((sum, kind) => sum + (counts[kind] ?? 0), 0));
  return (book.doer = { hands, ...most });
}
/** In a line, by its `name`. Where nobody alone has made it that is said of the one that the place has named. */
export const sayDoerOf = (name: string, { h, hands }: Pick<Doer, 'h' | 'hands'>): string =>
  `${name} ${h ? 'did most towards that' : `had a hand in that${hands.length > 1 ? `, and ${hands.length - 1} more` : ''}`}.`;
/** What that goes by. Two numbers say what they are of: what a lot of it is called (`many`), or how often it is told. */
export const sayProof = ({ h, hands, now, without }: Doer, many?: string): string => (h ? many ? `${capital(many)} on nights like this one: ${now} a night, and ${without === 0 ? 'none' : without} without that one.` : `On nights like this one that is told ${times(now)}, and ${without === 0 ? 'never' : times(without)} without that one.`
  : hands.length > ASKED ? `Without any one of the ${ASKED} that were at it most it is much the same.` : `Without ${hands.length > 1 ? 'any one of them' : 'it'} it is much the same.`);
/** Whoever was behind it by what was told of it, the one that was so oftenest first. */
export function behindIt({ was }: Pick<Book, 'was'>, kinds: readonly string[], habits: readonly Habit[]): Habit[] {
  const often = new Map<number, number>();
  for (const { p, kind, h } of was!.wrongs) if (kinds.includes(`${p}.${kind}`)) often.set(h, (often.get(h) ?? 0) + 1);
  return [...often].sort((a, b) => b[1] - a[1]).flatMap(([id]) => habits.find((x) => x.id === id) ?? []);
}
