import type { Game } from '../core/game.ts';
import { standsOut, type Asks, type Brief } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { wayOf } from './purpose.ts';
import { plainness } from './wish.ts';
import { capital, nameIn } from './words.ts';

/**
 * What is otherwise because of a habit, for whoever wrote it for a reason of their own: nights with it and without it have been lived anyway, and a number is the least of what sets them apart. Of all that places tell, and of all that the other
 * habits do, only what is plainly more on each of these nights is told, or plainly less, and of that no more than somebody would say of it: the thing that matters most, and one that goes the other way.
 */

/** Something that is told more often for a habit, or less often, or another habit that has more to do for it, or less: how often on average without it, and with it. */
export interface Tell {
  /** What is told, as `pastime.kind`, or the number of the other habit. */
  of?: string;
  h?: number;
  was: number;
  now: number;
  /** Whether that is for the better (1) or for the worse (-1), or nobody has said. */
  way: -1 | 0 | 1;
}
/**
 * So many times more than what chance makes of nights that are as far apart as these. Of 79 things that a habit did by this on four nights, in three saves, 78 went the same way on eight others and 58 by at least half as much. Without it six of 100 went the other way.
 */
const PLAIN = 3;
/** Of what nobody can say whether more of it is better, only what there is so many times more of, or less, is worth a word. */
const TIMES = 2;

type Pairs = readonly (readonly [was: Pick<Brief, 'counts' | 'calls'>, now: Pick<Brief, 'counts' | 'calls'>])[];
/** How often on average, and how much that stands out, 0 where it does not. What there never is without it stands out by itself. */
function apart(times: readonly (readonly [number, number])[]): { was: number; now: number; much: number } {
  const x = standsOut(times);
  const never = [0, 1].some((k) => times.every((y) => y[k] === 0 && y[1 - k]! > 0));
  if (!never) return { ...x, much: x.much > 0 && plainness(times.map(([a, b]) => b - a)) >= PLAIN ? x.much : 0 };
  return { ...x, much: Math.sqrt(times.reduce((n, [a, b]) => n + a + b, 0)) };
}
const didOf = (calls: Asks, h: number): number => calls[h]?.did ?? 0;
/**
 * What these nights are apart by, what matters most first: what somebody can say is better or worse, then what there is only with it, and then whatever stands out the most. `but` has been said already, or asked on more nights, by its names in `Tell.of`, and the habit itself is `id`.
 * Only what this player has met is told: of anything bad that they have not, `unmet` says that there is some. What it does (`acts`) stands on its cards, and is told where nothing comes of it.
 */
export function tellsOf(game: Pick<Game, 'pastimes'>, life: Life, nights: Pairs, id: number, but: readonly string[] = [], acts: ReadonlySet<string> = new Set()): { tells: Tell[]; unmet?: true } {
  if (nights.length === 0) return { tells: [] };
  const kinds = [...new Set(nights.flatMap((x) => x.flatMap(({ counts }) => Object.keys(counts))))].filter((key) => !but.includes(key));
  const [met, others]: [(Tell & { much: number })[], (Tell & { much: number })[]] = [[], []];
  let unmet = false;
  for (const of of kinds) {
    const [p, kind] = [of.slice(0, of.indexOf('.')), of.slice(of.indexOf('.') + 1)];
    const spec = game.pastimes.get(p)?.tales[kind];
    if (!spec || !life.deal.includes(p)) continue;
    const { was, now, much } = apart(nights.map(([a, b]) => [a.counts[of] ?? 0, b.counts[of] ?? 0]));
    if (much === 0 || was === now) continue;
    const way = Math.sign(now - was) * wayOf(game, p, kind) as Tell['way'];
    if (`tale:${of}` in life.firsts) { if (spec.many && (way !== 0 || Math.max(was, now) >= TIMES * Math.min(was, now))) met.push({ of, was, now, way, much }); }
    else if (was === 0 && way < 0) unmet = true;
  }
  for (const { id: h, on } of life.habits) {
    if (!on || h === id) continue;
    const { was, now, much } = apart(nights.map(([a, b]) => [didOf(a.calls, h), didOf(b.calls, h)]));
    if (much > 0 && was !== now && Math.max(was, now) >= TIMES * Math.min(was, now)) others.push({ h, was, now, way: 0, much });
  }
  /** Of all that is neither better nor worse, first what there is only with it, and then what there is only without it. */
  const rank = (x: Tell & { much: number }): number => (x.way !== 0 ? 4e3 : x.of !== undefined && acts.has(x.of) ? 0 : (x.was === 0 ? 2e3 : x.now === 0 ? 5e2 : 0) + (x.of === undefined ? 0 : 1e3)) + x.much;
  const [first, ...more] = [...met, ...others].sort((a, b) => rank(b) - rank(a));
  const second = first && more.find((x) => (first.way !== 0 ? x.way === -first.way : first.of !== undefined && x.h !== undefined && x.was === 0));
  const all = [first, second].filter((x) => x !== undefined);
  return { tells: all.map(({ much: _, ...x }) => x), ...(unmet && { unmet }) };
}

const often = (n: number): string => (n === 0 ? 'none' : String(n));
/** “Births: 24 a night with it, and 15 without it.” `than` are the two that are held against each other. */
export function sayTell(game: Game, life: Life, { of, h, was, now }: Tell, [with_, without]: readonly [string, string] = ['with it', 'without it']): string {
  if (of !== undefined) return `${capital(game.pastimes.get(of.slice(0, of.indexOf('.')))!.tales[of.slice(of.indexOf('.') + 1)]!.many!)}: ${often(now)}${now > 0 ? ' a night' : ''} ${with_}, and ${often(was)} ${without}.`;
  const other: Habit | undefined = life.habits.find((x) => x.id === h);
  if (!other) return '';
  const name = `“${nameIn(game, life, other)}”`;
  const does = (n: number, a = ''): string => (n === 0 ? 'nothing' : `something ${n === 1 ? 'once' : `${n} times`}${a}`);
  return `${name} does ${does(now, ' a night')} ${with_}, and ${does(was, now === 0 ? ' a night' : '')} ${without}.`;
}
/** That there is something of which nobody has told them yet, and that it is not nice. */
export const UNMET = 'Something comes of it as well that you have not seen yet, and nobody will thank you for it.';
export const sayTells = (game: Game, life: Life, { tells, unmet }: { tells: readonly Tell[]; unmet?: true | undefined }, than?: readonly [string, string]): string =>
  [...tells.map((x) => sayTell(game, life, x, than)), unmet && UNMET].filter(Boolean).join(' ');
