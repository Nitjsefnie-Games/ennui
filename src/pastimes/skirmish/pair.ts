import type { Ctx } from '../../core/types.ts';
import { WIDE } from './fight.ts';
import { has, isKeep, keepOf, keptOn } from './keeps.ts';
import type { Clan, Foe, Skirmish } from './rules.ts';
import { foes } from './supper.ts';
import { tell } from './tongue.ts';
import { BANNER_SAY, isBand, type Banner } from './words.ts';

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

/** Which two could be asked for: they have left nothing yet, and what was left last has been on the cloth for a visit since, or it would only be collected. */
export function askable(s: Skirmish): [Banner, Banner][] {
  const [old, all] = [pairOf(s), foes(s).filter((c) => isBand(c.banner) && c.past)];
  const last = s.people.findLast((p) => isKeep(p.trait));
  if (!last || old?.last === 'in' || !all.some(({ past }) => past!.id > (old?.past?.id ?? 0) && keptOn(past!.people, past!.ours)?.what === last.trait)) return [];
  return all.flatMap((a, i) => all.slice(i + 1).map((b): [Banner, Banner] => [a.banner, b.banner])).filter(([a, b]) => !has(s, keepOf(a, b)));
}

/** How many there will be once each two of those who still come have left what they can leave. */
export function inAll(s: Skirmish): number {
  const all = foes(s).filter((c) => isBand(c.banner));
  const yet = all.flatMap((a, i) => all.slice(i + 1).filter((b) => !has(s, keepOf(a.banner, b.banner))));
  return yet.length + s.people.filter((p) => isKeep(p.trait)).length;
}

/** Changes that are tried so that two are a question who would be none. */
const CHANGES = 40;
/**
 * The two that come, and how. Whoever got in the last time comes the same way again. `odds`: how many of a hundred line-ups thrown together would be enough, or 0 where the one that stands there now is.
 * Hard enough to be thought about, and never hopeless. Those who have left nothing yet come first, `otherwise` than they stand where that would be no question. Nothing where no two of them are any.
 */
export function paired(s: Skirmish, ctx: Ctx, bands: readonly Clan[], add: () => Clan, odds: (line: readonly Foe[]) => number, otherwise: (line: readonly Foe[], k: number) => Foe[], even: number): Clan | undefined {
  const old = pairOf(s);
  if (old?.last === 'in') return old;
  const many = Math.min(MOST, s.line.filter((p) => p.on).length + 1);
  const all = bands.flatMap((a, i) => bands.slice(i + 1).map((b) => ({ a, b, line: merged(a, b, many) }))).map((x) => ({ ...x, n: odds(x.line), left: has(s, keepOf(x.a.banner, x.b.banner)) }));
  const asked = all.filter((x) => x.n > 0).sort((x, y) => Number(x.left) - Number(y.left) || Math.abs(x.n - even) - Math.abs(y.n - even));
  let it = asked[0];
  const yet = it && !it.left ? undefined : all.find((x) => !x.left);
  for (let k = 0, { line } = yet ?? { line: [] as Foe[] }; yet && k < CHANGES; k++) {
    // One change after the other, so that it is another line-up in the end and not the same one with a word on it.
    line = otherwise(line, k);
    const n = odds(line);
    if (n === 0) continue;
    it = { ...yet, line, n };
    break;
  }
  // Where nothing makes them one they come all the same, and leave what they have to leave.
  it ??= yet;
  if (!it) return undefined;
  const clan = old ?? add();
  clan.line = it.line;
  const who = { one: BANNER_SAY[it.a.banner], other: BANNER_SAY[it.b.banner] };
  if (ctx.first('rule', 'both')) ctx.tell('both', 12, who);
  else tell(s, ctx, 'both-again', 8, who);
  return clan;
}
