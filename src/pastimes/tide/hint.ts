import type { Hint } from '../hint.ts';
import { HELD, NONE, road, ROOM, SPACE, TAKES, tideNo, WHERE, type Tide } from './rules.ts';
import { N, W } from './water.ts';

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
/** A corner beside the river that would make a pool. */
const POND = [4 * W + 3, 4 * W + 4, 3 * W + 3];

export const hint: Hint<Tide> = {
  play(s, _, call) {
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
      case 'turn': return s.bucket.length >= 3 ? heap(pick(s, '@low')) : dig(pick(s, '@bar'));
      case undefined: break;
      default: return undefined;
    }
    if (s.waits) return { key: 'see' };
    if (s.drawn) return write(s);
    if (s.path > 0) return dig(s.spot + W);
    if (s.glint) return dig(s.lies);
    const way = road(s).filter((i) => i >= W && i < N - W);
    const block = way.find((i) => s.water[i]! < 3);
    if (block !== undefined && s.story < 2) return dig(block);
    if (s.bell === HELD) return to('bell', pick(s, '@bar'));
    if (s.door === HELD) return to('door', way.find((i) => i >= 9 * W)!);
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
