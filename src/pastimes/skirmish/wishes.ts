import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { DEEP, MIDDLE, OURS, WIDE, type Act } from './fight.ts';
import { makeRoom } from './keeps.ts';
import type { Skirmish, Spot } from './rules.ts';
import { onestep } from './study.ts';
import { own } from './supper.ts';
import { tell } from './tongue.ts';
import { from } from '../tongue.ts';

/**
 * Once nobody gets in any more, yours say how they would really like to stand, several of them at once, and everybody is still to be kept out. What they wish for is read off a line-up
 * that has been found to do so before anybody is asked: there is always an answer, and never one that a single change brings about.
 */
export type Kind = 'bed' | 'back' | 'front' | 'peace' | 'busy' | 'shoe' | 'beside' | 'apart';
export interface Wish {
  seat: number;
  /** Whose it is. Whoever stands there by now may be somebody else, with other wishes. */
  who: string;
  kind: Kind;
  /** Whom it is about. */
  of?: number;
}
export interface Wishes {
  all: Wish[];
  /** A line-up in which all of them come true and nobody gets in. */
  way: Spot[];
}

/** So many bands have to have been here, and so many of yours can be told something, before there is anything to it. */
const BANDS = 3;
const FOLK = 3;
/** So many wishes the first time, and one more each time that all of them have come true. */
const FEW = 3;
/** Of a hundred ways to give everybody what they want without a thought for the candle, so many should keep everybody out: fewer each time, since whoever does think finds one much sooner. */
const AIMS = [10, 4, 2, 0] as const;
const NEAR = 0.02;
/** Line-ups that are looked for, changes that are tried until one of them is enough, changes after that, and ways that are tried to see how hard it is. */
const WAYS = 6;
const CLIMBS = 180;
const STEPS = 60;
const NAIVE = 80;
/** Changes that are tried where the others have thought of something and the answer is none any more. */
const MENDS = 500;

type Roll = (n: number) => number;
type Holds = (line: readonly Spot[]) => boolean;
/** How many bands there are, and how many of them would be kept out by this line-up. Whoever wants no less than `least` need not hear more than that there are fewer. */
export interface Kept {
  all: number;
  of(line: readonly Spot[], least?: number): number;
}
const every = (kept: Kept): Holds => (line) => kept.of(line, kept.all) === kept.all;

const words = ({ if: check, do: then, do2, else: otherwise }: Spot['order']): Act[] => [then, ...(do2 ? [do2] : []), ...(check === 'always' ? [] : [otherwise])];
const RULES: Record<Kind, (p: Spot, q: Spot | undefined) => boolean> = {
  bed: (p) => !p.on,
  back: (p) => p.on && p.y === DEEP - 1,
  front: (p) => p.on && p.y === OURS,
  peace: (p) => p.on && !words(p.order).includes('shove'),
  busy: (p) => p.on && !words(p.order).includes('wait'),
  shoe: (p) => p.on && words(p.order).includes('throw'),
  beside: (p, q) => p.on && !!q?.on && Math.abs(p.x - q.x) + Math.abs(p.y - q.y) === 1,
  apart: (p, q) => p.on && !!q?.on && Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) > 1,
};
export const comesTrue = (line: readonly Spot[], { seat, kind, of }: Wish): boolean => RULES[kind](line[seat]!, of === undefined ? undefined : line[of]);
/** Completes “Moss …”, as long as it has not come true, and once it has. */
const SAY: Record<Kind, { wants: (of: string) => string; has: (of: string) => string }> = {
  bed: { wants: () => 'would like to go to bed.', has: () => 'has gone to bed, and is asleep already.' },
  back: { wants: () => 'would like to stand in the last row, where it is warm.', has: () => 'stands in the last row, and has warm hands.' },
  front: { wants: () => 'would like to stand in the first row, for once.', has: () => 'stands in the first row, and hopes that somebody has seen it.' },
  peace: { wants: () => 'would rather not be told to shove anybody.', has: () => 'has nobody to shove, and has put both hands away.' },
  busy: { wants: () => 'would rather not be told to wait.', has: () => 'has been told all sorts of things, and not to wait.' },
  shoe: { wants: () => 'would like to be told to throw a shoe.', has: () => 'has taken one shoe off, just in case.' },
  beside: { wants: (of) => `would like to stand right beside ${of}, or before, or behind.`, has: (of) => `is standing with ${of}. Neither has said anything about it.` },
  apart: { wants: (of) => `would rather not stand next to ${of}, not even across a corner.`, has: (of) => `cannot hear ${of} from there.` },
};
const nameOf = (s: Skirmish, seat: number) => s.people[seat]!.name.replace(/^The /, 'the ');
export const sayWish = (s: Skirmish, w: Wish): string => SAY[w.kind][comesTrue(s.line, w) ? 'has' : 'wants'](w.of === undefined ? '' : nameOf(s, w.of));
export const wishOf = (s: Skirmish, seat: number): Wish | undefined => s.wishes?.all.find((w) => w.seat === seat);
export const granted = (s: Skirmish, line: readonly Spot[] = s.line): number => (s.wishes?.all ?? []).filter((w) => comesTrue(line, w)).length;

/** Those who can be told something. The others have never wished for anything out loud. */
const folk = (s: Skirmish): number[] => s.people.flatMap(({ trait }, i) => (trait === 'goat' || own(trait) ? [] : [i]));
/** Whether they have something to wish for: whoever has been here is kept out, and there are enough on both sides. */
export const content = (s: Skirmish, kept: Kept): boolean => kept.all >= BANDS && folk(s).length >= FOLK && every(kept)(s.line);

const clone = (line: readonly Spot[]): Spot[] => line.map((p) => ({ ...p, order: { ...p.order } }));
const CELLS = [...Array(WIDE * (DEEP - OURS)).keys()].map((c) => ({ x: c % WIDE, y: OURS + Math.floor(c / WIDE) })).filter(({ x, y }) => x !== MIDDLE || y !== DEEP - 1);
/** Somebody is put there, and whoever stood there takes the place that is left. */
function move(line: Spot[], seat: number, to: { x: number; y: number }) {
  const p = line[seat]!;
  const other = line.find((q) => q !== p && q.on && q.x === to.x && q.y === to.y);
  if (other) p.on ? Object.assign(other, { x: p.x, y: p.y }) : (other.on = false);
  Object.assign(p, to, { on: true });
}
/** The same line-up but for one word or one place. */
function nudged(s: Skirmish, told: readonly number[], line: readonly Spot[], roll: Roll): Spot[] {
  const next = clone(line);
  const seat = roll(next.length);
  const p = next[seat]!;
  const what = roll(8);
  if (what === 0 && next.filter((q) => q.on).length > 1) p.on = false;
  else if (what < 5 || !p.on || !told.includes(seat)) {
    move(next, seat, CELLS[roll(CELLS.length)]!);
    makeRoom(s.people, next, seat);
  }
  else if (what === 5) p.order.if = s.checks[roll(s.checks.length)]!;
  else p.order[what === 6 ? 'do' : 'else'] = s.acts[roll(s.acts.length)]!;
  return next;
}
/** Everybody is given what they want on the spot, and nobody thinks of the candle. */
function indulged(s: Skirmish, all: readonly Wish[], roll: Roll): Spot[] | undefined {
  const line = clone(s.line);
  for (const w of all) {
    if (comesTrue(line, w)) continue;
    const p = line[w.seat]!;
    const others = (not: Act) => s.acts.filter((a) => a !== not);
    const swap = (not: Act) => { for (const part of ['do', 'do2', 'else'] as const) if (p.order[part] === not) p.order[part] = others(not)[roll(s.acts.length - 1)]!; };
    if (w.kind === 'bed') p.on = false;
    else if (w.kind === 'peace') swap('shove');
    else if (w.kind === 'busy') swap('wait');
    else if (w.kind === 'shoe') p.order.do = 'throw';
    else {
      const there = CELLS.filter((c) => RULES[w.kind]({ ...p, ...c, on: true }, w.of === undefined ? undefined : line[w.of]));
      if (there.length > 0) move(line, w.seat, there[roll(there.length)]!);
    }
  }
  return all.every((w) => comesTrue(line, w)) ? line : undefined;
}
/** What is so in this line-up and not in the one that there is, one thing for each of so many. Whoever is in bed there wants nothing else. */
function readOff(s: Skirmish, told: readonly number[], way: readonly Spot[], many: number, roll: Roll): Wish[] {
  const all: Wish[] = [];
  const left = [...told];
  while (left.length > 0 && all.length < many) {
    const tired = left.findIndex((i) => !way[i]!.on && s.line[i]!.on);
    const [seat] = left.splice(tired >= 0 ? tired : roll(left.length), 1) as [number];
    const who = s.people[seat]!.name;
    const could = (Object.keys(RULES) as Kind[]).flatMap((kind): Wish[] => (kind === 'beside' || kind === 'apart' ? s.people.flatMap((_, of) => (of === seat ? [] : [{ seat, who, kind, of }])) : [{ seat, who, kind }]))
      // Nobody wants to be with somebody who does not.
      .filter((w) => comesTrue(way, w) && !comesTrue(s.line, w) && !all.some((x) => x.of === seat && w.of === x.seat));
    if (could.length === 0) continue;
    // Each of them something else, as far as that goes.
    const often = (kind: Kind) => all.filter((x) => x.kind === kind).length;
    const least = Math.min(...could.map((w) => often(w.kind)));
    const kinds = [...new Set(could.map((w) => w.kind))].filter((kind) => often(kind) === least);
    const kind = kinds[roll(kinds.length)]!;
    const some = could.filter((w) => w.kind === kind);
    all.push(some[roll(some.length)]!);
  }
  return all;
}

/** So many of them go to bed, and the others make the best of it: one change after the other, for as long as it lets in no more than there were. Nothing where that leads nowhere. */
function without(s: Skirmish, told: readonly number[], beds: readonly number[], kept: Kept, roll: Roll): Spot[] | undefined {
  const rests = (line: readonly Spot[]) => beds.every((i) => !line[i]!.on);
  let way = clone(s.line);
  for (const i of beds) way[i]!.on = false;
  if (!way.some((p) => p.on)) return undefined;
  let n = kept.of(way);
  // Once nobody gets in it is changed further all the same, or it would be found by whoever only sends them to bed.
  // Where nobody goes to bed there is nothing else to tell it by, so it has to go further.
  const far = beds.length > 0 ? STEPS : CLIMBS;
  for (let i = 0, more = 0; i < CLIMBS && more < far; i++) {
    const next = nudged(s, told, way, roll);
    if (!rests(next)) continue;
    if (n === kept.all) more += 1;
    const m = kept.of(next, n);
    if (m >= n) [way, n] = [next, m];
  }
  return n === kept.all ? way : undefined;
}

/** Whether one word or one place is enough for all of it. Whoever is moved can be beside one and away from another at once. */
function atOnce(s: Skirmish, told: readonly number[], all: readonly Wish[], holds: Holds): boolean {
  for (const line of onestep(s, s.line, (i) => told.includes(i))) if (all.every((w) => comesTrue(line, w)) && holds(line)) return true;
  return false;
}

/** What they wish for, as hard as it should be by now, or nothing where there is no other way to stand. */
export function dreamt(s: Skirmish, ctx: Ctx, kept: Kept): Wishes | undefined {
  let salt = 9000;
  const roll: Roll = (n) => ctx.roll(salt++, n);
  const told = folk(s);
  const many = Math.min(told.length, FEW + (s.wished ?? 0));
  const aim = AIMS[Math.min(s.wished ?? 0, AIMS.length - 1)]! / 100;
  const holds = every(kept);
  let best: (Wishes & { off: number }) | undefined;
  // The fewer are left, the harder it is: first one goes to bed, and then one more or one fewer, by how hard that was.
  let beds = 1;
  for (let k = 0; k < WAYS; k++) {
    const left = [...told];
    const way = without(s, told, Array.from({ length: beds }, () => left.splice(roll(left.length), 1)[0]!), kept, roll);
    const all = way ? readOff(s, told, way, many, roll) : [];
    let won = 0;
    if (all.length > 1) for (let i = 0; i < NAIVE; i++) {
      const line = indulged(s, all, roll);
      won += Number(!!line && holds(line));
    }
    const share = won / NAIVE;
    // What is less than asked for is taken only where there is nothing else.
    const off = Math.abs(share - aim) + (many - all.length);
    if (way && all.length > 1 && (!best || off < best.off) && !atOnce(s, told, all, holds)) best = { all, way, off };
    if (best && best.off <= NEAR) break;
    beds = Math.max(0, Math.min(told.length - 1, beds + (way && share > aim ? 1 : -1)));
  }
  return best && { all: best.all, way: best.way };
}
/** The others come otherwise by now, or somebody else stands there: there has to be an answer still. Whoever wished for what cannot be had any more lets go of it. Returns their name. */
export function reconsider(s: Skirmish, ctx: Ctx, kept: Kept): string {
  const { wishes } = s;
  if (!wishes) return '';
  const holds = every(kept);
  const told = folk(s);
  let gone = '';
  const drop = (w: Wish | undefined) => { if (w) [wishes.all, gone] = [wishes.all.filter((x) => x !== w), w.who]; };
  for (const w of wishes.all) if (s.people[w.seat]?.name !== w.who || (w.of !== undefined && !s.people[w.of])) drop(w);
  // Whoever has come up since is not in it yet, and what somebody has on a card of their own is not the player's to change.
  wishes.way = clone(s.line.map((p, i) => ({ ...(wishes.way[i] ?? { ...p, on: false }), ...(!told.includes(i) && { order: p.order }) })));
  let salt = 9000;
  while (wishes.all.length > 0 && !(holds(wishes.way) && wishes.all.every((w) => comesTrue(wishes.way, w)))) {
    let way = wishes.way;
    for (let i = 0; i < MENDS && !holds(way); i++) {
      const next = nudged(s, told, i % 40 === 0 ? wishes.way : way, (n) => ctx.roll(salt++, n));
      if (wishes.all.every((w) => comesTrue(next, w))) way = next;
    }
    if (holds(way)) wishes.way = way;
    else drop(wishes.all.at(-1));
  }
  if (wishes.all.length === 0) s.wishes = null;
  return gone;
}

export const wishDeeds = (kept: (s: Skirmish) => Kept): Readonly<Record<string, DeedSpec<Skirmish>>> => ({
  wishes: {
    say: 'ask yours what they would like', handOnly: true, light: true,
    can: (s) => s.wished !== null && !s.wishes && s.phase !== 'fight' && content(s, kept(s)),
    act(s, _, ctx) {
      const all = dreamt(s, ctx, kept(s));
      if (all) s.wishes = all;
      s.heeded = true;
      tell(s, ctx, all ? 'wishes' : 'wishes-none', 9);
      if (all) for (const { kind } of all.all) ctx.first('rule', `wish-${kind}`);
      return true;
    },
  },
  enough: {
    say: 'leave it at that', handOnly: true, light: true,
    can: (s) => !!s.wishes && s.phase !== 'fight',
    act(s, _, ctx) {
      const n = every(kept(s))(s.line) ? granted(s) : 0;
      tell(s, ctx, 'wishes-enough', 7, { n, of: s.wishes!.all.length });
      s.wishes = null;
      return true;
    },
  },
});

const COUNT = ['none', 'one', 'both', 'all three', 'all four', 'all five', 'all six'];
export const wishTales: Readonly<Record<string, TaleSpec<Skirmish>>> = {
  'wishes-first': { so: (s) => !s.heeded && !s.wishes && s.wished === 0, say: [() => 'Nobody gets in here any more, and yours have noticed. They stand there with nothing to do, and one hears that some of them would really like to stand quite differently. Nobody has asked them what they would like.'] },
  wishes: { many: 'evenings on which yours were asked', say: [
    () => 'You have asked. For a while nobody would like anything. Then somebody would like something small, and after that it is hard to get a word in.',
    from(2, () => 'You have asked again, and they had been waiting for it. One of them has brought a list, and has been told that it is one thing each.'),
    from(3, () => 'You ask, and look at the ceiling while they think. They have got better at it.'),
    from(4, () => 'They would like something again, each of them something else, and all of it on one evening. Nobody has thought of the candle.'),
  ] },
  'wishes-none': { say: [() => 'You have asked, and they are quite content where they are. It is a little disappointing.'] },
  'wishes-granted': { many: 'evenings on which everybody had their way', say: [
    (d) => `They have what they wanted, ${COUNT[Number(d.n)] ?? 'all'} of them, on the same evening, and nobody gets in. It has gone round that one can ask you.`,
    (d) => `Everybody has got what they asked for, and the candle burns. ${d.who} says that it is not quite how they had imagined it. It is better, they say, but it is not quite how.`,
    (d) => `${d.who} has got it, and so have the others, and nobody gets in for all that. Somebody out there has begun to wish for something as well.`,
    from(4, (d) => `You have fitted them all in again. ${d.who} would like to know how you do it, and has not waited for the answer.`),
  ] },
  'wishes-enough': { many: 'evenings that were left at that', say: [
    (d) => (d.n === 0 ? 'You leave it at that. They say that it was only a thought, and look at their shoes.' : `You leave it at that. ${d.n === 1 ? 'One of them has' : `${String(['', '', 'Two', 'Three', 'Four', 'Five'][Number(d.n)] ?? 'Most')} of them have`} what they wanted, and the others say that they had not really meant it.`),
  ] },
  'wishes-gone': { many: 'wishes that were taken back', say: [
    (d) => `The others have thought of something, and ${d.who} has taken a wish back. It would not have done, as things are. ${d.who} says that it was not important.`,
    (d) => `${d.who} does not want it any more. It is out there that somebody has changed something, and not here.`,
  ] },
  'may-rest': { say: [() => 'Somebody has left a blanket by the wall, for whoever is to sleep in. There is only the one. Whoever has slept in is nothing in particular the next evening: neither afraid, nor stubborn, nor hungry.'] },
  rested: { say: [(d) => `${d.who} has slept in, and has come up without a single peculiarity, and does what the card says. The others keep looking.`] },
};
