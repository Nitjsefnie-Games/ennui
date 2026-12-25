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
export const CHECKS = ['always', 'before', 'first', 'near', 'beside', 'pushed', 'down', 'friend', 'large', 'rung'] as const;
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

/** What two bands leave behind who came as one and went home. It lies there or stands there, and is told nothing. */
export const KEEPS = ['plant', 'soup', 'roast', 'doll', 'bell', 'laces', 'mat', 'round', 'lamp', 'bed'] as const;
export type Keep = (typeof KEEPS)[number];
export interface Kept {
  what: Keep;
  x: number;
  y: number;
}
/** Those that stand in the way. The others are walked on. */
const SOLID: ReadonlySet<Keep> = new Set(['plant', 'soup', 'roast', 'doll', 'bell', 'round']);
/** Turns that somebody spends at the soup, and on the roundabout. */
const EATS = 2;
const RIDES = 3;
/** Whoever has come to lie in a bed does not count the turns, and whoever has had their laces tied together needs longer to get up. */
export const ASLEEP = 99;
const TIED = 4;

export type Fate = 'done' | 'nothing' | 'blocked' | 'moved' | 'toppled' | 'both' | 'braced' | 'many' | 'gone' | 'tripped' | 'over' | 'hit' | 'candle' | 'up' | 'lies';

/** One turn of one figure, for whoever looks back at it. */
export interface Turn {
  beat: number;
  who: number;
  act: Act | 'rise' | 'fallen' | 'bored' | 'eats' | 'rides' | 'wipes';
  /** Which part of the card was followed. */
  part: 'do' | 'do2' | 'else';
  fate: Fate;
  /** Whom it happened to, or -1. */
  to: number;
  /** The trait that changed what was done. */
  bent?: string;
  /** What stands or lies there had to do with it. */
  kept?: true;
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
  /** The cell on which there is something besides, in each of those, or -1 once it is not there any more. */
  kept?: number[];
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
  /** Turns that went on what stands there, and whether the next one does. */
  spent: number;
  wipes: boolean;
}

/**
 * Ours stand below and go first, then theirs. `far`: the candle is theirs and stands at the far end, and it is ours who
 * come for it.
 */
export function fight(ours: readonly Post[], theirs: readonly Post[], far = false, told?: Told, kept?: Kept): Result {
  const all: Body[] = [];
  const grid = new Int8Array(WIDE * DEEP).fill(-1);
  for (const list of [ours, theirs]) for (const post of list) {
    grid[post.y * WIDE + post.x] = all.length;
    all.push({
      ours: list === ours, x: post.x, y: post.y, down: 0, low: false, held: false, gone: false, shoes: post.shoes, post,
      pushed: false, scared: false, did: '', times: 0, spent: 0, wipes: false,
    });
  }
  const n = all.length;
  const candle = far ? MIDDLE : (DEEP - 1) * WIDE + MIDDLE;
  let end: End | undefined;
  let by = -1;
  let close = 99;
  let beat = 0;
  const thing = kept?.what;
  /** Where it is, and the same once more if it stands in the way. */
  let spot = kept ? kept.y * WIDE + kept.x : -1;
  let wall = kept && SOLID.has(kept.what) ? spot : -1;
  /** Whether it had to do with the turn that somebody is having. */
  let odd = false;
  let rung = false;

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
    if (thing === 'bed' && b.y * WIDE + b.x === spot) {
      b.down = ASLEEP;
      odd = true;
    }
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

  /** Somebody walks into it, or shoves it, or hits it with a shoe. */
  function knock() {
    odd = true;
    if (thing === 'doll') spot = wall = -1;
    if (thing !== 'bell') return;
    rung = true;
    for (const b of all) if (b.ours && b.down > 0) b.down = 0;
  }

  function walk(i: number, dx: number, dy: number): Fate {
    const b = all[i]!;
    const c = cell(b.x + dx, b.y + dy);
    if (c < 0) return did('blocked', -1);
    if (c === wall) {
      odd = true;
      if (thing === 'bell') knock();
      // Nobody gets past what is planted, and one waits for a doll to step aside. Round the others there is a way, on the side of the candle.
      const side = Math.sign(MIDDLE - b.x) || -1;
      const free = (x: number) => { const to = cell(x, b.y); return to >= 0 && to !== candle && grid[to]! < 0; };
      const x = [b.x + side, b.x - side].find(free);
      if (thing === 'plant' || thing === 'doll' || dy === 0 || x === undefined) return did('blocked', -1);
      move(i, x, b.y);
      return did('moved', -1);
    }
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
      if (beyond < 0 || beyond === candle || beyond === wall || grid[beyond]! >= 0) return did('blocked', j);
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
    if (j < 0 && thing === 'doll' && cell(b.x, b.y + dy) === wall) {
      knock();
      return did('toppled', -1);
    }
    if (j < 0) {
      if (wall >= 0 && cell(b.x, b.y + dy) === wall) knock();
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
    else if (c === wall) {
      knock();
      if (!lies(l)) fall(l);
      return did('toppled', last);
    }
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
      if (y * WIDE + b.x === wall) {
        knock();
        return did('done', -1);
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
      // To theirs a doll is one of ours.
      if (j < 0) return thing === 'doll' && !b.ours && wall >= 0 && cell(x, y) === wall;
      // Whoever lies there is in nobody's way.
      return all[j]!.ours !== b.ours && !lies(all[j]!);
    };
    switch (what) {
      case 'always': return true;
      case 'before': return foe(b.x, b.y + dy);
      case 'first': return beat === 0;
      case 'large': {
        const j = at(b.x, b.y + dy);
        return j >= 0 && foe(b.x, b.y + dy) && all[j]!.post.bent === 'large';
      }
      case 'near': return foe(b.x, b.y + dy) || foe(b.x, b.y + 2 * dy);
      case 'beside': return foe(b.x - 1, b.y) || foe(b.x + 1, b.y);
      case 'pushed': return b.pushed;
      case 'down': return all.some((o, j) => j !== i && o.ours === b.ours && !o.gone && o.down > 0);
      case 'rung': return rung;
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
        // Whoever of theirs gets wind of it, two steps away, goes there first, and then on as they were told.
        if (thing === 'roast' && !b.ours && b.spent === 0) {
          const [kx, ky] = [spot % WIDE, Math.floor(spot / WIDE)];
          const [dx, ddy] = [Math.sign(kx - b.x), Math.sign(ky - b.y)];
          const far = Math.abs(kx - b.x) + Math.abs(ky - b.y);
          if (far === 1) b.spent = 1;
          else if (far <= 2) {
            const fate = dx !== 0 ? walk(i, dx, 0) : 'blocked';
            if (fate !== 'blocked' || end) {
              odd = true;
              return fate;
            }
            if (ddy !== 0) {
              odd = ddy !== dy;
              return walk(i, 0, ddy);
            }
          }
        }
        const goal = b.ours ? 0 : DEEP - 1;
        // On the last row the candle is to one side.
        if (b.y === goal) return b.ours === far ? walk(i, Math.sign(MIDDLE - b.x), 0) : did('blocked', -1);
        return walk(i, 0, dy);
      }
      case 'swap': {
        const j = at(b.x, b.y + dy);
        if (j < 0 && thing === 'doll' && wall >= 0 && cell(b.x, b.y + dy) === wall) {
          odd = true;
          const [x, y] = [b.x, b.y];
          move(i, x, y + dy);
          spot = wall = y * WIDE + x;
          return did('moved', -1);
        }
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

  /** Somebody has come to where it is, by themselves or `shoved`. Returns what became of whatever they or the other one did. */
  function comes(j: number, shoved: boolean, fate: Fate): Fate {
    const b = all[j]!;
    switch (thing) {
      case 'mat':
        if (shoved) break;
        // One wipes one's feet.
        odd = true;
        b.wipes = true;
        return fate;
      case 'bed':
        fall(b);
        return fate;
      case 'lamp':
        if (b.ours) return fate;
        // The first of them puts it out, and has done what they came for.
        spot = -1;
        break;
      default: return fate;
    }
    odd = true;
    leave(j);
    whom = j;
    return 'gone';
  }
  /** One place round the roundabout, with the clock, if there is room. */
  function ride(i: number): Fate {
    const b = all[i]!;
    const [x, y] = [spot % WIDE, Math.floor(spot / WIDE)];
    const [dx, dy] = [b.x - x, b.y - y];
    const c = cell(x - dy, y + dx);
    if (c < 0 || c === candle || grid[c]! >= 0) return did('blocked', -1);
    move(i, x - dy, y + dx);
    return did('moved', -1);
  }

  function turn(i: number) {
    const b = all[i]!;
    if (b.gone) return;
    const dy = b.ours ? -1 : 1;
    b.held = false;
    if (b.down > 0) {
      b.down -= 1;
      b.times = 0;
      told?.turns.push({ beat, who: i, act: b.down > 0 ? 'fallen' : 'rise', part: 'else', fate: 'up', to: -1, ...(b.down > TIED && { kept: true as const }) });
      return;
    }
    if ((thing === 'soup' || thing === 'round') && b.spent < (thing === 'soup' ? EATS : RIDES) && Math.abs(b.x - spot % WIDE) + Math.abs(b.y - Math.floor(spot / WIDE)) === 1) {
      b.spent += 1;
      b.times = 0;
      b.low = false;
      const fate = thing === 'round' ? ride(i) : 'done';
      told?.turns.push({ beat, who: i, act: thing === 'round' ? 'rides' : 'eats', part: 'else', fate, to: -1, kept: true });
      return;
    }
    if (b.wipes) {
      b.wipes = false;
      b.times = 0;
      told?.turns.push({ beat, who: i, act: 'wipes', part: 'else', fate: 'done', to: -1, kept: true });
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
    odd = false;
    const had = spot < 0 ? -1 : grid[spot]!;
    const lay = had < 0 ? 0 : all[had]!.down;
    let fate = perform(i, act, dy);
    if (spot >= 0 && !end) {
      const j = grid[spot]!;
      // From a doormat one is shoved out of the door as well as onto it.
      if (thing === 'mat' && act === 'shove' && had >= 0 && had !== i && !all[had]!.gone && (j !== had || all[had]!.down > lay)) fate = comes(had, true, fate);
      else if (j >= 0 && j !== had) fate = comes(j, act === 'shove' && j !== i, fate);
      // It goes across the whole row, and nobody falls over it twice.
      if (thing === 'laces') for (const o of all) if (o.spent === 0 && !o.gone && o.y === kept!.y && o.y !== rows[all.indexOf(o)]) {
        o.spent = 1;
        odd = true;
        if (!lies(o)) o.down = TIED;
      }
    }
    if (thing === 'laces') all.forEach((o, k) => { rows[k] = o.y; });
    const to = whom;
    // Nobody gets tired of what did not happen, or of waiting.
    const real = act !== 'wait' && fate !== 'nothing' && fate !== 'blocked';
    b.times = !real ? 0 : act === b.did ? b.times + 1 : 1;
    b.did = act;
    told?.turns.push({ beat, who: i, act, part, fate, to, ...(why && { bent: why }), ...(odd && { kept: true as const }) });
  }

  /** The row in which each of them stood after the last turn. */
  const rows = all.map((b) => b.y);
  const frame = () => {
    told?.frames.push(all.map(({ ours: o, x, y, down, low, held, gone, shoes }) => ({ ours: o, x, y, down, low, held, gone, shoes })));
    if (told && kept) (told.kept ??= []).push(spot);
  };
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
