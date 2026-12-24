import type { Ctx } from '../../core/types.ts';
import { WIDE } from './fight.ts';
import type { Clan, Foe, Skirmish } from './rules.ts';
import { tell } from './tongue.ts';
import { BANNER_SAY } from './words.ts';

/**
 * Once the story is over, two bands that are known come as one, for whoever is there to see it. Each of them has its answer, and the two answers do not stand on one cloth:
 * so what is asked is new for as long as the bands go on learning.
 */

/** Raids from one such visit to the next. */
const REST = 5;
/** More than this do not come, however many there are of ours. */
const MOST = 6;

const pairOf = (s: Skirmish): Clan | undefined => s.clans.find((c) => c.banner === 'both');

/** Whether it is their turn: what was asked last has its answer, and some others have been here since. */
export const pairDue = (s: Skirmish, bands: readonly Clan[]): boolean => bands.length > 1 && s.recent[0] === true && s.raids - (pairOf(s)?.past?.id ?? 0) >= REST;

/** So many of the two, in turn, each where it always stands, or beside that. */
export function merged(a: Clan, b: Clan, many: number): Foe[] {
  const all: Foe[] = [];
  const lines = [a, b].map((c) => c.line.map((f): Foe => ({ ...f, order: { ...f.order }, of: c.banner })));
  for (let i = 0; all.length < many && lines.some((l) => l.length > 0); i++) {
    const f = lines[i % 2]!.shift();
    if (!f) continue;
    const free = (x: number, y: number) => !all.some((g) => g.x === x && g.y === y);
    if (!free(f.x, f.y)) {
      const c = [...Array(WIDE * 2).keys()].filter((k) => free(k % WIDE, Math.floor(k / WIDE)))
        .sort((p, q) => Math.abs(p % WIDE - f.x) - Math.abs(q % WIDE - f.x) || Math.abs(Math.floor(p / WIDE) - f.y) - Math.abs(Math.floor(q / WIDE) - f.y))[0]!;
      [f.x, f.y] = [c % WIDE, Math.floor(c / WIDE)];
    }
    all.push(f);
  }
  return all;
}

/**
 * The two that come, and how. Whoever got in the last time comes the same way again. `odds`: how many of a hundred line-ups thrown together would be enough, or 0 where the one that stands there now is.
 * Hard enough to be thought about, and never hopeless. Nothing where no two of them are any question.
 */
export function paired(s: Skirmish, ctx: Ctx, bands: readonly Clan[], add: () => Clan, odds: (line: readonly Foe[]) => number, even: number): Clan | undefined {
  const old = pairOf(s);
  if (old?.last === 'in') return old;
  const many = Math.min(MOST, s.line.filter((p) => p.on).length + 1);
  const all = bands.flatMap((a, i) => bands.slice(i + 1).map((b) => ({ a, b, line: merged(a, b, many) })))
    .map((x) => ({ ...x, n: odds(x.line) })).filter((x) => x.n > 0).sort((x, y) => Math.abs(x.n - even) - Math.abs(y.n - even));
  const [it] = all;
  if (!it) return undefined;
  const clan = old ?? add();
  clan.line = it.line;
  const who = { one: BANNER_SAY[it.a.banner], other: BANNER_SAY[it.b.banner] };
  if (ctx.first('rule', 'both')) ctx.tell('both', 12, who);
  else tell(s, ctx, 'both-again', 8, who);
  return clan;
}
