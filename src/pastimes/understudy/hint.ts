import type { Hint } from '../hint.ts';
import { backsOf, type Understudy } from './rules.ts';
import { PAGES_OF, priceOf, type Sat } from './sitters.ts';

/** The next thing that has to be written, for somebody who can read a page. */
function writes({ wall, mine }: Sat): { card: string; way: string } | undefined {
  for (const id of [1, 2, 3, 4]) {
    const [is, has] = [wall, mine].map((all) => all.find((c) => c.id === id));
    if (JSON.stringify(is) === JSON.stringify(has)) continue;
    const card = String(id);
    if (!is) return { card, way: 'none' };
    if (!has) return { card, way: 'plain' };
    if (is.when.key !== has.when.key) return { card, way: `>${is.when.key}` };
    const more = is.ifs[has.ifs.length];
    // What the player has at home can ask two things, in an order in which nobody would write them here.
    if (more && JSON.stringify(is.ifs.slice(0, has.ifs.length)) === JSON.stringify(has.ifs)) return { card, way: `0${more.key}.${more.op}.${more.v}` };
  }
  return undefined;
}

/** For the boredom test alone: somebody who sees what can be done tonight, takes the darkest way, and goes on. */
export const hint: Hint<Understudy> = {
  play(s, ctx): ReturnType<Hint<Understudy>['play']> {
    if (s.end === 3 && s.tonight) return { key: 'over' };
    if (s.home && !s.home.done) return { key: 'keep', args: { which: '@most' } };
    if (s.slipped) return s.slipped.end === 'caught' && s.backs < backsOf(s) ? { key: 'leave' } : { key: 'on' };
    const { sat, found, by } = s.folk;
    // Whoever has just been found is asked over, and after two evenings somebody else has sat there.
    if (found.length > 0 && found.at(-1)!.who !== by && !s.folk.desks[found.at(-1)!.who]) return { key: 'ask', args: { who: found.at(-1)!.who } };
    if (sat?.pages.length === PAGES_OF && s.evenings % 2 === 0) {
      const args = sat.open > 0 && writes(sat);
      if (args) return { key: 'guess', args };
      if (s.folk.free > 0 || ctx.ennui >= priceOf(sat)) return { key: 'turn' };
    }
    if (!s.tonight) return undefined;
    const [a] = s.open;
    return s.none || s.hole || !a ? { key: 'leave' } : { key: 'slip', args: { habit: String(a.id), way: a.key } };
  },
};
