import type { Meeting } from '../meet.ts';
import { GOODS, sayWant, type Kind } from './goods.ts';
import { covered, fits, lacking, type Bazaar, type Guest } from './rules.ts';
import { takes } from './yours.ts';

/** Whom somebody meets here who knows nobody. */

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
/** So many of the deals there are to be had are worth a look. */
const FEW = 4;
const brings = (g: Guest): string => (g.has === '' ? 'nothing' : `${GOODS[g.has].say}${g.more ? ` and ${GOODS[g.more].say}` : ''}`);
/** What somebody who sits there has come for and does not see on the table. */
const lacks = (s: Bazaar) => s.sitters.flatMap((x) => x.wants.filter((w) => !s.table.some((t) => t && fits(s, t.kind, w))).map((w) => ({ x, w })));

/** Somebody who has a thing and wants another that lies there, best of all one that somebody else has been sitting there for. */
function deals(s: Bazaar): Meeting[] {
  const all = s.guests.flatMap((g) => s.table.flatMap((t, i) => {
    if (!t || g.has === '' || t.kind === g.has || !takes(s, g, t.kind)) return [];
    // What somebody sits there for is not given away.
    if (s.sitters.some((x) => covered(s, x.wants, i) < covered(s, x.wants))) return [];
    const of = lacking(s, g.has) ? lacks(s).find(({ w }) => fits(s, g.has as Kind, w))?.x : undefined;
    return [{ g, kind: t.kind, of, by: Number(!!of) * 4 + Number(g.want !== 'any' && !!GOODS[t.kind].then) * 2 + Number(!g.yours) }];
  }));
  return all.sort((a, b) => b.by - a.by).slice(0, FEW).map(({ g, kind, of }): Meeting => {
    const [give, has] = [GOODS[kind].say, GOODS[g.has as Kind].say];
    return {
      w: of ? 2 : 1, who: [g.name, ...(of ? [of.name] : [])],
      say: `${of ? `${of.name} has sat down at the table and is not leaving without ${sayWant(lacks(s).find(({ x, w }) => x === of && fits(s, g.has as Kind, w))!.w)}. ` : ''}${g.name} stands there with ${brings(g)}, and wants ${sayWant(g.want)}. There is ${give} on the table.`,
      does: { say: `Give ${g.name} ${give} for ${has}`, deeds: [{ key: 'swap', args: { give: kind, who: `g${g.id}` } }] },
      then: `${g.name} has gone off with ${give}, looking at it from all sides.${of ? ` ${of.name} has moved one chair closer.` : ''} Whoever is given something here comes back with whatever has come of it.`,
      came(now) {
        const back = (now as Bazaar).guests.find((x) => x.id === g.id && x.because === kind);
        return back && { well: true, say: `${g.name} is back. ${capital(give)} has turned into ${brings(back)} on the way, nobody asks how, and now it would have to be ${sayWant(back.want)}.` };
      },
    };
  });
}
/** What somebody lacks, called out along the road. */
function calls(s: Bazaar): Meeting[] {
  return lacks(s).slice(0, FEW).flatMap(({ x, w }) => {
    const is = w === 'any' ? [] : w in GOODS ? GOODS[w as Kind].is : [w];
    return is.slice(0, 1).map((what): Meeting => ({
      w: 1, who: [x.name], say: `${x.name} has sat down at the table and is not leaving without ${sayWant(w)}. There is none, and the road does not know that yet.`,
      does: { say: `Call out for ${sayWant(what as Kind)}`, deeds: [{ key: 'cry', args: { how: 'bring', what } }] },
      then: `One can hear it as far as the bend. ${x.name} has folded their hands. The next who come are bringing it, or what they take for it.`,
    }));
  });
}
/** There is always a road. */
function road(s: Bazaar): Meeting[] {
  const lies = s.table.find((t) => t && GOODS[t.kind].is.length > 0);
  if (!lies) return [];
  const what = GOODS[lies.kind].is[0]!;
  return [{
    w: 1, who: [], say: `There is ${GOODS[lies.kind].say} on the table, and nobody has asked for it. Somewhere up the road somebody wants exactly that, and does not know that you have it.`,
    does: { say: `Call out for those who want ${sayWant(what)}`, deeds: [{ key: 'cry', args: { how: 'want', what } }] },
    then: 'One can hear it as far as the bend. Behind the bend somebody has stopped, and has turned round.',
  }];
}
export const met = (s: Bazaar): Meeting[] => [...deals(s), ...calls(s), ...road(s)];
