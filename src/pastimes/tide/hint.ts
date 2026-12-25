import type { Hint } from '../hint.ts';
import { ahead, front, type March } from './march.ts';
import { carried, isBlind, isLying } from './post.ts';
import { crowds, IN, near, OUT, outward, speaker, STEP, wants, whole } from './off.ts';
import { HELD, isHeld, NONE, road, ROOM, SPACE, TAKES, tideNo, WHERE, type Tide } from './rules.ts';
import { N, SEA, W } from './water.ts';

const pick = (s: Tide, key: string) => WHERE[key]!.pick(s, NONE);
const to = (key: string, i: number) => (i >= 0 && i < N - W ? { key, args: { at: `c${i}` } } : undefined);
/** Goes along the line on the sand or covers it up, whichever the bucket is nearer to, and gets the bucket ready for it. */
function write(s: Tide) {
  const need = TAKES[s.signs]!;
  if (s.whole) return s.bucket !== '' ? to('heap', SPACE.find((i) => i !== s.stone)!) : to('dig', pick(s, '@high'));
  const cells = [10, 11, 12, 13].flatMap((y) => [1, 2].map((x) => y * W + 2 * s.signs + x));
  const digs = s.along.length > 0 || (s.across.length === 0 && s.signs % 2 === 0);
  const left = need - (digs ? s.along : s.across).length;
  const next = cells.find((i) => i !== s.stone && !s.along.includes(i) && !s.across.includes(i))!;
  if (digs) return ROOM - s.bucket.length >= left ? to('dig', next) : to('heap', pick(s, '@low'));
  return s.bucket.length >= left ? to('heap', next) : to('dig', pick(s, '@high'));
}
const apart = (a: number, b: number) => Math.max(Math.abs((a % W) - (b % W)), Math.abs(Math.floor(a / W) - Math.floor(b / W)));
/** How good a way it is for those who cross: 0 gets there, and the sea does not come in over it meanwhile. */
function trouble(s: Tide, m: March): number {
  const { way, end, has } = ahead(s);
  const missed = m.via >= 0 && !has;
  const wet = m.cast === 'boots' && way.some((i) => i >= 12 * W);
  return end === 'home' && !wet ? 0 : 1 + Math.min(...way.filter((i) => i < 12 * W || m.cast === 'feet').map((i) => apart(i, missed ? m.via : m.to))) * 40 + Math.min(way.length, 39) + (missed ? 400 : 0);
}
/** Clears the way for whoever is crossing, a spadeful at a time: the one that helps most, as far as one can see. */
function lead(s: Tide, m: March) {
  if (m.turns === 0) {
    // One finger ahead of it, at whatever is in its way.
    const halted = m.halts && front(m) < SEA && s.bucket !== '' ? front(m) : -1;
    return s.touched === m.to ? (halted >= 0 ? to('heap', halted) : undefined) : to(s.bucket.length < ROOM ? 'dig' : 'heap', m.to);
  }
  const now = trouble(s, m);
  if (now === 0) return m.walks ? undefined : { key: 'march' };
  const { way } = ahead(s);
  const near = new Set(way.flatMap((i) => [i, i + W, i + 1, i - 1, i - W]).filter((i) => i >= W && i < SEA && i !== s.stone));
  let [most, deed] = [now, undefined as { key: 'dig' | 'heap'; at: number } | undefined];
  for (const at of near) for (const [key, by] of [['heap', 60], ['dig', -60]] as const) for (const n of [1, 2]) {
    const [ground, water] = [[...s.ground], [...s.water]];
    ground[at] = ground[at]! + by * n;
    water[at] = Math.max(0, water[at]! - by * n * Number(water[at]! > 0 || by > 0));
    const then = trouble({ ...s, ground, water }, m) + n * 2;
    if (then < most) [most, deed] = [then, { key, at }];
  }
  // Nobody finds the way every time, and nobody looks for it for ever.
  if (!deed || s.t > m.next - 60) return m.walks ? undefined : { key: 'march' };
  if (deed.key === 'dig') return s.bucket.length < ROOM ? to('dig', deed.at) : to('heap', pick(s, '@high'));
  return s.bucket !== '' ? to('heap', deed.at) : to('dig', pick(s, '@high'));
}
/** How far a letter is from where it is to go: 0 gets there. */
function astray(s: Tide): number {
  const { way, end } = carried(s);
  const { to, via } = s.post!;
  const at = to === 'sea' ? -1 : s.folk[end === 'missed' ? via || to : to]?.at ?? -1;
  return end === 'there' ? 0 : (end === 'read' ? 300 - way.length * 5 : 0) + (at < 0 ? 0 : Math.min(...way.map((i) => 20 * apart(i, at) + Math.abs((i % W) - (at % W)) + Math.abs(Math.floor(i / W) - Math.floor(at / W))))) + 5;
}
/** Whether anything would come of its going wrong once more: after some of that less is asked for. */
const isWorth = (s: Tide): boolean => { const { tries, to, via, shun } = s.post!; return tries < 3 || isBlind(s.post) || (to !== 'sea' && (via !== '' || shun.length > 0)); };
/** Puts something in the way of a parcel that holds, or takes it out of it: where there are roots already a spadeful is enough, and else they are fetched. */
function holds(s: Tide, now: number) {
  let [most, at] = [now, -1];
  const cells = carried(s).way.filter((i) => i >= W && i < SEA);
  for (const i of [...cells, ...s.firm.keys()].filter((i) => i !== s.stone && !(s.folk.heron && apart(i, s.folk.heron.at) <= 2))) {
    if (!cells.includes(i) && !isHeld(s, i)) continue;
    const firm = [...s.firm];
    firm[i] = firm[i]! > 0 ? 0 : 1;
    const then = astray({ ...s, firm }) + (firm[i] > 0 && s.reeds[i]! < 2 ? 2 : 1);
    if (then < most) [most, at] = [then, i];
  }
  // It can feel a hole.
  let deep = -1;
  for (const i of new Set(cells.flatMap((i) => [i, i + 1, i - 1, i + W]))) if (i >= W && i < SEA && !isHeld(s, i)) {
    const ground = [...s.ground];
    ground[i] = Math.max(10, ground[i]! - 60);
    const then = astray({ ...s, ground }) + 1;
    if (then < most) [most, deep] = [then, i];
  }
  if (deep >= 0) return s.bucket.length < ROOM ? to('dig', deep) : { key: 'tip' };
  if (at < 0) return isWorth(s) ? { key: 'send' } : undefined;
  if (isHeld(s, at)) return s.bucket.length < ROOM ? to('dig', at) : { key: 'tip' };
  if (s.reeds[at]! >= 2) return s.bucket !== '' ? to('heap', at) : { key: 'fill' };
  if (s.bucket.endsWith('r')) return to('heap', at);
  return s.bucket.length < ROOM ? to('dig', pick(s, '@reeds')) : { key: 'tip' };
}
/** Shapes the ground for a letter, a spadeful at a time: the one that helps most, as far as one can see. Whoever sees none lets it go, and sees what becomes of it. */
function mail(s: Tide) {
  const now = astray(s);
  if (now === 0) return { key: 'send' };
  // Somebody has put roots down somewhere and is about to cover them up.
  const begun = isBlind(s.post) && s.touched >= 0 && s.touched < SEA && s.reeds[s.touched]! >= 2 && !isHeld(s, s.touched) && carried(s).way.includes(s.touched) && s.dug.at !== s.touched;
  if (begun) return s.bucket !== '' ? to('heap', s.touched) : { key: 'fill' };
  // Nobody looks at it anew every second.
  if (s.t % 8 !== 0) return undefined;
  if (isBlind(s.post)) return holds(s, now);
  const { way } = carried(s);
  let [most, deed] = [now, undefined as { key: 'dig' | 'heap'; at: number } | undefined];
  for (const at of new Set(way.flatMap((i) => [i, i + 1, i - 1]))) if (at >= W && at < SEA && at !== s.stone) for (const [key, by] of [['heap', 60], ['dig', -60]] as const) for (const n of [1, 2]) {
    const ground = [...s.ground];
    ground[at] = Math.max(10, ground[at]! + by * n);
    const then = astray({ ...s, ground }) + n;
    if (then < most) [most, deed] = [then, { key, at }];
  }
  if (!deed) return isWorth(s) ? { key: 'send' } : undefined;
  if (deed.key === 'dig') return s.bucket.length < ROOM ? to('dig', deed.at) : { key: 'tip' };
  return s.bucket !== '' ? to('heap', deed.at) : { key: 'fill' };
}
/** Somebody is the sea: up until it is near enough, down again before anybody has wet feet, and out when all have been. */
function fillsIn(s: Tide) {
  const { off } = s;
  // Each tells it something else, by where the first of them stood.
  if (off.bare) return { key: 'ask', args: { how: ['mine', 'stick', 'call'][off.who[0] ? off.who[0].at % 3 : 0]! } };
  const x = speaker(s);
  const by = outward(s) ? -5 : !x ? (crowds(s) ? -2 : 0) : !near(s, x) ? (s.ground[x.by]! > off.level + 30 ? 5 : 2) : s.water[x.at]! > x.damp[0] + 2 ? -1 : 0;
  const to = Math.max(OUT, Math.min(IN, Math.round(off.level / STEP) * STEP + by * STEP));
  return to === off.level ? undefined : { key: 'pull', args: { to: String(to) } };
}
/** A corner beside the river that would make a pool. */
const POND = [4 * W + 3, 4 * W + 4, 3 * W + 3];

export const hint: Hint<Tide> = {
  play(s, ctx, call) {
    if (s.off.on) return fillsIn(s);
    if (call?.key === 'knock') return s.t % 7 === 0 ? undefined : { key: 'letin' };
    if (wants(s) && !s.drawn && s.choice === '' && (s.off.begun || ctx.ennui >= whole(s))) return { key: 'fillin', args: { what: 'sea' } };
    const room = s.bucket.length < ROOM;
    const dig = (i: number) => (room ? to('dig', i) : to('heap', pick(s, '@low')));
    const heap = (i: number) => (s.bucket !== '' ? to('heap', i) : to('dig', pick(s, '@high')));
    switch (call?.key) {
      case 'waits': return { key: 'see' };
      case 'sign': return write(s);
      case 'glint': return dig(s.lies);
      case 'broke': return heap(s.broke);
      case 'choked': return dig(pick(s, '@bar'));
      case 'nest': return heap(pick(s, '@nest'));
      case 'rain': return heap(pick(s, '@low'));
      case 'dammed': return dig(pick(s, '@quick'));
      case 'ready': return lead(s, s.march!);
      case 'posted': return isLying(s) ? mail(s) : undefined;
      case 'turn': return s.bucket.length >= 3 ? heap(pick(s, '@low')) : dig(pick(s, '@bar'));
      case undefined: break;
      default: return undefined;
    }
    if (s.waits) return { key: 'see' };
    if (s.drawn) return write(s);
    if (s.path > 0) return dig(s.spot + W);
    if (s.glint) return dig(s.lies);
    if (s.march && s.march.at >= 0) {
      const way = lead(s, s.march);
      if (way) return way;
    }
    if (isLying(s)) {
      const way = mail(s);
      if (way) return way;
    }
    const way = road(s).filter((i) => i >= W && i < N - W);
    const block = way.find((i) => s.water[i]! < 3);
    if (block !== undefined && s.story < 2) return dig(block);
    if (s.bell === HELD) return to('bell', pick(s, '@bar'));
    if (s.door === HELD) return to('door', way.find((i) => i >= 9 * W)!);
    if (s.stick === HELD) return to('stick', pick(s, '@bar'));
    if (s.stone === HELD) return to('stone', pick(s, '@low'));
    // Nobody moves the whole shore in one tide.
    if (s.t % 96 > 40 || tideNo(s) % 2 === 1) return undefined;
    if (s.story >= 5 && !s.met.includes('heron')) {
      const dry = POND.find((i) => s.water[i]! < 30);
      if (dry !== undefined) return dig(dry);
    }
    if (s.story >= 6 && !s.met.includes('swan')) {
      if (s.gull >= 0) return heap(s.gull);
    }
    if (s.story >= 12 && !s.met.includes('eel')) {
      const low = way.reduce((a, b) => (s.water[b]! < s.water[a]! ? b : a));
      if (s.water[low]! < 14) return dig(low);
    }
    return undefined;
  },
};
