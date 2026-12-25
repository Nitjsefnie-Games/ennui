import type { Args } from '../../core/types.ts';
import type { Hint } from '../hint.ts';
import { pair, sitting } from './between.ts';
import { matters, PARTS, whole } from './bucket.ts';
import { amid, costs, hangs, isOn, sayings } from './coat.ts';
import { teller } from './ears.ts';
import { priceOf, standing } from './pleas.ts';
import { helpsToLie, lieDown } from './fallow.ts';
import { cradles, crafts, CUSTOMS, FINDINGS, GOSSIP, grown, itch, listens, mayStand, news, passes, POST, price, ripe, rocker, stop, tellable, type Hamlet, type Person, type Place } from './rules.ts';
import { table } from './table.ts';

const at = (s: Hamlet, place: Place) => s.people.filter((p) => p.at === place && p.trait !== 'goat').length;
const known = (s: Hamlet, bit: number) => s.people.some((p) => p.knows & bit);

/** Where a village that is to live and to learn needs one more. */
function bestPlace(s: Hamlet, p: Person): Place {
  const n = s.people.length;
  const open = (x: Place) => s.open.includes(x);
  // What they are about to come up with is said by themselves, to whoever picks them up.
  const due = FINDINGS.find((f) => f.craft === itch(s, p)?.craft);
  if (due && at(s, 'field') * 4 >= n) return due.at.find(open)!;
  if (at(s, 'field') * 100 < n * 42) return 'field';
  if (at(s, 'wood') * 100 < n * 12) return 'wood';
  for (const [place, few] of [['chandlery', 1], ['watch', 1], ['school', 2], ['hill', 1], ['shrine', 1]] as const)
    if (open(place) && at(s, place) < few) return place;
  return open(p.wish) && p.wish !== 'edge' ? p.wish : 'field';
}

/** Who should go and look at the other light: anybody at first, and later whoever can deal with what stopped the last. */
function walker(s: Hamlet, fit: readonly Person[]): Person | undefined {
  if (!s.open.includes('edge') || s.way >= POST || s.waits !== '' || at(s, 'edge') > 0) return undefined;
  const all = fit.filter((p) => !p.sulks && p.ill <= s.day && p.till - s.day > 6);
  const last = stop(s);
  return last ? all.find((p) => passes(s, last, p)) : all[0];
}

/** Who gets the cradle: whoever knows something and will see the spring. */
function mother(s: Hamlet): Person | undefined {
  const all = s.people.filter((p) => rocker(s, p) && p.till - s.day > 7);
  return cradles(s) && s.cradle.who === 0 ? all.sort((a, b) => crafts(b.knows).length - crafts(a.knows).length || a.id - b.id)[0] : undefined;
}

/** What it is, by the bowls: too few who dig, or a winter that no barn is large enough for. */
const why = (s: Hamlet, light: number) => ({ key: table(s, light).barn ? 'why-winter' : 'why-hands' });

/** Ennui that somebody keeps for a habit or two. */
const SPARE = 15;

export const hint: Hint<Hamlet> = {
  play(s, ctx, call): { key: string; args?: Args } | undefined {
    const put = (p: Person | undefined, to: Place | undefined) =>
      (p && to && mayStand(s, p, to) ? { key: 'put', args: { who: `p${p.id}`, to } } : undefined);
    const fit = s.people.filter((p) => grown(s, p) && p.hurt <= s.day && p.trait !== 'goat' && p.name !== s.soul);
    const it = s.people.find((p) => `p${p.id}` === call?.subject);
    const pupil = () => (it?.at ? put(fit.filter((p) => p.knows === 0 && p.at !== it.at).sort((a, b) => b.born - a.born)[0], it.at) : undefined);
    switch (call?.key) {
      case 'grown':
        return put(it, it && (it.name === s.soul ? it.wish : bestPlace(s, it)));
      case 'wish':
        return put(it, it?.wish);
      case 'last':
        return pupil();
      case 'cough':
        return it?.at ? put(it, s.open.filter((x) => x !== 'edge').sort((a, b) => at(s, a) - at(s, b))[0]) : undefined;
      case 'scant':
      case 'bowl':
      case 'hungry':
        return put(fit.find((p) => p.at !== 'field' && p.at !== 'wood'), 'field');
      case 'cold':
        return put(fit.find((p) => p.at === 'field'), 'wood');
      case 'ebb': {
        const two = pair(s);
        return two && ctx.ennui >= sitting(s) ? { key: 'candle', args: { who: `p${two[0].id}`, with: `p${two[1].id}` } } : undefined;
      }
      case 'snow': {
        const p = mother(s);
        return p && { key: 'cradle', args: { who: `p${p.id}` } };
      }
      case 'thins':
        return helpsToLie(s, ctx.world('light', 700)) ? { key: 'lie', args: lieDown(s, ctx.world('light', 700)).args } : undefined;
      case 'seed':
        return { key: 'seed-keep' };
      case 'why':
        return why(s, ctx.world('light', 700));
      case 'shows':
        return { key: 'see' };
      case 'tells':
        return teller(s) && { key: 'heed', args: { who: `p${teller(s)!.id}` } };
      case 'word':
        return { key: 'promise' };
      case 'asked': {
        // Whoever they ask about, or rather somebody nobody down there is like any more.
        const all = tellable(s).filter((d) => it && listens(s, it) && news(it, d) && ctx.ennui >= price(s, d) + SPARE);
        const of = all.find((d) => !s.people.some((p) => p.trait === d.trait)) ?? all.find((d) => d.id === s.asks.of);
        return it && of && s.people.filter((p) => p.trait === it.trait).length > 1 ? { key: 'tell', args: { who: `p${it.id}`, of: `p${of.id}` } } : undefined;
      }
      case 'ending':
        return it?.knows ? pupil() : undefined;
      case undefined: {
        // The story stands still until somebody looks.
        if (s.waits) return { key: 'see' };
        if (s.choice === 'why') return why(s, ctx.world('light', 700));
        if (s.word.who !== 0 && !s.word.given) return { key: 'promise' };
        const owed = s.word.given && s.dead.find((d) => d.id === s.word.who);
        if (owed && ctx.ennui >= price(s, owed)) {
          const heir = s.people.find((p) => listens(s, p) && news(p, owed) && p.knows === 0) ?? s.people.find((p) => listens(s, p) && news(p, owed));
          if (heir) return { key: 'tell', args: { who: `p${heir.id}`, of: `p${owed.id}` } };
        }
        const p = mother(s);
        if (p) return { key: 'cradle', args: { who: `p${p.id}` } };
        if (isOn(s)) {
          const [next, word] = [amid(s).find((x) => !s.coat!.beside.some((y) => y.who === x.id)), sayings(s)[0]];
          return word ? { key: 'murmur', args: { what: word.what } } : next && { key: 'beside', args: { who: `p${next.id}` } };
        }
        const plea = standing(s).find((x) => ctx.ennui >= priceOf(x));
        if (plea) return { key: 'plea', args: { who: `p${plea.who}` } };
        if (hangs(s) && ctx.ennui >= costs(s)) return { key: 'coat', args: { what: 'coat' } };
        if (matters(s)) {
          if (s.bucket.told >= PARTS) return { key: 'judge', args: { whose: ['yours', 'first', 'nobody', 'second'][s.bucket.n % 4]! } };
          if (s.bucket.told > 0 || ctx.ennui >= whole(s)) return { key: 'hear', args: { what: 'on' } };
        }
        if (s.bucket.whose === 'yours' && s.bucket.at === '') return { key: 'carry', args: { to: 'field' } };
        // Habits put the one who comes back where they put everyone.
        const soul = s.memory.asking && s.people.find((p) => p.name === s.soul);
        if (soul && soul.wish !== 'edge' && put(soul, soul.wish)) return put(soul, soul.wish);
        // Of those who stand somewhere already nobody knows it before there is talk.
        const due = FINDINGS.find((f) => ripe(s, f, -GOSSIP) && !known(s, f.bit) && fit.some((p) => p.trait === f.trait) && f.at.some((x) => s.open.includes(x)));
        const who = due && fit.find((p) => p.trait === due.trait);
        if (who && !due.at.includes(who.at as Place)) return put(who, due.at.find((x) => s.open.includes(x)));
        const next = walker(s, fit);
        if (put(next, 'edge')) return put(next, 'edge');
        // Two who each know half of something are worth standing together.
        for (const c of CUSTOMS) {
          if (s.story < c.day || s.customs.includes(c.custom)) continue;
          const [a, b] = c.of.map((x) => fit.filter((p) => p.knows & FINDINGS.find((f) => f.craft === x)!.bit));
          if (!a?.length || !b?.length || a.some((p) => b.includes(p))) continue;
          if (!a.some((p) => b.some((q) => q.at === p.at))) return put(a[0], b[0]!.at as Place);
          break;
        }
        return undefined;
      }
    }
  },
};
