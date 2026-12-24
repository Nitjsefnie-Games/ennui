import { passes } from '../../core/habits.ts';
import type { Ctx, Life } from '../../core/types.ts';
import { against, BUSY, clanOf, same, shape, skirmish, type Past, type Skirmish, type Spot } from './rules.ts';

const mine = (p: string) => p === 'skirmish';
/** What changes how ours stand, and asks nothing of the life around it. */
const MOVES = new Set(['stand', 'place', 'tell', 'same', 'flip']);
/** The habits that have their say when somebody is at the edge of the light. */
export const asked = (life: Life) => life.habits.filter((h) => h.on && mine(h.when.p) && h.when.key === 'edge');

/**
 * How ours would stand if this band came again as it did the last time and every habit had had its say, or nothing where that hangs on something elsewhere. Where no habit would change anything it is how they stand.
 * shortcut: no rule of a whole life is asked whether a habit may, ask the core once a pastime can live a moment beside its own.
 */
export function answered(life: Life, past: Past): readonly Spot[] | undefined {
  const real = life.pastimes.skirmish!.s as Skirmish;
  const all = asked(life);
  if (!all.some((h) => h.dos.some((d) => mine(d.p) && MOVES.has(d.key)))) return real.line;
  const s = structuredClone(real);
  Object.assign(s, { banner: past.banner, phase: 'edge', hand: -BUSY, dark: false });
  delete s.plan;
  const clan = clanOf(s, past.banner)!;
  [clan.line, clan.was] = [structuredClone(past.theirs), shape(past.theirs)];
  // What a card does here asks for nothing but whose doing it is. Whatever it would tell or teach stays unsaid.
  const ctx = { habit: 1, now: life.now, here: life.now, folded: life.pastimes.skirmish!.folded, looked: false, first: () => false, tell: () => undefined, signal: () => undefined, send: () => undefined, world: (_: string, otherwise: unknown) => otherwise } as unknown as Ctx;
  for (const { ifs, dos } of all) {
    if (!ifs.every((c) => mine(c.p))) return undefined;
    if (!ifs.every((c) => passes(c, skirmish.senses[c.key]!.read(s, ctx)))) continue;
    for (const { p, key, args } of dos) {
      if (!mine(p)) continue;
      // From then on it is too late for anybody to stand elsewhere.
      if (key === 'come') return s.line;
      if (!MOVES.has(key)) continue;
      const deed = skirmish.deeds[key]!;
      if (deed.can(s, args, ctx)) deed.act(s, args, ctx);
    }
  }
  return s.line;
}

/** Whether nobody's habits have a say just now: a hand is at it, or an old visit is open. */
export const byHand = (life: Life): boolean => { const s = life.pastimes.skirmish!.s as Skirmish; return !!s.plan || life.now < s.hand + BUSY; };

/** What there is to add where somebody works out how that visit would have gone: that it is not how they are going to stand. */
export function unless(life: Life, past: Past): string {
  const s = life.pastimes.skirmish!.s as Skirmish;
  const line = past.far ? s.line : answered(life, past);
  return !line ? ' Unless a habit of yours puts them elsewhere.' : same(line, s.line) ? '' : against(s, past, line) ? ' Your habits have a way of their own, and that is enough as well.' : ' But your habits will have them stand otherwise.';
}

/** Whether this visit would come to nothing if it came once more, and whether a habit has had its say in that. */
export function would(life: Life, past: Past): { holds: boolean; habit: boolean } {
  const s = life.pastimes.skirmish!.s as Skirmish;
  // At the other light no habit is asked how anybody is to stand.
  const line = past.far || byHand(life) ? s.line : answered(life, past);
  return { holds: against(s, past, line ?? s.line), habit: !!line && !same(line, s.line) };
}
