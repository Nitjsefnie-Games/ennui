import type { Hint } from '../hint.ts';
import { GOODS, KINDS, type Kind, type Quality } from './goods.ts';
import { awake, enough, TOPICS } from './nap.ts';
import { cardKey, choice, type Card } from './over.ts';
import { costs } from './sale.ts';
import { disturbs, needsOf } from './parcel.ts';
import { complete, debtors, doubted, fits, kept, turns, type Bazaar } from './rules.ts';
import { atBend, LARGE, rounds } from './bend.ts';
import { pays, takes } from './yours.ts';
import { AWAY, drying, isLike, pathOf, ROOM, sortOf, steps } from './signs.ts';

/** How much ennui is worth it, to somebody who hangs up whatever they can get. */
const SITS = 24;
/** What is left over of a round is worth a look from there on. */
const GOOD = 30;
/** How much each kind of thing is worth to somebody who knows what comes of what: most to whoever sits, less with each step away. */
function worth(s: Bazaar): Record<string, number> {
  const w: Record<string, number> = Object.fromEntries(KINDS.map((k) => [k, k === 'mud' || k === 'smell' || k === 'goat' || k === 'coin' ? -30 : 4]));
  for (const x of s.sitters) for (const want of x.wants) {
    const open = !s.table.some((t) => t && fits(s, t.kind, want)) || want === 'mud';
    for (const k of KINDS) if (fits(s, k, want)) w[k] = Math.max(w[k]!, open ? (k === want ? 100 : 60) : k === want ? 40 : 10);
  }
  if (s.sitters.some((x) => x.wants.includes('mud'))) w.jar = 60;
  // What was left here wants a thing like that beside it, or none.
  for (const need of s.parcels.now ? needsOf(s.parcels.now) : []) {
    const [how, q] = need.split('-') as [string, Quality];
    for (const k of KINDS) if (isLike(s, k, q)) w[k] = how === 'with' ? Math.max(w[k]!, 30) : w[k]! - 30;
  }
  for (let i = 0; i < 6; i++) for (const k of KINDS) {
    const then = turns(s, k);
    if (then) w[k] = Math.max(w[k]!, Math.floor((w[then[0]]! * 7) / 10));
  }
  return w;
}

/** How much nearer what is over the table in pencil comes by giving this away for that: less than whoever sits there is worth. */
function leans(s: Bazaar, give: Kind, got: readonly (Kind | '')[], back: Kind | ''): number {
  const { aim, wet } = s.signs;
  if (aim === '' || wet) return 0;
  const [, q] = aim.split('-') as [string, Quality];
  const like = (k: Kind | '') => k !== '' && isLike(s, k, q);
  const path = pathOf(aim);
  const step = path.indexOf(give);
  switch (sortOf(aim)) {
    case 'is': return 9 * (got.filter(like).length - Number(like(give)));
    case 'for': return like(give) ? 9 : -9;
    case 'becomes': return step >= 0 && back !== '' && path.indexOf(back) > step && !steps(s)[step] ? 15 : 0;
    case 'leaves': return 4;
  }
}
export const hint: Hint<Bazaar> = {
  known: ['aim', 'rub', 'dry', 'round'],
  play(s, { ennui }, call) {
    const all = s.sitters.find((x) => complete(s, x));
    if (all) return { key: 'hand', args: { who: `s${all.id}` } };
    if (s.caravan.length > 0 && s.table.includes(null)) return { key: 'pick', args: { what: s.caravan[0]! } };
    const nap = awake(s);
    if (nap && enough(nap, ennui)) return { key: 'bore', args: { what: TOPICS[nap.told.length]![s.next % 2]!.key } };
    if (s.signs.wet && ennui >= drying(s.signs)) return { key: 'dry', args: { over: s.signs.up.length < ROOM ? AWAY : s.signs.up[0]! } };
    if (s.signs.aim === '' && s.signs.offer.length > 0) return { key: 'aim', args: { line: s.signs.offer[s.next % s.signs.offer.length]! } };
    if (s.sale && !call) return s.sale.paid < SITS && ennui >= costs(s.sale) ? { key: 'stay', args: { long: 'round' } } : s.sale.round > 0 ? { key: 'stay', args: { long: 'up' } } : undefined;
    if (s.waits !== '') return { key: 'look' };
    if (s.past.jar3 !== undefined && call === undefined) return { key: 'follow' };
    const junk = s.table.find((x) => x && (GOODS[x.kind].is.length === 0 || x.kind === s.dud) && !s.sitters.some((q) => q.wants.includes(x.kind)));
    if (junk && s.past.drop !== undefined && !s.table.includes(null)) return { key: 'drop', args: { what: junk.kind } };
    const bad = disturbs(s).find((k) => !s.sitters.some((x) => x.wants.some((q) => fits(s, k, q))));
    if (bad && s.past.home !== undefined && !s.under) return { key: 'stow', args: { what: bad } };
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
    // Whoever sees that things could go round has it done where what is left over is good for something, or where it is a longer way than any so far.
    if (!call && s.gifts.length === 0) {
      const all = atBend(s).flatMap((d) => rounds(s, d, 6)).map((x) => ({ x, by: w[x[0]!.because as Kind]! + (x.length < LARGE ? 0 : 60) + (s.past[`round-${x.length}`] === undefined ? 100 : 0) }));
      const it = all.reduce<(typeof all)[number] | undefined>((a, c) => (a && a.by >= c.by ? a : c), undefined);
      if (it && it.by >= GOOD) return { key: 'round', args: { who: it.x.map((d) => `d${d.id}`).join(' ') } };
    }
    let best: { key: string; args: Record<string, string> } | undefined;
    // Unasked, a poor swap is better than none.
    let most = call ? 0 : -60;
    // Of two things that somebody parts with one of the better.
    for (const one of s.guests) for (const has of one.other ? [one.has, one.other] : [one.has]) for (const [i, t] of s.table.entries()) {
      if (!t || !takes(s, one, t.kind) || t.kind === has) continue;
      const g = pays(one, t.kind);
      const then = turns(s, t.kind);
      const back: Kind | '' = t.kind === 'jar' && g.road === 'sea' ? 'mud' : g.want !== 'any' && then ? then[0] : '';
      const gain = (has ? w[has]! : 6) + (g.more ? w[g.more]! : 0) - w[t.kind]! - (kept(s, i) ? 25 : 0) + (back ? (Math.max(0, w[back]!) * 6) / 10 : 0) + leans(s, t.kind, [has, g.more], back);
      if (gain > most) [most, best] = [gain, { key: 'swap', args: { give: t.kind, who: `g${g.id}${has !== '' && has === g.other ? ` ${has}` : ''}` } }];
    }
    return best;
  },
};
