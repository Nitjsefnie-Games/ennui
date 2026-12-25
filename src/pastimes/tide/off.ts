import type { Ctx, DeedSpec, SenseSpec, SignalSpec, TaleSpec } from '../../core/types.ts';
import { busyElsewhere, savesForTwo } from '../gifts.ts';
import { HELD, type Kind, type Tide } from './rules.ts';
import { run, SEA, TIDE, W } from './water.ts';

/**
 * A day off for the sea. Somebody has to come in for it, once, and go out again: the player is the water, and those who live on the shore come down to it and tell the sea what they think of
 * whoever lives up there. How the sea comes in from then on is said once in a life.
 */
export type How = '' | 'mine' | 'stick' | 'call' | 'same';
/** Who stands there and has something to tell the sea. */
export interface Speaker {
  kind: Kind | 'gull';
  /** Which of its stories it tells, and what is in it. */
  way: string;
  who: string;
  n: string;
  /** Where it stands, and where the water has to be for it to be heard. */
  at: number;
  by: number;
  /** What water there is anyway in both of these places. */
  damp: readonly [number, number];
  /** For how many seconds the water has been near enough, and whether it was too near. */
  held: number;
  wet: boolean;
  /** For how many seconds it has not been, all in all. */
  waits: number;
}
export interface Off {
  /** Seconds of company, and those since anything else that takes a great deal was settled, then since the sea has asked, and in the end since it is back. */
  sat: number;
  rest: number;
  /** How often it has shown that it is tired, and when it has asked, or 0. */
  hints: number;
  open: number;
  /** Somebody has said that they will, and all that it takes is put by. */
  put: boolean;
  takes: number;
  /** Somebody stands in for it, since they have begun or gone on, and when they last did. */
  on: boolean;
  begun: boolean;
  at: number;
  /** How high they stand, and how high they have stood, every other second. */
  level: number;
  line: number[];
  who: Speaker[];
  no: number;
  /** Seconds until the next one comes forward. */
  lull: number;
  /** What there is out there where nobody has been has been seen. */
  bare: boolean;
  how: How;
  /** How it goes in and out, in twenty-fifths of a tide, as a share of its highest, how high that was, when it is there and when it stops to listen. */
  shape: number[];
  top: number;
  peak: number;
  listens: number;
  /** The moment of the tide at which it was let in, or -1, and how many tides it has been kept waiting. */
  from: number;
  missed: number;
}

const LEAST = 40;
const EACH = 3;
export const MOST = 60;
/** Seconds of company after which it is late for the first time, sits down for the first time, and asks. */
const TIRED = [600, 1200, 1800] as const;
const SOONER = 600;
/** Between two of them, for somebody who has been here for long. */
const BETWEEN = 150;
const PAUSE = 300;
/** For so long everybody else waits with theirs, and after so long it is asked for all the same. */
const POLITE = 1500;
const COMPANY = 60;
const AFTER = 600;

/** As far out and as far in as somebody can go, and how far out nobody has ever been. */
export const OUT = 40;
export const IN = 330;
const BARE = 60;
export const STEP = 5;
/** So many of them come, and nobody stands higher than this, which is higher than the sea has ever been. */
const SPEAKERS = 5;
const TOP = 305;
/** How much higher than the ground beside it somebody has to stand, for there to be a way of being near them. */
const ROOM = 14;
/** Seconds that somebody needs for each of the two things that they say. */
const SAYS = [2, 11, 19] as const;
/** How deep it is where one is heard, and where one is felt. */
const HEARD = 4;
const FELT = 9;
/** And how deep at most in either place before the sea comes. */
const DAMP = 14;
/** After so many seconds of waiting it speaks up, wherever the water is. */
const LOUD = 60;
/** Water left to itself comes in, by so much every other second. */
const CREEPS = 2;
const PASSES = 6;
/** It has been kept waiting for so many tides, and comes by itself. */
export const PATIENT = 3;

export const noOff = (sat = 0): Off => ({
  sat, rest: 0, hints: 0, open: 0, put: false, takes: 0, on: false, begun: false, at: 0, level: 0, line: [], who: [], no: 0, lull: 0, bare: false, how: '', shape: [], top: 0, peak: TIDE / 2, listens: -1, from: -1, missed: 0,
});
/** Whoever has been here for long sees it get tired within a few minutes. */
export const lateOff = (moments: number): Off => noOff(Math.min(moments, TIRED[2] - PAUSE));

/** Whether the sea has asked, and has not been told yet how it is to be. */
export const wants = (s: Tide): boolean => s.off.open > 0 && s.off.how === '';
export const asks = (s: Tide): boolean => wants(s) && (s.off.begun || (!s.off.put && s.off.rest < POLITE));
/** All that it takes: more, the more of them there are to look after. */
export const whole = (s: Tide): number => (s.off.put ? s.off.takes : Math.min(MOST, LEAST + EACH * Object.keys(s.folk).length));
export const promised = (s: Tide): number => (wants(s) && s.off.put && !s.off.begun ? s.off.takes : 0);
/** Whoever speaks now, or is about to. */
export const speaker = (s: Tide): Speaker | undefined => (s.off.on && s.off.lull === 0 ? s.off.who[s.off.no] : undefined);
/** How much of it has been heard: 0, 1 or 2 things. */
export const heardOf = (x: Speaker): number => SAYS.filter((n, i) => i < 2 && x.held >= n).length;
/** Whether it has given up waiting for that. */
export const loud = (x: Speaker): boolean => x.waits >= LOUD;
export const near = (s: Tide, x: Speaker): boolean => loud(x) || s.water[x.by]! >= x.damp[1] + HEARD;
/** The next one is about to come down, and the sea stands already where they would, or would in a moment. Nobody comes only to get wet feet. */
export const crowds = ({ off, ground }: Tide): boolean => {
  const x = off.on && off.lull === 1 && off.who[off.no];
  return !!x && off.level > ground[x.at]! - 2 * STEP;
};
/** Everybody has said what they had to say, and there is only the way out left. */
export const outward = (s: Tide): boolean => s.off.on && s.off.no >= s.off.who.length;

/** Seconds of company until it asks, if nothing else comes between. */
export const asksIn = ({ off }: Tide): number => Math.max(TIRED[2] - off.sat, PAUSE - off.rest + (2 - Math.min(2, off.hints)) * BETWEEN);
/** One more second with somebody there. `free` says that nothing else on the shore wants an answer. */
export function tires(s: Tide, ctx: Ctx, free: boolean) {
  const { off } = s;
  if (ctx.now - ctx.here > COMPANY || off.on) return;
  off.sat += 1;
  if (off.how !== '') {
    if (off.sat === AFTER) ctx.tell(`after-${off.how}`, 12);
    return;
  }
  off.rest += 1;
  if (off.open > 0) return;
  const due = off.sat >= TIRED[Math.min(off.hints, 2)]! - (ctx.again > 0 ? SOONER * Math.min(1, off.hints) : 0);
  if (off.hints < 2) {
    if (!due || !free || off.rest < BETWEEN) return;
    off.hints += 1;
    off.rest = 0;
    ctx.tell(`tired-${off.hints}`, 12);
    return;
  }
  if (busyElsewhere(ctx, 'drying') || savesForTwo(ctx, 'ebbed')) off.rest = 0;
  if (!due || !free || off.rest < PAUSE) return;
  Object.assign(off, { open: ctx.now, rest: 0 });
  ctx.first('rule', 'day-off');
  ctx.tell(ctx.again > 0 ? 'chair-again' : 'chair-out', 14);
}

const TIMES = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times'];
/** What one of them has to say about whoever lives up there, by what was last done to it. */
function story(s: Tide, kind: Kind): Pick<Speaker, 'way' | 'who' | 'n'> {
  const was = s.past[kind];
  const who = s.folk[kind]?.name ?? '';
  const say = (way: string, n = ''): Pick<Speaker, 'way' | 'who' | 'n'> => ({ way, who, n });
  switch (kind) {
    case 'heron':
      if (was && was.drills > 0) return say('drill', TIMES[was.drills] ?? 'more often than it can count');
      if (was?.why === 'dug' || was?.why === 'heaped') return say('hand');
      if (was?.why === 'bell' || was?.why === 'door' || was?.why === 'stone' || was?.why === 'stick') return say('thing', was.why);
      return say(was?.why === 'shout' ? 'shout' : '');
    case 'crab': return say(was?.why === 'eaten' || was?.why === 'shout' ? was.why : '');
    case 'eel': return say(was?.why === 'eaten' || was?.why === 'place' ? was.why : '');
    case 'swan': return was?.n.drowned ? say('drowned', TIMES[was.n.drowned] ?? 'often') : say(was?.why === 'done' ? 'done' : '');
    case 'beaver': return say(was?.why === 'place' ? 'place' : '');
    case 'otter': return s.raft !== '' ? say('raft', s.raft) : say(was?.why === 'fetch' ? 'fetch' : '');
    case 'folk': return say(was?.why === 'drowned' && was.id === s.folk.folk?.id ? 'drowned' : '');
  }
}

/** Where they stand, so many of them, each higher than the one before, and beside ground that the sea gets to first. */
function stairs(s: Tide, ctx: Ctx, many: number): Pick<Speaker, 'at' | 'by' | 'damp'>[] {
  // How high the sea has to stand to get to each place.
  const reach = Array<number>(SEA + W).fill(9999);
  const next = (i: number) => [i + W, i - 1, i + 1, i - W].filter((j) => j >= 0 && j < SEA && !(j === i - 1 && i % W === 0) && !(j === i + 1 && j % W === 0));
  const all = Array.from({ length: W }, (_, x) => SEA + x);
  for (const i of all) reach[i] = 0;
  for (const i of all) for (const j of next(i)) {
    const high = Math.max(reach[i]!, s.ground[j]!);
    if (high >= reach[j]! || high > TOP) continue;
    reach[j] = high;
    all.push(j);
  }
  const dry = (i: number) => s.water[i]! <= DAMP && i !== s.stone && i !== s.door;
  const some: { at: number; by: number; high: number }[] = [];
  for (let at = 6 * W; at < SEA; at++) {
    if (at % W === 0 || at % W === W - 1 || reach[at]! !== s.ground[at] || !dry(at)) continue;
    const by = next(at).filter((j) => reach[j]! <= reach[at]! - ROOM && dry(j)).sort((a, b) => reach[b]! - reach[a]!)[0];
    if (by !== undefined) some.push({ at, by, high: reach[at]! });
  }
  if (some.length === 0) return [];
  const [low, top] = [Math.min(...some.map((x) => x.high)), Math.max(...some.map((x) => x.high))];
  const chosen: typeof some = [];
  for (let k = 0; k < many; k++) {
    const goal = low + Math.floor(((top - low) * k) / Math.max(1, many - 1));
    // Better one with dry feet to begin with.
    const odds = (x: { at: number; high: number }) => Math.abs(x.high - goal) * 4 + Number(chosen.some((y) => Math.abs((x.at % W) - (y.at % W)) < 3)) * 50 + ((x.at * 7 + ctx.roll(80, 50)) % 9) + s.water[x.at]! * 5;
    const left = some.filter((x) => !chosen.some((y) => x.at === y.at || x.at === y.by || x.by === y.at || x.by === y.by));
    if (left.length > 0) chosen.push(left.reduce((a, b) => (odds(b) < odds(a) ? b : a)));
  }
  return chosen.sort((a, b) => a.high - b.high).map(({ at, by }) => ({ at, by, damp: [s.water[at]!, s.water[by]!] }));
}

/** The sea has gone, as far as it goes, and somebody stands in its place. */
function goesOff(s: Tide, ctx: Ctx) {
  const { off } = s;
  const first = !off.begun;
  Object.assign(off, { on: true, begun: true, at: ctx.now, level: 120, lull: first ? 4 : 2 });
  for (let k = 0; k < 40; k++) run(s, 120);
  if (first) {
    const some = (['heron', 'swan', 'folk', 'beaver', 'eel', 'otter', 'crab'] as const).filter((k) => s.met.includes(k) && (k !== 'folk' || s.folk.folk));
    // Those to whom something was done come first, and then those who live there. They go down to the water in any order.
    const rank = (k: Kind) => Number(story(s, k).way !== '') * 2 + Number(!!s.folk[k]);
    const chosen: (Kind | 'gull')[] = some.toSorted((a, b) => rank(b) - rank(a)).slice(0, SPEAKERS - 1);
    const from = ctx.roll(79, chosen.length + 1);
    chosen.splice(from, 0, ...chosen.splice(0, 1));
    // Somebody has been standing there the whole time.
    chosen.push('gull');
    off.who = stairs(s, ctx, chosen.length).map((where, i, all) => {
      const kind = i === all.length - 1 ? 'gull' : chosen[i]!;
      return { kind, ...(kind === 'gull' ? { way: '', who: '', n: '' } : story(s, kind)), ...where, held: 0, wet: false, waits: 0 };
    });
    return;
  }
  // Whoever went away in the middle finds them where they were, if there is still ground there.
  const left = stairs(s, ctx, off.who.length - off.no);
  off.who.forEach((x, i) => Object.assign(x, left[i - off.no]));
}

/** A second in which somebody is the sea. `river` is what comes down out of the hills. */
export function stands(s: Tide, ctx: Ctx, river: number, leans: () => void) {
  const { off } = s;
  off.at = ctx.now;
  const next = off.lull === 1 ? off.who[off.no] : undefined;
  const wet = next ? s.water[next.at]! : 0;
  const even = ctx.now % 2 === 0;
  if (even && !outward(s) && off.no > 0 && off.lull === 0) off.level = Math.min(IN, off.level + CREEPS);
  for (let k = 0; k < PASSES; k++) {
    if (k < 2) s.water[s.spring] = s.water[s.spring]! + river;
    run(s, off.level);
  }
  if (ctx.now % 8 === 0) for (let i = 0; i < SEA; i++) if (s.water[i]! > 0) s.water[i] = s.water[i]! - 1;
  if (even) {
    off.line.push(off.level);
    if (off.line.length > 240) off.line = off.line.filter((_, i) => i % 2 === 0);
    leans();
  }
  if (off.lull > 0) {
    if (next) {
      // It runs off for a while after the sea has gone out. What the river leaves there is there anyway.
      const at = s.water[next.at]!;
      if (crowds(s) || (at > next.damp[0] + 2 && at < wet)) return;
      next.damp = [Math.max(at, next.damp[0]), next.damp[1]];
    }
    off.lull -= 1;
    return;
  }
  const x = off.who[off.no];
  if (!x) {
    if (off.bare || off.level > BARE) return;
    off.bare = true;
    ctx.first('rule', 'bare');
    ctx.tell('bare', 15);
    return;
  }
  if (s.water[x.at]! >= x.damp[0] + FELT) {
    x.wet = true;
    ctx.first('failure', 'too-near');
    ctx.tell(heardOf(x) > 0 ? 'cut-short' : 'too-near', 9, { it: called(x) });
  } else if (near(s, x)) x.held += 1;
  else x.waits += 1;
  if (!x.wet && x.held < SAYS[2]) return;
  if (!x.wet) ctx.first('rule', `heard-${x.kind}`);
  off.no += 1;
  off.lull = 4;
}
/** Nobody stands there any more, and it has to come in all the same. */
export function backAgain(s: Tide, ctx: Ctx) {
  s.off.on = false;
  ctx.tell('sea-left', 9);
}

/** Twenty-five heights between two low waters, as shares of the highest of them. */
const PARTS = 24;
function shapeOf(line: readonly number[]): Pick<Off, 'shape' | 'top' | 'peak' | 'listens'> {
  const top = Math.min(270, Math.max(150, ...line));
  const least = 120;
  const all = [least, ...line.map((x) => Math.max(least, Math.min(top, x))), least];
  const shape = Array.from({ length: PARTS + 1 }, (_, i) => Math.floor(((all[Math.floor((i * (all.length - 1)) / PARTS)]! - least) * 1000) / (top - least)));
  // With nobody there it goes by eighths of a tide, so what happens at a moment happens at one of those.
  const eighths = [1, 2, 3, 4, 5, 6, 7];
  const at = (k: number) => shape[(k * PARTS) / 8]!;
  const peak = eighths.reduce((a, b) => (at(b) > at(a) ? b : a));
  const still = (k: number) => Math.abs(shape[(k * PARTS) / 8 + 1]! - shape[(k * PARTS) / 8 - 1]!) + (at(k) < 100 ? 2000 : 0);
  const rest = eighths.filter((k) => k !== peak).reduce((a, b) => (still(b) < still(a) ? b : a));
  return { shape, top, peak: (peak * TIDE) / 8, listens: (rest * TIDE) / 8 };
}

/** The moment of the tide at which it stands highest. */
export const peakOf = ({ off }: Tide): number => (off.how === 'mine' ? off.peak : off.how === 'call' && off.from > 0 ? Math.ceil((off.from + TIDE) / 24) * 12 : TIDE / 2);
/** How high it stands at a moment of a tide that ordinarily comes in as far as `full`, or undefined where it does so as it always has. `usual` is how that goes, for any share of a tide. */
export function stood({ off, stick, ground }: Pick<Tide, 'off' | 'stick' | 'ground'>, p: number, full: number, low: number, usual: (p: number, long: number, full: number) => number): number | undefined {
  const more = full - 225;
  if (off.how === 'mine') {
    const k = Math.floor((p * PARTS) / TIDE);
    const part = (p * PARTS) % TIDE;
    const [a, b] = [off.shape[k]!, off.shape[Math.min(PARTS, k + 1)]!];
    return low + Math.floor(((off.top + more - low) * (a * (TIDE - part) + b * part)) / (TIDE * 1000));
  }
  if (off.how === 'stick' && stick >= 0) return usual(p, TIDE, Math.max(low + 20, Math.min(IN, ground[stick]!) + Math.max(0, more)));
  if (off.how === 'call') return off.from < 0 || p < off.from ? low : usual(p - off.from, TIDE - off.from, Math.min(270, full + 15 * off.missed));
  return undefined;
}

/** A tide begins. True where nobody is asked. */
export function knocks(s: Tide, ctx: Ctx) {
  const { off } = s;
  if (off.how !== 'call') return;
  off.missed = off.from < 0 ? off.missed + 1 : 0;
  off.from = -1;
  if (off.missed > PATIENT) {
    off.missed = PATIENT;
    off.from = 0;
    ctx.first('failure', 'uncalled');
    ctx.tell('uncalled', 7);
    return;
  }
  ctx.signal('knock');
}

const SEA_SAY = [{ value: 'sea', say: 'the sea' }];
const HOWS: readonly { value: Exclude<How, ''>; say: string; more: string }[] = [
  { value: 'mine', say: 'as you did it', more: 'With every place at which you stopped to listen, in and out, for as long as this life lasts.' },
  { value: 'stick', say: 'as far as a stick', more: 'You put it in the sand, you or a habit, and it comes up to there, and a step further on a big tide.' },
  { value: 'call', say: 'when it is called', more: 'It stays out until somebody lets it in. The longer it has waited, the higher it comes.' },
  { value: 'same', say: 'as it always has', more: 'It knows how that goes.' },
];
/** What it can be told, for the page. */
export const answers = HOWS;
const LEVELS = Array.from({ length: (IN - OUT) / STEP + 1 }, (_, i) => ({ value: String(OUT + i * STEP), say: 'this far' }));

export const offDeeds: Readonly<Record<string, DeedSpec<Tide>>> = {
  ...Object.fromEntries(([['grant', 'say that {what} can have the day off', true], ['deny', 'say that {what} cannot have the day off yet', false]] as const).map(([key, say, put]): [string, DeedSpec<Tide>] => {
    const open = (s: Tide) => wants(s) && !s.off.begun && s.off.put !== put;
    return [key, {
      say, handOnly: true, light: true,
      slots: [{ name: 'what', options: (s) => (open(s) ? SEA_SAY : []) }],
      can: (s, { what }) => open(s) && what === 'sea',
      act(s, _, ctx) {
        Object.assign(s.off, { takes: put ? whole(s) : 0, put });
        ctx.tell(put ? 'granted' : 'denied', 9);
        return true;
      },
    }];
  })),
  fillin: {
    say: 'come in for {what}', handOnly: true, light: true,
    costs: (s) => (s.off.begun ? undefined : `${whole(s)} ennui`),
    slots: [{ name: 'what', options: (s) => (wants(s) && !s.off.on && !s.drawn && s.choice === '' ? SEA_SAY : []) }],
    can: (s, { what }, ctx) => wants(s) && !s.off.on && !s.drawn && s.choice === '' && what === 'sea' && (s.off.begun || ctx.ennui >= whole(s)),
    act(s, _, ctx) {
      const again = s.off.begun;
      if (!again) {
        const n = whole(s);
        Object.assign(s.off, { takes: n, put: true });
        ctx.spend(n, 'to come in for the sea');
      }
      goesOff(s, ctx);
      ctx.first('rule', 'at-sea');
      ctx.tell(again ? 'sea-again' : 'sea-off', 14);
      return true;
    },
  },
  pull: {
    say: 'be the sea {to}', handOnly: true, light: true,
    slots: [{ name: 'to', options: (s) => (s.off.on ? LEVELS : []) }],
    can: (s, { to }) => s.off.on && LEVELS.some((x) => x.value === to),
    act(s, { to }) {
      s.off.level = Number(to);
      // It answers at once, and then takes its time.
      run(s, s.off.level);
      return true;
    },
  },
  ask: {
    say: 'tell the sea to come in {how}', handOnly: true, light: true,
    slots: [{ name: 'how', options: (s) => (s.off.on && s.off.bare ? HOWS : []) }],
    can: (s, { how }) => s.off.on && s.off.bare && HOWS.some((x) => x.value === how),
    act(s, { how }, ctx) {
      const { off } = s;
      const longest = off.who.reduce<Speaker | undefined>((a, b) => (!b.wet && (!a || b.held > a.held) ? b : a), undefined);
      Object.assign(off, { how, on: false, put: false, sat: 0, rest: 0, missed: 0, from: 0, ...(how === 'mine' && shapeOf(off.line)), line: [], who: [] });
      if (how === 'stick') s.stick = HELD;
      // It is low water, and the next tide is not this one.
      s.t = (Math.floor(s.t / TIDE) + 1) * TIDE - 1;
      if (how !== 'same') ctx.first('sense', 'sea');
      if (how === 'call') ctx.first('sense', 'missed');
      ctx.first('rule', `sea-${how}`);
      ctx.tell(how === 'mine' && longest ? 'sea-mine' : `sea-${how === 'mine' ? 'mine-alone' : how}`, 16, longest ? { it: called(longest) } : {});
      return true;
    },
  },
  letin: {
    say: 'let the sea in', answers: 'knock', about: ['missed', 'sea'],
    can: (s) => s.off.how === 'call' && s.off.from < 0 && s.t % TIDE <= TIDE / 2,
    because: (s) => (s.off.how !== 'call' ? 'it came in without being asked' : s.off.from >= 0 ? 'it was on its way already' : 'it was too late for this tide'),
    act(s, _, ctx) {
      s.off.from = s.t % TIDE;
      if (ctx.habit === 0) s.hand = ctx.now;
      return true;
    },
  },
};
export const offSignals: Readonly<Record<string, SignalSpec<Tide>>> = {
  knock: { say: 'the sea would like to come in', quiet: true },
  listens: { say: 'the sea stops to listen' },
};
export const offSenses: Readonly<Record<string, SenseSpec<Tide>>> = {
  missed: { say: 'the sea has been kept waiting', means: 'For how many tides in a row it has waited to be called, and nobody has.', read: (s) => s.off.missed, steps: [1, 2, 3], show: (v) => TIMES[Number(v)] || 'not at all' },
};

export const called = (x: Pick<Speaker, 'kind' | 'who'>): string => (x.kind === 'folk' ? (x.who === 'Somebody' ? 'whoever lives in the hut' : x.who) : `the ${x.kind}`);
const cap = (x: string) => x.replace(/^./, (c) => c.toUpperCase());

type Say = (x: { n: string; who: string }) => string;
/** What each of them tells the sea, first about the player, and then what it would like. */
const SAID: Readonly<Record<Speaker['kind'], { about: Readonly<Record<string, Say>>; likes: Say }>> = {
  heron: {
    about: {
      '': () => 'The heron says that the water up there was just right once, for about a tide. Somebody had gone to a lot of trouble over it. Then they went on going to trouble.',
      hand: () => 'The heron tells the sea that somebody lives up there who digs. It has seen the hands. They are not bad hands. They are only never anywhere else.',
      drill: ({ n }) => `The heron tells the sea that it has been driven off ${n}, by a spade with nobody on it. It would mind less if it had been meant.`,
      thing: ({ n }) => `The heron asks whether the sea has ever had a ${n} put down beside it in the middle of a thought. The sea says nothing. Exactly, says the heron.`,
      shout: () => 'The heron says that there was some shouting once, about geese. It is still waiting for somebody to come and say that it was not meant.',
    },
    likes: () => 'It would like the sea to take its time. It comes in every day as if it had left something on the stove.',
  },
  crab: {
    about: {
      '': () => 'The crab says that whoever lives up there builds banks, and that somebody has to tell them about the holes. It has been telling them ever since it came.',
      eaten: () => 'The crab tells the sea that there was one like it here before, and that there is a heron. It puts these two things down side by side, and leaves them there.',
      shout: () => 'The crab says that it was shouted at, and went the way that it was told. Nobody had ever shown it such an interest.',
    },
    likes: () => 'It would be obliged if the sea came when there was something to show it, and not simply every time.',
  },
  folk: {
    about: {
      '': ({ who }) => `${who} says good evening to the sea, as one does to neighbours. It is a nice place, and dry, mostly. The one up there means well. One can hear it all day.`,
      drowned: ({ who }) => `${who} is standing there in a wet coat, and tells the sea that there are no hard feelings. The one up there has been told that as well. They believed it, which was a pity.`,
    },
    likes: ({ who }) => `If it could come as far as the gate and no further, says ${who}. There is no gate. ${who} would see to that.`,
  },
  swan: {
    about: {
      '': () => 'The swan informs the sea that there is an island here. It was somebody’s idea. The swan has met their ideas.',
      drowned: ({ n }) => `The swan has come down as far as it is prepared to, and says to the sea: ${n}. It does not say what it has counted. The sea was there. So was somebody with a spade.`,
      done: () => 'The swan says that the last one is out there somewhere, and does not write. It looks at the sea for a while, as one looks at somebody who might have heard something.',
    },
    likes: () => 'One hand lower, says the swan. It has no hands, and would like the sea to see to that as well.',
  },
  eel: {
    about: {
      '': () => 'The eel says that the river is open just now, and that it has learnt not to remark on it. Whoever sees to that cannot hear that a thing is good without improving it.',
      eaten: () => 'The eel says that the one before it went up past the heron. It has nothing to add to that. It only thinks that the one up there might have mentioned it.',
      place: () => 'The eel says that it lay in the shallows once, where there was no way through, and was looked at. Somebody was very sorry. They had a spade in their hand at the time.',
    },
    likes: () => 'It would rather be told beforehand. One knock, when the sea is coming. It could be ready.',
  },
  beaver: {
    about: {
      '': () => 'The beaver says that it builds, and somebody takes it down, and it builds. That has been going on for so long that it would miss them. It has never told them. It is only telling the sea.',
      place: () => 'The beaver says that it ran out of reeds once, and left, and that there were reeds again when it came back. Somebody must have noticed that it was quiet.',
    },
    likes: () => 'It asks whether the sea could come in a little less loudly. It could stop now and then, and listen to itself.',
  },
  otter: {
    about: {
      '': () => 'The otter says that whoever lives up there makes the best banks for miles. It has shown them what they are for, again and again, and they stand there with the spade and look at the bank.',
      raft: ({ n }) => `The otter has brought the ${n}, to show it to the sea. It was a present. Nobody has ever given it anything before, or looked so sorry about it.`,
      fetch: () => 'The otter tells the sea how somebody once came in after it with all their clothes on. It has told everybody. It has never left out the clothes.',
    },
    likes: () => 'Come in twice, says the otter. In, and out a bit, and in. They would all wonder, and it would not tell.',
  },
  gull: {
    about: { '': () => 'The gull is standing there, as it always has. It says nothing, and the sea says nothing. They have both been promised something by the same person.' },
    likes: () => 'After a while it says, “Up to here.” It does not seem to be complaining. It is what the water has always come up to, on a gull.',
  },
};
export function speech(x: Speaker): string[] {
  const { about, likes } = SAID[x.kind];
  return [(about[x.way] ?? about['']!)(x), likes(x)].slice(0, heardOf(x));
}

const said = (text: string): TaleSpec<Tide> => ({ say: [() => text] });
export const offTales: Readonly<Record<string, TaleSpec<Tide>>> = {
  'tired-1': said('The sea was a little late today. It has never been late before, and so nobody had anything ready to say.'),
  'tired-2': said('The sea has sat down on its way in, half way up the sand, as one sits down on the stairs. Then it went on. It has been doing this since before there was a shore.'),
  'chair-out': { stays: wants, say: [() => 'At low water there is a chair out on the sand, with its back to you. The sea would like a day off. It has never had one. Somebody would have to come in for it, just once, and go out again, and nobody is to notice.'] },
  'chair-again': { stays: wants, say: [() => 'There is a chair out on the sand, with its back to you. The sea would like a day off. It had one once, it says, in some other life, and somebody came in for it. It never found out who. They had left the shore quite tidy.'] },
  granted: said('You have said that you will do it. The sea has begun to explain how one comes in, and has stopped again. Either one knows that, or one does not.'),
  denied: said('You have said that it cannot be just now. The sea understands completely. It has come in, all the way, without looking at you.'),
  'sea-off': said('It has gone, with its shoes in its hand. It went out, and then it went on going out. You stand where it stood. There is a great deal of you, and it is all rather cold, and it does what you do a little after you have done it.'),
  'sea-again': said('You are the sea again, where you had left off. They have been told that it was the wind.'),
  'sea-left': said('You went away in the middle of it. The sea has got up from its chair, and has come in without a word, and nobody has noticed anything. It has kept your place.'),
  'too-near': { bad: true, say: [
    (d) => `You came too near. ${cap(String(d.it))} has looked at one foot, and then at the other, and has gone. Whatever it was going to be, it was about you.`,
  ] },
  'cut-short': { bad: true, say: [
    (d) => `You came too near. ${cap(String(d.it))} has stopped in the middle, looked down, and gone. There was one more thing that it had wanted to say. It was not about the water.`,
  ] },
  bare: said('You go out past the place where the sea has always turned round. There is a chair, and beside the chair a puddle, as big as a plate, with one small wave in it. It is asleep. That is the sea.'),
  'sea-mine': { say: [(d) => `You tell it how you did it, and it listens with its eyes shut. It had never occurred to it that one could stop. The next tide comes in as you did, and half way up it waits, for ${d.it}, who has gone home long ago.`] },
  'sea-mine-alone': said('You tell it how you did it, and it listens with its eyes shut. The next tide comes in as you did, wets everybody’s feet, and goes out again. It has nothing against your way of doing it. It only wonders whether it is meant to be like that.'),
  'sea-stick': said('Up to a stick, you say. The sea has looked at the stick for some time. It is not used to being told, it says. It is really quite restful.'),
  'sea-call': said('It will stay out until it is called, then. It asks who is going to do that. Somebody will, you say. You know very well who, and have not told them yet.'),
  'sea-same': said('As always, you say. The sea has nodded, and is half way up the sand before it is properly awake. It does not ask how it went. You do not ask how it slept.'),
  'after-mine': said('Twice a day now the sea stops on its way in, at nothing, and listens. Word has got round. They have begun to save things up for it.'),
  'after-stick': said('Somebody has cut a notch into the stick, and has written beside it how high the sea once stood. It is a good deal higher than it ever did. It is signed by the crab.'),
  'after-call': said('One can see it from here, on a clear day, out on its chair. It has its shoes on. It is not that it is waiting, it says.'),
  'after-same': said('The sea comes in as it always has. It is only that at the top it now looks round once, before it goes, to see whether anybody was going to say something.'),
  uncalled: { many: 'times that the sea came in without being called', say: [
    () => 'The sea has come in without being called, all the way, and has brought what it had been keeping. It had thought that it might have been forgotten.',
    () => 'Nobody had called, and it has come. It says that it had only wanted to see whether you were all right.',
  ] },
  'stick-high': { many: 'sticks that were too high up', say: [
    () => 'The sea has looked up at the stick, and has asked whether that is really where you mean. It will see what it can do.',
  ] },
};
