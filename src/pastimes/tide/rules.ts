import type { Args, Ctx, DeedSpec, Option, Part, Pastime, Touch, Value, Waiting } from '../../core/types.ts';
import { attend, hears, newVoice, type Voice } from '../tongue.ts';
import * as so from './occasion.ts';
import { befriended, friendDeeds, type Friend, isFriend } from './friend.ts';
import { asks, backAgain, IN, knocks, lateOff, noOff, offDeeds, offSenses, offSignals, peakOf, promised, stands, stood, tires, type Off } from './off.ts';
import { tales } from './tales.ts';
import { tasks } from './tasks.ts';
import { ahead, deeds as marching, front, marches, signals as heard, turnOf, TURNINGS, type March } from './march.ts';
import { awaits, deeds as posting, homely, posts, senses as addressed, signals as posted, unopened, type Post } from './post.ts';
import { tell, told } from './tongue.ts';
import { base, carve, flow, lay, N, run, SEA, TIDE, W, type Land } from './water.ts';

export { TIDE };
const FULL = TIDE / 2;
const SLOW = 12;
const LONG = 540;
/** How soon the first touch after an absence is felt, however slowly the water goes by then: twice this after a day. */
const NOTICE = 45;
const DAY = 86_400;
/** Seconds with nobody there after which the water slows, and after which whatever is new waits for them. */
const GONE = 1800;
const ALONE = 40;
/** Seconds after a touch in which a hand is there to be shown something. */
const LOOKING = 60;
/** Tides for which the story goes on with nobody there. */
const UNSEEN = 1;
const LOW = 120;
export const HIGH = [225, 225, 205, 225, 225, 252, 225] as const;
/** As high as it can. */
const TALL = 270;
/** A spadeful, and how many of them the bucket holds. */
const LOAD = 60;
export const ROOM = 6;
export const STEADY = 20;
const FLOOD = 24;
/** Tides in a year of the river, and how much more or less of it there is at the height of either. */
const YEAR = 136;
const MORE = 6;
export const NONE = -1;
export const HELD = -2;

export const KINDS = ['crab', 'heron', 'folk', 'swan', 'eel', 'beaver', 'otter'] as const;
export type Kind = (typeof KINDS)[number];

export interface Dweller {
  at: number;
  /** The tide it came, and how many in a row have not been to its liking. */
  since: number;
  sour: number;
  name: string;
  /** Who that is in pastime 2, or 0. */
  id: number;
  /** The moment at which a habit last dug there, for a nest. */
  cut?: number;
}

export interface Tide extends Land {
  /** Moments. */
  t: number;
  /** Tides of the story. It stands still while something waits to be shown. */
  story: number;
  /** The tide of the story on which something new was last shown. */
  news: number;
  /** The last tide of the story that somebody saw. */
  seen: number;
  /** What is waiting until a hand is here. */
  waits: string;
  hand: number;
  idle: number;
  slow: boolean;
  /** 1 wherever the last full tide stood. */
  salt: number[];
  spring: number;
  /** The tide on which it next rains in the hills. */
  rain: number;
  /** The tide on which the sea does not come in, or on which there is fog. */
  still: number;
  fog: number;
  /** One letter for each spadeful: s for sand, r for one with roots in it. */
  bucket: string;
  /** Where a hand was last. */
  touched: number;
  /** The first things a hand dug here, in order. */
  first: number[];
  /** Ground that is there to keep water out, newest first. */
  banks: { at: number; t: number }[];
  broke: number;
  isle: number;
  bell: number;
  rung: boolean;
  choked: boolean;
  /** Who lives here, who has ever, and who has been and gone. */
  folk: Partial<Record<Kind, Dweller>>;
  met: Kind[];
  tracks: Kind[];
  away: Partial<Record<Kind, number>>;
  /** What the ebb has left showing, and where. */
  glint: string;
  lies: number;
  found: string[];
  odd: string[];
  /** What has come ashore for an answer, where it is, and the tide on which it stops waiting for one. */
  choice: string;
  /** Whether it has been here before. */
  again: boolean;
  spot: number;
  until: number;
  /** Spadefuls still missing between the whale and the sea, once somebody has begun. */
  path: number;
  /** Whether it has been said that the reeds have taken everything. */
  over: boolean;
  /** Places there is a word for, and when each word was first explained. */
  names: string[];
  told: Record<string, number>;
  /** Where the hut stands, lived in or not. */
  hut: number;
  warned: number;
  /** Lines answered, whether there is one on the sand, and where a hand has gone along it or over it. */
  signs: number;
  drawn: boolean;
  along: number[];
  across: number[];
  /** The moment from which the next one may come. */
  next: number;
  /** The last line has been gone along to its end, and how many spadefuls are in the space under it. */
  whole: boolean;
  agreed: number;
  /** The last tide on which a habit dug there, and the next one that comes in as high as it can. */
  stirred: number;
  tall: number;
  /** What the otter has taken to float on. */
  raft: '' | 'bell' | 'door' | 'stone';
  /** Where a gull stands while there is no island, or none. */
  gull: number;
  /** How often each card, as `habit|name`, has dug this tide, the one the shore is getting used to, and for how many tides. */
  uses: Record<string, number>;
  rule: string;
  runs: number;
  /** Who crosses the shore in a later life. */
  march: March | null;
  voice: Voice;
  /** What the shore remembers of those who have gone. */
  past: Partial<Record<Kind, so.Past>>;
  /** Where the river came in before it moved over, the last place first. */
  beds: number[];
  /** What each of those who came ashore was answered the last time, or `none`. */
  did: Record<string, string>;
  /** Where somebody last dug, at which moment, and whether that was a habit. */
  dug: { at: number; t: number; habit: boolean };
  /** The day on which somebody else was the sea, and how it comes in since. */
  off: Off;
  /** Where the sea comes to, once it has been told to, as in `bell`. */
  stick: number;
  /** Whom somebody has sat beside for so long that it stays, and whether anybody has thought of that. */
  friend: Friend | null;
  sits: boolean;
  /** Letters that go down the river. */
  post?: Post;
  /** What a hand has done since the water was last out: `dig c40`, `stone`. To take that back is worth no ennui. */
  lately: string[];
}

const EVERY = Array.from({ length: N }, (_, i) => i);
const LAND = EVERY.filter((i) => i < SEA);
const NEAR: readonly (readonly number[])[] = EVERY.map((i) =>
  [i + W, i % W > 0 ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1, i - W].filter((j) => j >= 0 && j < N));
const row = (i: number) => Math.floor(i / W);
export const close = (a: number, b: number) => a >= 0 && b >= 0 && Math.abs((a % W) - (b % W)) <= 1 && Math.abs(row(a) - row(b)) <= 1;
export const tideNo = (s: Tide): number => Math.floor(s.t / TIDE);

/** How high the sea stands. */
export function sea(s: Tide, p = s.t % TIDE): number {
  if (s.off.on) return s.off.level;
  const n = tideNo(s);
  if (n === s.still) return LOW;
  const full = n === s.tall ? TALL : HIGH[n % HIGH.length]!;
  return stood(s, p, full, LOW, swells) ?? swells(p, TIDE, full);
}
/** In and out within so many moments, as far as `full`. */
function swells(p: number, long: number, full: number): number {
  const u = Math.min(p, long - p);
  return LOW + Math.floor(((full - LOW) * u * u * (3 * long - 4 * u) * 4) / long ** 3);
}
/** What it does at this moment. */
export function seaDoes(s: Tide): 'in' | 'out' | 'still' | 'away' {
  const p = s.t % TIDE;
  const [now, next] = [sea(s), sea(s, Math.min(TIDE, p + 3))];
  return now <= LOW + 4 && next <= LOW + 4 ? 'away' : next > now + 2 ? 'in' : next < now - 2 ? 'out' : 'still';
}
/** How much of a river there is: more for one half of its year and less for the other. */
function flows(n: number): number {
  const q = YEAR / 4;
  const p = n % YEAR;
  return STEADY + Math.trunc(((p < q ? p : p < 3 * q ? 2 * q - p : p - YEAR) * MORE) / q);
}
export const high = (s: Tide): boolean => tideNo(s) === s.rain && s.t % TIDE < FULL;
export const river = (s: Tide): number => flows(tideNo(s)) + (high(s) ? FLOOD : 0);

function settle(s: Tide, passes: number) {
  const level = sea(s);
  const more = river(s);
  for (let p = 0; p < passes; p++) {
    s.water[s.spring] = s.water[s.spring]! + more;
    run(s, level);
  }
}

/** Everything that runs out of a cell in one pass. */
function rush(s: Land, i: number): number {
  let all = 0;
  for (const j of NEAR[i]!) all += Math.max(0, i < j ? flow(s, i, j) : -flow(s, j, i));
  return all;
}

/** Room to work a road out in. The sea is no trouble to anybody. */
const HARD = new Int32Array(N);
const CLIMB = new Int32Array(N);
/** How hard a cell is to get through for whoever keeps to the water: shallow is bad, dry is worse, and high and dry is worst. */
const toil = (s: Tide, i: number) => (s.water[i]! > 0 ? 1000 - Math.min(900, s.water[i]!) : 1100 + s.ground[i]!);
/** The river's way from the spring to the sea: the one whose worst place is least bad, by the depth of the water or by what else is `hard`. */
export function road(s: Tide, hard = toil): number[] {
  for (let i = 0; i < SEA; i++) {
    HARD[i] = hard(s, i);
    CLIMB[i] = 9999;
  }
  // Up from the sea and down again, until nothing gets any easier.
  for (let on = true, k = 0; on && k < 24; k++) {
    on = false;
    for (let n = 0; n < SEA; n++) {
      const i = k % 2 === 0 ? SEA - 1 - n : n;
      const x = i % W;
      let least = CLIMB[i + W]!;
      if (x > 0 && CLIMB[i - 1]! < least) least = CLIMB[i - 1]!;
      if (x < W - 1 && CLIMB[i + 1]! < least) least = CLIMB[i + 1]!;
      if (i >= W && CLIMB[i - W]! < least) least = CLIMB[i - W]!;
      const c = (HARD[i]! > least ? HARD[i]! : least) + 1;
      if (c >= CLIMB[i]!) continue;
      CLIMB[i] = c;
      on = true;
    }
  }
  const way = [s.spring];
  for (let i = s.spring; i < SEA && way.length < 60;) {
    let to = -1;
    for (const j of NEAR[i]!) if ((to < 0 || CLIMB[j]! < CLIMB[to]!) && !way.includes(j)) to = j;
    if (to < 0) break;
    way.push((i = to));
  }
  return way;
}
/** The worst place on that way. */
export function bar(s: Tide, way: readonly number[] = road(s)): number {
  return way.filter((i) => i >= 2 * W && i < SEA).reduce((a, b) => (toil(s, b) > toil(s, a) ? b : a), way.find((i) => i >= 2 * W) ?? s.spring);
}

const best = (cells: readonly number[], score: (i: number) => number): number => {
  let at = -1;
  let most = 0;
  for (const i of cells) {
    const n = score(i);
    if (n > most) [at, most] = [i, n];
  }
  return at;
};
const dry = (s: Land, i: number) => s.water[i]! <= 2;
export const fresh = (s: Tide, i: number) => s.salt[i] === 0;
const pool = (s: Tide, i: number) => s.water[i]! >= 25 && fresh(s, i) && rush(s, i) < 12;

/** What a habit can call a place. A place is what it is, so its name goes with it when the water moves it. */
export const WHERE: Readonly<Record<string, { say: string; label: string; pick(s: Tide, it: number): number }>> = {
  '@it': { say: 'where it happened', label: '', pick: (_, it) => it },
  '@bar': { say: 'where the river runs shallowest', label: 'the bar', pick: (s) => bar(s) },
  '@end': { say: 'where the water stops', label: 'the end of it', pick: (s) => road(s).find((i) => i >= 2 * W && i < SEA && dry(s, i)) ?? NONE },
  '@side': { say: 'beside the river', label: '', pick(s) {
    const way = road(s);
    return best(LAND, (i) => (dry(s, i) && row(i) > 1 && i % W > 0 && i % W < W - 1 && NEAR[i]!.some((j) => !dry(s, j) && way.includes(j)) ? 2000 - s.ground[i]! + base(i) : 0));
  } },
  '@deep': { say: 'in the deepest water', label: 'the deep', pick: (s) => best(LAND, (i) => (s.salt[i] === 0 || row(i) < 12 ? s.water[i]! : 0)) },
  '@high': { say: 'on the highest ground by the water', label: 'the rise', pick: (s) => best(LAND, (i) => (dry(s, i) && i % W > 0 && i % W < W - 1 && row(i) > 1 && NEAR[i]!.some((j) => !dry(s, j)) ? s.ground[i]! - base(i) + 500 : 0)) },
  '@break': { say: 'where the bank last broke', label: 'the breach', pick: (s) => s.broke },
  '@low': { say: 'on the lowest part of the bank', label: 'the low bank', pick: (s) => best(LAND, (i) => (dry(s, i) && i % W > 0 && i % W < W - 1 && row(i) > 1 && NEAR[i]!.some((j) => pool(s, j)) ? 2000 - s.ground[i]! : 0)) },
  '@quick': { say: 'where it runs fastest', label: 'the race', pick: (s) => best(LAND, (i) => (row(i) > 1 && fresh(s, i) ? Math.floor((rush(s, i) * 100) / (s.water[i]! + 20)) : 0)) },
  '@reeds': { say: 'in the thickest reeds', label: 'the reeds', pick: (s) => best(LAND, (i) => (s.reeds[i]! >= 3 ? s.reeds[i]! * 40 + Math.min(200, s.water[i]!) : s.reeds[i]!)) },
  '@isle': { say: 'on the newest island', label: 'the island', pick: (s) => s.isle },
  '@gull': { say: 'where the gull stands', label: '', pick: (s) => s.gull },
  '@nest': { say: 'at the nest', label: '', pick: (s) => s.folk.swan?.at ?? NONE },
  '@hut': { say: 'by the hut', label: '', pick: (s) => s.folk.folk?.at ?? NONE },
  '@bell': { say: 'under the bell', label: '', pick: (s) => s.bell },
  '@front': { say: 'in front of the column', label: '', pick: (s) => (s.march && s.march.at >= 0 ? front(s.march) : NONE) },
  '@stick': { say: 'by the stick', label: '', pick: (s) => s.stick },
  '@column': { say: 'where the column is', label: '', pick: (s) => s.march?.at ?? NONE },
  '@hand': { say: 'where your hand was last', label: '', pick: (s) => s.touched },
};
const cellOf = (x: string) => (/^c\d+$/.test(x) ? Number(x.slice(1)) : NONE);
function place(s: Tide, args: Args, ctx: Ctx): number {
  const at = args.at ?? '';
  const i = WHERE[at] ? WHERE[at].pick(s, cellOf(ctx.subject)) : cellOf(at);
  return i < SEA ? i : NONE;
}
function named(s: Tide, ctx: Ctx, key: string) {
  if (!s.names.includes(key)) {
    s.names.push(key);
    ctx.first('place', key.slice(1));
  }
  // The first one gives way in the first minute, when there is enough to take in.
  if (key in s.told || (key === '@break' && s.story === 0)) return;
  s.told[key] = ctx.now;
  if (EXPLAINED.includes(key)) ctx.tell(`name-${key.slice(1)}`, 7);
}
/** Names that say too little by themselves. */
const EXPLAINED = ['@low', '@bar', '@high', '@break', '@quick'];
const CELLS: readonly Option[] = LAND.map((i) => ({ value: `c${i}`, say: 'there' }));
/** Nowhere, as long as there is nothing to put there. */
const at = (ready: (s: Tide) => boolean, not = '') => ({
  name: 'at',
  options: (s: Tide, forHabit: boolean): readonly Option[] => (forHabit
    ? s.names.filter((x) => x !== not).map((value) => ({ value, say: WHERE[value]!.say }))
    : ready(s) ? CELLS : []),
});
/** Whether a place is of the kind a name is for, though not the one it would pick. */
const LIKE: Readonly<Record<string, (s: Tide, i: number) => boolean>> = {
  '@low': (s, i) => dry(s, i) && NEAR[i]!.some((j) => pool(s, j)),
  '@end': (s, i) => dry(s, i) && NEAR[i]!.some((j) => !dry(s, j) && rush(s, j) > 2),
  '@high': (s, i) => dry(s, i) && NEAR[i]!.some((j) => !dry(s, j)),
  '@bar': (s, i) => !dry(s, i) && s.water[i]! < 40 && rush(s, i) > 4,
  '@quick': (s, i) => rush(s, i) > 14,
  '@reeds': (s, i) => s.reeds[i]! >= 3,
  '@deep': (s, i) => s.water[i]! >= 40,
  // Whatever has no better name is beside the river: there is nothing else here to be beside.
  '@side': (s, i) => s.water[i]! < 40,
};
const far = (a: number, b: number) => Math.max(Math.abs((a % W) - (b % W)), Math.abs(row(a) - row(b)));
/** The names a hand's choice would have answered to, nearest first, then those of its kind. Failing all, a habit follows the hand. */
function fits(s: Tide, args: Args, ctx: Ctx): readonly string[] {
  const i = place(s, args, ctx);
  const near = s.names.filter((key) => key !== '@hand').map((key) => ({ key, at: WHERE[key]!.pick(s, cellOf(ctx.subject)) }))
    .filter(({ at }) => at >= 0 && far(at, i) <= 1).sort((a, b) => far(a.at, i) - far(b.at, i)).map(({ key }) => key);
  const all = near.length > 0 ? near : Object.keys(LIKE).filter((key) => s.names.includes(key) && LIKE[key]!(s, i)).slice(0, 2);
  return (all.length > 0 ? all : ['@hand']).map((key) => `at=${key}`);
}

/** Whether something long and thin gets through: water all the way, and not too many reeds in it. */
const clear = (s: Tide, way: readonly number[], depth: number) =>
  way.every((i) => i < W || i >= SEA || s.water[i]! >= depth) && way.filter((i) => s.reeds[i]! >= 6).length < 5;
/** Where on the shore, for somebody who has only words. */
const about = (i: number) => (row(i) < 5 ? 'up by the hills' : row(i) < 10 ? 'half way down' : 'down by the sea');
export const FEW = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
/** The cell it would choose, or where the trouble is and what that trouble is. */
interface Look {
  at: number;
  lack?: string;
  /** It comes, or is here, and will not be able to stay. */
  soon?: boolean;
}
/**
 * What each of them comes for, and not before which tide. `look` decides whether it comes and says why it does not, so that
 * what a player is told is what the rules go by.
 */
const WANT: Record<Kind, { from: number; look(s: Tide, dark: boolean, way: readonly number[]): Look; stay(s: Tide, d: Dweller, way: readonly number[]): boolean }> = {
  crab: {
    from: 2,
    look(s) {
      const salt = LAND.filter((i) => !fresh(s, i));
      const bare = salt.filter((i) => dry(s, i) && s.reeds[i] === 0);
      if (s.folk.heron) return { at: s.folk.heron.at, lack: 'It will not come while there is a heron.' };
      if (bare.length >= 8) return { at: bare[(tideNo(s) * 7) % bare.length]! };
      const next = best(LAND, (i) => (row(i) > 7 && fresh(s, i) && NEAR[i]!.some((j) => j >= SEA || !fresh(s, j)) ? 1001 - s.ground[i]! : 0));
      if (salt.length === 0) return { at: next, lack: 'The sea does not get over any of the sand, and it would take twelve patches.' };
      if (salt.length < 12) return { at: next, lack: `The sand lies too high. The sea gets over ${salt.length === 1 ? 'one patch' : `${FEW[salt.length]} patches`} of it, and it would take twelve.` };
      return { at: best(salt, (i) => s.water[i]!), lack: `The sea gets over enough sand, but ${bare.length === 0 ? 'none of it is' : `only ${bare.length === 1 ? 'one patch is' : `${FEW[bare.length]} patches are`}`} bare now, and it would take eight.` };
    },
    stay: (s) => LAND.some((i) => !fresh(s, i) && dry(s, i)),
  },
  heron: {
    from: 5,
    look(s) {
      // The water that gets furthest is the one to talk about.
      const lacks = ['', 'There is no still water that the sea leaves alone.', 'is hardly more than a puddle.', 'is too deep to stand in.', 'has no good reeds beside it.', 'is grown right over with reeds.'];
      let [at, most] = [NONE, 1];
      for (const i of LAND) {
        if (!pool(s, i)) continue;
        const stage = NEAR[i]!.filter((j) => pool(s, j)).length < 2 ? 2 : s.water[i]! >= 150 ? 3 : !NEAR[i]!.some((j) => s.reeds[j]! >= 3) ? 4 : s.reeds[i]! >= 6 ? 5 : 6;
        if (stage > most || (stage === most && at >= 0 && s.water[i]! < s.water[at]!)) [at, most] = [i, stage];
      }
      if (most === 6) return { at };
      if (most === 1) at = best(LAND, (i) => (row(i) > 1 && fresh(s, i) && rush(s, i) < 12 ? s.water[i]! : 0));
      return { at, lack: most === 1 ? lacks[1]! : `The still water ${about(at)} ${lacks[most]!}` };
    },
    stay: (s, d) => s.water[d.at]! > 8 && s.water[d.at]! < 190 && s.reeds[d.at]! < 6 && fresh(s, d.at),
  },
  folk: {
    from: 8,
    look(s) {
      const good = (i: number) => dry(s, i) && fresh(s, i);
      const land = LAND.filter((i) => row(i) > 3 && i % W > 1 && i % W < W - 2 && good(i));
      const whole = land.filter((i) => NEAR[i]!.every(good));
      if (whole.includes(s.hut)) return { at: s.hut };
      if (whole.length > 0) return { at: best(whole, (i) => s.ground[i]! - base(i) + 400) };
      const at = best(land, (i) => NEAR[i]!.filter(good).length);
      return { at, lack: at < 0 ? 'There is no dry ground at all.' : `The driest place is ${about(at)}, and has water on one side of it.` };
    },
    stay: () => true,
  },
  swan: {
    from: 10,
    look(s) {
      if (s.isle >= 0) return dry(s, s.isle) ? { at: s.isle } : { at: s.isle, lack: s.ground[s.isle]! <= sea(s) ? 'The sea is over the island.' : 'The river runs over the island when the sea is out.' };
      if (s.gull >= 0) return { at: s.gull, lack: 'There is no island at high water. The gull has found where one is nearly.' };
      return { at: best(LAND, (i) => (row(i) > 7 && !fresh(s, i) && NEAR[i]!.every((j) => !fresh(s, j) || j >= SEA) ? s.ground[i]! : 0)), lack: 'There is no island at high water.' };
    },
    stay: () => true,
  },
  eel: {
    from: 12,
    look(s, dark, way) {
      if (clear(s, way, dark ? 4 : 9)) return { at: way[way.length >> 1]! };
      const reedy = way.filter((i) => s.reeds[i]! >= 6);
      const at = bar(s, way);
      if (reedy.length >= 5) return { at: reedy[0]!, lack: `The way up is full of reeds ${about(reedy[0]!)}.` };
      return { at, lack: `The way up is ${dry(s, at) ? 'dry' : 'too shallow'} ${about(at)}.` };
    },
    stay: (s, _, way) => clear(s, way, 4),
  },
  beaver: {
    from: 16,
    look(s) {
      const good = s.reeds.filter((r) => r >= 3).length;
      return good >= 4 ? { at: WHERE['@quick']!.pick(s, NONE) } : { at: WHERE['@reeds']!.pick(s, NONE), lack: `It needs four good clumps of reeds, and there ${good === 1 ? 'is' : 'are'} ${FEW[good]}.` };
    },
    stay: (s) => s.reeds.some((r) => r > 1),
  },
  otter: {
    from: 17,
    look(s) {
      const n = Object.keys(s.folk).filter((k) => k !== 'otter').length;
      return n >= 4 ? { at: WHERE['@deep']!.pick(s, NONE) } : { at: NONE, lack: `It wants four of the others about at once, and there ${n === 1 ? 'is' : 'are'} ${FEW[n]}.` };
    },
    stay: (s) => Object.keys(s.folk).length >= 3,
  },
};
/** Whether it would come now, and where to. */
function seek(s: Tide, ctx: Ctx, kind: Kind, way: readonly number[]): number {
  const { at, lack } = WANT[kind].look(s, ctx.world('light', 700) < 150, way);
  return lack ? NONE : at;
}
/** As high as the sea comes in so many tides. One of seven is a big one. */
function crest(s: Tide, tides: number = HIGH.length): number {
  // Somebody will call it, for all that is known.
  const then = { ...s, off: { ...s.off, on: false, ...(s.off.how === 'call' && { from: 0 }) } };
  const [n, peak] = [tideNo(s), peakOf(then)];
  return Math.max(...Array.from({ length: tides }, (_, k) => (k === 0 && s.t % TIDE > peak ? LOW : sea({ ...then, t: (n + k) * TIDE + peak }))));
}
/** What would go over ground there in that time, and how many spadefuls short of it that is: the water goes through it all as it would, the river as high as after rain, and then the sea. */
export function floods(s: Tide, i: number): { by: 'river' | 'sea'; more: number } | undefined {
  const over = (level: number, more: number) => {
    const then = { ...s, water: [...s.water] };
    for (let k = 0; k < TIDE; k++) {
      then.water[s.spring] = then.water[s.spring]! + more;
      run(then, level);
    }
    return Math.max(...[i, ...NEAR[i]!].map((j) => (then.water[j]! > 2 ? then.ground[j]! + then.water[j]! : 0)));
  };
  const [river, tide] = [over(LOW, flows(tideNo(s)) + FLOOD), over(crest(s), flows(tideNo(s)))];
  const more = Math.ceil((Math.max(river, tide) + SAFE - s.ground[i]!) / LOAD);
  return more > 0 ? { by: river >= tide ? 'river' : 'sea', more } : undefined;
}
/** So much higher than the water a nest had better be: the ground gives way a little with every tide. */
const SAFE = 12;
export const SPADEFULS = ['', 'One spadeful', 'Two spadefuls', 'Three spadefuls', 'Four spadefuls', 'Five spadefuls', 'Six spadefuls'];
/** The same in words, for the ground under a nest or where there will be one. */
export function sayFloods(s: Tide, i: number, what: string): string {
  const x = floods(s, i);
  return !x ? '' : `${x.by === 'river' ? 'After rain the river' : crest(s, 2) + SAFE > s.ground[i]! ? 'The next tide' : 'The big tide'} goes over ${what}. ${SPADEFULS[x.more] ?? 'A great many spadefuls'} more on it would keep it dry.`;
}
/** Whether a habit has dug at a nest within a tide. */
const isCut = (s: Tide, { cut }: Dweller): boolean => cut !== undefined && s.t - cut <= TIDE;
/** Whether that is the ground under a nest. A place can be nowhere. */
const under = (s: Tide, i: number): boolean => i >= 0 && s.folk.swan?.at === i;
/** Whether it has only just been flooded out, and is not to be had back yet whatever is done. */
export const lost = (s: Tide, kind: Kind): boolean => !s.folk[kind] && s.past[kind]?.why === 'drowned' && !!s.past[kind].short && tideNo(s) - (s.away[kind] ?? 0) < 2;
/** How things stand with one of them, met or not, and where to look for it. */
export function standing(s: Tide, kind: Kind, dark: boolean): Look & { say: string } {
  const way = road(s);
  const look = WANT[kind].look(s, dark, way);
  const d = s.folk[kind];
  const was = s.past[kind];
  if (!d && lost(s, kind)) return { at: was!.at, say: was!.short!.cut ? `A habit of yours had dug at the nest, and the ${was!.short!.by} went over it.` : `The ${was!.short!.by} went over the nest. ${SPADEFULS[was!.short!.more] ?? 'A great many spadefuls'} more under it would have kept it dry.`, soon: true };
  const wet = kind !== 'swan' ? '' : d ? sayFloods(s, d.at, 'the nest') : look.lack ? '' : sayFloods(s, look.at, 'the island');
  if (d && kind === 'swan' && isCut(s, d)) return { at: d.at, say: `A habit of yours digs at the nest. ${wet}`.trim(), soon: true };
  if (d && wet) return { at: d.at, say: wet, soon: true };
  if (d && was?.short?.cut) return { at: d.at, say: 'It is dry so far. A habit of yours had dug the last nest away.' };
  if (!d) return { ...look, say: look.lack || wet || 'Everything is as it should be. It will have heard by next low water.', ...(wet && { soon: true }) };
  if (isFriend(s, kind)) return { at: d.at, say: 'It has got used to you, and stays whatever is done here.' };
  if (WANT[kind].stay(s, d, way)) return { at: d.at, say: 'It has what it came for.' };
  const [water, reeds] = [s.water[d.at]!, s.reeds[d.at]!];
  if (kind === 'heron') return { at: d.at, say: `Where it stands ${!fresh(s, d.at) ? 'the sea gets in' : water <= 8 ? 'there is hardly any water left' : reeds >= 6 ? 'it is grown right over with reeds' : 'the water is too deep'}.` };
  return kind === 'crab' || !look.lack ? { at: d.at, say: kind === 'crab' ? 'There is no wet sand left for it.' : 'This is no longer the place it came to.' } : { at: look.at, say: look.lack };
}
/** Whom the page asks after by itself: whoever lives here and will not be able to stay, and then whoever has been here and would come back for a place that is there to be seen. Where there is something else to do only the first of these is `grave` enough. */
export function wanting(s: Tide, dark: boolean, grave = false): Kind | undefined {
  const way = road(s);
  return KINDS.find((kind) => (lost(s, kind) || (kind === 'swan' && s.folk.swan) ? !!standing(s, kind, dark).soon : s.folk[kind] && !isFriend(s, kind) && !WANT[kind].stay(s, s.folk[kind], way)))
    ?? KINDS.find((kind) => {
      if (grave || s.folk[kind] || (kind === 'crab' && s.folk.heron) || !(s.met.includes(kind) || s.tracks.includes(kind))) return false;
      const { at, lack, soon } = standing(s, kind, dark);
      return at >= 0 && (!!lack || !!soon);
    });
}
/** What those who cross the shore are after, and where it would end `as` things are. */
export function crossing(s: Tide, as = 'As things lie,'): Look & { say: string } {
  const m = s.march!;
  if (m.turns === 0) return { at: m.to, say: m.halts ? 'It has stopped in front of something.' : 'It goes to wherever your hand was last.' };
  const { way, end, has } = ahead(s);
  if (m.via >= 0 && !has) return { at: m.via, say: `${as} they would miss the one that waits ${about(m.via)}.` };
  const at = way.at(-1)!;
  return { at: end === 'home' ? m.to : at, say: end === 'home' ? `${as} they would get there.`
    : end === 'round' ? `${as} they would go round and round ${about(at)}.` : `${as} they would come to a stop ${about(at)}.` };
}
/** How much it says for the shore that somebody stays. The hard ones to please say more. */
const WORTH: Record<Kind, number> = { crab: 40, heron: 170, folk: 100, swan: 170, eel: 170, beaver: 40, otter: 60 };
const CALLS: Record<Kind, string> = { crab: 'the crab', heron: 'the heron', folk: 'the hut', swan: 'the swan', eel: 'the eel', beaver: 'the beaver', otter: 'the otter' };

/** What surfaces, and not before which tide. */
const THINGS: readonly (readonly [string, number])[] = [
  ['shoe', 1], ['bell', 4], ['jar', 7], ['door', 9], ['spoon', 13], ['stone', 15], ['watch', 18], ['stub', 21], ['spade', 24],
];

const here = (ctx: Ctx) => ctx.folded || ctx.now - ctx.here <= ALONE;

/** Shows something new now if somebody is here. If not, it waits, and the story with it. */
function show(s: Tide, ctx: Ctx, what: string) {
  if (here(ctx)) return reveal(s, ctx, what);
  s.waits = what;
  tell(s, ctx, 'waits', 15);
  ctx.signal('waits');
}

function reveal(s: Tide, ctx: Ctx, what: string) {
  s.waits = '';
  s.news = s.story;
  if (what in CHOICES) {
    s.choice = what;
    s.until = tideNo(s) + CHOOSING;
    s.spot = CHOICES[what]![0] * W + 3 + ctx.roll(50, 5);
    if (s.again) tell(s, ctx, 'again', 14, { what: CALLED[what]!, key: `${what} ${s.did[what] ?? ''}` });
    else ctx.tell(`odd-${what}`, 14, { it: afloat(s) });
    return;
  }
  const kind = what as Kind;
  // It came for something, and that has to be there still.
  const spot = seek(s, ctx, kind, road(s));
  if (spot >= 0) return settleIn(s, ctx, kind, spot);
  tell(s, ctx, 'gave-up', 12);
}

function settleIn(s: Tide, ctx: Ctx, kind: Kind, spot: number) {
  const again = s.met.includes(kind);
  // The youngest who works there, if they can be spared. Whoever moves here is not there any more.
  const all = kind === 'folk' ? ctx.world('people', [] as readonly { id: number; name: string; trait: string; at: string }[]) : [];
  const same = isFriend(s, 'folk') ? all.find((p) => p.id === s.past.folk?.id) : undefined;
  if (kind === 'folk' && !same && isFriend(s, 'folk')) s.friend = null;
  const settler = same ?? (all.length > 6 ? all.findLast((p) => p.at !== '' && p.at !== 'edge' && p.trait !== 'looks') : undefined);
  const name = settler?.name ?? 'Somebody';
  s.folk[kind] = { at: spot, since: tideNo(s), sour: 0, name, id: settler?.id ?? 0 };
  delete s.away[kind];
  if (!again) {
    s.met.push(kind);
    ctx.first('rule', kind);
    ctx.first('sense', `has-${kind}`);
  }
  if (kind === 'swan') named(s, ctx, '@nest');
  if (kind === 'folk') {
    named(s, ctx, '@hut');
    s.hut = spot;
  }
  if (again) tell(s, ctx, `back-${kind}`, kind === 'folk' ? 11 : 7, { who: name }, undefined, () => so.back(s, ctx, kind, spot, settler?.id ?? 0));
  else ctx.tell(kind, 14, { who: name });
  ctx.signal('came', `c${spot}`);
}

/** What somebody has to have done. */
const BY_HAND: readonly so.Why[] = ['dug', 'heaped', 'bell', 'door', 'stone', 'stick', 'shout', 'fetch'];
/** Leaves. What drove it away may be `known` already. */
function goes(s: Tide, ctx: Ctx, kind: Kind, why: so.Why, known = false) {
  const d = s.folk[kind];
  if (!d) return;
  delete s.folk[kind];
  // Whoever has only been flooded out of the hut comes back to it.
  if (isFriend(s, kind) && !(kind === 'folk' && why === 'drowned')) s.friend = null;
  s.away[kind] = tideNo(s);
  const { n, drills = 0 } = s.past[kind] ?? {};
  s.past[kind] = { why, hand: ctx.habit === 0 && BY_HAND.includes(why), at: d.at, high: s.ground[d.at]!, id: d.id, drills: drills + Number(ctx.habit > 0), n: { ...n, [why]: (n?.[why] ?? 0) + 1 } };
  if (kind === 'otter' && s.raft !== '') {
    // It has no pockets. What it had turns up in the mud again.
    s.found = s.found.filter((x) => x !== s.raft);
    s.raft = '';
  }
  if (!known) tell(s, ctx, `left-${kind}`, 8, { who: d.name }, undefined, () => so.going(s, kind, d));
  ctx.signal('gone', `c${d.at}`);
}

/** Tides unlike the others. Each comes once in a life, in no fixed order, when it has been quiet for a while. */
const ODD: Readonly<Record<string, (s: Tide) => void>> = {
  fog: (s) => { s.fog = tideNo(s); },
  still: (s) => { s.still = tideNo(s); },
  seed(s) {
    for (const i of LAND) if (damp(s, i) && s.reeds[i] === 0) s.reeds[i] = 2;
  },
};

interface Way {
  key: string;
  say: string;
  act(s: Tide, ctx: Ctx): void;
}
const change = (s: Tide, cells: readonly number[], by: number) => { for (const i of cells) wears(s, i, by); };
/** What comes ashore and can be answered in two ways. Each comes once, at a place on this row, and waits for somebody. */
const CHOICES: Readonly<Record<string, readonly [number, Way, Way]>> = {
  whale: [11, { key: 'sit', say: 'sit with it till the tide', act: (s) => change(s, [s.spot, s.spot + 1, s.spot + W, s.spot + W + 1], -110) },
    { key: 'trench', say: 'dig it a way to the sea', act: (s) => { s.path = 4; } }],
  boat: [9, { key: 'moor', say: 'leave it where it is', act: (s) => change(s, [s.spot - 1, s.spot, s.spot + 1], 110) },
    { key: 'launch', say: 'push it off again', act: (s) => change(s, [s.spot, s.spot + W, s.spot + 2 * W], -60) }],
  geese: [8, { key: 'graze', say: 'let them eat', act: (s) => { for (const i of LAND) s.reeds[i] = damp(s, i) ? 1 : 0; } },
    { key: 'shout', say: 'run at them, shouting', act: (s, ctx) => { for (const kind of ['heron', 'crab', 'otter'] as const) goes(s, ctx, kind, 'shout', true); } }],
  egg: [10, { key: 'cover', say: 'cover it up with sand', act: (s) => change(s, [s.spot], 150) },
    { key: 'carry', say: 'carry it up to the reeds', act(s) {
      change(s, [s.spot], -70);
      for (const i of LAND) if (damp(s, i) && s.reeds[i]! > 0) s.reeds[i] = 8;
    } }],
  chair: [11, { key: 'leave', say: 'leave it for whoever it is for', act: (s) => change(s, [s.spot + W, s.spot + W + 1], -60) },
    { key: 'rest', say: 'sit down', act: (s) => { s.still = tideNo(s) + (s.t % TIDE < 9 ? 0 : 1); } }],
  mole: [6, { key: 'hills', say: 'leave them be', act: (s) => change(s, [2, 4, 6, 8].map((x) => 6 * W + x).filter((i) => dry(s, i)), 80) },
    { key: 'stamp', say: 'stamp them flat', act: (s) => change(s, [5 * W + 3, 6 * W + 3, 7 * W + 4, 5 * W + 8, 6 * W + 8], -80) }],
  jar: [8, { key: 'clear', say: 'fill it with clear water', act: (s) => change(s, [s.spot, s.spot + 1], -90) },
    { key: 'muddy', say: 'stir it up for them', act(s) {
      const i = WHERE['@quick']!.pick(s, NONE);
      if (i >= 0) change(s, [i, ...NEAR[i]!], -50);
    } }],
  light: [12, { key: 'stand', say: 'stand very still', act: (s) => change(s, [-2, -1, 0, 1, 2].map((x) => s.spot + x), -70) },
    { key: 'wave', say: 'wave', act: (s) => change(s, [s.spot - 1, s.spot, s.spot + 1], 130) }],
  raft: [0, { key: 'float', say: 'let it have it', act(s) {
    s.raft = afloat(s);
    if (s.raft !== '') s[s.raft] = NONE;
  } },
    { key: 'fetch', say: 'go in after it', act: (s, ctx) => { for (const kind of ['otter', 'heron'] as const) goes(s, ctx, kind, 'fetch', true); } }],
  storm: [12, { key: 'indoors', say: 'go indoors', act: (s) => { for (const i of LAND) if (!fresh(s, i)) wears(s, i, (base(i) - s.ground[i]!) >> 1); } },
    { key: 'wall', say: 'heap up everything you can', act(s) {
      change(s, EVERY.filter((i) => row(i) === 9 && s.water[i]! < 12), 70);
      s.bucket = '';
    } }],
};
/** What there is for an otter to take. */
export const afloat = (s: Tide): Tide['raft'] => (s.door !== NONE ? 'door' : s.bell !== NONE ? 'bell' : s.stone !== NONE ? 'stone' : '');
/** What comes when it likes. The otter has to be here first. */
const COMING = Object.keys(CHOICES).filter((k) => k !== 'raft');
const CALLED: Readonly<Record<string, string>> = {
  whale: 'The large one', boat: 'The boat', geese: 'The geese', egg: 'The egg', raft: 'The otter', chair: 'The chair', mole: 'The mole', jar: 'The one with the jar', light: 'The light at sea', storm: 'The storm',
};
/** The same for whoever is somewhere else. */
const STANDS: Readonly<Record<string, string>> = {
  whale: 'A whale lies on the sand', boat: 'A boat stands in the way', geese: 'The geese discuss dinner', egg: 'There is an egg on the sand', raft: 'The otter waits to hear', chair: 'There is a chair on the sand', mole: 'A mole has come up',
  jar: 'Somebody is there with a jar', light: 'A light goes up and down', storm: 'A storm makes up its mind',
};
/** Who waits on the shore for an answer. */
function waiting(s: Tide): Waiting[] {
  if (s.waits !== '') return [{ key: `see ${s.waits}`, say: 'Something waits to be seen' }];
  const n = Math.max(1, s.until - tideNo(s));
  return ways(s).length === 0 ? [] : [{ key: `${s.choice} ${s.until}`, say: STANDS[s.choice]!, left: n === 1 ? 'one tide' : `${n} tides`, within: n * TIDE - (s.t % TIDE) }];
}
/** Tides a choice is left to a hand before it is made without one. */
const CHOOSING = 2;
/** Tides by which the first ones have come. */
const DUE = [11, 14, 17, 999, 999, 999, 999, 999, 999, 999];

function choose(s: Tide, ctx: Ctx, way: Way) {
  s.did[s.choice] = way.key;
  way.act(s, ctx);
  s.news = s.story;
  // Some answers have only begun.
  if (s.path > 0) return ctx.tell(`${way.key}-begun`, 12);
  s.choice = '';
  ctx.tell(`did-${way.key}`, 12, { it: s.raft || afloat(s) });
}

/** A spadeful out of the sand between the whale and the sea. */
function frees(s: Tide, ctx: Ctx, i: number) {
  if (s.path === 0 || ctx.habit !== 0 || row(i) < row(s.spot) || Math.abs((i % W) - (s.spot % W)) > 1) return;
  s.path -= 1;
  if (s.path > 0) return;
  s.choice = '';
  s.news = s.story;
  ctx.tell('did-trench', 12);
}

function oddTide(s: Tide, ctx: Ctx) {
  if (s.waits !== '' || s.choice !== '' || s.story < 5) return;
  // Whoever is there gets the first three of them before everybody has come and there is nothing left to decide.
  const due = here(ctx) && s.story >= DUE[COMING.filter((k) => s.odd.includes(k)).length]!;
  const choices = COMING.filter((k) => !s.odd.includes(k));
  const left: string[] = here(ctx) && !due ? [...choices, ...Object.keys(ODD).filter((k) => !s.odd.includes(k))] : choices;
  if (here(ctx) && !due && s.story - s.news < 2) return;
  // To an empty shore comes only what wants an answer. It comes soon, and once everybody has been they begin again.
  if (left.length === 0 && !here(ctx)) left.push(...s.odd.filter((k) => COMING.includes(k)).slice(0, 5));
  if (left.length === 0) return;
  const key = left[ctx.roll(51, left.length)]!;
  s.again = s.odd.includes(key);
  s.odd = [...s.odd.filter((k) => k !== key), key];
  if (key in CHOICES) return show(s, ctx, key);
  s.news = s.story;
  ODD[key]!(s);
  ctx.tell(`odd-${key}`, 12);
}

/** Tides for which roots hold the sand that has been heaped up over them, and how thick they have to stand for that: as thick as they are where a spadeful of them has been put down. */
export const HOLDS = 24;
const ROOTED = 2;
/** Whether that turns the river even when it does not look: roots under sand, and the stone. */
export const isHeld = (s: Tide, i: number): boolean => s.firm[i]! > 0 || i === s.stone;
/** What wears the ground away or shifts it, wherever nothing holds it. */
const wears = (s: Tide, i: number, by: number) => { if (!(s.firm[i]! > 0)) lay(s, i, by); };
/** A spadeful is put down there. Over roots it holds. */
function heaps(s: Tide, i: number) {
  if (i < SEA && s.reeds[i]! >= ROOTED) s.firm[i] = HOLDS;
  lay(s, i, LOAD);
}
/** One is taken away, with whatever held there. */
function digs(s: Tide, i: number) {
  s.firm[i] = 0;
  s.reeds[i] = 0;
  // What grew next to it had its roots in the same place.
  for (const j of NEAR[i]!) s.reeds[j] = Math.min(2, s.reeds[j]!);
}
/** Roots do not last for ever. */
function rots(s: Tide, ctx: Ctx) {
  let gone = 0;
  for (let i = 0; i < SEA; i++) if (s.firm[i]! > 0 && --s.firm[i]! === 0) gone += 1;
  if (gone > 0) tell(s, ctx, 'rotted', 5);
}

const damp = (s: Tide, i: number) => fresh(s, i) && s.water[i]! <= 90 && (s.water[i]! > 0 || NEAR[i]!.some((j) => s.water[j]! > 4 && fresh(s, j)));

/** Seed takes where it is damp, salt kills it, and what has died is ground for what comes next. */
function grow(s: Tide, ctx: Ctx) {
  if (s.story < 3) return;
  const winter = ctx.world('winter', false);
  const lucky = ctx.roll(60, SEA);
  let sown = false;
  for (let k = 0; k < SEA; k++) {
    const i = (lucky + k) % SEA;
    const r = s.reeds[i]!;
    if (r === 0) {
      if (winter || !damp(s, i) || row(i) < 1) continue;
      if (sown && !(NEAR[i]!.some((j) => s.reeds[j]! >= 5) && (i * 7 + lucky) % 5 === 0)) continue;
      sown = true;
      s.reeds[i] = 1;
    } else if (!fresh(s, i)) s.reeds[i] = Math.max(0, r - 3);
    else if (damp(s, i)) {
      if (!winter && r < 8) s.reeds[i] = r + 1;
      if (r >= 6 && s.water[i]! > 0) lay(s, i, 3);
    } else s.reeds[i] = r - 1;
    if (r > 0 && s.reeds[i] === 0) lay(s, i, 10);
  }
  const thick = s.reeds.filter((r) => r >= 3).length;
  if (thick >= 80 && !s.over) tell(s, ctx, 'overgrown', 11);
  s.over = thick >= (s.over ? 60 : 80);
  if (!sown || s.names.includes('@reeds')) return;
  named(s, ctx, '@reeds');
  ctx.first('sense', 'reeds');
  ctx.first('rule', 'reeds');
  s.news = s.story;
  ctx.tell('reeds', 9);
}

/** What those who live here do to the place each time the water is out. */
function live(s: Tide, ctx: Ctx, way: readonly number[]) {
  const n = tideNo(s);
  const settled = (kind: Kind) => (s.folk[kind] && s.folk[kind].since < n ? s.folk[kind] : undefined);
  const heron = settled('heron');
  if (settled('crab')) {
    const bank = s.banks.find((b) => dry(s, b.at) && !under(s, b.at) && s.firm[b.at] === 0)?.at;
    if (heron && !isFriend(s, 'crab')) {
      if (ctx.first('rule', 'eats-crab')) ctx.tell('eats-crab', 10);
      goes(s, ctx, 'crab', 'eaten', true);
    } else if (bank !== undefined && n % 2 === 0 && !awaits(s, ctx, 'crab')) {
      lay(s, bank, -30);
      s.folk.crab!.at = bank;
      tell(s, ctx, 'burrow', 3, {}, undefined, () => so.others(s));
    }
  }
  if (settled('eel')) {
    if (heron && !isFriend(s, 'eel') && way.some((i) => close(i, heron.at)) && ctx.roll(61, 3) === 0) {
      ctx.first('rule', 'eats-eel');
      tell(s, ctx, 'eats-eel', 7, {}, undefined, () => so.others(s));
      goes(s, ctx, 'eel', 'eaten', true);
    } else {
      wears(s, bar(s, way), -40);
      s.folk.eel!.at = way[ctx.roll(62, way.length)]!;
    }
  }
  const beaver = settled('beaver');
  if (beaver && !awaits(s, ctx, 'beaver')) {
    const i = WHERE[isFriend(s, 'beaver') && s.touched >= 0 && s.touched < SEA ? '@hand' : '@quick']!.pick(s, NONE);
    const from = WHERE['@reeds']!.pick(s, NONE);
    if (i >= 0 && from >= 0) {
      lay(s, i, LOAD + 30);
      s.reeds[from] = Math.max(0, s.reeds[from]! - 5);
      s.reeds[i] = 2;
      tell(s, ctx, 'dams', 4, {}, undefined, () => so.dams(s, i, beaver.at));
      beaver.at = i;
      ctx.signal('dammed', `c${i}`);
    }
  }
  const hut = settled('folk');
  if (hut && hut.id > 0 && !ctx.world('people', [] as readonly { id: number }[]).some((p) => p.id === hut.id)) {
    tell(s, ctx, 'hut-died', 13, { who: hut.name });
    goes(s, ctx, 'folk', 'died', true);
    return;
  }
  if (hut && (n - hut.since) % 3 === 0) {
    const low = NEAR[hut.at]!.reduce((a, b) => (s.ground[b]! < s.ground[a]! ? b : a));
    lay(s, low, 40);
    if (ctx.first('rule', 'hut-heap')) ctx.tell('hut-heap', 8, { who: hut.name });
  }
  const swan = settled('swan');
  if (swan && n - swan.since === 6) {
    // The first time it is what a hand has worked towards for a good while.
    tell(s, ctx, 'hatched', ctx.first('rule', 'hatched') ? 16 : 9, {}, undefined, () => ({ ...so.others(s), ...(s.past.swan?.n.drowned && { drowned: 1 }) }));
  } else if (swan && n - swan.since > 10 && !isFriend(s, 'swan')) goes(s, ctx, 'swan', 'done');
  const otter = settled('otter');
  if (otter && n - otter.since >= 2 && !s.odd.includes('raft') && afloat(s) !== '' && s.choice === '' && s.waits === '') {
    s.odd.push('raft');
    s.again = false;
    show(s, ctx, 'raft');
  }
  // With something to float on it leaves the banks alone.
  if (otter && s.raft === '' && !awaits(s, ctx, 'otter')) {
    let [from, to, most] = [-1, -1, 60];
    for (const i of LAND) for (const j of NEAR[i]!) {
      const lean = s.ground[i]! - s.ground[j]!;
      if (j < SEA && dry(s, i) && !dry(s, j) && i % W > 0 && i % W < W - 1 && i !== s.stone && !under(s, i) && s.firm[i] === 0 && lean > most) [from, to, most] = [i, j, lean];
    }
    if (from >= 0) {
      lay(s, from, -50);
      lay(s, to, 50);
      otter.at = to;
      tell(s, ctx, 'slide', 3, {}, undefined, () => so.others(s));
    }
  }
  if (Object.keys(s.folk).length >= 4 && ctx.first('rule', 'company')) ctx.tell('company', 11);
}

function visitors(s: Tide, ctx: Ctx, way: readonly number[]) {
  const n = tideNo(s);
  for (const kind of KINDS) {
    const d = s.folk[kind];
    const want = WANT[kind];
    if (d) {
      d.sour = isFriend(s, kind) || want.stay(s, d, way) ? 0 : d.sour + 1;
      if (d.sour >= 2) goes(s, ctx, kind, 'place');
      continue;
    }
    if (s.story < want.from) continue;
    if (s.met.includes(kind)) {
      if (n - (s.away[kind] ?? n) < 2) continue;
      const spot = seek(s, ctx, kind, way);
      if (spot >= 0) settleIn(s, ctx, kind, spot);
      continue;
    }
    if (s.waits !== '' || s.choice !== '' || s.story - s.news < 1) continue;
    if (seek(s, ctx, kind, way) >= 0) show(s, ctx, kind);
    else if (!s.tracks.includes(kind) && here(ctx)) {
      s.tracks.push(kind);
      s.news = s.story;
      ctx.tell(`track-${kind}`, 8);
    }
  }
}

function surfaces(s: Tide, ctx: Ctx) {
  if (s.glint !== '') {
    ctx.signal('glint', `c${s.lies}`);
    return;
  }
  const next = THINGS.find(([key]) => !s.found.includes(key));
  if (!next || s.story < next[1] || s.waits !== '') return;
  const sand = LAND.filter((i) => row(i) > 7 && i % W > 0 && i % W < W - 1 && s.water[i]! < 12 && i !== s.stone);
  if (sand.length === 0) return;
  s.glint = next[0];
  s.lies = sand[ctx.roll(63, sand.length)]!;
  tell(s, ctx, 'glint', 5);
  ctx.signal('glint', `c${s.lies}`);
}

function takes(s: Tide, ctx: Ctx) {
  const what = s.glint;
  s.glint = '';
  s.found.push(what);
  s.news = s.story;
  ctx.first('rule', `found-${what}`);
  ctx.tell(`found-${what}`, 14);
  if (what === 'bell') s.bell = HELD;
  if (what === 'door') s.door = HELD;
  if (what === 'stone') s.stone = HELD;
}

/** Where on the sand the next line goes: five of them side by side make a row. */
export const wetSand = (s: Tide, i: number): boolean => row(i) >= 10 && Math.floor((i % W - 1) / 2) === s.signs;
/** Spadefuls each line takes, along it or over it. */
export const TAKES = [2, 3, 4, 5, 6] as const;
/** What each line asks for. Going along it agrees, and covering it up refuses, and the shore minds either way. */
const ORDERS: readonly { along(s: Tide): void; across(s: Tide): void }[] = [
  { along: (s) => { s.tall = tideNo(s) + 1; }, across: (s) => { s.still = tideNo(s) + 1; } },
  { along: (s) => { s.rain = tideNo(s) + 1; }, across: (s) => { s.rain = tideNo(s) + 14; } },
  { along: (s) => opens(s, s.first), across(s) {
    change(s, s.first, 90);
    for (const i of s.first) s.reeds[i] = 3;
  } },
  { along: (s) => opens(s, LAND.filter((i) => i % W === (s.first[0] ?? 5) % W && i >= 2 * W)),
    across: (s) => { for (const i of LAND) lay(s, i, Math.trunc((base(i) - s.ground[i]!) / 4)); } },
];
/** Cuts a channel deep enough for the river to prefer it. */
function opens(s: Tide, cells: readonly number[]) {
  for (const i of cells) {
    lay(s, i, Math.min(-60, base(i) - 140 - s.ground[i]!));
    s.reeds[i] = 0;
  }
}
/** The space under the last line, for somebody to agree in. */
export const SPACE: readonly number[] = [4, 5, 6, 7].map((x) => 14 * W + x);
/** Moments between an answer and the next line. */
const BREATH = 22;

/** Once enough has happened here the ebb begins to write. After that it is a conversation, and waits for no tide. */
function signs(s: Tide, ctx: Ctx) {
  if (ctx.folded || s.signs > 4 || s.drawn || s.waits !== '' || !here(ctx)) return;
  if (s.signs === 0 ? s.t % TIDE !== 0 || s.story < 27 || (s.met.length < 4 && s.story < 34) : s.t < s.next) return;
  draws(s, ctx);
}
function draws(s: Tide, ctx: Ctx) {
  s.drawn = true;
  // Whoever never dug a line gets a plain one.
  if (s.first.length < 3) s.first = [5 * W + 5, 6 * W + 5, 7 * W + 6];
  s.along = [];
  s.across = [];
  s.news = s.story;
  ctx.first('rule', `sign-${s.signs + 1}`);
  ctx.tell(`sign-${s.signs + 1}`, 14);
  ctx.signal('sign', `c${11 * W + 1 + 2 * s.signs}`);
}

/** A spadeful taken or put down on the line. A habit means nothing by it, and spoils what a hand had begun. */
function scribes(s: Tide, ctx: Ctx, i: number, dug: boolean) {
  if (!s.drawn) return;
  if (s.whole && !dug && ctx.habit === 0 && SPACE.includes(i)) {
    s.agreed += 1;
    if (s.agreed >= ROOM) ends(s, ctx, 'along');
    return;
  }
  if (!wetSand(s, i)) return;
  if (ctx.habit !== 0) {
    s.along = [];
    s.across = [];
    if (s.stirred === tideNo(s)) return;
    s.stirred = tideNo(s);
    ctx.first('failure', 'smudge');
    tell(s, ctx, 'smudge', 8);
    return;
  }
  const [to, from] = dug ? [s.along, s.across] : [s.across, s.along];
  if (from.includes(i)) from.splice(from.indexOf(i), 1);
  if (!to.includes(i)) to.push(i);
  if (to.length < TAKES[s.signs]!) return;
  const which = dug ? 'along' : 'across';
  if (s.signs === 4) {
    if (!dug) return ends(s, ctx, which);
    if (s.whole) return;
    s.whole = true;
    return ctx.tell('whole', 14);
  }
  ORDERS[s.signs]![which](s);
  s.signs += 1;
  s.drawn = false;
  s.next = s.t + BREATH;
  ctx.tell(`${which}-${s.signs}`, 14);
}
function ends(s: Tide, ctx: Ctx, which: 'along' | 'across') {
  s.signs = 5;
  s.drawn = false;
  ctx.tell(`${which}-5`, 20);
  // Whoever is on the way there hears of it at once.
  ctx.send('boots', 5);
  ctx.crack();
}

/** Near enough for a heron to have noticed. */
const beside = (i: number, at: number): boolean => Math.abs((i % W) - (at % W)) <= 2 && Math.abs(row(i) - row(at)) <= 2;
function stir(s: Tide, ctx: Ctx, i: number, why: so.Why, at: string) {
  const heron = s.folk.heron;
  if (!heron || isFriend(s, 'heron') || !beside(i, heron.at)) return;
  ctx.first('failure', 'startled');
  // From now on whoever wrote that card can ask who is standing there.
  if (ctx.habit > 0 && WHERE[at]) ctx.first('sense', `by-${at.slice(1)}`);
  tell(s, ctx, 'startled', 9, {}, undefined, () => so.disturbed(s, ctx, heron, why));
  goes(s, ctx, 'heron', why, true);
}

/** Tides of being dug at in the same place by the same card before the shore is used to it. */
export const USED = 30;
export const used = (s: Tide): boolean => s.runs >= USED;

/** Water learns. What is always taken from the same place is always put back there, sooner and sooner. */
function learns(s: Tide, ctx: Ctx, way: readonly number[]) {
  if (s.uses[s.rule]) s.runs += 1;
  else {
    // It forgets faster than it learns.
    s.runs = Math.max(0, s.runs - 8);
    if (s.runs === 0) s.rule = Object.keys(s.uses).reduce((a, b) => ((s.uses[b] ?? 0) > (s.uses[a] ?? 0) ? b : a), '');
  }
  s.uses = {};
  if (!used(s)) return;
  s.runs = Math.min(s.runs, USED + 7);
  if (s.runs === USED) {
    ctx.first('failure', 'used');
    tell(s, ctx, 'used', 12, { at: WHERE[s.rule.slice(s.rule.indexOf('|') + 1)]?.say ?? 'there' });
  }
  for (const i of way) if (i >= 2 * W) lay(s, i, 4);
  // And it heaps the bar up across the river, higher than the habit left it.
  lay(s, bar(s, way), LOAD + 30);
}

/** The water is out. */
function ebb(s: Tide, ctx: Ctx) {
  const n = tideNo(s);
  s.lately = [];
  knocks(s, ctx);
  if (s.waits === '' && (here(ctx) || s.story - s.seen < UNSEEN)) s.story += 1;
  if (here(ctx)) s.seen = s.story;
  for (const i of LAND) if (!under(s, i)) wears(s, i, Math.trunc((base(i) - s.ground[i]!) / 40));
  rots(s, ctx);
  if (n % 10 === 9) {
    s.beds = [s.spring, ...s.beds].slice(0, 2);
    s.spring += homely(s) || (s.spring <= 3 ? 1 : s.spring >= 8 ? -1 : ctx.roll(64, 2) * 2 - 1);
    tell(s, ctx, 'moved', 9, {}, undefined, () => so.moved(s));
  }
  if (n % YEAR === YEAR / 8) tell(s, ctx, 'broad', 6);
  if (n % YEAR === (YEAR * 5) / 8) tell(s, ctx, 'thin', 6);
  if (n > s.rain) s.rain = n + 6 + ctx.roll(65, 5);
  const way = road(s);
  learns(s, ctx, way);
  const i = bar(s, way);
  ctx.signal('turn', `c${i}`);
  if (s.names.includes('@bar')) ctx.first('sense', 'bar');
  const choked = way.some((x) => x >= W && x < SEA && s.water[x]! === 0);
  if (choked && s.story > 1 && !s.choked) {
    ctx.first('failure', 'choked');
    tell(s, ctx, 'choked', 6, {}, 'turn', () => ({ ...so.others(s), ...(used(s) && s.rule.endsWith('|@bar') && { used: 1 }) }));
  }
  if (choked && s.story > 1) ctx.signal('choked', `c${i}`);
  s.choked = choked;
  if (n === s.rain) {
    named(s, ctx, '@quick');
    ctx.first('sense', 'river');
    tell(s, ctx, 'spate', 6, {}, undefined, () => so.weather(s, ctx));
    ctx.signal('spate');
  }
  if (n % HIGH.length === 5) {
    ctx.first('sense', 'next');
    tell(s, ctx, 'big', 5, {}, undefined, () => so.weather(s, ctx));
  }
  if (s.story === 2) named(s, ctx, '@high');
  grow(s, ctx);
  live(s, ctx, way);
  if (!here(ctx)) oddTide(s, ctx);
  visitors(s, ctx, way);
  if (s.choice !== '' && n >= s.until) {
    tell(s, ctx, 'lapsed', 8, { what: CALLED[s.choice]!, key: s.path > 0 ? 'begun' : s.choice, it: afloat(s) });
    s.did[s.choice] = 'none';
    CHOICES[s.choice]![1].act(s, ctx);
    s.choice = '';
    s.path = 0;
  }
  if (here(ctx)) befriended(s, ctx, n);
  surfaces(s, ctx);
  oddTide(s, ctx);
  if (ctx.world('winter', false) && here(ctx) && ctx.first('rule', 'ice')) ctx.tell('ice', 8);
}

/** The sea is in. */
function flood(s: Tide, ctx: Ctx) {
  const n = tideNo(s);
  const level = sea(s);
  for (const i of LAND) s.salt[i] = s.water[i]! > 0 && s.ground[i]! + s.water[i]! <= level + 10 ? 1 : 0;
  if (n === 0) ctx.tell('sea', 6);
  if (n === 0) named(s, ctx, '@deep');
  // Where it has been left outside there is nothing to be full of.
  if (level > LOW) ctx.signal('full');
  if (n + 1 === s.rain) {
    named(s, ctx, '@low');
    tell(s, ctx, 'rain', 5, {}, undefined, () => so.weather(s, ctx));
    ctx.signal('rain');
  }
  islands(s, ctx);
  gulls(s, ctx);
}

/** A gull stands where the sand very nearly stays dry, until there is somewhere that does. */
function gulls(s: Tide, ctx: Ctx) {
  s.gull = NONE;
  if (s.story < 5 || s.isle >= 0 || s.met.includes('swan')) return;
  s.gull = best(LAND, (i) => (row(i) > 7 && i % W > 1 && i % W < W - 2 && !fresh(s, i) && !dry(s, i) && NEAR[i]!.every((j) => !dry(s, j)) ? 400 - s.water[i]! : 0));
  if (s.gull < 0) return;
  named(s, ctx, '@gull');
  if (here(ctx) && ctx.first('rule', 'gull')) ctx.tell('gull', 9);
}

function islands(s: Tide, ctx: Ctx) {
  const level = sea(s);
  /** Ground nobody has been to yet: dry, and not in the hills. */
  const bare = s.water.map((w, i) => w <= 2 && i >= 2 * W && i < SEA);
  let most: readonly number[] = [];
  for (const start of LAND) {
    if (!bare[start]) continue;
    const all: number[] = [start];
    bare[start] = false;
    let coast = true;
    for (let k = 0; k < all.length; k++) {
      const i = all[k]!;
      if (i % W === 0 || i % W === W - 1 || i < 3 * W) coast = false;
      for (const j of NEAR[i]!) if (bare[j]) {
        bare[j] = false;
        all.push(j);
      }
    }
    if (coast && all.length <= 24 && all.length > most.length && all.some((i) => s.ground[i]! > level + 25 && NEAR[i]!.length === 4) && all.some((i) => NEAR[i]!.some((j) => !fresh(s, j)))) most = all;
  }
  if (most.includes(s.isle)) return;
  s.isle = most.length > 0 ? most.reduce((a, b) => (s.ground[b]! > s.ground[a]! ? b : a)) : NONE;
  if (s.isle < 0 || s.story < 3) return;
  tell(s, ctx, 'isle', s.names.includes('@isle') ? 4 : 9, {}, undefined, () => so.island(s));
  named(s, ctx, '@isle');
  ctx.signal('isle', `c${s.isle}`);
}

/** What water does to whatever has been put in its way. */
function leans(s: Tide, ctx: Ctx) {
  const level = sea(s);
  for (let k = s.banks.length - 1; k >= 0; k--) {
    const b = s.banks[k]!;
    if (s.water[b.at]! < 9) continue;
    s.banks.splice(k, 1);
    // The sea goes over everything. And what never kept anything out has not broken.
    if (s.t - b.t < 24 || s.ground[b.at]! + s.water[b.at]! <= level + 12 || close(s.broke, b.at)) continue;
    s.broke = b.at;
    named(s, ctx, '@break');
    ctx.first('failure', 'broke');
    ctx.first('sense', 'depth');
    tell(s, ctx, 'broke', 6, {}, 'rain', () => so.broke(s, b.at, b.t));
    ctx.signal('broke', `c${b.at}`);
  }
  const { swan, folk } = s.folk;
  if (swan) {
    const rim = Math.max(...NEAR[swan.at]!.map((j) => (s.water[j]! > 2 ? s.ground[j]! + s.water[j]! : 0)));
    if (s.water[swan.at]! > 6) {
      ctx.first('failure', 'drowned');
      tell(s, ctx, 'drowned', 12, so.hatched(s, swan) ? { hatched: 1 } : {}, 'nest', () => so.nest(s, swan));
      const short = { by: s.ground[swan.at]! <= level + 12 ? 'sea' as const : 'river' as const, more: Math.max(1, floods(s, swan.at)?.more ?? 1), cut: isCut(s, swan) };
      goes(s, ctx, 'swan', 'drowned', true);
      s.past.swan!.short = short;
    } else if (rim > s.ground[swan.at]! - 45 && s.warned !== tideNo(s)) {
      s.warned = tideNo(s);
      ctx.signal('nest', `c${swan.at}`);
    }
  }
  if (folk && s.water[folk.at]! > 8) {
    ctx.first('failure', 'hut-wet');
    tell(s, ctx, 'hut-wet', 11, { who: folk.name }, 'rain');
    goes(s, ctx, 'folk', 'drowned', true);
  }
  if (s.bell >= 0) {
    const wet = s.water[s.bell]! >= 8;
    if (wet !== s.rung) ctx.signal(wet ? 'bell' : 'hush', `c${s.bell}`);
    s.rung = wet;
    if (s.water[s.bell]! > 50 && rush(s, s.bell) > 34) {
      const to = NEAR[s.bell]!.reduce((a, b) => (s.ground[b]! + s.water[b]! < s.ground[a]! + s.water[a]! ? b : a));
      if (to < SEA) s.bell = to;
      tell(s, ctx, 'swept', 5);
    }
  }
}

function moment(s: Tide, ctx: Ctx) {
  settle(s, 2);
  // A habit that has just been written hears of what was so before it was there.
  if (!s.slow && ctx.written >= Math.max(0, ctx.now - 1)) {
    if (s.glint !== '') ctx.signal('glint', `c${s.lies}`);
    if (s.choked) ctx.signal('choked', `c${bar(s)}`);
    if (s.drawn) ctx.signal('sign', `c${11 * W + 1 + 2 * s.signs}`);
    if (s.march && !s.march.walks && s.march.at >= 0) ctx.signal('ready', `c${s.march.at}`);
  }
  const phase = s.t % TIDE;
  if (s.t % 4 === 0) {
    // What has been heaped up under a nest stays there: the swan tucks it in again.
    carve(s, s.folk.swan?.at);
    const up = s.spring;
    if (s.ground[up]! < base(up)) lay(s, up, 5);
    // Where the sea is shallow it throws the sand up towards the land.
    const level = sea(s);
    for (let i = 8 * W; i < SEA; i++) {
      const w = s.water[i]!;
      if (w === 0 || w > 49 || s.ground[i + W]! <= 100 || Math.abs(s.ground[i]! + w - level) > 23 || i === s.stone || i + W === s.stone) continue;
      wears(s, i, 2);
      if (i + W < SEA && !under(s, i + W)) wears(s, i + W, -2);
    }
    leans(s, ctx);
  }
  // The sun takes as much of the river whether it is watched or not.
  if (s.t % (s.slow ? TIDE : 8) === 0) for (const i of LAND) if (s.water[i]! > 0) s.water[i] = s.water[i]! - 1;
  if (phase === 0) ebb(s, ctx);
  else if (phase === peakOf(s)) flood(s, ctx);
  else if (phase === s.off.listens && s.off.how === 'mine') ctx.signal('listens');
  if (s.t === 56 && here(ctx)) {
    s.tracks.push('crab');
    ctx.tell('track-crab', 9);
  }
  if (s.story === 0 && s.t % 8 === 0 && road(s).every((i) => s.water[i]! > 2) && ctx.first('rule', 'through')) {
    ctx.tell('through', 8);
    named(s, ctx, '@bar');
  }
  signs(s, ctx);
  marches(s, ctx, ctx.now - ctx.here <= ALONE, () => road(s).findLast((i) => i < SEA)!, (key) => named(s, ctx, key));
  posts(s, ctx, ctx.now - ctx.here <= ALONE, s.waits !== '' || s.choice !== '' || s.drawn || (!!s.march && s.march.at >= 0));
  if (s.t % 8 === 0 && here(ctx) && ctx.world('light', 700) < 150 && ctx.first('rule', 'glow')) ctx.tell('glow', 9);
}

/** Remembers the first thing dug here that was a line and not only a hole: every step of it next to the one before. */
function begins(s: Tide, i: number) {
  if (s.first.length >= 7 || s.first.includes(i) || s.story > 2) return;
  if (s.first.length < 3 && !close(s.first.at(-1) ?? i, i)) s.first = [];
  if (close(s.first.at(-1) ?? i, i)) s.first.push(i);
}
/** Whether there is a spade to go there with. */
function reach(s: Tide, args: Args, ctx: Ctx): boolean {
  const i = place(s, args, ctx);
  found = { s, args, i };
  return i >= 0 && i !== s.stone && !s.off.on;
}
/** What there is only one of, and can be put somewhere. */
export type Thing = 'bell' | 'door' | 'stone' | 'stick';
const AS_SEA = 'the sea was away, and you were it';
/** What is said of a place that is nowhere just now. */
const NOWHERE: Readonly<Record<string, string>> = {
  '@it': 'it did not happen in any one place', '@end': 'the water got all the way to the sea', '@break': 'no bank had given way', '@isle': 'there was no island', '@gull': 'no gull stood anywhere',
  '@nest': 'nobody had a nest there', '@hut': 'there was no hut', '@bell': 'the bell did not hang anywhere', '@front': 'nobody was crossing the shore', '@column': 'nobody was crossing the shore',
  '@hand': 'your hand had not been anywhere yet', '@reeds': 'there were no reeds', '@side': 'there was no dry ground beside the river', '@low': 'there was no still water, and so no bank to it',
  '@stick': 'the stick did not stand anywhere', '@high': 'there was no dry ground by the water', '@quick': 'the river did not run', '@deep': 'there was no water',
};
/** Why the spade cannot go there. `key` is what would be put down there. */
function kept(s: Tide, args: Args, ctx: Ctx, key?: Thing): string {
  if (s.off.on) return AS_SEA;
  if (key && s[key] === NONE) return `you had not got the ${key}`;
  const i = place(s, args, ctx);
  if (args.at === '@hut' && i < 0 && s.hut !== NONE) return 'nobody lived in the hut';
  if (args.at === '@front' && i < 0 && s.march && s.march.at >= 0) return 'there was only the sea in front of them';
  return i < 0 ? NOWHERE[args.at ?? ''] ?? 'there was no such place' : key && i === s[key] ? `the ${key} was there already` : 'the stone lay there';
}
/** Where the last question led. It is asked right before the deed is done, and finding a place twice is dear. */
let found: { s: Tide; args: Args; i: number } | undefined;
function reached(s: Tide, args: Args, ctx: Ctx): number {
  const i = found?.s === s && found.args === args ? found.i : place(s, args, ctx);
  found = undefined;
  return i;
}
function touch(s: Tide, ctx: Ctx, i: number, how: 'dug' | 'heaped' | Thing, at = '') {
  if (ctx.habit === 0) {
    s.hand = ctx.now;
    s.touched = i;
    const did = how === 'dug' ? `dig c${i}` : how === 'heaped' ? `heap c${i}` : how;
    if (!s.lately.includes(did)) s.lately.push(did);
  }
  if (how === 'dug') s.dug = { at: i, t: s.t, habit: ctx.habit !== 0 };
  stir(s, ctx, i, how, at);
  // A hand that comes back to slow water sees it move at once. A habit does not look.
  if (ctx.habit === 0) settle(s, s.slow ? 12 : 2);
  else if (!s.slow) settle(s, 2);
}
/** The shore a moment after a hand had done this there, as far as the ground and the water go: for whoever holds a finger over it. */
export function would(s: Tide, what: 'dig' | 'heap' | Thing, cells: readonly number[]): Tide {
  const then = { ...s, ground: [...s.ground], water: [...s.water], reeds: [...s.reeds], firm: [...s.firm], touched: cells.at(-1) ?? s.touched };
  for (const i of cells) {
    if (what === 'dig') {
      digs(then, i);
      lay(then, i, -LOAD);
    } else if (what === 'heap') heaps(then, i);
    else then[what] = i;
    settle(then, s.slow ? 12 : 2);
  }
  return then;
}
/** Whom a hand would drive off by that, and how: the heron, where it comes too near, and whoever could not stay any more on the shore as it would be `then`. */
export function drives(s: Tide, then: Tide, cells: readonly number[]): { kind: Kind; say: string }[] {
  const soon = { ...then, water: [...then.water] };
  settle(soon, SLOW);
  const [now, way] = [road(s), road(soon)];
  return KINDS.flatMap((kind): { kind: Kind; say: string }[] => {
    const d = s.folk[kind];
    if (!d) return [];
    if (kind === 'folk' || kind === 'swan') return s.water[d.at]! <= 6 && soon.water[d.at]! > (kind === 'swan' ? 6 : 8) ? [{ kind, say: `The water would get into the ${kind === 'folk' ? 'hut' : 'nest'}.` }] : [];
    if (isFriend(s, kind)) return [];
    if (kind === 'heron' && cells.some((i) => beside(i, d.at))) return [{ kind, say: 'The heron would leave. That is within two steps of it.' }];
    return WANT[kind].stay(s, d, now) && !WANT[kind].stay(soon, d, way) ? [{ kind, say: `${CALLS[kind].replace('the', 'The')} could not stay then.` }] : [];
  });
}
/** Most habits here answer the tide, so they are named after what they do about it. */
const called = (verb: string) => (args: Args): string => `${verb} ${WHERE[args.at ?? '']?.say ?? 'there'}`;
/** Some news has a place of its own, and a new habit goes there. The rest it answers where that is mostly worth doing. */
const PLACED = ['broke', 'isle', 'glint', 'nest', 'dammed', 'came', 'gone', 'bell', 'hush', 'choked', 'halt', 'level', 'round'];
const starts = (otherwise: string) => (signal = ''): Args => ({ at: PLACED.includes(signal) ? '@it' : otherwise });
/** Whether the heron has noticed. */
function startles(s: Tide, args: Args, ctx: Ctx, say: string): Touch[] {
  const i = found?.s === s && found.args === args ? found.i : place(s, args, ctx);
  return i >= 0 && s.folk.heron && beside(i, s.folk.heron.at) ? [{ what: 'heron', say: `${say} within two steps of it` }] : [];
}
/** Puts down something there is only one of, wherever it was before. */
const sets = (key: Thing, say: string, did: string) => ({
  say, chore: `moving the ${key} about`, called: called(say.replace(' {at}', '')), answers: 'turn', slots: [at((s) => s[key] !== NONE, `@${key}`)],
  // Where it is already is no place to put it.
  fits: (s: Tide, args: Args, ctx: Ctx) => fits({ ...s, names: s.names.filter((x) => x !== `@${key}`) }, args, ctx),
  can: (s: Tide, args: Args, ctx: Ctx) => s[key] !== NONE && reach(s, args, ctx) && found!.i !== s[key],
  because: (s: Tide, args: Args, ctx: Ctx) => kept(s, args, ctx, key),
  dull: (s: Tide) => !s.lately.includes(key),
  touches: (s: Tide, args: Args, ctx: Ctx) => [{ what: key, say: `${did} it ${WHERE[args.at ?? '']?.say ?? 'there'}` }, ...startles(s, args, ctx, `put the ${key}`)],
  act(s: Tide, args: Args, ctx: Ctx) {
    s[key] = reached(s, args, ctx);
    if (key === 'bell') {
      named(s, ctx, '@bell');
      // Hung in the water, it rings at once.
      s.rung = false;
    }
    if (key === 'stick') {
      named(s, ctx, '@stick');
      if (ctx.habit === 0 && s.ground[s.stick]! > IN) tell(s, ctx, 'stick-high', 7);
    }
    touch(s, ctx, s[key], key, args.at);
    return true;
  },
});

const SEA_DOES: Readonly<Record<string, string>> = { in: 'coming in', still: 'standing still', out: 'going out', away: 'away' };
const HERE = [['here', 'away'], ['lived in', 'empty']] as const;
const DEPTHS = [5, 10, 20, 40, 80, 120];
const deep = (v: unknown) => ({ 5: 'a wet foot', 10: 'the ankle', 20: 'the shin', 40: 'the knee', 80: 'the waist', 120: 'the chin' })[Number(v)] ?? String(v);

/** The two answers to what has come ashore. */
export const ways = (s: Tide): readonly Way[] => (s.choice === '' || s.path > 0 ? [] : CHOICES[s.choice]!.slice(1) as Way[]);

/** Nobody has said anything yet, and nobody remembers anything. */
const unspoken = (): Pick<Tide, 'voice' | 'past' | 'beds' | 'did' | 'dug'> => ({ voice: newVoice(), past: {}, beds: [], did: {}, dug: { at: NONE, t: 0, habit: false } });

/** A shore from before roots held anything, and from before the river carried anything with its eyes shut. */
function rooted(s: unknown): Tide {
  const { post, march, ...was } = s as Tide;
  return { ...was, march: march && { ...march, via: NONE, has: false, been: [] }, firm: Array<number>(SEA).fill(0), ...(post && { post: { ...post, ...unopened() } }) };
}

export const tide: Pastime<Tide> = {
  id: 'tide',
  no: 4,
  name: 'Tide',
  v: 7,
  migrations: { 1: (s) => ({ ...(s as object), march: null }), 2: (s) => ({ ...(s as object), ...unspoken() }), 3: (s) => ({ ...(s as object), off: lateOff((s as Tide).t), stick: NONE }), 4: (s) => ({ ...(s as object), friend: null, sits: false }), 5: (s) => ({ ...(s as object), lately: [] }), 6: rooted },

  begin(ctx) {
    const s: Tide = {
      ground: [], water: Array<number>(N).fill(0), reeds: Array<number>(N).fill(0), firm: Array<number>(SEA).fill(0), door: NONE, stone: NONE,
      t: 0, story: 0, news: 0, seen: 0, waits: '', hand: ctx.now, idle: 0, slow: false, salt: Array<number>(N).fill(0), spring: 5, rain: 6, still: -1, fog: -1,
      bucket: '', touched: NONE, first: [], banks: [], broke: NONE, isle: NONE, bell: NONE, rung: false, choked: false,
      folk: {}, met: [], tracks: [], away: {}, glint: '', lies: NONE, found: [], odd: [], choice: '', again: false, spot: 0, until: 0, names: [], told: {}, hut: NONE, warned: -1, signs: 0, drawn: false, along: [], across: [], next: 0, whole: false, agreed: 0, path: 0, over: false, stirred: -1, tall: -1, raft: '', gull: NONE, uses: {}, rule: '', runs: 0, march: null, ...unspoken(), off: noOff(), stick: NONE, friend: null, sits: false, lately: [],
    };
    const knob = (x: number, y: number) => ctx.roll(100 + y * 8 + x, 70);
    for (let i = 0; i < N; i++) {
      const [x, y] = [i % W, row(i)];
      const [a, b, fx, fy] = [x >> 2, y >> 2, x & 3, y & 3];
      const soft = (knob(a, b) * (4 - fx) * (4 - fy) + knob(a + 1, b) * fx * (4 - fy) + knob(a, b + 1) * (4 - fx) * fy + knob(a + 1, b + 1) * fx * fy) >> 4;
      const side = Math.abs(2 * x - 11);
      let g = base(i) + soft - 20 + ctx.roll(200 + i, 18);
      // A stream has run up against a bank.
      if (y >= 1 && y <= 4 && side < 8) g -= 80;
      if (y === 5 || y === 6) g += 55;
      if (y === 5) s.banks.push({ at: i, t: 0 });
      s.ground.push(Math.max(0, g));
    }
    for (let k = 0; k < 40; k++) settle(s, 2);
    // There is a word for the bar already, but nothing yet to say about it.
    s.told['@bar'] = -1;
    for (const key of ['@hand', '@bar', '@it', '@end', '@side']) named(s, ctx, key);
    delete s.told['@bar'];
    ctx.tell(ctx.again === 0 ? 'begin' : 'begin-again', 10);
    named(s, ctx, '@low');
    return s;
  },

  beat(s, ctx) {
    const away = ctx.now - ctx.here;
    // It beats every second while somebody is there, and the count goes by twos. A night is counted once.
    if ((hears(ctx) ? ctx.now : s.voice.company) % 2 === 0) attend(s.voice, ctx, 2);
    if (s.off.on) {
      if (away <= ALONE && ctx.looked) {
        stands(s, ctx, river(s), () => leans(s, ctx));
        return 1;
      }
      // Somebody who only turns a page finds it as it was.
      if (away <= ALONE && ctx.now - s.off.at <= LOOKING) return 1;
      backAgain(s, ctx);
    }
    if (s.waits !== '' && (ctx.folded || ctx.now - s.hand <= LOOKING)) reveal(s, ctx, s.waits);
    if (away <= GONE && !(ctx.folded && away > ALONE)) {
      s.idle = 0;
      s.slow = false;
      s.t += 1;
      moment(s, ctx);
      tires(s, ctx, s.met.length >= 4 && s.waits === '' && s.choice === '' && !s.drawn && (s.signs === 0 || s.signs > 4));
      return 1;
    }
    const wait = away > DAY ? 2 * NOTICE : NOTICE;
    s.idle += wait;
    if (s.idle < (ctx.folded ? 2 * LONG : LONG)) return wait;
    s.idle = 0;
    s.slow = true;
    s.t += SLOW - (s.t % SLOW);
    moment(s, ctx);
    return wait;
  },

  memories: {
    offer: (s) => (['bell', 'door', 'stone'] as const).filter((k) => s[k] !== NONE).map((k) => ({ kind: 'thing', key: k, say: `The ${k}`, more: 'You dug it out of the mud.', data: k })),
    take(s, { data }, ctx) {
      const what = data as 'bell' | 'door' | 'stone';
      s[what] = HELD;
      s.found.push(what);
      ctx.first('rule', `found-${what}`);
      ctx.tell('kept', 12, { what });
    },
  },

  waits: waiting,
  signals: {
    turn: { say: 'the tide turns' },
    full: { say: 'the tide is full' },
    choked: { say: 'the river cannot reach the sea' },
    broke: { say: 'a bank breaks' },
    rain: { say: 'it rains in the hills' },
    spate: { say: 'the river comes down high' },
    isle: { say: 'an island turns up' },
    glint: { say: 'something shows in the mud', once: true },
    came: { say: 'somebody comes to live here' },
    gone: { say: 'somebody leaves' },
    nest: { say: 'the water nears the nest', shows: ['drowned'] },
    dammed: { say: 'the beaver has built' },
    bell: { say: 'the bell rings' },
    hush: { say: 'the bell stops' },
    sign: { say: 'there are lines on the sand', once: true },
    waits: { say: 'something waits for you to look', once: true },
    ...heard,
    ...posted,
    ...offSignals,
  },

  senses: {
    bucket: { say: 'the bucket', read: (s) => s.bucket.length, steps: [1, 2, 3, 4, 5, 6], show: (v) => (Number(v) >= ROOM ? 'full' : `${v} full`) },
    // What is put down over roots holds, so it matters which of the two is on top.
    top: {
      say: 'what lies on top in the bucket', read: (s) => ({ r: 'roots', s: 'sand' })[s.bucket.at(-1) ?? ''] ?? 'nothing',
      options: () => ['roots', 'sand', 'nothing'].map((value) => ({ value, say: value })),
    },
    bar: { say: 'the water over the bar', read: (s) => s.water[bar(s)] ?? 0, steps: DEPTHS, show: deep },
    depth: { say: 'the water where it happened', read: (s, ctx) => s.water[cellOf(ctx.subject)] ?? 0, steps: DEPTHS, show: deep },
    river: { say: 'the river', read: (s) => (high(s) ? 'high' : flows(tideNo(s)) < STEADY - 3 ? 'low' : flows(tideNo(s)) > STEADY + 3 ? 'broad' : 'steady'),
      options: () => ['low', 'steady', 'broad', 'high'].map((value) => ({ value, say: value })) },
    next: {
      say: 'the tide', read: (s) => { const h = tideNo(s) === s.tall ? TALL : HIGH[tideNo(s) % HIGH.length]!; return h > 225 ? 'big' : h < 225 ? 'small' : 'ordinary'; },
      options: () => ['big', 'ordinary', 'small'].map((value) => ({ value, say: value })),
    },
    turn: { say: 'the column turns', read: turnOf, options: () => TURNINGS },
    front: { say: 'the water in front of the column', read: (s) => (s.march && s.march.at >= 0 ? s.water[front(s.march)] ?? 0 : 0), steps: DEPTHS, show: deep },
    reeds: { say: 'the reeds', read: (s) => s.reeds.filter((r) => r >= 3).length, steps: [1, 4, 8, 12, 20, 30], show: (v) => `${v} clumps` },
    sea: {
      say: 'the sea', read: seaDoes, show: (v) => SEA_DOES[String(v)]!, options: () => Object.entries(SEA_DOES).map(([value, say]) => ({ value, say })),
    },
    ...offSenses,
    ...addressed,
    // Where a habit has driven off the heron there is a word for it: whether it stands near enough to mind.
    ...Object.fromEntries(Object.entries(WHERE).map(([key, { say, pick }]) => [`by-${key.slice(1)}`, {
      say: `whoever is standing ${say}`, read: (s: Tide, ctx: Ctx) => { const i = pick(s, cellOf(ctx.subject)); return i >= 0 && s.folk.heron && beside(i, s.folk.heron.at) ? 'heron' : 'nobody'; },
      show: (v: Value) => (v === 'heron' ? 'the heron' : 'nobody who minds'), options: () => [{ value: 'heron', say: 'the heron' }, { value: 'nobody', say: 'nobody who minds' }],
    }])),
    ...Object.fromEntries(KINDS.map((kind) => [`has-${kind}`, {
      say: CALLS[kind], read: (s: Tide) => (s.folk[kind] ? 'yes' : 'no'), show: (v: Value) => HERE[kind === 'folk' ? 1 : 0]![v === 'yes' ? 0 : 1]!,
      options: () => ['yes', 'no'].map((value, i) => ({ value, say: HERE[kind === 'folk' ? 1 : 0]![i]! })),
    }])),
  },

  deeds: {
    dig: {
      say: 'dig {at}', chore: 'digging', goes: true, tires: 5, starts: starts('@bar'), called: called('dig'), answers: 'turn', about: ['bucket', 'bar', 'depth'], slots: [at((s) => s.bucket.length < ROOM)], fits,
      // A habit goes there whether or not there is room.
      can: (s, args, ctx) => reach(s, args, ctx) && (ctx.habit !== 0 || s.bucket.length < ROOM),
      because: (s, args, ctx) => kept(s, args, ctx),
      dull: (s, { at }) => !s.lately.includes(`heap ${at}`),
      touches: (s, args, ctx) => [...startles(s, args, ctx, 'dug'), ...(under(s, place(s, args, ctx)) ? [{ what: 'swan', say: 'dug at the nest' }] : [])],
      act(s, args, ctx) {
        const i = reached(s, args, ctx);
        const full = s.bucket.length >= ROOM;
        if (full) {
          // It digs all the same, and puts it down next to the hole.
          const next = NEAR[i]!.filter((j) => j < SEA).reduce((a, b) => (s.ground[b]! > s.ground[a]! ? b : a));
          lay(s, next, LOAD);
          ctx.first('failure', 'full');
          tell(s, ctx, 'full', 4, {}, undefined, () => so.dug(s, args.at));
        } else s.bucket += s.reeds[i]! >= 3 || s.firm[i]! > 0 ? 'r' : 's';
        ctx.first('sense', 'bucket');
        digs(s, i);
        // The card, and what is on it: another one that says the same is news.
        const card = `${ctx.habit}|${args.at}`;
        const stale = used(s) && card === s.rule;
        if (ctx.habit !== 0) s.uses[card] = (s.uses[card] ?? 0) + 1;
        if (stale) tell(s, ctx, 'back-again', 6, {}, undefined, () => so.dug(s, args.at));
        lay(s, i, stale ? -LOAD >> 2 : -LOAD);
        s.banks = s.banks.filter((b) => b.at !== i);
        if (ctx.habit === 0) begins(s, i);
        else if (under(s, i)) s.folk.swan!.cut = s.t;
        if (s.glint !== '' && s.lies === i) takes(s, ctx);
        touch(s, ctx, i, 'dug', args.at);
        scribes(s, ctx, i, true);
        frees(s, ctx, i);
        return !full && !stale;
      },
    },
    heap: {
      say: 'heap it up {at}', chore: 'heaping things up', goes: true, tires: 4, starts: starts('@hand'), called: called('heap it up'), answers: 'broke', about: ['bucket', 'bar', 'depth'], slots: [at((s) => s.bucket !== '')], fits,
      can: (s, args, ctx) => reach(s, args, ctx) && (ctx.habit !== 0 || s.bucket !== ''),
      because: (s, args, ctx) => kept(s, args, ctx),
      dull: (s, { at }) => !s.lately.includes(`dig ${at}`),
      touches: (s, args, ctx) => (s.bucket === '' ? [] : startles(s, args, ctx, 'heaped sand up')),
      act(s, args, ctx) {
        const i = reached(s, args, ctx);
        if (s.bucket === '') {
          ctx.first('failure', 'empty');
          tell(s, ctx, 'empty', 4);
          return false;
        }
        const held = s.firm[i]! > 0;
        heaps(s, i);
        if (s.bucket.endsWith('r')) {
          s.reeds[i] = Math.max(ROOTED, s.reeds[i]!);
          if (ctx.first('rule', 'roots')) ctx.tell('roots', 9);
          ctx.first('sense', 'top');
        }
        s.bucket = s.bucket.slice(0, -1);
        // A habit does not see what it has done, so it is there to be found out still.
        if (!held && s.firm[i]! > 0 && ctx.habit === 0 && ctx.first('rule', 'holds')) ctx.tell('holds', 12);
        s.banks = [{ at: i, t: s.t }, ...s.banks.filter((b) => b.at !== i)].slice(0, 24);
        touch(s, ctx, i, 'heaped', args.at);
        scribes(s, ctx, i, false);
        return true;
      },
    },
    // Carrying takes nobody any time: the sea has all the sand there is, and keeps nothing that it is given.
    tip: {
      say: 'empty the bucket into the sea', answers: 'turn', light: true, about: ['bucket'],
      can: (s) => s.bucket !== '' && !s.off.on,
      because: (s) => (s.off.on ? AS_SEA : 'there was nothing in the bucket'),
      act(s, _, ctx) {
        if (ctx.habit === 0) s.hand = ctx.now;
        s.bucket = '';
        return true;
      },
    },
    fill: {
      say: 'fill the bucket with sand from the sea', answers: 'turn', light: true, about: ['bucket'],
      can: (s) => s.bucket.length < ROOM && !s.off.on,
      because: (s) => (s.off.on ? AS_SEA : 'the bucket was full'),
      act(s, _, ctx) {
        if (ctx.habit === 0) s.hand = ctx.now;
        s.bucket = s.bucket.padEnd(ROOM, 's');
        return true;
      },
    },
    bell: sets('bell', 'hang the bell {at}', 'hung'),
    door: sets('door', 'stand the door {at}', 'stood'),
    stone: sets('stone', 'put the stone {at}', 'put'),
    see: {
      say: 'see what it is', answers: 'waits', handOnly: true, light: true,
      can: (s) => s.waits !== '',
      act(s, _, ctx) {
        s.hand = ctx.now;
        reveal(s, ctx, s.waits);
        return true;
      },
    },
    ...marching,
    ...posting,
    ...offDeeds,
    ...friendDeeds((s, ctx, kind) => goes(s, ctx, kind, 'place', true)),
    stick: sets('stick', 'stand the stick {at}', 'stood'),
    // What comes once in a life has nothing for a habit to repeat.
    ...Object.fromEntries(Object.entries(CHOICES).flatMap(([what, [, ...ways]]) => ways.map((way): [string, DeedSpec<Tide>] => [way.key, {
      say: way.say, handOnly: true, light: true,
      can: (s) => s.choice === what && s.path === 0,
      act(s, _, ctx) {
        s.hand = ctx.now;
        choose(s, ctx, way);
        return true;
      },
    }]))),
  },

  fares: {
    by: 'who lived on the shore and how the river ran',
    // A shore does well when much lives on it and the river gets to the sea.
    parts(s) {
      const thick = s.reeds.filter((r) => r >= 3).length;
      const all: Part[] = [
        ...KINDS.map((kind) => ({ key: kind, n: s.folk[kind] ? WORTH[kind] : 0 })), { key: 'river', n: s.choked ? 0 : 130 }, { key: 'reeds', n: Math.max(0, thick < 30 ? thick * 5 : 270 - thick * 4) },
        { key: 'used', n: used(s) ? -120 : 0 }, { key: 'walk', n: (s.march?.last ?? 0) * 60 }, { key: 'post', n: (s.post?.last ?? 0) > 0 ? 40 : 0 },
      ];
      const sum = all.reduce((n, x) => n + x.n, 0);
      return [...all, { n: Math.max(0, Math.min(1000, sum)) - sum }];
    },
    words: {
      ...Object.fromEntries(KINDS.map((kind) => [kind, [`more of ${CALLS[kind]}`, `less of ${CALLS[kind]}`] as const])),
      river: ['the river open for longer', 'the river shut for longer'], reeds: ['enough reeds, and not too many', 'too few reeds, or too many'],
      used: ['water that did as it was told', 'water that knew what was coming'], walk: ['the walk ending well', 'the walk ending badly'], post: ['a letter that got there', 'a letter that went astray'],
    },
    say: (mean) => (mean < 200 ? 'Mud, and nobody to mind it.' : mean < 400 ? 'A river, some reeds, and somebody passing through.'
      : mean < 650 ? 'Several of them lived there, and only some of them complained.' : 'Nearly everybody was there, and nearly everybody was content.'),
  },

  settled(then, now) {
    // Where the stick has gone since is a night's own affair, once it has been put down at all.
    if (then.off.how === now.off.how && !(then.stick < 0 && now.stick >= 0)) return undefined;
    return { ...then, off: { ...now.off, on: false }, stick: now.stick };
  },

  gives: {
    drying: asks,
    ebbed: promised,
    settler: (s) => s.folk.folk?.id ?? 0,
    ground: (s) => Math.min(1000, LAND.filter((i) => dry(s, i) && fresh(s, i)).length * 8),
  },

  tasks,

  tales: told(tales),
};
