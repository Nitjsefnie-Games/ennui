import type { Hint } from '../hint.ts';
import { DEEP, MIDDLE, OURS, WIDE } from './fight.ts';
import { beside, choosing, foes, laid, pleased, seating, thought, trouble, whole } from './supper.ts';
import { isKeep, makeRoom } from './keeps.ts';
import { arranged, against, lastOf, nightArg, recalled, skirmish, willful, type Past, type Skirmish, type Spot } from './rules.ts';

/** For the boredom test alone: somebody who goes through a lost fight until it is won, and does not stand twice alike. */

type Move = NonNullable<ReturnType<Hint<Skirmish>['play']>>;

/** Line-ups worked out so far, by the fight they were worked out for. */
const known = new Map<string, Spot[] | undefined>();

type Roll = (n: number) => number;
function lot(seed: number): Roll {
  let x = seed | 1;
  return (n) => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return (x >>> 8) % n;
  };
}

/** Evenings on which somebody asks what theirs would like before they have seen what there is to it. */
const EVENINGS = 5;
/** So many bands are worth keeping out all at once, and so many changes are tried for that. */
const BANDS = 3;
const TRIES = 300;

/** Somewhere where nobody stands. */
function free(line: readonly Spot[], roll: Roll): { x: number; y: number } {
  for (;;) {
    const [x, y] = [roll(WIDE), OURS + roll(DEEP - OURS)];
    if (!(x === MIDDLE && y === DEEP - 1) && !line.some((p) => p.on && p.x === x && p.y === y)) return { x, y };
  }
}
const word = <T>(all: readonly T[], roll: Roll): T => all[roll(all.length)]!;
/** The same line-up but for one word or one place. */
function changed(s: Skirmish, was: readonly Spot[], roll: Roll): Spot[] {
  const line = was.map((p) => ({ ...p }));
  const seat = roll(line.length);
  const p = line[seat]!;
  if (roll(2) === 0 || !p.on || isKeep(s.people[seat]!.trait)) {
    Object.assign(p, free(line, roll), { on: true });
    makeRoom(s.people, line, seat);
  } else p.order = { ...p.order, ...word([{ if: word(s.checks, roll) }, { do: word(s.acts, roll) }, { else: word(s.acts, roll) }], roll) };
  return line;
}
/** Remembers what has been worked out, and that there was nothing. */
function once(key: string, find: () => Spot[] | undefined): Spot[] | undefined {
  if (!known.has(key)) {
    if (known.size > 200) known.clear();
    known.set(key, find());
  }
  return known.get(key);
}

/** Changes one word or one place at a time first, and starts afresh only when that leads nowhere. */
function workOut(s: Skirmish, past: Past): Spot[] | undefined {
  if (against(s, past)) return s.line;
  return once(JSON.stringify([past, s.people, s.acts.length, s.taken]), () => {
    const roll = lot(past.id * 7919 + 13);
    for (let i = 0; i < 2500; i++) {
      let line: Spot[] = s.line;
      if (i < 500) for (let k = 0; k <= i / 170; k++) line = changed(s, line, roll);
      else line = s.line.reduce<Spot[]>((all, p, k) => [...all, isKeep(s.people[k]!.trait) ? { ...p, on: false } : { on: true, ...free(all, roll), order: { if: word(s.checks, roll), do: word(s.acts, roll), else: word(s.acts, roll) } }], []);
      if (against(s, past, line)) return line;
    }
    return undefined;
  });
}
/** Whoever has sent the last of them home looks at the flags, and goes on for a while until all of them are green. */
function workOutAll(s: Skirmish): Spot[] | undefined {
  const all = foes(s).flatMap((c) => (c.past && !c.past.far ? [c.past] : []));
  if (all.length < BANDS) return undefined;
  return once(JSON.stringify(['all', all.map((p) => p.id), s.people, s.acts.length, s.taken]), () => {
    const roll = lot(s.raids * 7919 + 17);
    const kept = (line: readonly Spot[]) => all.filter((p) => against(s, p, line)).length;
    let [line, n]: [readonly Spot[], number] = [s.line, kept(s.line)];
    for (let i = 0; i < TRIES && n < all.length; i++) {
      const next = changed(s, line, roll);
      const m = kept(next);
      if (m >= n) [line, n] = [next, m];
    }
    return n === all.length ? [...line] : undefined;
  });
}

function toward(s: Skirmish, goal: readonly Spot[]): Move | undefined {
  for (let i = 0; i < goal.length; i++) {
    const [is, to] = [s.line[i], goal[i]!];
    if (!is) continue;
    if (to.on !== is.on || (to.on && (to.x !== is.x || to.y !== is.y))) return { key: 'place', args: { who: `s${i}`, to: to.on ? `c${to.x}${to.y}` : 'wall' } };
    // The goat can be put somewhere. It cannot be told anything.
    if (!to.on || willful(s.people[i]!)) continue;
    for (const part of ['if', 'do', 'else'] as const)
      if (to.order[part] !== is.order[part] && (part !== 'else' || to.order.if !== 'always')) return { key: 'tell', args: { who: `s${i}`, what: `${part}:${to.order[part]}` } };
  }
  return undefined;
}

/** The chair with the fewest beside it who should not be. */
function chair(s: Skirmish): number {
  const { chairs, guests, no } = s.supper;
  const bad = (at: number) => beside(chairs, at).filter((g) => trouble(guests, no, g) !== '').length;
  return chairs.flatMap((g, i) => (g === -1 ? [i] : [])).reduce((a, b) => (bad(b) < bad(a) ? b : a));
}

export const hint: Hint<Skirmish> = {
  known: ['wishes', 'enough'],
  play(s, ctx, call) {
    if (seating(s)) return { key: 'seat', args: { chair: `h${chair(s)}` } };
    if (choosing(s)) return { key: 'snuffs', args: { who: [...pleased(s.supper), 'aunt'][s.raids % (pleased(s.supper).length + 1)]! } };
    if (laid(s)) return { key: 'serve' };
    if (s.phase === 'fight') return undefined;
    if (thought(s) && s.rush.length === 0 && !s.relit && ctx.ennui >= whole(s)) return { key: 'lay', args: { what: 'all' } };
    if (s.relit) return { key: 'look' };
    if (s.offer && s.phase === 'quiet') return { key: s.offer.trait === 'stranger' ? 'hat' : 'thank' };
    if (s.look && s.phase === 'edge') return { key: 'soup' };
    if (s.asked === 0 && s.phase === 'quiet' && s.banner !== 'light') return { key: 'all' };
    // Whoever has never been here is best got to know by letting them come.
    if (s.phase === 'edge' && !s.clans.find((c) => c.banner === s.banner)!.past) return { key: 'come' };
    // What yours would like keeps everybody out who has been here, so there is nothing else to work out.
    const wish = s.wishes && toward(s, s.wishes.way);
    if (wish) return wish;
    if (s.phase === 'quiet' && !s.wishes && (s.wished ?? EVENINGS) < EVENINGS && foes(s).every((c) => !c.past || c.past.far || against(s, c.past)) && skirmish.deeds.wishes!.can(s, {}, ctx)) return { key: 'wishes' };
    const last = lastOf(s);
    const lost = last && last.result.held === last.far ? last : undefined;
    const goal = lost ? workOut(s, lost) : s.phase === 'quiet' && (s.wished ?? 0) < EVENINGS ? workOutAll(s) : undefined;
    const next = goal && toward(s, goal);
    if (next) return next;
    if (s.phase === 'quiet') return call?.key === 'edge' ? undefined : { key: 'call' };
    const clan = s.clans.find((c) => c.banner === s.banner)!;
    // They have prepared for what they saw last. Anything else will do better.
    if (!lost && clan.beaten.length > 0 && !clan.past?.far) {
      const at = (id: number) => clan.met[id]?.at ?? 0;
      const night = recalled(s).reduce((a, b) => (at(b.id) < at(a.id) ? b : a));
      const move = { key: 'stand', args: { as: nightArg(night) } };
      if (JSON.stringify(arranged(s, night.line).filter((p) => p.on)) !== JSON.stringify(s.line.filter((p) => p.on)) && s.nights.length > 1) return move;
    }
    return { key: 'come' };
  },
};
