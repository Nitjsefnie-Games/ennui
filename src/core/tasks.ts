import { passes } from './habits.ts';
import type { Ctx, IfCard, Life, Need, Pastime, Story, Tick } from './types.ts';

/** What is counted of a night while it goes on. What was told in it stands in its story. */
export interface Tally {
  /** When the story began that it is of. */
  from: Tick;
  looks: number;
  /** For each need: how often habits have done it, at how many looks it was so, or 1 where it is so. */
  n: number[];
  /** The habits that have done something in the places that it is about, by their numbers. */
  hands: number[];
}
export const newTally = (from: Tick, needs: readonly Need[]): Tally => ({ from, looks: 0, n: needs.map(() => 0), hands: [] });
/** The places that a need is about. */
export const placesOf = (need: Need): string[] => ('name' in need ? [need.name.slice(0, need.name.indexOf('.'))] : need.of === 'time' ? need.so.map((c) => c.p) : [need.so.p]);
export const placesIn = (needs: readonly Need[]): string[] => [...new Set(needs.flatMap(placesOf))];

/** So many times, for whoever tells of a night. */
export const often = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/** How many nights that somebody asked for have been had by now, all of them together: there is something of another kind only for whoever has had some. */
export const nightsHad = (ctx: Pick<Ctx, 'world'>): number => Object.values(ctx.world<Readonly<Record<string, number>>>('had', {})).reduce((n, x) => n + x, 0);

type Look = (p: string) => Ctx;
/** What a card asks, of a place that is open. */
function isSo(card: IfCard, life: Pick<Life, 'pastimes'>, pastimes: ReadonlyMap<string, Pastime>, look: Look): boolean {
  const [place, sense] = [life.pastimes[card.p], pastimes.get(card.p)?.senses[card.key]];
  return !!place && !!sense && passes(card, sense.read(place.s, look(card.p)));
}
/** Whether what a need asks of how things stand is so at this moment. */
export const soThat = (need: Extract<Need, { so: unknown }>, life: Pick<Life, 'pastimes'>, pastimes: ReadonlyMap<string, Pastime>, look: Look): boolean =>
  (need.of === 'time' ? need.so : [need.so]).every((c) => isSo(c, life, pastimes, look));
/** One look at how things stand. */
export function lookAt(tally: Tally, needs: readonly Need[], life: Pick<Life, 'pastimes'>, pastimes: ReadonlyMap<string, Pastime>, look: Look): void {
  needs.forEach((need, i) => {
    if (need.of === 'time') tally.n[i]! += soThat(need, life, pastimes, look) ? 1 : 0;
    else if (need.of === 'morning' || (need.of === 'evening' && tally.looks === 0)) tally.n[i] = soThat(need, life, pastimes, look) ? 1 : 0;
  });
  tally.looks += 1;
}
/** A habit has done something. */
export function countDeed(tally: Tally, needs: readonly Need[], name: string, by: number): void {
  if (!tally.hands.includes(by) && needs.some((need) => placesOf(need).some((p) => name.startsWith(`${p}.`)))) tally.hands.push(by);
  needs.forEach((need, i) => { if (need.of === 'deed' && need.name === name) tally.n[i]! += 1; });
}

/** What one need came to: a number of times, so many of a thousand, or 1 for yes. */
export interface Came {
  n: number;
  ok: boolean;
}
/** Whether it was what somebody had asked for. */
export const isMet = (came: readonly Came[]): boolean => came.length > 0 && came.every((x) => x.ok);
export function judgeNight(needs: readonly Need[], { counts }: Pick<Story, 'counts'>, tally: Tally): Came[] {
  return needs.map((need, i): Came => {
    const n = tally.n[i]!;
    switch (need.of) {
      case 'evening': case 'morning': return { n, ok: n === 1 };
      case 'time': {
        const share = Math.floor((n * 1000) / Math.max(1, tally.looks));
        return { n: share, ok: share >= need.least };
      }
      default: {
        const times = need.of === 'tale' ? counts[need.name] ?? 0 : n;
        return { n: times, ok: times >= (need.least ?? 0) && times <= (need.most ?? Infinity) };
      }
    }
  });
}
/** How far a night was from what had been asked for: 0 where it was that, 1 and more where it was not, and less than 2 however bad it was. */
export function howFar(needs: readonly Need[], came: readonly Came[]): number {
  if (isMet(came)) return 0;
  const short = needs.reduce((sum, need, i) => {
    const x = came[i];
    if (x?.ok) return sum;
    if (!x || !('least' in need || 'most' in need)) return sum + 1;
    const { least = 0, most = Infinity } = need as { least?: number; most?: number };
    const by = x.n < least ? (least - x.n) / least : (x.n - most) / Math.max(1, most);
    return sum + by / (1 + by);
  }, 0);
  return 1 + short / (needs.length + 1);
}
