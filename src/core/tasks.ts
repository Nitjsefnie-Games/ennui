import { passes } from './habits.ts';
import type { Ctx, IfCard, Life, Need, Pastime, Story, TaleData, Tick, Told } from './types.ts';

/** What is counted of a night while it goes on. What was told in it stands in its story. */
export interface Tally {
  /** When the story began that it is of. */
  from: Tick;
  looks: number;
  /** For each need: how often habits have done it, at how many looks it was so, or 1 where it is so. */
  n: number[];
  /** The habits that have done something in the places that it is about, by their numbers. */
  hands: number[];
  /** For each need of every so many-th time: how often the first thing that it asks has come to be so, whether it was so at the last look, and what it comes to for each of the ways to count. */
  turns?: Record<number, { times: number; so: boolean; n: number[] }>;
  /** For each need that goes by what is so after some time: at how many looks it was too early. */
  early?: Record<number, number>;
  /** For each need that counts habits: which of them have done something in its place, by their numbers. */
  who?: Record<number, number[]>;
}
export const newTally = (from: Tick, needs: readonly Need[]): Tally => ({ from, looks: 0, n: needs.map(() => 0), hands: [] });
/** The places that a need is about. */
export const placesOf = (need: Need): string[] => ('name' in need ? [need.name.slice(0, need.name.indexOf('.'))] : need.of === 'time' ? need.so.map((c) => c.p) : [need.of === 'hands' ? need.p : need.so.p]);
export const placesIn = (needs: readonly Need[]): string[] => [...new Set(needs.flatMap(placesOf))];

/** What a night has with it since its limits were found on evenings a minute after one another, as the page begins those that it tries. One that somebody had asked for before that has none, and keeps the limit that it was asked for with. */
export const MEASURED = { eve: 1 } as const;
/** What a limit is for a night, by what it is `now` and what it was `before` that. */
export const limit = (d: TaleData, [now, before]: readonly [now: number, before: number]): number => (d.eve === MEASURED.eve ? now : before);
/** So many times, for whoever tells of a night. */
export const often = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/** How long something is to be so, of as many hours in a hundred as there can be of it: “18 hours at least of 25”. */
export const hours = (least: number, all = 100): string => `${Math.floor(least / 10)} hours at least of ${all}`;
/** So many of a hundred hours, for whoever tells of a night, by how many of a thousand it was. */
export const share = (n: number): string => (n < 10 ? 'none' : String(Math.floor(n / 10)));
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
/** What it comes to with this look of a need of every so many-th time. */
function byTurns(tally: Tally, i: number, every: number, first: boolean, all: boolean): number {
  const x = ((tally.turns ??= {})[i] ??= { times: 0, so: false, n: Array.from({ length: every }, () => 0) });
  if (first && !x.so) x.times += 1;
  x.so = first;
  if (all) x.n[x.times % every]! += 1;
  return Math.max(...x.n);
}
/** Whether the time that it is just now is one of those that count, by what has been counted so far. */
export function isTurn(need: Need, tally: Tally | null | undefined, i: number): boolean {
  const x = tally?.turns?.[i];
  return need.of !== 'time' || !need.every || !x || x.n[x.times % need.every]! === Math.max(...x.n);
}
/** One look at how things stand. */
export function lookAt(tally: Tally, needs: readonly Need[], life: Pick<Life, 'pastimes'> & Partial<Pick<Life, 'now'>>, pastimes: ReadonlyMap<string, Pastime>, look: Look): void {
  needs.forEach((need, i) => {
    if (need.of === 'time' && need.after && (life.now ?? 0) - tally.from <= need.after) (tally.early ??= {})[i] = tally.looks + 1;
    else if (need.of === 'time' && need.every) tally.n[i] = byTurns(tally, i, need.every, isSo(need.so[0]!, life, pastimes, look), soThat(need, life, pastimes, look));
    else if (need.of === 'time') tally.n[i]! += soThat(need, life, pastimes, look) ? 1 : 0;
    else if (need.of === 'morning' || (need.of === 'evening' && tally.looks === 0)) tally.n[i] = soThat(need, life, pastimes, look) ? 1 : 0;
  });
  tally.looks += 1;
}
/** A habit has done something. */
export function countDeed(tally: Tally, needs: readonly Need[], name: string, by: number): void {
  if (!tally.hands.includes(by) && needs.some((need) => placesOf(need).some((p) => name.startsWith(`${p}.`)))) tally.hands.push(by);
  needs.forEach((need, i) => {
    if (need.of === 'deed' && need.name === name) tally.n[i]! += 1;
    if (need.of !== 'hands' || !name.startsWith(`${need.p}.`)) return;
    const who = ((tally.who ??= {})[i] ??= []);
    if (!who.includes(by)) tally.n[i] = who.push(by);
  });
}

/** How often each thing was told in this night. */
export const toldIn = (story: Pick<Story, 'counts'> | undefined): Told => (tale) => story?.counts[tale] ?? 0;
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
        const share = Math.floor((n * 1000) / Math.max(1, tally.looks - (tally.early?.[i] ?? 0)));
        return { n: share, ok: share >= need.least };
      }
      default: {
        const times = need.of === 'tale' ? counts[need.name] ?? 0 : n;
        return { n: times, ok: times >= (('least' in need && need.least) || 0) && times <= (need.most ?? Infinity) };
      }
    }
  });
}
/** By how much all of the needs together were missed on a night, each as a share of what was asked for: 1 is as far again as the limit itself, or a plain no. */
export const shortBy = (needs: readonly Need[], came: readonly Came[]): number => needs.reduce((sum, need, i) => sum + missedBy(need, came[i]), 0);
function missedBy(need: Need, x: Came | undefined): number {
  if (x?.ok) return 0;
  if (!x || !('least' in need || 'most' in need)) return 1;
  const { least = 0, most = Infinity } = need as { least?: number; most?: number };
  return x.n < least ? (least - x.n) / least : (x.n - most) / Math.max(1, most);
}
/** How far a night was from what had been asked for: 0 where it was that, 1 and more where it was not, and less than 2 however bad it was. */
export function howFar(needs: readonly Need[], came: readonly Came[]): number {
  if (isMet(came)) return 0;
  const short = needs.reduce((sum, need, i) => {
    const by = missedBy(need, came[i]);
    // A plain no is worse than any number.
    return sum + (came[i] && ('least' in need || 'most' in need) ? by / (1 + by) : by);
  }, 0);
  return 1 + short / (needs.length + 1);
}
