/** One fight: no luck in it, and no life around it. The same two line-ups always end the same way. */

export const WIDE = 5;
export const DEEP = 6;
export const BEATS = 10;
/** Where the candle stands, on the last row. */
export const MIDDLE = 2;
/** The first row a hand may put somebody on. */
export const OURS = 3;
/** Turns somebody who has fallen stays down. */
const FALLEN = 2;
/** Turns running in which anybody can do the same thing. Then they are bored with it, and let one go by. */
const RUNNING = 3;

export const ACTS = ['wait', 'shove', 'step', 'hold', 'throw', 'lie', 'swap', 'help', 'left', 'right', 'back'] as const;
export type Act = (typeof ACTS)[number];
export const CHECKS = ['always', 'before', 'first', 'near', 'beside', 'pushed', 'down', 'friend', 'large'] as const;
export type Check = (typeof CHECKS)[number];

/** “If …, do …, otherwise …”, or “If …, do …, if not but …, do …, otherwise …”. */
export interface Order {
  if: Check;
  do: Act;
  if2?: Check;
  do2?: Act;
  else: Act;
}
export interface Post {
  x: number;
  y: number;
  order: Order;
  /** Bends the order: a trait of pastime 2, or none. */
  bent: string;
  /** Things it can throw. */
  shoes: number;
}

export type Fate = 'done' | 'nothing' | 'blocked' | 'moved' | 'toppled' | 'both' | 'braced' | 'many' | 'gone' | 'tripped' | 'over' | 'hit' | 'candle' | 'up' | 'lies';

/** One turn of one figure, for whoever looks back at it. */
export interface Turn {
  beat: number;
  who: number;
  act: Act | 'rise' | 'fallen' | 'bored';
  /** Which part of the card was followed. */
  part: 'do' | 'do2' | 'else';
  fate: Fate;
  /** Whom it happened to, or -1. */
  to: number;
  /** The trait that changed what was done. */
  bent?: string;
}
export interface Figure {
  ours: boolean;
  x: number;
  y: number;
  /** Turns it still lies there after a fall. */
  down: number;
  /** Lying down on purpose. */
  low: boolean;
  held: boolean;
  gone: boolean;
  shoes: number;
}
export interface Told {
  turns: Turn[];
  /** Everybody, as they stood at the start and after every half beat. */
  frames: Figure[][];
}
export type End = 'bored' | 'gone' | 'blown' | 'knocked' | 'rolled' | 'shot' | 'taken';
export interface Result {
  /** Whether what was to be kept burning still burns. */
  held: boolean;
  end: End;
  beats: number;
  /** Who did it to the candle, or -1. */
  by: number;
  /** How close they came, in steps: less is closer. */
  close: number;
}

interface Body extends Figure {
  post: Post;
  pushed: boolean;
  scared: boolean;
  /** What was done last, and for how many turns running. */
  did: Act | '';
  times: number;
}

/**
 * Ours stand below and go first, then theirs. `far`: the candle is theirs and stands at the far end, and it is ours who
 * come for it.
 */
export function fight(ours: readonly Post[], theirs: readonly Post[], far = false, told?: Told): Result {
  const all: Body[] = [];
  const grid = new Int8Array(WIDE * DEEP).fill(-1);
  for (const list of [ours, theirs]) for (const post of list) {
    grid[post.y * WIDE + post.x] = all.length;
    all.push({
      ours: list === ours, x: post.x, y: post.y, down: 0, low: false, held: false, gone: false, shoes: post.shoes, post,
      pushed: false, scared: false, did: '', times: 0,
    });
  }
  const n = all.length;
  const candle = far ? MIDDLE : (DEEP - 1) * WIDE + MIDDLE;
  let end: End | undefined;
  let by = -1;
  let close = 99;
  let beat = 0;

  const cell = (x: number, y: number) => (x < 0 || y < 0 || x >= WIDE || y >= DEEP ? -1 : y * WIDE + x);
  const at = (x: number, y: number) => {
    const c = cell(x, y);
    return c < 0 ? -1 : grid[c]!;
  };
  /** Whom the last thing done was done to, or -1. */
  let whom = -1;
  const did = (fate: Fate, to: number): Fate => {
    whom = to;
    return fate;
  };
  const lies = (b: Body) => b.down > 0 || b.low;
  const fall = (b: Body) => {
    b.down = FALLEN;
    b.low = false;
    b.held = false;
  };
  const out = (how: End, who: number) => {
    end = how;
    by = who;
  };
  const move = (i: number, x: number, y: number) => {
    const b = all[i]!;
    grid[b.y * WIDE + b.x] = -1;
    [b.x, b.y] = [x, y];
    grid[y * WIDE + x] = i;
  };
  const leave = (i: number) => {
    const b = all[i]!;
    grid[b.y * WIDE + b.x] = -1;
    b.gone = true;
  };

  function walk(i: number, dx: number, dy: number): Fate {
    const b = all[i]!;
    const c = cell(b.x + dx, b.y + dy);
    if (c < 0) return did('blocked', -1);
    if (c === candle) {
      if (b.ours !== far) return did('blocked', -1);
      out(far ? 'taken' : 'blown', i);
      [b.x, b.y] = [b.x + dx, b.y + dy];
      return did('candle', -1);
    }
    const j = grid[c]!;
    if (j < 0) {
      move(i, b.x + dx, b.y + dy);
      return did('moved', -1);
    }
    const o = all[j]!;
    if (!lies(o)) return did('blocked', j);
    if (o.down > 0) {
      // Whoever has only fallen is stepped over, if there is somewhere to step.
      const [x, y] = [b.x + 2 * dx, b.y + 2 * dy];
      const beyond = cell(x, y);
      if (beyond < 0 || beyond === candle || grid[beyond]! >= 0) return did('blocked', j);
      move(i, x, y);
      return did('over', j);
    }
    fall(b);
    return did('tripped', j);
  }

  /** How many of one side stand in a row from here on. */
  function row(x: number, y: number, dy: number, side: boolean): number {
    let n = 0;
    for (let j = at(x, y); j >= 0 && all[j]!.ours === side && !lies(all[j]!); j = at(x, y + n * dy)) n += 1;
    return n;
  }
  /** How heavy a row of so many is. A large one counts for two. */
  function weight(x: number, y: number, dy: number, n: number): number {
    let sum = n;
    for (let k = 0; k < n; k++) if (all[at(x, y + k * dy)]!.post.bent === 'large') sum += 1;
    return sum;
  }
  const firm = (b: Body) => b.held || (b.post.bent === 'stubborn' && b.down === 0);

  /** Somebody can shove as many as there are of their own behind them, themselves included. */
  function shove(i: number, dy: number): Fate {
    const b = all[i]!;
    const j = at(b.x, b.y + dy);
    if (j < 0) {
      // There was nobody there to stop them.
      fall(b);
      return did('nothing', -1);
    }
    const t = all[j]!;
    if (t.ours !== b.ours) t.pushed = true;
    const n = lies(t) ? 1 : row(b.x, b.y + dy, dy, t.ours);
    for (let k = 1; k <= n; k++) if (firm(all[at(b.x, b.y + k * dy)]!)) {
      fall(b);
      return did('braced', j);
    }
    if (weight(b.x, b.y, -dy, row(b.x, b.y, -dy, b.ours)) < weight(b.x, b.y + dy, dy, n)) {
      fall(b);
      return did('many', j);
    }
    const y = b.y + (n + 1) * dy;
    const c = cell(b.x, y);
    const last = at(b.x, b.y + n * dy);
    const l = all[last]!;
    if (c === candle) {
      out(lies(l) ? 'rolled' : 'knocked', last);
      [l.x, l.y] = [b.x, y];
      return did('candle', last);
    }
    // Over the edge of the light, or against the wall, and that was that.
    if (c < 0) leave(last);
    else if (grid[c]! >= 0) {
      // Whoever has nowhere to go falls, and so does whoever they fall against.
      const behind = all[grid[c]!]!;
      if (firm(behind)) return did('braced', j);
      const both = !lies(behind) && !lies(l);
      if (!lies(behind)) fall(behind);
      if (!lies(l)) fall(l);
      return did(both ? 'both' : 'toppled', last);
    } else move(last, b.x, y);
    for (let k = n - 1; k >= 1; k--) move(at(b.x, b.y + k * dy), b.x, b.y + (k + 1) * dy);
    return did(l.gone ? 'gone' : 'moved', l.gone ? last : j);
  }

  function toss(i: number, dy: number): Fate {
    const b = all[i]!;
    if (b.shoes === 0) return did('nothing', -1);
    b.shoes -= 1;
    for (let y = b.y + dy; y >= 0 && y < DEEP; y += dy) {
      if (y * WIDE + b.x === candle) {
        out('shot', i);
        return did('candle', -1);
      }
      const j = at(b.x, y);
      if (j < 0 || lies(all[j]!)) continue;
      if (all[j]!.ours !== b.ours) all[j]!.pushed = true;
      fall(all[j]!);
      return did('hit', j);
    }
    return did('done', -1);
  }

  function check(i: number, what: Check, dy: number): boolean {
    const b = all[i]!;
    const foe = (x: number, y: number) => {
      const j = at(x, y);
      // Whoever lies there is in nobody's way.
      return j >= 0 && all[j]!.ours !== b.ours && !lies(all[j]!);
    };
    switch (what) {
      case 'always': return true;
      case 'before': return foe(b.x, b.y + dy);
      case 'first': return beat === 0;
      case 'large': {
        const j = at(b.x, b.y + dy);
        return foe(b.x, b.y + dy) && all[j]!.post.bent === 'large';
      }
      case 'near': return foe(b.x, b.y + dy) || foe(b.x, b.y + 2 * dy);
      case 'beside': return foe(b.x - 1, b.y) || foe(b.x + 1, b.y);
      case 'pushed': return b.pushed;
      case 'down': return all.some((o, j) => j !== i && o.ours === b.ours && !o.gone && o.down > 0);
      case 'friend': {
        const j = at(b.x, b.y + dy);
        return j >= 0 && all[j]!.ours === b.ours && !lies(all[j]!);
      }
    }
  }

  function perform(i: number, act: Act, dy: number): Fate {
    const b = all[i]!;
    if (b.low && act !== 'lie') b.low = false;
    switch (act) {
      case 'wait': return did('done', -1);
      case 'hold':
        b.held = true;
        return did('done', -1);
      case 'lie':
        b.low = true;
        return did('lies', -1);
      case 'shove': return shove(i, dy);
      case 'throw': return toss(i, dy);
      case 'back': return walk(i, 0, -dy);
      case 'left': return walk(i, -1, 0);
      case 'right': return walk(i, 1, 0);
      case 'step': {
        const goal = b.ours ? 0 : DEEP - 1;
        // On the last row the candle is to one side.
        if (b.y === goal) return b.ours === far ? walk(i, Math.sign(MIDDLE - b.x), 0) : did('blocked', -1);
        return walk(i, 0, dy);
      }
      case 'swap': {
        const j = at(b.x, b.y + dy);
        if (j < 0) return did('nothing', -1);
        const t = all[j]!;
        if (t.held || (t.post.bent === 'stubborn' && t.down === 0)) return did('braced', j);
        const [x, y] = [b.x, b.y];
        grid[t.y * WIDE + t.x] = i;
        grid[y * WIDE + x] = j;
        [b.x, b.y, t.x, t.y] = [t.x, t.y, x, y];
        return did('moved', j);
      }
      case 'help': {
        for (const [dx, d] of [[0, dy], [-1, 0], [1, 0], [0, -dy]] as const) {
          const j = at(b.x + dx, b.y + d);
          if (j < 0 || all[j]!.ours !== b.ours || all[j]!.down === 0) continue;
          all[j]!.down = 0;
          return did('up', j);
        }
        return did('nothing', -1);
      }
    }
  }

  function turn(i: number) {
    const b = all[i]!;
    if (b.gone) return;
    const dy = b.ours ? -1 : 1;
    b.held = false;
    if (b.down > 0) {
      b.down -= 1;
      b.times = 0;
      told?.turns.push({ beat, who: i, act: b.down > 0 ? 'fallen' : 'rise', part: 'else', fate: 'up', to: -1 });
      return;
    }
    const { order, bent } = b.post;
    const part = check(i, order.if, dy) ? 'do' : order.if2 && order.do2 && check(i, order.if2, dy) ? 'do2' : 'else';
    let act = order[part]!;
    let why = '';
    if (bent !== '') {
      const meant = act;
      if (bent === 'afraid' && !b.scared && check(i, 'before', dy)) {
        b.scared = true;
        act = 'back';
      } else if (bent === 'restless' && act === 'wait') act = 'step';
      else if (bent === 'thrifty' && act === 'throw') act = 'wait';
      else if (bent === 'gentle' && act === 'shove') act = 'swap';
      else if (bent === 'why' && beat === 0) act = 'wait';
      else if (bent === 'hungry' && beat < 2) act = 'wait';
      else if (bent === 'stubborn' && (act === 'step' || act === 'left' || act === 'right' || act === 'back' || act === 'swap')) act = 'wait';
      else if (bent === 'goat') act = at(b.x, b.y + dy) >= 0 ? 'shove' : 'step';
      if (act !== meant) why = bent;
    }
    b.pushed = false;
    if (act === b.did && b.times >= RUNNING) {
      b.times = 0;
      b.low = false;
      told?.turns.push({ beat, who: i, act: 'bored', part, fate: 'done', to: -1 });
      return;
    }
    const fate = perform(i, act, dy);
    const to = whom;
    // Nobody gets tired of what did not happen, or of waiting.
    const real = act !== 'wait' && fate !== 'nothing' && fate !== 'blocked';
    b.times = !real ? 0 : act === b.did ? b.times + 1 : 1;
    b.did = act;
    told?.turns.push({ beat, who: i, act, part, fate, to, ...(why && { bent: why }) });
  }

  const frame = () => told?.frames.push(all.map(({ ours: o, x, y, down, low, held, gone, shoes }) => ({ ours: o, x, y, down, low, held, gone, shoes })));
  frame();
  const first = ours.length;
  for (; beat < BEATS && !end; beat++) {
    for (let i = 0; i < first && !end; i++) turn(i);
    frame();
    for (let i = first; i < n && !end; i++) turn(i);
    frame();
    let left = far;
    for (let i = far ? 0 : first; i < (far ? first : n); i++) {
      const b = all[i]!;
      if (b.gone) continue;
      left = true;
      const steps = far ? b.y + Math.abs(b.x - MIDDLE) : DEEP - 1 - b.y + Math.abs(b.x - MIDDLE);
      if (steps < close) close = steps;
    }
    if (!left && !end) {
      end = 'gone';
      beat++;
      break;
    }
  }
  const burns = end === undefined || end === 'gone';
  return { held: burns, end: end ?? 'bored', beats: beat, by, close: burns ? close : 0 };
}
