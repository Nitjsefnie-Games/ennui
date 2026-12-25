import type { Ctx, TaleData } from '../../core/types.ts';
import { yes } from '../tongue.ts';
import { GOODS, type Kind, type Quality, type Road } from './goods.ts';
import { awaited, complete, covered, fits, kept, leads, lives, useful, type Bazaar, type Guest, type Sitter } from './rules.ts';
import { isWay } from './yours.ts';

/** What else is so at the moment at which something is told, for whoever is there to hear it. */

const has = (s: Bazaar, kind: Kind) => s.table.some((t) => t?.kind === kind);
const alive = (kind: Kind) => GOODS[kind].is.includes('alive') || kind === 'goat';
const NTH = ['', '', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const COUNT = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** Who is at the table. */
export const around = (s: Bazaar): TaleData => yes({ several: s.guests.length > 1, nobody: s.guests.length + s.sitters.length === 0 && s.nap?.over !== '', sitter: s.sitters[0]?.name });

/** There is nothing left to give away: this is before the button lies there. */
export function bare(s: Bazaar): TaleData {
  const things = s.table.flatMap((t, i) => (t ? [{ kind: t.kind, spoken: useful(s, t.kind) && awaited(s, i) }] : []));
  const spoken = things.some((t) => t.spoken);
  // Buttons are about to be worn again.
  const now = s.dud === 'button' ? { ...s, dud: '' as const } : s;
  return yes({
    bare: things.length === 0, sitter: s.sitters.length === 1 && spoken && things.every((t) => t.spoken) && !missing(now, 'button') && s.sitters[0]!.name, dud: s.dud === 'button',
    to: s.deals.findLast((d) => d.gave.includes('button'))?.who, mud: has(s, 'mud') && !spoken, junk: things.length > 0 && !s.table.some((x, i) => x && useful(s, x.kind) && kept(s, i)),
  });
}
/** There was no room for the second thing that somebody had brought. */
export const falls = (s: Bazaar, kind: Kind): TaleData => yes({
  sitter: missing(s, kind)?.name, alive: alive(kind), loud: !alive(kind) && GOODS[kind].is.includes('loud'), dud: s.dud === kind, button: has(s, 'button'),
});
/** Nothing has gone there for an hour, which began with the beat `from`. */
export function still(s: Bazaar, tended: boolean, from: number): TaleData {
  const all = [...new Set(s.table.flatMap((t) => (t ? [GOODS[t.kind].say] : [])))];
  const mine = s.table.find((t) => t?.mine);
  return { what: [all.slice(0, -1).join(', '), all.at(-1)].filter(Boolean).join(' and '), ...yes({ alone: !tended, mine: mine && GOODS[mine.kind].say, goat: s.table.some((t) => t?.kind === 'goat' && t.since <= from), sitter: s.sitters.find((x) => x.since <= from)?.name }) };
}
/** Somebody goes, and has got nothing. */
export function goes(s: Bazaar, g: Guest): TaleData {
  const there = s.table.flatMap((t, i) => (t && fits(s, t.kind, g.want) ? [{ kind: t.kind, kept: awaited(s, i) }] : []));
  const open = there.find((t) => !t.kept);
  return yes({
    had: g.want !== 'any' && open && GOODS[open.kind].say, sitter: !open && there.length > 0 && s.sitters.length === 1 && s.sitters[0]!.name,
    back: g.because !== '' && g.has !== '', has: g.has !== '' && GOODS[g.has].say, more: there.length === 0 && g.has !== '' && g.more !== '' && GOODS[g.more].say, empty: g.has === '', dud: g.has !== '' && g.has === s.dud,
  });
}
/** These have gone while whoever looks at the table was on another page. */
export function meanwhile(s: Bazaar, left: Bazaar['away']['left']): TaleData {
  const pair = left.flatMap((a) => left.filter((b) => a !== b && b.has !== '' && a.want !== 'any' && fits(s, b.has, a.want)).map((b) => ({ one: a.name, other: b.name, has: GOODS[b.has as Kind].say })))[0];
  return yes({ ...pair, several: left.length > 1, brought: left[0]!.has !== '' && GOODS[left[0]!.has as Kind].say });
}
/** What somebody sat waiting for has been given to somebody else. */
export const loses = (x: Sitter, kind: Kind, before: Sitter['lost'], pays: boolean): TaleData => yes({ key: x.key, times: x.lost!.n, same: before?.kind === kind, pays });
/** What it is that they lack, of all they came for: of two sharp things one can be there. */
export const lacks = (s: Bazaar, { wants }: Sitter) => {
  const met = covered(s, wants);
  return met === wants.length ? undefined : wants.find((_, i) => covered(s, wants.filter((__, j) => j !== i)) === met);
};
/** Somebody gets up without what they came for. */
export const without = (s: Bazaar, x: Sitter): TaleData => (complete(s, x) ? {} : yes({
  key: x.key, went: x.lost && GOODS[x.lost.kind].say, to: x.lost?.to, missing: x.wants.length - covered(s, x.wants), all: x.wants.length,
}));
/** Who came for the same before, and how that ended. */
export const last = (s: Bazaar, ctx: Ctx, x: Pick<Sitter, 'key' | 'name'>): TaleData => {
  const was = s.before[x.key];
  // Nobody is said to have written who has been buried since. The late are another matter.
  return was && was.who !== x.name && (x.key === 'ghost' || lives(s, ctx, was.who)) ? { last: was.who, how: was.how } : {};
};
/** Somebody has come to pay for what they were given for nothing. */
export const pays = (s: Bazaar, has: Kind, more: Kind | '', road: Road): TaleData => ({
  ...around(s), ...yes({ brings: GOODS[has].say, extra: more !== '' && GOODS[more].say, village: road === 'village' }),
});
/** One thing has led to another so many times for this one. */
export const chain = (s: Bazaar, g: Guest): TaleData => ({
  ...around(s), ...yes({ [g.road]: true, same: g.has === g.first, turns: g.turns, count: COUNT[g.turns!] ?? 'a great many' }),
  n: NTH[g.turns!] ?? 'umpteenth',
});
/** Something was found on the road that had been left there. */
export const found = (kind: Kind): TaleData => yes({ smell: kind === 'smell', alive: alive(kind) });
/** The village has buried so many since the last time. */
export const buried = (s: Bazaar, ctx: Ctx, n: number): TaleData => yes({ flowers: has(s, 'flowers'), none: !has(s, 'flowers'), several: n > 1, winter: ctx.world('winter', false) && !has(s, 'flowers'), smell: has(s, 'smell') });
/** Another fashion. `out` and `into` are what the last one was about. */
export const turned = (s: Bazaar, out: Kind | '', into: Kind | ''): TaleData => yes({
  back: s.rage === out, was: s.dud === into, lies: s.dud !== '' && has(s, s.dud), ready: s.rage !== '' && has(s, s.rage), town: s.roads.includes('town') && s.shut !== 'town',
});
/** Whoever had come for the player has gone. */
export const unheard = (s: Bazaar, g: Guest): TaleData => {
  if (isWay(g.yours)) return { ...around(s), [g.yours]: 1 };
  const by = s.table.find((t) => t && s.known.includes(t.kind) && leads(t.kind, g.yours as Quality, s.nail?.lot, s.signs.up));
  return { ...around(s), ...yes({ by: by && GOODS[by.kind].say, has: g.has !== '' && GOODS[g.has].say }) };
};
/** They are back with what they were given something for. `sitter` has been waiting for the present. */
export const shown = (back: Kind, sitter: Sitter | undefined): TaleData => yes({ alive: alive(back), sitter: sitter?.name });
/** One thing has eaten another, for which `sitter` had been waiting. */
export const eats = (eater: Kind, food: Kind, sitter: Sitter | undefined): TaleData => yes({ pair: `${eater} ${food}`, sitter: sitter?.name });
/** Whoever sits there and has less of what they need than they would with this. */
export const missing = (s: Bazaar, kind: Kind): Sitter | undefined => s.sitters.find((x) => covered(s, x.wants, -1, kind) > covered(s, x.wants));
