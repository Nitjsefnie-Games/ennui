import type { Game } from '../core/game.ts';
import { OTHERS } from '../core/odds.ts';
import type { Habit } from '../core/types.ts';
import type { Outcome } from './foremost.ts';
import { handsIn, type Hand } from './many.ts';
import { liveOthers, nightAhead, nightsSoFar, tonight, type Eve } from './odds.ts';
import type { Session } from './session.ts';
import type { Book } from './worth.ts';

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

/** What is known of whose doing it was. */
export interface Doer {
  /** All that had a hand in it that night, whoever had it in there oftenest first. */
  hands: readonly Hand[];
  /** The first of them without which there is less of it on nights to come, and how often it is told in a night with that one and without. */
  h?: Habit;
  now: number;
  without: number;
}
/** So many of them are asked about. */
const ASKED = 8;
/** Finds whoever did most towards it: those who had a hand in it oftenest are asked first, on the nights by which every habit is judged, and one that makes no difference has only been there. */
export function* doerOf(game: Game, session: Session, book: Book, m: Pick<Outcome, 'p' | 'kinds'>): Generator<void, Doer | undefined> {
  const what = lackedAt(book, m);
  if (what === undefined) return undefined;
  const hands = handsIn(game, session, { p: m.p, what }).filter(({ x, did }) => did && x.on && !x.nature && x.made < book.was!.to && session.left!.habits.some((y) => y.id === x.id)).sort((a, b) => b.did!.n - a.did!.n);
  const [life, seconds, { habits }] = [tonight(game, session), nightAhead(session), session.life];
  for (const { x } of hands.slice(0, ASKED)) {
    const [now, without]: [Eve, Eve] = [{ life, habits }, { life, habits: habits.filter((y) => y !== x) }];
    const times = (n: number) => nightsSoFar(seconds, now, without, n).map((pair) => pair.map(({ counts }) => m.kinds.reduce((sum, kind) => sum + (counts[kind] ?? 0), 0)) as [number, number]);
    let n = 0;
    // One night may come to the same, and none to more.
    const may = () => { const all = times(n); return all.every(([a, b]) => b <= a) && all.filter(([a, b]) => a === b).length <= 1; };
    while (n < OTHERS && may()) yield* liveOthers(game, seconds, [now, without], ++n);
    if (!may()) continue;
    const [a, b] = [0, 1].map((k) => Math.round(times(OTHERS).reduce((sum, pair) => sum + pair[k]!, 0) / OTHERS)) as [number, number];
    if (b < a) return { hands, h: x, now: a, without: b };
  }
  return { hands, now: 0, without: 0 };
}
/** In a line, by its `name`. Where nobody alone has made it that is said of the one that the place has named. */
export const sayDoerOf = (name: string, { h, hands }: Pick<Doer, 'h' | 'hands'>): string =>
  `${name} ${h ? 'did most towards that' : `had a hand in that${hands.length > 1 ? `, and ${hands.length - 1} more` : ''}`}.`;
/** What that goes by. */
export const sayProof = ({ h, hands, now, without }: Doer): string => (h ? `On nights like this one it is ${now} a night, and ${without === 0 ? 'none' : without} without that one.`
  : hands.length > ASKED ? `Without any one of the ${ASKED} that were at it most it is much the same.` : `Without ${hands.length > 1 ? 'any one of them' : 'it'} it is much the same.`);
/** Whoever was behind it by what was told of it, the one that was so oftenest first. */
export function behindIt({ was }: Pick<Book, 'was'>, kinds: readonly string[], habits: readonly Habit[]): Habit[] {
  const often = new Map<number, number>();
  for (const { p, kind, h } of was!.wrongs) if (kinds.includes(`${p}.${kind}`)) often.set(h, (often.get(h) ?? 0) + 1);
  return [...often].sort((a, b) => b[1] - a[1]).flatMap(([id]) => habits.find((x) => x.id === id) ?? []);
}
