import type { Hint } from '../hint.ts';
import { DEEP, MIDDLE, OURS, WIDE, type Order } from './fight.ts';
import { beside, choosing, laid, pleased, seating, thought, trouble, whole } from './supper.ts';
import { arranged, against, lastOf, nightArg, recalled, skirmish, willful, type Past, type Skirmish, type Spot } from './rules.ts';

/** For the boredom test alone: somebody who goes through a lost fight until it is won, and does not stand twice alike. */

type Move = NonNullable<ReturnType<Hint<Skirmish>['play']>>;

/** Line-ups worked out so far, by the fight they were worked out for. */
const known = new Map<string, Spot[] | undefined>();

function lot(seed: number): (n: number) => number {
  let x = seed | 1;
  return (n) => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return (x >>> 8) % n;
  };
}

/** Changes one word or one place at a time first, and starts afresh only when that leads nowhere. */
function workOut(s: Skirmish, past: Past): Spot[] | undefined {
  const key = JSON.stringify([past, s.people, s.acts.length, s.taken]);
  if (against(s, past)) return s.line;
  if (known.has(key)) return known.get(key);
  const roll = lot(past.id * 7919 + 13);
  const word = <T>(all: readonly T[]) => all[roll(all.length)]!;
  const any = (): Order => ({ if: word(s.checks), do: word(s.acts), else: word(s.acts) });
  const free = (line: readonly Spot[]) => {
    for (;;) {
      const [x, y] = [roll(WIDE), OURS + roll(DEEP - OURS)];
      if (!(x === MIDDLE && y === DEEP - 1) && !line.some((p) => p.on && p.x === x && p.y === y)) return { x, y };
    }
  };
  const wins = (line: readonly Spot[]) => against(s, past, line);
  let found: Spot[] | undefined;
  for (let i = 0; i < 2500 && !found; i++) {
    let line: Spot[] = s.line.map((p) => ({ ...p }));
    if (i < 500) for (let k = 0; k <= i / 170; k++) {
      const p = line[roll(line.length)]!;
      if (roll(2) === 0 || !p.on) Object.assign(p, free(line), { on: true });
      else p.order = { ...p.order, ...word([{ if: word(s.checks) }, { do: word(s.acts) }, { else: word(s.acts) }]) };
    }
    else line = s.line.reduce<Spot[]>((all, _) => [...all, { on: true, ...free(all), order: any() }], []);
    if (wins(line)) found = line;
  }
  if (known.size > 200) known.clear();
  known.set(key, found);
  return found;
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

/** Evenings on which somebody asks what theirs would like before they have seen what there is to it. */
const EVENINGS = 5;

export const hint: Hint<Skirmish> = {
  known: ['wishes', 'enough', 'rest'],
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
    if (s.phase === 'quiet' && !s.wishes && (s.wished ?? EVENINGS) < EVENINGS && s.clans.every((c) => !c.past || c.past.far || against(s, c.past)) && skirmish.deeds.wishes!.can(s, {}, ctx)) return { key: 'wishes' };
    const last = lastOf(s);
    const lost = last && last.result.held === last.far ? last : undefined;
    const goal = lost && workOut(s, lost);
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
