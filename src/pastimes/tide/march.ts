import type { Ctx, DeedSpec, SignalSpec } from '../../core/types.ts';
import { NONE, type Tide } from './rules.ts';
import { tell } from './tongue.ts';
import { base, lay, recall, SEA, TIDE, W } from './water.ts';

/**
 * Who crosses the shore in a later life: the boots that were sent inland in the life before, on their way home, and in the
 * life after that the feet that had been in them. They go straight on and turn where they cannot, always in the same way.
 * Where that leads is up to whoever shapes the ground in front of them.
 */
export interface March {
  cast: 'boots' | 'feet';
  /** How many columns there have been before this one. */
  no: number;
  /** How many of them there are. */
  n: number;
  /** Where they are and where they came in, or -1 while there is nobody. */
  at: number;
  from: number;
  to: number;
  /** 0 towards the sea, and on from there turning left: 1 east, 2 towards the hills, 3 west. */
  dir: number;
  /** Which way they turn: 1 left, -1 right, 2 the one and then the other, 0 towards the hand. */
  turns: number;
  /** Whether the next turn is the other one. */
  other: boolean;
  walks: boolean;
  /** They have stopped in front of something, and are giving it a moment. */
  halts: boolean;
  /** How often they have turned on the spot. */
  spun: number;
  steps: number;
  /** Where they have been on this walk, and facing which way. */
  been: number[];
  laps: number;
  /** One of them has stayed behind in the mud. */
  lost: boolean;
  tries: number;
  /** The moment at which the next one comes, or this one goes by itself. */
  next: number;
  /** All of the story has been, and it waits for the last word: and what that was. */
  asks: boolean;
  told: '' | 'more' | 'enough';
  /** How the last walk ended: 1 well, -1 badly. */
  last: number;
}

/** Moments between two steps, and between two columns: of the story, and after it. */
const STRIDE = 4;
const SOON = 90;
const LATER = 3 * TIDE;
/** Moments after which a column goes without having been told. */
const PATIENCE = TIDE + TIDE / 2;
/** Columns in the story. */
export const STORY = 4;
/** How often they begin again before they find another way. */
const TRIES = 3;
/** Water that no boot is stepped into, and what is too high to be stepped onto. */
const KNEE = 40;
const RISE = 55;
/** Bare feet want to be wet, and to touch the ground. */
const WET = 3;
const CHIN = 130;
const DROWNS = 70;
const STEPS = [W, 1, -W, -1] as const;
const row = (i: number) => Math.floor(i / W);
export const near = (a: number, b: number) => b >= 0 && Math.abs((a % W) - (b % W)) <= 1 && Math.abs(row(a) - row(b)) <= 1;
const far = (a: number, b: number) => Math.max(Math.abs((a % W) - (b % W)), Math.abs(row(a) - row(b)));

export const front = (m: March): number => m.at + STEPS[m.dir]!;
/** Whether they would go from here to there. A stone and a door are higher than a knee, wherever they stand. */
function goes(s: Tide, m: March, i: number, j: number): boolean {
  if (j % W < 1 || j % W > W - 2 || row(j) < 1 || j >= SEA || j === s.stone || j === s.door) return false;
  const w = s.water[j]!;
  if (m.cast === 'feet') return w >= WET && w < (small(m) ? KNEE : CHIN);
  return w < KNEE && s.ground[j]! - base(j) - s.ground[i]! + base(i) <= RISE;
}
export const small = (m: March): boolean => m.cast === 'feet' && m.n > 5;

function turn(m: March) {
  m.dir = (m.dir + (m.turns === 2 ? (m.other ? 3 : 1) : m.turns + 4)) % 4;
  if (m.turns === 2) m.other = !m.other;
}
/** Whoever follows the hand turns to it the longer way first, and the other way where that is shut. */
function heeds(s: Tide, m: March) {
  const [dx, dy] = [(s.touched % W) - (m.at % W), row(s.touched) - row(m.at)];
  const ways = [...(dx !== 0 ? [dx > 0 ? 1 : 3] : []), ...(dy !== 0 ? [dy > 0 ? 0 : 2] : [])];
  if (Math.abs(dy) > Math.abs(dx)) ways.reverse();
  m.dir = ways.find((dir) => goes(s, m, m.at, m.at + STEPS[dir]!)) ?? ways[0]!;
}
const isBeckoned = (s: Tide, m: March): boolean => s.touched >= 0 && s.touched !== m.at;
const pose = (m: March) => m.at * 8 + m.dir * 2 + Number(m.other);

/** Where they would get to if the ground and the water stayed as they are, and the hand where it is: whoever follows that comes to it and waits. */
export function ahead(s: Tide): { way: number[]; end: 'home' | 'round' | 'stuck' | 'waits' } {
  const m = { ...s.march! };
  const way = [m.at];
  const been = new Set<number>();
  for (let spun = 0; !near(m.at, m.to);) {
    if (been.has(pose(m))) return { way, end: 'round' };
    been.add(pose(m));
    if (m.turns === 0) {
      if (!isBeckoned(s, m)) return { way, end: 'waits' };
      heeds(s, m);
    }
    if (goes(s, m, m.at, front(m))) {
      m.at = front(m);
      way.push(m.at);
      spun = 0;
    } else if (m.turns === 0 || ++spun > 3) return { way, end: 'stuck' };
    else turn(m);
  }
  return { way, end: 'home' };
}

/** So much is one spadeful, and so far a finger draws. */
const [LOAD, LONG] = [60, 6];
/** Everywhere they would come past if there were nothing that they wanted to get to. */
const passes = (s: Tide): number[] => ahead({ ...s, march: { ...s.march!, to: -9 * W } }).way;
/** The shore with so much more in these squares, water making way for it, or running in from beside it. */
function changed(s: Tide, cells: readonly number[], by: number): Tide {
  const [ground, water] = [[...s.ground], [...s.water]];
  for (const i of cells) {
    lay({ ...s, ground }, i, by);
    if (by > 0 || STEPS.some((step) => water[i + step]! > 0)) water[i] = Math.max(0, water[i]! - by);
  }
  return { ...s, ground, water };
}
/** So many ways of beginning are followed any further. */
const FOLLOWED = 60;
/** The lines of one square, of a few and of as many as there are spadefuls that a finger could draw across any of these. */
function strokes(way: readonly number[]): number[][] {
  const all = new Map<string, number[]>();
  for (const i of way) for (const step of [1, W, W + 1, W - 1]) for (const long of [1, LONG / 2, LONG]) for (let k = 0; k < long; k++) {
    const cells = Array.from({ length: long }, (_, n) => i + (n - k) * step).filter((j, n, line) => j >= W && j < SEA && (n === 0 || near(j, line[n - 1]!)));
    all.set(cells.join(), cells);
  }
  return [...all.values()];
}
/** Where they could be made to come past by one stroke, a line of heaps or a ditch, or something that is put down there or taken away; and by a spadeful after that. */
function turned(s: Tide): Record<'once' | 'twice', number[][]> {
  const free = (way: readonly number[]) => [...new Set(way)].filter((i) => i >= W && i < SEA && i !== s.march!.at);
  const all = new Map<string, { then: Tide; way: number[] }>();
  const tries = (then: Tide) => {
    const way = passes(then);
    if (!all.has(way.join())) all.set(way.join(), { then, way });
  };
  const now = free(passes(s));
  for (const what of ['stone', 'door'] as const) if (s[what] !== NONE) {
    const without = { ...s, [what]: NONE };
    for (const i of [NONE, ...free(passes(without))]) tries({ ...s, [what]: i });
  }
  for (const by of [LOAD, -LOAD]) for (const cells of strokes(now)) tries(changed(s, cells, by));
  const once = [...all.values()];
  const some = once.filter((_, n) => n % Math.ceil(once.length / FOLLOWED) === 0);
  return { once: once.map(({ way }) => way), twice: some.flatMap(({ then, way }) => free(way).map((j) => passes(changed(then, [j], LOAD)))) };
}

const led = recall<ReturnType<typeof turned>>();
/** A place that no single stroke gets them to and two do, or nothing. */
function hard(s: Tide, ctx: Ctx, m: March): number | undefined {
  const { once, twice } = led([s.ground, s.water, s.stone, s.door, m.at, m.turns], () => turned(s));
  const some = [passes(s), ...once];
  const free = (i: number) => !some.some((way) => way.some((j) => near(j, i)));
  const places = [9, 10, 11].flatMap((y) => [2, 3, 4, 5, 6, 7, 8, 9].map((x) => y * W + x)).filter((i) => far(i, m.at) > 3 && free(i));
  const from = ctx.roll(77, Math.max(1, places.length));
  const dealt = places.map((_, n) => places[(from + n) % places.length]!);
  return dealt.find((i) => twice.some((way) => way.some((j) => near(j, i))));
}

const nobody = (cast: March['cast']): March => ({
  cast, no: 0, n: 0, at: -1, from: -1, to: -1, dir: 0, turns: 1, other: false, walks: false, halts: false, spun: 0, steps: 0, been: [], laps: 0, lost: false,
  tries: 0, next: 16, asks: false, told: '', last: 0,
});

/** Puts them where they came in, facing the way they came in. */
function lineUp(s: Tide, m: March) {
  Object.assign(m, { at: m.from, dir: m.cast === 'boots' ? 0 : 2, other: false, walks: false, halts: false, spun: 0, steps: 0, been: [], laps: 0, next: s.t + PATIENCE });
}

function comes(s: Tide, ctx: Ctx, m: March, mouth: number, here: boolean) {
  const later = m.no >= STORY;
  const feet = m.cast === 'feet';
  m.turns = later ? [1, -1, 2][ctx.roll(71, 3)]! : feet ? [-1, 1, -1, 0][m.no]! : [1, -1, 2, 0][m.no]!;
  m.n = m.turns === 0 ? 1 : feet && m.no === 2 ? 9 : 5;
  m.tries = 0;
  m.lost = false;
  // Whoever turns left goes over to the right-hand side, seen from the hills.
  const east = m.turns !== -1;
  m.from = feet ? mouth : 7 * W + (east ? 1 : W - 2);
  lineUp(s, m);
  const places = feet ? [3 * W + 9, 3 * W + 2, 2 * W + 9, 2 * W + 2, 4 * W + 9, 4 * W + 2] : [9, 10, 11].map((y) => y * W + (east ? W - 4 : 3));
  const from = ctx.roll(72, places.length);
  const all = places.map((_, k) => places[(from + k) % places.length]!);
  // The boat lies far enough from the hills that nobody comes past it by following the edge of the sea.
  // Nobody needs to be helped to where they would get by themselves, or as soon as something is out of their way.
  const own = [s, { ...s, stone: NONE }, { ...s, door: NONE }];
  m.to = all.find((to) => { m.to = to; return m.turns === 0 || own.every((then) => ahead(then).end !== 'home'); }) ?? all[0]!;
  // The first of them are there to be understood. From then on whoever is there to help them needs more than one stroke. Bare feet go by the water, which nobody foresees from here.
  if (here && !feet && m.turns !== 0 && m.no > 0) m.to = hard(s, ctx, m) ?? m.to;
  if (later) tell(s, ctx, `column-${m.cast}`, 5, {}, undefined, () => ({ ...(m.last !== 0 && { last: m.last > 0 ? 'well' : 'badly' }), turns: TURNS[m.turns]! }));
  else {
    ctx.first('rule', `${m.cast}-${m.no + 1}`);
    ctx.tell(`${m.cast}-${m.no + 1}`, 14);
  }
  ctx.first('sense', 'turn');
  ctx.signal('ready', `c${m.at}`);
}

function leaves(s: Tide, m: March, last: number) {
  Object.assign(m, { at: -1, no: m.no + 1, last, walks: false, next: s.t + (m.no + 1 < STORY ? SOON : m.no + 1 === STORY ? 20 : LATER) });
}
/** Back to where they came in. After some of this they find a way of their own. */
function back(s: Tide, ctx: Ctx, m: March) {
  m.tries += 1;
  if (m.tries >= TRIES) {
    tell(s, ctx, `gave-in-${m.cast}`, 9);
    return leaves(s, m, -1);
  }
  m.last = -1;
  lineUp(s, m);
  ctx.signal('ready', `c${m.at}`);
}

function step(s: Tide, ctx: Ctx, m: March) {
  if (near(m.at, m.to)) {
    if (m.no < STORY) ctx.tell(`home-${m.cast}-${m.no + 1}`, 14, { n: COUNT[m.n]! });
    else tell(s, ctx, `home-${m.cast}`, 5, { n: COUNT[m.n]!, ...(m.lost && { lost: 1 }), ...(m.laps > 0 && { round: 1 }) });
    return leaves(s, m, 1);
  }
  if (m.cast === 'boots' && s.water[m.at]! >= DROWNS) {
    ctx.first('failure', 'washed');
    tell(s, ctx, 'washed', 9);
    return back(s, ctx, m);
  }
  if (++m.steps > (m.turns === 0 ? 45 : 150)) return back(s, ctx, m);
  if (m.turns === 0) {
    if (!isBeckoned(s, m)) return;
    heeds(s, m);
  }
  const to = front(m);
  if (!goes(s, m, m.at, to)) {
    if (!m.halts) {
      m.halts = true;
      ctx.first('sense', 'front');
      if (to < SEA) ctx.signal('halt', `c${to}`);
      return;
    }
    if (m.turns === 0) return;
    m.halts = false;
    m.spun += 1;
    turn(m);
    if (ctx.first('rule', `turn-${m.cast}`)) ctx.tell(`turn-${m.cast}`, 9);
    if (m.spun < 4) return;
    ctx.first('failure', `stuck-${m.cast}`);
    tell(s, ctx, `stuck-${m.cast}`, 9);
    return back(s, ctx, m);
  }
  m.at = to;
  m.halts = false;
  m.spun = 0;
  if (m.cast === 'boots') {
    if (s.reeds[to]! >= 3 && ctx.first('rule', 'stamped')) ctx.tell('stamped', 8);
    s.reeds[to] = 0;
    if (s.firm[to] === 0) lay(s, to, -4);
    if (!m.lost && m.n > 1 && s.water[to]! >= KNEE / 2) {
      m.lost = true;
      m.n -= 1;
      if (ctx.first('rule', 'stayed')) ctx.tell('stayed', 9);
      if (s.glint === '' && !s.found.includes('boot')) [s.glint, s.lies] = ['boot', to];
    }
  }
  if (row(to) === row(m.to) && m.dir % 2 === 0) ctx.signal('level', `c${front(m)}`);
  if (m.turns === 0) return;
  if (!m.been.includes(pose(m))) {
    m.been.push(pose(m));
    return;
  }
  m.been = [pose(m)];
  m.laps += 1;
  if (m.laps > 1) return back(s, ctx, m);
  ctx.first('failure', `round-${m.cast}`);
  tell(s, ctx, `round-${m.cast}`, 8);
  ctx.signal('round', `c${front(m)}`);
}
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** A moment of theirs. `here` says whether there is anybody to see what they have not seen yet, and `mouth` where the river ends. */
export function marches(s: Tide, ctx: Ctx, here: boolean, mouth: () => number, name: (key: string) => void) {
  if (ctx.again === 0 || s.t % STRIDE !== 0) return;
  const m = (s.march ??= nobody(ctx.again % 2 === 1 ? 'boots' : 'feet'));
  if (m.at < 0) {
    if (s.t < m.next || (m.no >= STORY ? m.told === 'enough' : !here)) return;
    if (m.no >= STORY && m.told === '') {
      if (m.asks || !here) return;
      m.asks = true;
      ctx.tell(m.cast === 'boots' ? 'order' : 'shod', 16);
      return;
    }
    comes(s, ctx, m, mouth(), here);
    if (m.no === 0) for (const key of ['@front', '@column']) name(key);
    return;
  }
  if (m.walks) for (let k = s.slow ? 3 : 1; k > 0 && m.at >= 0 && m.walks; k--) step(s, ctx, m);
  else if (s.t >= m.next && (here || m.no >= STORY)) m.walks = true;
  else if (s.t % TIDE === 0) ctx.signal('ready', `c${m.at}`);
}

export const signals: Readonly<Record<string, SignalSpec>> = {
  ready: { say: 'a column waits to be told' },
  halt: { say: 'the column halts' },
  level: { say: 'the column is level with where it is going' },
  round: { say: 'the column goes round in circles' },
};

const last = (key: string, cast: March['cast'], say: string, told: March['told'], act: (s: Tide) => void): [string, DeedSpec<Tide>] => [key, {
  say, handOnly: true, light: true,
  can: (s) => !!s.march?.asks && s.march.cast === cast,
  act(s, _, ctx) {
    s.hand = ctx.now;
    Object.assign(s.march!, { asks: false, told, next: s.t + TIDE });
    act(s);
    ctx.tell(`did-${key}`, 14);
    return true;
  },
}];
export const deeds: Readonly<Record<string, DeedSpec<Tide>>> = {
  march: {
    say: 'tell them to go on', chore: 'telling a column to go on', answers: 'ready', about: ['turn', 'front'],
    can: (s) => !!s.march && s.march.at >= 0 && !s.march.walks,
    because: (s) => (s.march && s.march.at >= 0 ? 'they were walking already' : 'nobody was crossing the shore'),
    touches: () => [{ what: 'march', say: 'told them to go on' }],
    act(s, _, ctx) {
      if (ctx.habit === 0) s.hand = ctx.now;
      s.march!.walks = true;
      return true;
    },
  },
  ...Object.fromEntries([
    last('resign', 'boots', 'pat it flat again', 'more', () => {}),
    last('fold', 'boots', 'fold it into a boat', 'enough', (s) => { for (let x = 1; x < W - 1; x++) if (s.water[11 * W + x] === 0) s.reeds[11 * W + x] = 6; }),
    last('dismiss', 'feet', 'tell them that they can go', 'enough', () => {}),
    last('silence', 'feet', 'say nothing', 'more', () => {}),
  ]),
};
/** What there is to say to them now, for the page. */
export const orders = (s: Tide): readonly { key: string; say: string }[] =>
  Object.keys(deeds).filter((key) => deeds[key]!.can(s, {}, undefined as unknown as Ctx)).map((key) => ({ key, say: deeds[key]!.say }));

const TURNS: Readonly<Record<number, string>> = { 1: 'left', [-1]: 'right', 2: 'by turns', 0: 'to your hand' };
export const turnOf = (s: Tide): string => (s.march && s.march.at >= 0 ? TURNS[s.march.turns]! : 'nowhere');
export const TURNINGS = ['left', 'right', 'by turns', 'to your hand', 'nowhere'].map((value) => ({ value, say: value }));
