import type { Ctx } from '../../core/types.ts';
import { DEEP, MIDDLE, OURS, WIDE } from './fight.ts';
import { isKeep } from './keeps.ts';
import type { Clan, Foe, Skirmish, Spot } from './rules.ts';

/**
 * Whoever keeps everybody out is looked at by somebody with spectacles, from out there in the dark, for some evenings. Then that one borrows a few people of the bands that are known, puts them where it
 * thinks that it would go wrong, and comes to see. What is enough for the bands stays enough for them: this is a question of its own, and another one each time.
 */

/** Raids from one such visit to the next, and how many of the last have to have come to nothing. */
const REST = 4;
const QUIET = 2;
/** So many bands have to have been here before keeping all of them out is anything to look at. */
const BANDS = 3;
/** Line-ups that it draws before a visit, and how many of those that would get through it compares. Where none does it goes on drawing until the next visit. */
const DRAWS = 1000;
const COMPARED = 8;
/** More than this do not come, and not more than one more than there are of ours. */
const MOST = 6;
/** Of a hundred changes of one word or one place, so many should be an answer: fewer each time that it has been sent home. */
const AIMS = [10, 7, 4] as const;

const itself = (s: Skirmish): Clan | undefined => s.clans.find((c) => c.banner === 'spectacles');

/** Whether it is its turn: some others have been here since, and either it has not been answered yet, or nobody else would get in. */
export function studyDue(s: Skirmish, all: readonly Clan[], bands: readonly Clan[], keeps: (clan: Clan) => boolean): boolean {
  const old = itself(s);
  if (bands.length < BANDS || s.raids - (old?.past?.id ?? 0) < REST) return false;
  return old?.last === 'in' || (s.recent.length >= QUIET && s.recent.slice(0, QUIET).every(Boolean) && all.every((c) => !c.past || c.past.far || keeps(c)));
}

/** Every line-up that is one word or one place away. `told`: whether somebody can be told anything. */
export function* onestep(s: Skirmish, line: readonly Spot[], told: (seat: number) => boolean): Generator<Spot[]> {
  for (const [i, p] of line.entries()) {
    // There is room for one such thing, and what stands by the wall is another question.
    if (!p.on && isKeep(s.people[i]!.trait)) continue;
    const but = (spot: Partial<Spot>) => line.map((q, k) => (k === i ? { ...q, ...spot } : q));
    for (let y = OURS; y < DEEP; y++) for (let x = 0; x < WIDE; x++) {
      if ((x === MIDDLE && y === DEEP - 1) || (p.on && p.x === x && p.y === y)) continue;
      // Whoever stood there takes the place that is left.
      yield but({ on: true, x, y }).map((q, k) => (k !== i && q.on && q.x === x && q.y === y ? { ...q, on: p.on, x: p.x, y: p.y } : q));
    }
    if (!p.on || !told(i)) continue;
    for (const check of s.checks) if (check !== p.order.if) yield but({ order: { ...p.order, if: check } });
    for (const part of ['do', 'else'] as const) for (const act of s.acts) if (act !== p.order[part]) yield but({ order: { ...p.order, [part]: act } });
  }
}

/** One with spectacles, and so many others of these bands, each somewhere, and one of them with another word on its card. */
function drawn(s: Skirmish, ctx: Ctx, bands: readonly Clan[], most: number, salt: number): Foe[] {
  const from = bands.flatMap((c) => c.line.map((f) => ({ ...f, of: c.banner })));
  const cells = [...Array(WIDE * 2).keys()];
  const many = Math.min(from.length, 2 + ctx.roll(salt, most - 1));
  const all = Array.from({ length: many }, (_, k): Foe => {
    const [f] = from.splice(ctx.roll(salt + 2 * k + 1, from.length), 1);
    const [c] = cells.splice(ctx.roll(salt + 2 * k + 2, cells.length), 1);
    return { ...f!, x: c! % WIDE, y: Math.floor(c! / WIDE), order: { ...f!.order }, read: true };
  });
  delete all[0]!.of;
  const word = <T>(words: readonly T[], k: number) => words[ctx.roll(salt + 20 + k, words.length)]!;
  const { order } = all[ctx.roll(salt + 24, many)]!;
  if (salt % 2 === 0) Object.assign(order, word([{ if: word(s.checks, 1) }, { do: word(s.acts, 2) }, { else: word(s.acts, 2) }], 0));
  return all;
}

/**
 * How it comes this time: as the last time where that has no answer yet, and otherwise in some way in which it would get through and that one change could answer. `stands`: how ours stand now, and then whatever else they may stand like by then: it gets past all of these.
 * Nothing where it has not found any.
 */
export function studied(s: Skirmish, ctx: Ctx, bands: readonly Clan[], stands: readonly (readonly Spot[])[], told: (seat: number) => boolean, holds: (line: readonly Spot[], foes: readonly Foe[]) => boolean, add: () => Clan): { clan: Clan; fresh: boolean } | undefined {
  const old = itself(s);
  if (old?.last === 'in') return { clan: old, fresh: false };
  const most = Math.max(2, Math.min(MOST, 3 + (old?.home ?? 0), stands[0]!.filter((p) => p.on).length + 1));
  const near = [...onestep(s, stands[0]!, told)];
  const aim = (AIMS[Math.min(old?.home ?? 0, AIMS.length - 1)]! / 100) * near.length;
  let best: { line: Foe[]; off: number } | undefined;
  for (let i = 0, n = 0; i < DRAWS && n < COMPARED; i++) {
    const line = drawn(s, ctx, bands, most, 5000 + i * 30 + (i % 2));
    if (!stands.every((ours) => !holds(ours, line))) continue;
    const answers = near.filter((ours) => holds(ours, line)).length;
    // Without an answer close by it would be no question.
    if (answers === 0) continue;
    n += 1;
    const off = Math.abs(answers - aim);
    if (!best || off < best.off) best = { line, off };
  }
  if (!best) return undefined;
  const clan = old ?? add();
  clan.line = best.line;
  return { clan, fresh: true };
}
