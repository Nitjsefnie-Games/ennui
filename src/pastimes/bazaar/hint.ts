import type { Hint } from '../hint.ts';
import { comesOf, GOODS, KINDS, type Kind, type Quality, type Want } from './goods.ts';
import { awake, enough, TOPICS } from './nap.ts';
import { cardKey, choice, type Card } from './over.ts';
import { costs } from './sale.ts';
import { complete, debtors, doubted, fits, kept, type Bazaar } from './rules.ts';

/** How much ennui is worth it, to somebody who hangs up whatever they can get. */
const SITS = 24;
/** How much each kind of thing is worth to somebody who knows what comes of what: most to whoever sits, less with each step away. */
function worth(s: Bazaar): Record<string, number> {
  const w: Record<string, number> = Object.fromEntries(KINDS.map((k) => [k, k === 'mud' || k === 'smell' || k === 'goat' || k === 'coin' ? -30 : 4]));
  for (const x of s.sitters) for (const want of x.wants) {
    const open = !s.table.some((t) => t && fits(s, t.kind, want)) || want === 'mud';
    for (const k of KINDS) if (fits(s, k, want)) w[k] = Math.max(w[k]!, open ? (k === want ? 100 : 60) : k === want ? 40 : 10);
  }
  if (s.sitters.some((x) => x.wants.includes('mud'))) w.jar = 60;
  for (let i = 0; i < 6; i++) for (const k of KINDS) {
    const then = comesOf(k, s.nail?.lot);
    if (then) w[k] = Math.max(w[k]!, Math.floor((w[then[0]]! * 7) / 10));
  }
  return w;
}

export const hint: Hint<Bazaar> = {
  play(s, { ennui }, call) {
    const all = s.sitters.find((x) => complete(s, x));
    if (all) return { key: 'hand', args: { who: `s${all.id}` } };
    if (s.caravan.length > 0 && s.table.includes(null)) return { key: 'pick', args: { what: s.caravan[0]! } };
    const nap = awake(s);
    if (nap && enough(nap, ennui)) return { key: 'bore', args: { what: TOPICS[nap.told.length]![s.next % 2]!.key } };
    if (s.sale && !call) return s.sale.paid < SITS && ennui >= costs(s.sale) ? { key: 'stay', args: { long: 'round' } } : s.sale.round > 0 ? { key: 'stay', args: { long: 'up' } } : undefined;
    if (s.waits !== '') return { key: 'look' };
    if (s.past.jar3 !== undefined && call === undefined) return { key: 'follow' };
    const junk = s.table.find((x) => x && (GOODS[x.kind].is.length === 0 || x.kind === s.dud) && !s.sitters.some((q) => q.wants.includes(x.kind)));
    if (junk && s.past.drop !== undefined && !s.table.includes(null)) return { key: 'drop', args: { what: junk.kind } };
    if (s.past.voice !== undefined && s.cries === 0) {
      // Whoever sits lacks something: that is what to ask for.
      const lacks = s.sitters.flatMap((x) => x.wants).filter((q) => !s.table.some((x) => x && fits(s, x.kind, q)))
        .flatMap((q) => (q in GOODS ? GOODS[q as Kind].is : [q as Quality]));
      const call = lacks.find((q) => !doubted(s, q));
      if (call) return { key: 'cry', args: { how: 'bring', what: call } };
      const lying = s.table.find((t, i) => t && !kept(s, i) && GOODS[t.kind].is.length > 0);
      if (lying && !doubted(s, GOODS[lying.kind].is[0]!)) return { key: 'cry', args: { how: 'want', what: GOODS[lying.kind].is[0]! } };
    }
    if (s.past.book !== undefined && s.table.includes(null) && debtors(s)[0]) return { key: 'remind', args: { who: `d${debtors(s)[0]!.id}` } };
    const wantsMud = s.sitters.some((x) => x.wants.includes('mud'));
    if (s.past.post !== undefined && wantsMud && s.post !== 'sea' && s.shut !== 'sea') return { key: 'turn', args: { road: 'sea' } };
    const w = worth(s);
    if (call?.key === 'idle') {
      const card = choice(s).reduce<Card | undefined>((a, b) => (!a || w[b.gives]! > w[a.gives]! ? b : a), undefined);
      return card && { key: 'pin', args: { card: cardKey(card) } };
    }
    const card = s.over && !s.over.asks && s.over.told !== 'gone' && s.over.left > 0 ? s.over.card : undefined;
    const lies = card && s.table.find((t, i) => t && (card.takes === t.kind || card.takes === 'any') && t.kind !== card.gives && !kept(s, i) && w[card.gives]! > w[t.kind]! + 2);
    if (lies) return { key: 'across', args: { what: lies.kind } };
    let best: { key: string; args: Record<string, string> } | undefined;
    // Unasked, a poor swap is better than none.
    let most = call ? 0 : -60;
    for (const g of s.guests) for (const [i, t] of s.table.entries()) {
      if (!t || !fits(s, t.kind, g.want as Want) || t.kind === g.has) continue;
      const then = comesOf(t.kind, s.nail?.lot);
      const back: Kind | '' = t.kind === 'jar' && g.road === 'sea' ? 'mud' : g.want !== 'any' && then ? then[0] : '';
      const gain = (g.has ? w[g.has]! : 6) + (g.more ? w[g.more]! : 0) - w[t.kind]! - (kept(s, i) ? 25 : 0) + (back ? (Math.max(0, w[back]!) * 6) / 10 : 0);
      if (gain > most) [most, best] = [gain, { key: 'swap', args: { give: t.kind, who: `g${g.id}` } }];
    }
    return best;
  },
};
