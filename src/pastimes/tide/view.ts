import './view.css';
import { isDone } from '../../core/lives.ts';
import type { Life } from '../../core/types.ts';
import { h, reduced } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { ABOUT, BUCKET, CROSSING, FIGURES, LINES, PRINTS, TOOL, TRACKS, type Figure } from './art.ts';
import { beside, chart, drawn, lapse, type Box, type Fields, type Mark } from './chart.ts';
import { chairSays, filling, overnight, owing } from './filling.ts';
import { ahead, orders, small, type March } from './march.ts';
import { shy, STAYS, STILL } from './friend.ts';
import { called, near, speaker, STEP, wants, IN, OUT } from './off.ts';
import { carried, isAnswered, isBlind, isLying, sayFor, sayWay, type Course } from './post.ts';
import { afloat, crossing, drives, FEW, HELD, high, KINDS, lost, NONE, road, river, ROOM, sayFloods, sea, seaDoes, SPACE, SPADEFULS, standing, TAKES, TIDE, tideNo, wanting, ways, wetSand, WHERE, would, type Kind, type Tide } from './rules.ts';
import { tales } from './tales.ts';
import { flow, H, N, SEA, W } from './water.ts';

const state = (life: Life) => life.pastimes.tide!.s as Tide;
const TOOLS = ['bell', 'door', 'stone', 'stick'] as const;
type Tool = 'dig' | 'heap' | (typeof TOOLS)[number];
/** Seconds for which a new name stands on the chart, whether or not a habit uses it. */
const NEW = 100;
/** Milliseconds after which a finger that has not moved wants to aim and not to draw, and for which it is said and shown what came of it, or said that nothing did where there is something to decide. */
const [RESTS, SHOWN, BRIEFLY] = [400, 6000, 3000] as const;
/** Pixels by which it moves without meaning to. */
const SHAKES = 4;
/** So far over the edge of a square, in squares, a finger is still on it: it rolls as it is lifted. */
const EDGE = 0.2;

/** What is said where there is no room for more, or nothing left, and where there is. */
const FULL = 'The bucket is full. Heap some of it up, or press the bucket, and the sea takes it.';
const EMPTY = 'The bucket is empty. Dig somewhere, or press the bucket, and it is filled from the sea.';
/** What a hand is for already, for whoever presses that once more. */
const HELD_FOR: Readonly<Record<Tool, (n: number) => string>> = {
  dig: (n) => `Your hand is for digging. There is room in the bucket for ${FEW[ROOM - n]} more.`,
  heap: (n) => `Your hand is for heaping things up. There ${n === 1 ? 'is one spadeful' : `are ${FEW[n]} spadefuls`} in the bucket.`,
  ...Object.fromEntries(TOOLS.map((key) => [key, () => `You have the ${key} in your hand. It goes where you press on the shore.`])) as Record<(typeof TOOLS)[number], () => string>,
};

function svg(f: Figure, box = '-3 -1 30 27'): SVGSVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', box);
  el.setAttribute('aria-hidden', 'true');
  for (const [d, kind] of [[f.fill, 'fill'], [f.ink, 'ink']] as const) {
    if (!d) continue;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', kind);
    if (kind === 'fill') path.setAttribute('fill', f.tint ?? 'none');
    el.append(path);
  }
  return el;
}
const EEL = 'M1 14c3-6 6-6 9 0s6 6 9 0c1-3 3-3 4-1';
const paths = Object.fromEntries(Object.entries({ ...FIGURES, prints: { ink: PRINTS } } as Record<keyof typeof FIGURES | 'prints', Figure>).map(([key, f]) => [key, { ink: new Path2D(f.ink), fill: f.fill ? new Path2D(f.fill) : undefined, tint: f.tint ?? '' }]));

function water(s: Tide): string {
  const p = s.t % TIDE;
  if (tideNo(s) === s.still) return 'The sea has stayed out.';
  if (s.off.how === 'call' && s.off.from < 0) return p <= TIDE / 2 ? 'The sea is out, and would like to come in.' : 'The sea is out.';
  if (s.off.how === 'mine' || s.off.how === 'call') return { in: 'The tide is coming in.', out: 'The tide is going out.', still: p < 10 || p > 88 ? 'Low water.' : 'The sea has stopped, and listens.', away: 'Low water.' }[seaDoes(s)];
  return p < 10 || p > 88 ? 'Low water.' : p < 40 ? 'The tide is coming in.' : p < 58 ? 'High water.' : 'The tide is going out.';
}
/** What the line on the sand still takes. */
function line(s: Tide): string {
  const need = TAKES[s.signs]!;
  const [along, across] = [s.along.length, s.across.length];
  if (s.whole && across === 0) return s.agreed === 0 ? 'A whole bucket in the space under it would be yes. Six spadefuls over the line would still be no.' : `${SPADEFULS[ROOM - s.agreed]} more in the space under it.`;
  if (along + across === 0) return `A line on the sand. ${SPADEFULS[need]} along it would be yes. As many over it would be no.`;
  return along >= across && !s.whole ? `${SPADEFULS[need - along]} more along it.` : `${SPADEFULS[need - across]} more to cover it.`;
}
function weather(s: Tide): string {
  if (s.drawn) return line(s);
  if (s.path > 0) return `${SPADEFULS[s.path]} more, between it and the sea.`;
  const more = [];
  if (tideNo(s) === s.fog) more.push('Fog.');
  if (high(s)) more.push('The river is up.');
  else if (tideNo(s) + 1 === s.rain && s.t % TIDE >= TIDE / 2) more.push('It is raining in the hills.');
  if (tideNo(s) % 7 === 4 && s.names.includes('@quick')) more.push('The next one is a big one.');
  return [water(s), ...more].join(' ');
}

/** Whom the letter is for, and what becomes of it. */
const sayPost = (s: Tide): string => `${sayFor(s)} ${s.post!.goes ? 'It is on its way.' : sayWay(s)}`;
/** Whether there is one, by the spring or on its way. */
const hasPost = (s: Tide): boolean => !!s.post && s.post.at >= 0;
const mailed = (s: Tide): string => (isBlind(s.post) ? 'parcel' : 'letter');

/** Whether it is what there is to see to: one thing at a time crosses the shore. */
const isMail = (s: Tide): boolean => hasPost(s) && !(s.march && s.march.at >= 0);
/** Seconds for which the page asks after somebody by itself before it comes back to the letter. */
const ASIDE = 15;

/** Whether the line under the chart says what a spade is to do. */
const tells = (s: Tide): boolean => s.drawn || s.path > 0;

const crowd = (m: March): string => (m.cast === 'boots' ? (m.n === 1 ? 'one boot' : `${m.n} boots in step`) : m.turns === 0 ? 'one pair of bare feet' : `${m.n} pairs of bare feet`);
/** Who crosses the shore, where to, and where they would end up, for whoever cannot see the way that is drawn. */
function walk(s: Tide, m: March): string {
  const { at, say } = crossing(s);
  return `${crowd(m)}, ${lies(m.at)}. They want to get to ${lies(m.to)}${m.via >= 0 && !m.has ? `, and to fetch the one that waits ${lies(m.via)} first` : ''}. ${say}${at === m.to ? '' : ` That is ${lies(at)}.`}`;
}
/** What is at a place, for whoever cannot see it. */
const tell = (s: Tide, i: number): string => `${lies(i)}. ${what(s, i)}`;
/** Where that is, the same whichever way the chart lies. */
const lies = (i: number): string => `${Math.floor(i / W) + 1} from the hills and ${(i % W) + 1} along`;
function what(s: Tide, i: number): string {
  if (i >= SEA) return 'The sea.';
  const w = s.water[i]!;
  const parts = [w === 0 ? (s.salt[i] ? 'Wet sand' : 'Dry ground') : w < 12 ? 'A little water' : w < 45 ? 'Water to the knee' : w < 110 ? 'Water to the waist' : 'Deep water'];
  if (w > 3) {
    const to = [[1, 'towards the sea'], [-1, 'back towards the hills']].find(([d]) => {
      const j = i + Number(d) * W;
      return j >= 0 && j < N && (d === 1 ? flow(s, i, j) : -flow(s, j, i)) > 4;
    });
    if (to) parts.push(`running ${to[1]}`);
  }
  if (s.firm[i]! > 0) parts.push('held by roots');
  if (s.reeds[i]! > 0) parts.push(s.reeds[i]! > 4 ? 'thick reeds' : 'a few reeds');
  for (const kind of KINDS) if (s.folk[kind]?.at === i) parts.push(kind === 'folk' ? 'a hut' : `the ${kind}`);
  for (const key of TOOLS) if (s[key] === i) parts.push(`the ${key}`);
  if (s.march && s.march.at === i) parts.push(crowd(s.march));
  if (s.march && s.march.at >= 0 && s.march.to === i) parts.push(s.march.cast === 'boots' ? 'a boat' : 'their boots');
  if (s.march && s.march.at >= 0 && s.march.via === i && !s.march.has) parts.push(s.march.cast === 'boots' ? 'one boot, waiting' : 'one pair of bare feet, waiting');
  if (hasPost(s) && s.post!.at === i) parts.push(isBlind(s.post) ? 'a parcel, on a raft' : 'a letter, folded into a boat');
  if (s.glint !== '' && s.lies === i) parts.push('something showing in the mud');
  if (s.gull === i && w > 0) parts.push('a gull, standing');
  if (s.whole && s.drawn && SPACE.includes(i)) parts.push('part of the empty space');
  if (s.drawn && wetSand(s, i)) parts.push(s.along.includes(i) ? 'part of the line, dug' : s.across.includes(i) ? 'part of the line, covered' : 'part of a line');
  const words = s.names.filter((n) => WHERE[n]!.label !== '' && WHERE[n]!.pick(s, NONE) === i).map((n) => WHERE[n]!.label);
  const high = s.ground[i]! + w;
  const next = i % W < W - 1 && i % W > 0 ? [s.ground[i - 1]!, s.ground[i + 1]!] : [];
  if (w === 0 && next.length > 0) parts.push(next.every((g) => g > high + 25) ? 'lower than either side' : next.every((g) => g < high - 25) ? 'higher than either side' : 'level');
  return `${parts.join(', ')}.${words.length > 0 ? ` They call it ${words.join(' and ')}.` : ''}`;
}

/** Nobody has asked after anybody since the page was opened, so it does that by itself. */
let unasked = true;
/** What is said of it where nothing waits here any more. */
const OVER = 'Nothing out there wants an answer from you any more, except the usual visitors.';

export const tideView: View = {
  ownControls: true,

  describe(life) {
    const s = state(life);
    if (s.off.on) {
      const x = speaker(s);
      return x ? `You are the sea. ${called(x).replace(/^./, (c) => c.toUpperCase())} stands on the sand, ${near(s, x) ? 'and the water is near enough to hear them' : 'and the water is too far away to hear them'}.` : 'You are the sea.';
    }
    const living = KINDS.filter((k) => s.folk[k]).map((k) => (k === 'folk' ? 'somebody in a hut' : `the ${k}`));
    return [
      weather(s), s.choked ? 'The river does not reach the sea.' : '', living.length > 0 ? `Here: ${living.join(', ')}.` : '',
      s.choice === '' ? '' : tales[`odd-${s.choice}`]!.say[0]!({ it: afloat(s) }), s.march && s.march.at >= 0 ? walk(s, s.march) : '', hasPost(s) ? `There is a ${mailed(s)}, ${lies(s.post!.at)}. ${sayPost(s)}` : '', s.waits === '' ? '' : 'Something waits for you to see what it is.', s.glint ? `Something shows in the mud, ${lies(s.lies)}.` : '', s.drawn ? `${line(s)} It is ${2 * s.signs + 2} and ${2 * s.signs + 3} along, from 11 to 16 from the hills.` : '',
    ].filter(Boolean).join(' ');
  },
  now(life) {
    const s = state(life);
    const living = KINDS.filter((k) => s.folk[k]).map((k) => (k === 'folk' ? 'somebody in a hut' : `the ${k}`));
    const some = living.length > 3 ? [...living.slice(0, 2), 'others'] : living;
    if (owing(s)) return owing(s);
    return `${s.choice !== '' || s.waits !== '' ? 'Something out there is waiting for you.' : s.choked ? 'The river does not reach the sea.' : 'The river reaches the sea.'} ${some.length === 0 ? 'Nobody lives on the shore' : `On the shore: ${some.length < 2 ? some[0] : `${some.slice(0, -1).join(', ')} and ${some.at(-1)}`}`}.`;
  },
  became: (_, life, since) => overnight(state(life), since),
  nothing: [
    'The sand stays where it is.',
    'Nothing comes of it. The tide takes no notice, as usual.',
    'It has left no trace. Few things do, out here.',
  ],
  decides(life) {
    const s = state(life);
    const all = shy(s);
    return all.length === 0 ? [] : [{
      want: 'friend', deed: 'beside', say: 'Sit down beside somebody', note: `and stay until they do not mind you any more, for ${STILL} ennui`,
      lead: `Whoever is bored enough is taken for a part of the shore. One of them would stay then, whatever is done to the place.${s.friend ? ` Now that is ${STAYS[s.friend.kind].say}, who would see you sitting elsewhere, and go.` : ''}`,
      choices: all.map((whom) => ({ args: { whom }, say: `Beside ${STAYS[whom].say}`, note: STAYS[whom].note })),
    }];
  },
  over: OVER,
  left(life) {
    const s = state(life);
    if (wants(s)) return isDone(life, 'tide') ? 'Nothing out there waits for you but the sea, which would like to sit down.' : 'The sea has never had a day off, and there is a chair out on the sand.';
    if (s.off.hints > 0 && s.off.how === '' && !isDone(life, 'tide')) return 'The sea has been a little tired lately.';
    if (isDone(life, 'tide')) return OVER;
    if (s.post && !isAnswered(s)) return 'Somebody out there writes letters, and has not said who they are.';
    return s.signs > 0 || s.drawn ? 'Something out there has begun to write, and it has not finished.' : 'The shore has not shown you everything that it does.';
  },

  mount(stage, host) {
    const land = h('canvas', { 'aria-hidden': 'true' });
    const over = h('canvas', { 'aria-hidden': 'true' });
    const spoken = h('p', { class: 'unseen', 'aria-live': 'polite' });
    const frame = h('div', {
      class: 'chart', tabindex: '0', role: 'application',
    }, land, over);
    /** Somebody has gone out to the chair. */
    let sits = false;
    const chair = h('button', { class: 'day-off', 'data-want': 'sea', hidden: true, onclick: () => { sits = !sits; show(); if (sits) seat.el.querySelector('button')?.focus({ preventScroll: true }); } }, svg(FIGURES.chair), h('small', {}));
    const seat = filling(host, () => { sits = false; show(); chair.focus({ preventScroll: true }); });
    frame.append(chair);
    const ask = h('div', { class: 'ask', role: 'group', 'aria-label': 'What to do about it' });
    const says = h('p', { class: 'says' });
    const alone = h('p', { class: 'alone' });
    const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Who is here' });
    const tools = h('div', { class: 'tools', role: 'group', 'aria-label': 'What your hand is for' });
    stage.append(h('div', { class: 'sea' }, frame), spoken, h('div', { class: 'slot' }, ask, says), h('div', { class: 'deck' }, chips, tools), seat.el);
    const map = chart(land);
    const g = over.getContext('2d')!;
    const f: Fields = { land: new Float32Array(N * 4), move: new Float32Array(N * 4) };
    let turned = false;
    let size = 30;
    let tool: Tool = 'dig';
    let asked: Kind | 'march' | 'post' | undefined;
    /** There was no nest any more at the last look. */
    let bereft = false;
    /** Whom the page has asked after by itself. */
    let led: { kind: Kind; here: boolean; at: number } | undefined;
    /** Where the trouble is with whoever was asked about. */
    let trouble = NONE;
    let fresh = true;
    let last = 0;
    let seen: Life | undefined;
    let way: number[] = [];
    let cursor = 5 * W + 5;
    let keys = false;
    let night = 0;
    let fog = 0;
    let frost = 0;
    const grains: { x: number; y: number; vx: number; vy: number; age: number }[] = [];
    const spades: { x: number; y: number; till: number; heap: boolean }[] = [];
    /** Where things are drawn, on their way to where they are. */
    const eyes = new Map<string, [number, number]>();

    /** What a finger is on, and nothing is done there before it is lifted: every square of the way that it has been drawn, or one, where it is there to aim. */
    let aim: { cells: number[]; last: number; one: boolean; out: boolean; rested: boolean | undefined; from: { ms: number; x: number; y: number }; x: number; y: number; finger: boolean } | undefined;
    /** There has been another size since it came down. */
    let resized = false;
    const fit = () => {
      // Nothing gets another size under a finger.
      if ((resized = !!aim)) return;
      const { clientWidth: w, clientHeight: hgt } = frame.parentElement!;
      turned = w > hgt * 1.1;
      const [cols, rows] = turned ? [H, W] : [W, H];
      frame.setAttribute('aria-label', `The shore, ${cols} across and ${rows} down, the hills ${turned ? 'on the left and the sea on the right' : 'at the top and the sea at the bottom'}. Arrow keys move, Enter uses what is in your hand.`);
      size = Math.max(8, Math.min((w - 10) / cols, (hgt - 10) / rows));
      frame.style.width = `${size * cols}px`;
      frame.style.height = `${size * rows}px`;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      for (const c of [land, over]) [c.width, c.height] = [Math.round(size * cols * ratio), Math.round(size * rows * ratio)];
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      eyes.clear();
    };
    const watcher = new ResizeObserver(fit);
    watcher.observe(frame.parentElement!);
    fit();

    /** A point of the shore, in cells, on the screen. */
    const on = (x: number, y: number): [number, number] => (turned ? [y * size, (W - x) * size] : [x * size, y * size]);
    const spot = (i: number) => on((i % W) + 0.5, Math.floor(i / W) + 0.5);
    const under = (e: PointerEvent): [number, number] => {
      const r = frame.getBoundingClientRect();
      const [px, py] = [(e.clientX - r.left - frame.clientLeft) / size, (e.clientY - r.top - frame.clientTop) / size];
      return turned ? [W - py, px] : [px, py];
    };

    /** Shows where ground was dug or heaped since the last look, whoever did it, and a spade when it was a habit. */
    function dug(before: Life, life: Life, t: number) {
      const [old, s] = [state(before), state(life)];
      const habits = life.habits.some((x) => x.done > (before.habits.find((b) => b.id === x.id)?.done ?? 0) && x.dos.some((d) => d.p === 'tide'));
      for (let i = 0; i < SEA; i++) {
        const by = s.ground[i]! - old.ground[i]!;
        if (Math.abs(by) < 40) continue;
        const [x, y] = spot(i);
        if (habits) spades.push({ x, y, till: t + 3, heap: by > 0 });
        if (!reduced()) for (let k = 0; k < 9; k++) {
          const a = (k / 9) * 6.28 + i;
          const v = size * (1.2 + (k % 3) * 0.7);
          grains.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
        }
      }
    }
    /** Whether it did anything. */
    function touch(i: number): boolean {
      f.move[i * 4 + 3] = 1;
      const before = state(host.life());
      host.deed(tool, { at: `c${i}` });
      const now = state(host.life());
      if (tool === 'dig' || tool === 'heap' ? now.bucket === before.bucket : now[tool] !== i) return false;
      if (tool === 'dig' || tool === 'heap') {
        const was = marks.findIndex((x) => x.i === i);
        marks.splice(was < 0 ? marks.length : was, 1, { i, key: tool, till: performance.now() + SHOWN });
      }
      // It stands where it has been put, and is not seen to walk there.
      else eyes.set(tool, spot(i));
      return true;
    }
    /** Why nothing would come of what is in the hand there, once so many spadefuls more have been taken or put down. */
    function hinders(s: Tide, i: number, more = 0): string {
      if (tool === 'dig' && s.bucket.length + more >= ROOM) return FULL;
      if (tool === 'heap' && s.bucket.length <= more) return more > 0 ? 'There is no more than that in the bucket.' : EMPTY;
      if (tool !== 'dig' && tool !== 'heap' && s[tool] === i) return 'That is where it is already.';
      return i >= SEA ? 'That is the sea. It keeps nothing that it is given.' : i === s.stone ? 'The stone lies there, and does not move over.' : '';
    }
    /** The shore as it would be once the hand had done what it is for in these squares, and whom that would drive off. It is asked for with every picture, and is worked out once. */
    let then: { life: Life; of: string; shore: Tide; off: ReturnType<typeof drives> } | undefined;
    function foreseen(cells: readonly number[]) {
      const [life, of] = [host.life(), `${tool} ${cells.join()}`];
      if (then?.life === life && then.of === of) return then;
      const [s, shore] = [state(life), would(state(life), tool, cells)];
      return (then = { life, of, shore, off: drives(s, shore, cells) });
    }
    /** What would come of it if the finger were lifted now. */
    function warns(cells: readonly number[], last: number): string {
      const { shore, off } = foreseen(cells);
      return [...off.map(({ say }) => say), comes(shore, last, 'Then')].filter(Boolean).join(' ');
    }
    /** What would come of it, or has: where they would get to then, whether a heap holds, and that it is not to be seen. */
    function comes(s: Tide, i: number, as?: string): string {
      const nest = s.folk.swan?.at ?? NONE;
      return [
        s.march && s.march.at >= 0 && s.march.turns !== 0 ? crossing(s, as).say : '',
        isMail(s) && isLying(s) ? sayWay(s, as && 'then') : '',
        tool !== 'heap' ? '' : s.firm[i]! > 0 ? `There are roots under that, and it ${as ? 'would hold' : 'holds'}.` : isMail(s) && isLying(s) && isBlind(s.post) && carried(s).way.includes(i) ? 'It goes straight through loose sand.' : '',
        nest >= 0 && (tool === 'stick' || nest === i) ? sayFloods(s, nest, 'the nest') || 'The nest stays dry.' : '',
        // A river with its eyes shut minds no water.
        tool === 'heap' && s.water[i]! > 2 && !(isMail(s) && isLying(s) && isBlind(s.post)) ? (as ? 'The water would still go over it.' : 'The water still goes over it.') : '',
      ].filter(Boolean).join(' ');
    }
    /** Whether the hand has nothing more to do what it is for with, and where there is more. */
    const spent = (s: Tide): string => (tool === 'dig' && s.bucket.length >= ROOM ? FULL : tool === 'heap' && s.bucket === '' ? EMPTY : '');
    /** Does it in all of these squares, and says why where nothing came of it. */
    function does(s: Tide, cells: readonly number[], last: number): boolean {
      const why = cells.includes(last) ? '' : hinders(s, last, cells.length);
      const did = cells.filter(touch).length > 0;
      const now = state(host.life());
      // The hand goes on being for what it was, and hears it when that is over.
      const text = did ? [comes(now, last), spent(now)].filter(Boolean).join(' ') : why || hinders(now, last) || 'Nothing came of that.';
      note = { text, did, till: performance.now() + (did || ask.childElementCount === 0 ? SHOWN : BRIEFLY) };
      return did;
    }

    /** The square under a mouse that is not pressed. */
    let hover = NONE;
    /** What is meant at this moment, by a finger, a mouse or the keys, and the square on which nothing would come of it. */
    let meant: { cells: readonly number[]; not: readonly number[] } = { cells: [], not: [] };
    let note: { text: string; did: boolean; till: number } | undefined;
    const marks: (Mark & { till: number })[] = [];
    /** How high the sea is to stand, for as long as a finger holds it there. */
    let held: number | undefined;
    const hold = (e: PointerEvent) => {
      const r = frame.getBoundingClientRect();
      const down = turned ? (e.clientX - r.left) / size : (e.clientY - r.top) / size;
      // The height of the ground on which its edge then lies, about.
      held = Math.round(Math.max(OUT, Math.min(IN, 657 - 34 * down)) / STEP) * STEP;
      if (state(host.life()).off.level !== held) host.deed('pull', { to: String(held) });
    };
    /** The square under it, or the one that it was on for as long as it is hardly over the edge of that. */
    function squareAt(e: PointerEvent, was = NONE): number {
      const [x, y] = under(e);
      const off = (v: number, c: number) => Math.max(c - v, v - c - 1);
      if (was >= 0 && off(x, was % W) < EDGE && off(y, Math.floor(was / W)) < EDGE) return was;
      return x < 0 || x >= W || y < 0 || y >= H ? NONE : Math.floor(y) * W + Math.floor(x);
    }
    /** The finger is on another square. */
    function goesOn(to: number) {
      const s = state(host.life());
      const can = (i: number, after: number) => hinders(s, i, after) === '';
      aim!.cells = aim!.one ? [to].filter((i) => can(i, 0)) : drawn(aim!.cells, aim!.last, to, can);
      aim!.last = to;
    }
    over.addEventListener('pointerdown', (e) => {
      if (aim || !e.isPrimary) return;
      keys = false;
      over.setPointerCapture(e.pointerId);
      if (state(host.life()).off.on) return hold(e);
      const i = squareAt(e);
      if (i < 0) return;
      const r = frame.getBoundingClientRect();
      const [x, y] = [e.clientX - r.left, e.clientY - r.top];
      aim = { cells: [], last: i, one: tool !== 'dig' && tool !== 'heap', out: false, rested: e.pointerType === 'mouse' ? false : undefined, from: { ms: e.timeStamp, x, y }, x, y, finger: e.pointerType !== 'mouse' };
      note = undefined;
      goesOn(i);
      cursor = i;
      show();
    });
    over.addEventListener('pointermove', (e) => {
      if (held !== undefined) return hold(e);
      if (!e.isPrimary) return;
      if (!aim) {
        const was = hover;
        hover = e.pointerType === 'mouse' ? squareAt(e, hover) : NONE;
        if (hover !== was) show();
        return;
      }
      const r = frame.getBoundingClientRect();
      [aim.x, aim.y] = [e.clientX - r.left, e.clientY - r.top];
      // Whoever has rested there has looked at where they are, and moves over because it is the wrong square.
      if (aim.rested === undefined && Math.hypot(aim.x - aim.from.x, aim.y - aim.from.y) > SHAKES) aim.rested = e.timeStamp - aim.from.ms > RESTS;
      if (aim.rested) aim.one = true;
      const i = squareAt(e, aim.last);
      if (i === aim.last && !aim.out) return;
      aim.out = i < 0;
      if (i >= 0 && i !== aim.last) goesOn(i);
      show();
    });
    over.addEventListener('pointerleave', () => { hover = NONE; show(); });
    const lift = (e: PointerEvent) => {
      held = undefined;
      if (!aim || !e.isPrimary) return;
      const { cells, last, out } = aim;
      aim = undefined;
      hover = e.pointerType === 'mouse' && !out ? last : NONE;
      if (resized) fit();
      if (e.type === 'pointerup' && !out) {
        cursor = last;
        does(state(host.life()), cells, last);
      }
      show();
    };
    over.addEventListener('pointerup', lift);
    over.addEventListener('pointercancel', lift);
    frame.addEventListener('keydown', (e) => {
      if (e.target !== frame) return;
      const { off } = state(host.life());
      if (off.on) {
        const by = { ArrowUp: 1, ArrowRight: turned ? -1 : 1, ArrowDown: -1, ArrowLeft: turned ? 1 : -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        return host.deed('pull', { to: String(Math.max(OUT, Math.min(IN, Math.round(off.level / STEP) * STEP + by * STEP))) });
      }
      let [said, next] = ['', ''];
      const step = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, [number, number]>)[e.key];
      if (step) {
        // Lying on its side, right is towards the sea.
        const [dx, dy] = turned ? [-step[1], step[0]] : step;
        const [x, y] = [cursor % W + dx, Math.floor(cursor / W) + dy];
        if (x >= 0 && x < W && y >= 0 && y < H) cursor = y * W + x;
        const s = state(host.life());
        next = ` ${hinders(s, cursor) || warns([cursor], cursor)}`;
      } else if (e.key === 'Enter' || e.key === ' ') {
        const s = state(host.life());
        const did = does(s, hinders(s, cursor) ? [] : [cursor], cursor);
        const { bucket } = state(host.life());
        said = `${!did ? '' : `${tool === 'dig' ? 'Dug' : tool === 'heap' ? 'Heaped' : `The ${tool} is here now`}. `}${note!.text} ${bucket.length} of ${ROOM} in the bucket. `;
      } else return;
      e.preventDefault();
      keys = true;
      hover = NONE;
      show();
      spoken.textContent = said + tell(state(host.life()), cursor) + next;
    });

    const button = (key: Tool, say: string) => h('button', { 'data-tool': key, onclick: () => {
      const { bucket } = state(host.life());
      const was = tool;
      [tool, note] = [key, undefined];
      const says = spent(state(host.life())) || (was === key ? HELD_FOR[key](bucket.length) : '');
      // Where that stands there already the page has nothing new to show for the press.
      if (was === key) host.hinder(says);
      if (says) note = { text: says, did: false, till: performance.now() + (ask.childElementCount === 0 ? SHOWN : BRIEFLY) };
      // Whoever has been asked after is what the spade is for.
      if ((key !== 'dig' && key !== 'heap') || tells(state(host.life()))) asked = undefined;
      show();
    } }, say);
    const loads = h('div', {}, ...Array.from({ length: ROOM }, () => h('i')));
    /** It goes to the sea and back. What is in it stays there, and there is as much there as anybody wants. */
    const pail = h('button', { class: 'pail', onclick: () => {
      const { bucket } = state(host.life());
      host.deed(bucket === '' ? 'fill' : 'tip');
      note = state(host.life()).bucket === bucket ? undefined : { text: bucket === '' ? 'The bucket is full of sand from the sea.' : 'The bucket is empty. The sea has it now.', did: true, till: performance.now() + SHOWN };
      show();
    } }, loads, svg({ ink: BUCKET }, '0 0 38 46'));
    const dig = button('dig', 'Dig');
    const heap = button('heap', 'Heap');
    const things = Object.fromEntries(TOOLS.map((key) => {
      const b = button(key, '');
      b.append(svg(FIGURES[key]));
      return [key, b];
    })) as Record<(typeof TOOLS)[number], HTMLButtonElement>;
    tools.append(dig, pail, heap, ...TOOLS.map((key) => things[key]));
    const folk = Object.fromEntries(KINDS.map((kind) => {
      const figure = kind === 'eel' ? { ink: EEL } : FIGURES[kind];
      return [kind, h('button', { hidden: true, onclick: () => {
        asked = asked === kind ? undefined : kind;
        unasked = false;
        show();
        if (asked) spoken.textContent = says.firstChild!.textContent;
      } }, svg({ ink: PRINTS }), svg(figure))];
    })) as Record<Kind, HTMLButtonElement>;
    const crossers = h('button', { hidden: true, onclick: () => {
      asked = asked === 'march' ? undefined : 'march';
      show();
      if (asked) spoken.textContent = says.textContent;
    } }, svg(FIGURES.boot), svg(FIGURES.foot));
    const letter = h('button', { hidden: true, class: 'letter', 'aria-label': 'About the letter', onclick: () => {
      asked = asked === 'post' ? undefined : 'post';
      show();
      if (asked) spoken.textContent = says.textContent;
    } }, svg(FIGURES.letter));
    chips.append(...KINDS.map((k) => folk[k]), crossers, letter);

    const set = (el: Element, key: string, value: string) => { if (el.getAttribute(key) !== value) el.setAttribute(key, value); };
    function show() {
      const life = host.life();
      const s = state(life);
      chair.hidden = !wants(s) || s.off.on;
      if (!chair.hidden) {
        const price = chairSays(s, life.ennui);
        if (chair.lastChild!.textContent !== price) chair.lastChild!.textContent = price;
        set(chair, 'aria-label', `The sea would like a day off${price ? `: ${price.replace('/', ' of ')} ennui` : ''}`);
        set(chair, 'aria-expanded', String(sits));
      } else sits = false;
      const away = sits || s.off.on;
      stage.classList.toggle('at-sea', away);
      seat.el.hidden = !away;
      if (away) seat.update(s, life.ennui);
      if (s.off.on) {
        for (const kind of KINDS) folk[kind].setAttribute('aria-pressed', 'false');
        asked = undefined;
        trouble = NONE;
        aim = undefined;
        if (held !== undefined && s.off.level !== held) host.deed('pull', { to: String(held) });
        return;
      }
      // The otter may have it by now.
      if (tool !== 'dig' && tool !== 'heap' && s[tool] === NONE) [tool, aim] = ['dig', undefined];
      for (const [key, el] of [['dig', dig], ['heap', heap], ...TOOLS.map((k) => [k, things[k]] as const)] as const) set(el, 'aria-pressed', String(tool === key));
      set(pail, 'aria-label', `The bucket, ${s.bucket.length} of ${ROOM} in it. ${s.bucket === '' ? 'Fill it from the sea' : 'Empty it into the sea'}`);
      dig.classList.toggle('idle', s.bucket.length >= ROOM);
      heap.classList.toggle('idle', s.bucket === '');
      set(heap, 'aria-label', `Heap, ${s.bucket.length} in the bucket`);
      [...loads.children].forEach((x, i) => { x.className = i >= s.bucket.length ? '' : s.bucket[i] === 'r' ? 'full roots' : 'full'; });
      for (const key of TOOLS) {
        things[key].hidden = s[key] === NONE;
        things[key].classList.toggle('new', s[key] === HELD);
        set(things[key], 'aria-label', s[key] === HELD ? `Place the ${key}` : `Move the ${key}`);
      }
      for (const kind of KINDS) {
        const b = folk[kind];
        b.hidden = !s.met.includes(kind) && !s.tracks.includes(kind);
        b.className = s.folk[kind] ? '' : s.met.includes(kind) ? 'gone' : 'gone unmet';
        const name = kind === 'folk' ? (s.folk.folk?.name ?? 'somebody') : `the ${kind}`;
        set(b, 'aria-label', s.folk[kind] ? `About ${name}` : s.met.includes(kind) ? `About ${name}, who has gone` : `About whoever left ${TRACKS[kind]}`);
        set(b, 'aria-pressed', String(asked === kind));
      }
      const m = s.march && s.march.at >= 0 ? s.march : undefined;
      crossers.hidden = !m;
      if (!m && asked === 'march') asked = undefined;
      if (m) {
        set(crossers, 'class', m.cast);
        set(crossers, 'aria-label', `About ${crowd(m)}`);
        set(crossers, 'aria-pressed', String(asked === 'march'));
      }
      letter.hidden = !hasPost(s);
      if (letter.hidden && asked === 'post') asked = undefined;
      set(letter, 'aria-pressed', String(asked === 'post'));
      set(letter, 'aria-label', `About the ${mailed(s)}`);
      // There is room for two answers, and what has come ashore waits less long.
      const first = [...ways(s), ...(s.waits !== '' ? [{ key: 'see', say: 'see what it is' }] : [])];
      // Who would like to come in stands behind those who are there already.
      const answers = (first.length > 1 ? first : [...first, ...orders(s), ...(isMail(s) && isLying(s) ? [{ key: 'send', say: `let the ${mailed(s)} go` }] : []), ...(s.off.how === 'call' && s.off.from < 0 && s.t % TIDE <= TIDE / 2 ? [{ key: 'letin', say: 'let the sea in' }] : [])]).slice(0, 2);
      const of = answers.map((a) => a.say).join();
      if (ask.dataset.of !== of) {
        ask.dataset.of = of;
        const held = ask.contains(document.activeElement);
        asked = led = undefined;
        ask.replaceChildren(...answers.map(({ key, say }) => h('button', { 'data-key': key, onclick: () => { note = undefined; host.deed(key); show(); } }, say[0]!.toUpperCase() + say.slice(1), ...(key === 'march' || key === 'send' ? [h('small', { 'data-way': key })] : []))));
        if (held) (ask.querySelector('button') ?? frame).focus();
      }
      // What has come ashore does not wait for ever, and says so.
      if (s.choice !== '' && s.path === 0) {
        if (!alone.isConnected) ask.append(alone);
        const tides = s.until - tideNo(s);
        const say = `Say nothing, and it settles that itself ${tides > 1 ? 'in two tides' : 'with the next tide'}.`;
        if (alone.textContent !== say) alone.textContent = say;
      } else alone.remove();
      for (const how of ask.querySelectorAll<HTMLElement>('[data-way]')) {
        const say = `${how.dataset.way === 'march' ? crossing(s).say : sayPost(s)} ${spent(s) && `Bucket ${s.bucket === '' ? 'empty' : 'full'}: press it.`}`.trim();
        if (how.textContent !== say) how.textContent = say;
      }
      const dark = host.world('light', 700) < 150;
      // Whoever opens the page sees what somebody misses there. One of them is enough, and who has asked by themselves knows how.
      const busy = tells(s);
      const mail = isMail(s);
      if (led && busy && asked === led.kind) asked = led = undefined;
      if (led && (asked !== led.kind || !!s.folk[led.kind] !== led.here || (mail && life.now - led.at > ASIDE))) {
        if (asked === led.kind) asked = undefined;
        [unasked, led] = [false, undefined];
      }
      // Whoever has just lost a nest is told why.
      const gone = lost(s, 'swan');
      if (gone && !bereft) {
        if (led) asked = led = undefined;
        unasked = true;
      }
      bereft = gone;
      if (unasked && !asked && !busy && answers.every(({ key }) => key === 'send') && (tool === 'dig' || tool === 'heap') && (asked = wanting(s, dark, mail))) {
        led = { kind: asked, here: !!s.folk[asked], at: life.now };
        set(folk[asked], 'aria-pressed', 'true');
        const { at, say } = standing(s, asked, dark);
        spoken.textContent = `${folk[asked].getAttribute('aria-label')}: ${ABOUT[asked]} ${say}${at < 0 ? '' : ` That is ${lies(at)}.`}`;
      }
      const guest = asked === 'march' ? crossing(s) : asked === 'post' ? { at: NONE, say: `${sayPost(s)}${isBlind(s.post) && isLying(s) ? ' Of what is in its way only that turns it which holds: the stone, or sand that lies over roots. A hole it can feel. Whoever it is about waits where they are.' : ''}` } : asked && standing(s, asked, dark);
      trouble = guest && (asked === 'march' || asked === 'post' || s.folk[asked!]?.at !== guest.at) ? guest.at : NONE;
      if (note && performance.now() > note.till) note = undefined;
      const aims = aim && (aim.out ? 'Let go out here, and nothing is done.' : !aim.cells.includes(aim.last) ? hinders(s, aim.last, aim.cells.length) : warns(aim.cells, aim.last) || what(s, aim.last));
      // What is to be decided is not covered for what can be seen on the chart.
      const now = aims ?? (note?.did && answers.length > 0 ? undefined : note?.text || (hover >= 0 && answers.length === 0 ? hinders(s, hover) : ''));
      says.parentElement!.classList.toggle('aims', !!now);
      const text = now ? now : asked && guest ? `${asked === 'march' ? CROSSING[m!.cast] : asked === 'post' ? '' : ABOUT[asked]} ${guest.say}`.trim() : tool !== 'dig' && tool !== 'heap' ? TOOL[tool] : hasPost(s) && s.post!.goes && !s.drawn ? sayPost(s) : weather(s);
      const thing = now ? undefined : asked ?? (tool !== 'dig' && tool !== 'heap' ? tool : undefined);
      const hands = thing && host.habits(thing, thing === 'march' ? crowd(m!) : `the ${thing === 'folk' ? 'hut' : thing === 'post' ? 'letter' : thing}`);
      const print = `${text}|${thing}|${!!hands}`;
      if (says.dataset.print !== print) {
        says.dataset.print = print;
        says.replaceChildren(text, ...(hands ? [' ', hands] : []));
      }
      says.parentElement!.classList.toggle('asked', !!asked && !(asked === 'post' && answers.length > 0));
    }

    const toward = (to: Float32Array, i: number, goal: number, k: number) => { to[i] = to[i]! + (goal - to[i]!) * k; };

    /** Where everybody stands who is drawn just now, and on which side of its place each name was last. */
    const stood: Box[] = [];
    const sides = new Map<string, number>();
    /** Draws a figure with its feet at a point of the screen. */
    function stand(key: keyof typeof FIGURES | 'prints', x: number, y: number, k: number, tilt = 0, flip = false) {
      const p = paths[key]!;
      const u = (size / 24) * k;
      stood.push([x - u * 11, y - u * 23, u * 22, u * 23]);
      g.save();
      g.translate(x, y);
      g.rotate(tilt);
      g.scale(flip ? -u : u, u);
      g.translate(-12, -24);
      if (p.fill) {
        g.fillStyle = p.tint;
        g.fill(p.fill);
      }
      g.lineWidth = 1.5 / Math.max(1, k * 0.8);
      g.strokeStyle = night > 0.5 ? '#9fc9cc' : '#1f3a40';
      g.stroke(p.ink);
      g.restore();
    }
    /** Glides to where it now is. */
    function glide(key: string, i: number, k: number): [number, number, boolean] {
      const [x, y] = spot(i);
      const e = eyes.get(key) ?? [x, y];
      const left = x < e[0] - 1;
      e[0] += (x - e[0]) * k;
      e[1] += (y - e[1]) * k;
      eyes.set(key, e);
      return [e[0], e[1] + size * 0.4, left];
    }

    /** What holds: roots, woven through the sand. They fade before they let go. */
    function hurdles(s: Tide) {
      g.lineCap = 'round';
      g.strokeStyle = night > 0.5 ? '#6d8f8c' : '#6b4a2c';
      g.lineWidth = Math.max(1.2, size * 0.055);
      const was = g.globalAlpha;
      for (let i = 0; i < SEA; i++) if (s.firm[i]! > 0) {
        const [x, y] = spot(i);
        g.globalAlpha = was * Math.min(1, 0.35 + s.firm[i]! * 0.13);
        g.beginPath();
        for (const n of [-1, 0, 1]) {
          g.moveTo(x + n * size * 0.28, y - size * 0.32);
          g.lineTo(x + n * size * 0.28, y + size * 0.36);
          const h = y + n * size * 0.2;
          g.moveTo(x - size * 0.44, h);
          g.bezierCurveTo(x - size * 0.15, h - size * 0.16, x + size * 0.15, h + size * 0.16, x + size * 0.44, h);
        }
        g.stroke();
      }
      g.globalAlpha = was;
    }

    function reeds(s: Tide, t: number) {
      g.lineCap = 'round';
      for (let i = 0; i < SEA; i++) {
        const r = s.reeds[i]!;
        if (r === 0) continue;
        const [x, y] = spot(i);
        for (let k = 0; k < 3 + r; k++) {
          const a = ((i * 37 + k * 61) % 100) / 100 - 0.5;
          const b = ((i * 53 + k * 29) % 100) / 100 - 0.5;
          const tall = size * (0.24 + r * 0.04) * (0.85 + ((k * 7) % 5) * 0.08);
          const [px, py] = [x + a * size * 0.95, y + b * size * 0.8 + size * 0.2];
          const lean = Math.sin(t * 1.3 + px * 0.05 + k) * size * 0.06 + a * size * 0.12;
          g.strokeStyle = night > 0.5 ? 'rgba(60, 92, 86, 0.9)' : k % 2 ? '#5d7040' : '#7d8a4c';
          g.lineWidth = Math.max(1.2, size * 0.046);
          g.beginPath();
          g.moveTo(px, py);
          g.quadraticCurveTo(px, py - tall * 0.6, px + lean, py - tall);
          g.stroke();
          if (r < 6 || k % 3) continue;
          g.strokeStyle = night > 0.5 ? '#3a4a48' : '#6b4a2c';
          g.lineWidth = Math.max(1.6, size * 0.075);
          g.beginPath();
          g.moveTo(px + lean, py - tall);
          g.lineTo(px + lean * 0.85, py - tall * 0.8);
          g.stroke();
        }
      }
    }

    /** The lines on the sand: what has been read stays, faintly. */
    function lines(s: Tide, top: boolean) {
      const mine = s.first.map((i) => [i % W, Math.floor(i / W)] as const);
      const [x0, y0] = [Math.min(...mine.map((p) => p[0])), Math.min(...mine.map((p) => p[1]))];
      const [w, l] = [Math.max(1, ...mine.map((p) => p[0] - x0)), Math.max(1, ...mine.map((p) => p[1] - y0))];
      const straight = mine.every((p) => p[0] === x0);
      const own = mine.map(([x, y]) => [straight ? 1 : 0.3 + ((x - x0) / w) * 1.4, 0.3 + ((y - y0) / l) * 3.4] as const);
      const right = own.length > 2 ? [own[0]!, [own[0]![0], own.at(-1)![1]] as const, own.at(-1)!] : own;
      for (let k = 0; k <= s.signs && k < 5; k++) {
        if (k === s.signs && !s.drawn) break;
        if ((k === s.signs) !== top) continue;
        const sand = [11, 12, 13].map((y) => s.water[y * W + 1 + 2 * k]! + s.water[y * W + 2 + 2 * k]!);
        // The one that wants an answer shows through the water.
        const now = k === s.signs;
        const bare = Math.max(now ? 0.75 : 0, 1 - Math.max(...sand) / 60) * (now ? 1 - (0.7 * s.across.length) / TAKES[k]! : 0.4);
        if (bare <= 0) continue;
        const wide = now ? 1 + (0.6 * s.along.length) / TAKES[k]! : 1;
        for (const pass of [0, 1]) {
          g.strokeStyle = pass === 0 ? `rgba(70, 62, 46, ${0.75 * bare})` : `rgba(196, 226, 220, ${0.95 * bare})`;
          g.lineWidth = size * (pass === 0 ? 0.24 : 0.12) * wide;
          g.lineCap = g.lineJoin = 'round';
          for (const line of k === 2 ? [own] : k === 3 ? [right, ...(LINES[0]!.slice(1))] : LINES[k]!) {
            g.beginPath();
            // Water draws no straight line.
            line.forEach(([x, y], n) => {
              const [a, b] = line[n - 1] ?? [x, y];
              for (let q = n === 0 ? 1 : 0.2; q <= 1.01; q += 0.2) {
                const [u, v] = [a + (x - a) * q, b + (y - b) * q];
                g[n === 0 ? 'moveTo' : 'lineTo'](...on(1 + 2 * k + u + Math.sin(v * 5 + k) * 0.07, 10.2 + v + Math.sin(u * 6 + k * 2) * 0.09));
              }
            });
            g.stroke();
          }
        }
      }
    }

    /** Where something has to be done, from one square to another, `full` of what has been so far. */
    function field(from: number, till: number, full: number, t: number) {
      const [a, b] = [on((from % W) + 0.1, Math.floor(from / W) + 0.1), on((till % W) + 0.9, Math.floor(till / W) + 0.9)];
      const [x, y, w, l] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])];
      g.fillStyle = `rgba(165, 143, 101, ${0.2 + 0.7 * full})`;
      g.fillRect(x, y, w, l);
      g.strokeStyle = night > 0.5 ? '#6fe0d2' : '#a23a1e';
      g.lineWidth = 2;
      g.setLineDash([size * 0.25, size * 0.15]);
      g.lineDashOffset = -t * 6;
      g.strokeRect(x, y, w, l);
      g.setLineDash([]);
    }

    function words(life: Life, s: Tide) {
      const used = new Set(life.habits.flatMap((x) => (x.on ? x.dos.filter((d) => d.p === 'tide').map((d) => d.args.at) : [])));
      const taken = [...stood];
      const high = Math.max(11, size * 0.4);
      g.font = `italic ${high}px Baskerville, 'Libre Baskerville', 'Times New Roman', serif`;
      g.textAlign = 'center';
      g.lineJoin = 'round';
      for (const key of s.names) {
        const { label, pick } = WHERE[key]!;
        if (label === '' || (!used.has(key) && life.now - (s.told[key] ?? -NEW) >= NEW)) continue;
        const i = pick(s, NONE);
        // Nobody writes over it.
        if (i < 0 || (s.drawn && (wetSand(s, i) || wetSand(s, i + W)))) continue;
        const [x, y] = spot(i);
        g.fillStyle = night > 0.5 ? '#bfe0dc' : '#1f3a40';
        const free = beside([x, y], [g.measureText(label).width + 6, high], size, taken, [over.clientWidth, over.clientHeight], sides.get(key));
        if (free) {
          sides.set(key, free.way);
          taken.push(free.box);
          const [tx, ty] = [free.box[0] + free.box[2] / 2, free.box[1] + high * 0.8];
          g.lineWidth = 3.5;
          g.strokeStyle = night > 0.5 ? 'rgba(12, 24, 32, 0.85)' : 'rgba(238, 240, 230, 0.85)';
          g.strokeText(label, tx, ty);
          g.fillText(label, tx, ty);
        }
        g.beginPath();
        g.arc(x, y, 2, 0, 6.3);
        g.fill();
      }
    }

    /** The way that somebody would go, with an arrow on every third step, and how it ends: before the boat, in a circle, before something, or under the finger. */
    function leads(goal: number, { way, end }: { way: readonly number[]; end: ReturnType<typeof ahead>['end'] }) {
      const all = [...way.map(spot), ...(end === 'home' && goal >= 0 ? [spot(goal)] : [])];
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      all.forEach((p, n) => g[n === 0 ? 'moveTo' : 'lineTo'](...p));
      inks(2.5, [2, size * 0.2]);
      const r = size * 0.16;
      g.beginPath();
      all.forEach(([x, y], n) => {
        if (n % 3 !== 2) return;
        const [a, b] = all[n - 1]!;
        const [dx, dy] = [Math.sign(Math.round(x - a)) * r, Math.sign(Math.round(y - b)) * r];
        g.moveTo(x - dx - dy, y - dy + dx);
        g.lineTo(x, y);
        g.lineTo(x - dx + dy, y - dy - dx);
      });
      const [x, y] = all.at(-1)!;
      const l = size * 0.34;
      if (end === 'stuck') for (const d of [1, -1]) { g.moveTo(x - l, y - l * d); g.lineTo(x + l, y + l * d); }
      else if (end === 'round') { g.moveTo(x + l * 0.8, y + l * 0.6); g.arc(x, y, l, 0.6, 5.6); }
      else { g.moveTo(x + l, y); g.arc(x, y, l, 0, 6.3); }
      inks(2.5);
    }
    /** Whoever is crossing, the way they would go as things are, and what they are on their way to. */
    function column(s: Tide, m: March, t: number, k: number) {
      const [gx, gy] = spot(m.to);
      if (m.cast === 'boots') stand('boat', gx, gy + size * 0.5, 1.7);
      else for (let n = 0; n < 5; n++) stand('boot', gx + (n - 2) * size * 0.34, gy + size * 0.35, 0.5);
      if (m.via >= 0 && !m.has) {
        const [vx, vy] = spot(m.via);
        if (m.cast === 'boots') stand('boot', vx, vy + size * 0.35, 0.7);
        else for (const d of [-1, 1]) stand('foot', vx + d * size * 0.15, vy + size * 0.35, 0.55, 0, d > 0);
        g.beginPath();
        g.arc(vx, vy, size * 0.6, 0, 6.3);
        inks(2, [size * 0.2, size * 0.16]);
      }
      const now = ahead(s);
      const then = meant.cells.length > 0 ? ahead(foreseen(meant.cells).shore) : now;
      const other = then.end !== now.end || then.way.join() !== now.way.join();
      if (other) {
        g.globalAlpha *= 0.4;
        leads(m.to, now);
        g.globalAlpha = 1 - fog * 0.93;
      }
      leads(m.to, then);
      const [x, y] = glide('column', m.at, k);
      // Side by side is across the way they face.
      const [ax, ay] = on(m.dir % 2 === 0 ? 1 : 0, m.dir % 2 === 0 ? 0 : 1).map((v, j) => v - on(0, 0)[j]!) as [number, number];
      const [fx, fy] = on([0, 1, 0, -1][m.dir]!, [1, 0, -1, 0][m.dir]!).map((v, j) => (v - on(0, 0)[j]!) / size) as [number, number];
      const long = Math.min(0.36, 1.9 / m.n);
      const pairs = m.turns === 0 && m.cast === 'feet' ? 2 : m.n;
      for (let n = 0; n < pairs; n++) {
        const off = (n - (pairs - 1) / 2) * long;
        const lift = m.walks && !m.halts ? Math.max(0, Math.sin(t * 5 + (m.cast === 'feet' ? n * 1.7 : 0))) * size * 0.12 : 0;
        if (m.cast === 'boots') stand('boot', x + ax * off, y + ay * off - lift, 0.7);
        // Prints are seen from above, so they point the way they are going.
        else stand('foot', x + ax * off - fx * size * 0.2, y + ay * off - fy * size * 0.2 - size * 0.4 - lift, small(m) ? 0.42 : 0.6, Math.atan2(fx, -fy), n % 2 === 1);
      }
    }

    /** The letter, the way that the river would take it, whom it is for, by way of whom, and who is not to see it. */
    function mail(s: Tide, t: number, k: number) {
      const p = s.post!;
      if (isMail(s)) {
        const goal = p.to === 'sea' ? NONE : s.folk[p.to]?.at ?? NONE;
        const ends = ({ way, end }: Course) => ({ way, end: end === 'there' ? 'home' as const : 'stuck' as const });
        const now = p.goes ?? carried(s);
        const then = isLying(s) && meant.cells.length > 0 ? carried(foreseen(meant.cells).shore) : now;
        if (then.end !== now.end || then.way.join() !== now.way.join()) {
          g.globalAlpha *= 0.4;
          leads(goal, ends(now));
          g.globalAlpha = 1 - fog * 0.93;
        }
        leads(goal, ends(then));
        for (const [kinds, how] of [[p.to === 'sea' ? [] : [p.to], 'to'], [p.via === '' ? [] : [p.via], 'via'], [p.shun, 'shun']] as const) for (const kind of kinds) {
          const at = s.folk[kind]?.at;
          if (at === undefined) continue;
          const [x, y] = eyes.get(kind) ?? spot(at);
          const r = size * 0.85;
          g.beginPath();
          g.arc(x, y, r, 0, 6.3);
          if (how === 'shun') { g.moveTo(x - r * 0.7, y - r * 0.7); g.lineTo(x + r * 0.7, y + r * 0.7); }
          inks(how === 'to' ? 3.5 : 2, how === 'via' ? [size * 0.2, size * 0.16] : []);
        }
      }
      const [x, y] = glide('letter', p.at, k);
      stand(isBlind(p) ? 'parcel' : 'letter', x, y + size * 0.1, 1.15, Math.sin(t * 2.2) * 0.09);
    }
    /** A small wave that lies somewhere where there is no sea. */
    function wave(cx: number, cy: number, t: number) {
      g.strokeStyle = '#eef4ee';
      g.lineWidth = 2;
      g.beginPath();
      for (let n = 0; n <= 8; n++) g[n === 0 ? 'moveTo' : 'lineTo'](cx + size * (n * 0.07 - 0.28), cy - Math.sin((n / 8) * 3.14) * size * (0.09 + 0.05 * Math.sin(t * 1.4)));
      g.stroke();
    }

    /** Squares of the chart that are meant, or in which a hand has just done something: a hole points down and a heap up, and what cannot be done is crossed out. */
    function squares(cells: readonly number[], key: Tool, not = false) {
      for (const i of cells) {
        const [x, y] = spot(i);
        const [r, d] = [size / 2, size * 0.2 * (key === 'dig' ? 1 : -1)];
        g.beginPath();
        g.rect(x - r, y - r, size, size);
        if (not) for (const k of [1, -1]) { g.moveTo(x - r, y - r * k); g.lineTo(x + r, y + r * k); }
        else if (key === 'dig' || key === 'heap') { g.moveTo(x - size * 0.24, y - d / 2); g.lineTo(x, y + d); g.lineTo(x + size * 0.24, y - d / 2); }
        inks(2);
        if (!not && key !== 'dig' && key !== 'heap') stand(key, x, y + size * 0.4, 1);
      }
    }
    /** Draws the line that has been laid, so that it shows on sand and on water. */
    function inks(wide: number, dash: readonly number[] = []) {
      g.setLineDash([]);
      g.strokeStyle = night > 0.5 ? 'rgba(12, 24, 32, 0.8)' : 'rgba(250, 250, 242, 0.85)';
      g.lineWidth = wide + 3;
      g.stroke();
      g.setLineDash([...dash]);
      g.strokeStyle = night > 0.5 ? '#6fe0d2' : '#a23a1e';
      g.lineWidth = wide;
      g.stroke();
      g.setLineDash([]);
    }
    /** What a finger covers, beside it and larger. */
    function lens(x: number, y: number) {
      const [w, l] = [over.clientWidth, over.clientHeight];
      const r = Math.min(58, l / 4);
      const far = r + 34;
      const [cx, cy] = [[x, y - far], [x - far, y], [x + far, y], [x, y + far]].find(([a, b]) => a! >= r && a! <= w - r && b! >= r && b! <= l - r) ?? [x < w / 2 ? w - r : r, Math.max(r, Math.min(l - r, y))];
      const [ratio, half] = [over.width / w, r / 1.8];
      g.save();
      g.beginPath();
      g.arc(cx!, cy!, r, 0, 6.3);
      g.clip();
      for (const c of [land, over]) g.drawImage(c, (x - half) * ratio, (y - half) * ratio, 2 * half * ratio, 2 * half * ratio, cx! - r, cy! - r, 2 * r, 2 * r);
      g.restore();
      g.beginPath();
      g.arc(cx!, cy!, r, 0, 6.3);
      inks(2);
    }

    function ring([x, y]: [number, number], t: number) {
      g.strokeStyle = '#a23a1e';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, size * (0.75 + 0.12 * Math.sin(t * 5)), 0, 6.3);
      g.stroke();
    }

    /** Whoever has come down to talk to the sea, and what is out where the sea never is. */
    function edge(s: Tide, t: number, k: number) {
      const x = speaker(s);
      if (s.off.bare) {
        const [[ax, ay], [cx, cy]] = [on(4.9, 15.5), on(6.6, 15.5)];
        stand('chair', ax, ay + size * 0.5, 1.6);
        g.fillStyle = night > 0.5 ? '#2f7f86' : '#3f8f94';
        g.beginPath();
        g.ellipse(cx, cy, size * 0.5, size * 0.24, 0, 0, 6.3);
        g.fill();
        wave(cx, cy, t);
      }
      if (!x) return;
      const [cx, cy, left] = glide('speaker', x.at, k);
      const close = near(s, x);
      stand(x.kind === 'folk' ? 'person' : x.kind, cx, cy, x.kind === 'heron' ? 1.8 : 1.4, 0, left);
      const [bx, by] = spot(x.by);
      g.strokeStyle = night > 0.5 ? '#6fe0d2' : '#a23a1e';
      g.lineWidth = 2;
      if (!close) g.setLineDash([size * 0.16, size * 0.14]);
      g.beginPath();
      g.arc(bx, by, size * (0.42 + (close ? 0 : 0.06 * Math.sin(t * 4))), 0, 6.3);
      g.stroke();
      g.setLineDash([]);
      // Over this edge of the square it is too near.
      const [ex, ey] = [(spot(x.at)[0] + bx) / 2, (spot(x.at)[1] + by) / 2];
      const [px, py] = [(spot(x.at)[1] - by) / 2, (spot(x.at)[0] - bx) / 2];
      g.beginPath();
      g.moveTo(ex - px, ey - py);
      g.lineTo(ex + px, ey + py);
      inks(3);
    }

    function everybody(life: Life, s: Tide, t: number, k: number) {
      if (s.choice in FIGURES) {
        const [x, y] = spot(s.spot);
        stand(s.choice as 'whale', x, y + size * 0.5, { whale: 3, boat: 2.4, geese: 2 }[s.choice] ?? 1.2, s.choice === 'whale' ? Math.sin(t) * 0.02 : 0);
      }
      // It came in by a light, on a night on which somebody had asked for one.
      const boats = host.world<Readonly<Record<string, number>>>('had', {})['tide.boats'] ?? 0;
      if (boats > 0) {
        const [[x, y], tilt] = [on(10.4, 15.4), -0.12 + Math.sin(t * 0.8) * 0.03];
        stand('boat', x, y + size * 0.4, 1.3, tilt);
        // There is a blanket over the light on its side, since the second time.
        if (boats > 1) {
          g.save();
          g.translate(x, y + size * 0.4);
          g.rotate(tilt);
          g.fillStyle = '#a8502f';
          g.fillRect(-size * 0.28, -size * 0.36, size * 0.44, size * 0.24);
          g.restore();
        }
      }
      if (s.stone >= 0) { const [x, y] = glide('stone', s.stone, k); stand('stone', x, y, 1); }
      if (s.door >= 0) {
        const [x, y] = glide('door', s.door, k);
        stand('door', x, y, 1.05, s.water[s.door]! > 5 && flow(s, s.door, s.door + W) > 2 ? Math.sin(t * 3) * 0.05 : 0);
      }
      if (s.gull >= 0 && s.water[s.gull]! > 0) { const [x, y] = glide('gull', s.gull, k); stand('gull', x, y, 0.85, Math.sin(t * 0.5) > 0.95 ? 0.15 : 0); }
      // Whoever is talking to the sea is not at home.
      const { crab, heron, folk: hut, swan, eel, beaver, otter } = s.off.on ? Object.fromEntries(Object.entries(s.folk).filter(([kind]) => kind === 'folk' || !s.off.who.some((x) => x.kind === kind))) as Tide['folk'] : s.folk;
      if (!hut && s.hut >= 0 && s.water[s.hut]! < 8) {
        // Nobody lives there now.
        const [x, y] = spot(s.hut);
        g.globalAlpha *= 0.4;
        stand('folk', x, y + size * 0.4, 1.25);
        g.globalAlpha = 1 - fog * 0.93;
      }
      if (hut) {
        const [x, y] = glide('folk', hut.at, k);
        stand('folk', x, y, 1.25);
        g.strokeStyle = 'rgba(90, 100, 100, 0.45)';
        g.lineWidth = 1.5;
        g.beginPath();
        for (let n = 0; n < 7; n++) g[n === 0 ? 'moveTo' : 'lineTo'](x + size * 0.27 + Math.sin(t * 1.5 + n) * n * 0.8, y - size * 1.1 - n * size * 0.09);
        g.stroke();
      }
      if (swan) {
        const [x, y] = glide('swan', swan.at, k);
        stand('nest', x, y + 2, 1.05);
        stand('swan', x, y - size * 0.1, 1);
        if (tideNo(s) - swan.since >= 6) stand('swan', x + size * 0.45, y + 1, 0.45);
      }
      if (beaver) { const [x, y, left] = glide('beaver', beaver.at, k); stand('beaver', x, y + Math.sin(t * 2) * 1, 1, 0, left); }
      if (otter) {
        const [x, y, left] = glide('otter', otter.at, k);
        if (s.raft !== '') stand(s.raft, x + size * 0.45, y + size * 0.1, 1, -1.5 + Math.sin(t) * 0.08);
        stand('otter', x + Math.cos(t * 0.8) * size * 0.5, y + Math.sin(t * 1.6) * size * 0.18, 1, Math.sin(t * 1.6) * 0.3, left);
      }
      if (crab) { const [x, y] = glide('crab', crab.at, k); stand('crab', x + Math.sin(t * 0.7) * Math.max(0, Math.sin(t * 0.23)) * size * 0.5, y, 0.7); }
      if (heron) { const [x, y] = glide('heron', heron.at, k); stand('heron', x, y, 1.5, Math.sin(t * 0.4) > 0.97 ? 0.12 : 0); }
      if (eel && way.length > 4) {
        const n = (t * 0.9) % (way.length + 6);
        g.strokeStyle = night > 0.5 ? 'rgba(120, 230, 220, 0.8)' : 'rgba(24, 44, 46, 0.65)';
        g.lineWidth = size * 0.13;
        g.lineCap = 'round';
        g.beginPath();
        eyes.set('eel', spot(way[Math.max(0, Math.min(way.length - 1, Math.round(way.length - 1 - n + 0.6)))]!));
        for (let j = 0; j < 9; j++) {
          const p = way.length - 1 - n + j * 0.16;
          const a = Math.floor(p);
          if (a < 0 || a + 1 >= way.length) continue;
          const [p0, p1] = [spot(way[a]!), spot(way[a + 1]!)];
          const q = p - a;
          g.lineTo(p0[0] + (p1[0] - p0[0]) * q + Math.sin(j * 1.1 + t * 7) * size * 0.08, p0[1] + (p1[1] - p0[1]) * q + Math.cos(j * 1.1 + t * 7) * size * 0.05);
        }
        g.stroke();
      }
      if (s.bell >= 0) {
        const [x, y] = glide('bell', s.bell, k);
        const rang = life.heard.some((e) => e.key === 'tide.bell' && life.now - e.at < 4);
        stand('bell', x, y, 1.1, rang ? Math.sin(t * 14) * 0.12 : 0);
      }
      if (s.glint !== '') {
        const [x, y] = spot(s.lies);
        const b = 0.55 + 0.45 * Math.sin(t * 3);
        g.fillStyle = `rgba(255, 252, 226, ${0.6 + 0.4 * b})`;
        g.strokeStyle = 'rgba(162, 58, 30, 0.9)';
        g.lineWidth = 1;
        const long = size * (0.3 + 0.16 * b);
        g.beginPath();
        for (let n = 0; n < 8; n++) {
          const r = n % 2 ? long * 0.25 : long;
          g[n === 0 ? 'moveTo' : 'lineTo'](x + Math.cos((n * Math.PI) / 4) * r, y + Math.sin((n * Math.PI) / 4) * r);
        }
        g.closePath();
        g.fill();
        g.stroke();
      }
    }

    return {
      draw(life, ms) {
        const s = state(life);
        if (life !== seen) {
          // After an absence there is too much to show.
          if (seen && life.now - seen.now < 60) dug(seen, life, ms / 1000);
          seen = life;
          way = road(s);
          show();
        }
        const dt = lapse(last, ms);
        last = ms;
        const calm = reduced();
        const t = calm ? 1 : ms / 1000;
        const ease = (rate: number) => (fresh ? 1 : 1 - Math.exp(-rate * dt));
        const [quick, slow, fade] = [ease(12), ease(4), ease(0.35)];
        const level = sea(s);
        for (let i = 0; i < N; i++) {
          const k = i * 4;
          const wet = s.water[i]!;
          toward(f.land, k, s.ground[i]! / 1000, quick);
          toward(f.land, k + 1, wet / 1000, slow);
          toward(f.land, k + 2, s.reeds[i]! / 8, slow);
          toward(f.land, k + 3, wet > 3 ? 1 : 0, wet > 3 ? quick : fade);
          const right = i % W < W - 1 ? flow(s, i, i + 1) : 0;
          const left = i % W > 0 ? flow(s, i - 1, i) : 0;
          const down = i < SEA ? flow(s, i, i + W) : 0;
          const up = i >= W ? flow(s, i - W, i) : s.spring === i ? river(s) : 0;
          const deep = (wet + 14) * 1.2;
          toward(f.move, k, (right + left) / deep, slow);
          toward(f.move, k + 1, (down + up) / deep, slow);
          toward(f.move, k + 2, wet > 0 && Math.abs(s.ground[i]! + wet - level) < 14 ? 1 : 0, slow);
          toward(f.move, k + 3, 0, ease(tideNo(s) === s.fog ? 0.12 : 1.6));
        }
        night += ((host.world('light', 700) < 150 ? 1 : 0) - night) * ease(1.2);
        fog += ((tideNo(s) === s.fog ? 1 : 0) - fog) * ease(0.6);
        frost += ((host.world('winter', false) ? 1 : 0) - frost) * ease(0.5);
        stage.closest('#game')!.classList.toggle('dark', night > 0.5);
        const glideRate = ease(2.2);
        fresh = false;
        map.draw(f, { t, night, turned, fog, frost });
        g.clearRect(0, 0, over.width, over.height);
        g.globalAlpha = 1 - fog * 0.93;
        lines(s, false);
        hurdles(s);
        reeds(s, t);
        stood.length = 0;
        everybody(life, s, t, glideRate);
        if (s.off.on) edge(s, t, glideRate);
        else eyes.delete('speaker');
        if (s.stick >= 0) { const [x, y] = glide('stick', s.stick, glideRate); stand('stick', x, y, 1.1); }
        const one = aim ? NONE : keys && document.activeElement === frame ? cursor : hover;
        meant = s.off.on ? { cells: [], not: [] } : aim ? { cells: aim.out ? [] : aim.cells, not: aim.out || aim.cells.includes(aim.last) ? [] : [aim.last] } : one < 0 ? { cells: [], not: [] } : hinders(s, one) ? { cells: [], not: [one] } : { cells: [one], not: [] };
        if (s.march && s.march.at >= 0) column(s, s.march, t, glideRate);
        else eyes.delete('column');
        if (hasPost(s) && !s.off.on) mail(s, t, ease(7));
        else eyes.delete('letter');
        if (s.post && s.post.home >= 0) { const [x, y] = spot(s.post.home); stand('pillow', x, y + size * 0.55, 1.1); }
        if (isAnswered(s)) wave(...spot(s.spring), t);
        // Before the names, so that they keep clear of it, and seen through any fog.
        g.save();
        g.globalAlpha = 1;
        const at = asked && asked !== 'march' && asked !== 'post' && s.folk[asked] && eyes.get(asked);
        if (at && trouble < 0) ring(at, t);
        else if (asked && trouble >= 0) {
          const [x, y] = spot(trouble);
          ring([x, y], t);
          // Whoever would like to be there.
          if (asked !== 'march' && asked !== 'post' && !at) {
            g.globalAlpha = 0.45;
            stand(s.met.includes(asked) ? asked : 'prints', x, y + size * 0.4, 1.2);
          }
        }
        g.restore();
        if (!s.off.on) words(life, s);
        lines(s, true);
        // Whoever would go if the finger were lifted now.
        if (meant.cells.length > 0) for (const { kind } of foreseen(meant.cells).off) ring(eyes.get(kind) ?? spot(s.folk[kind]!.at), t);
        if (s.whole && s.drawn) field(SPACE[0]!, SPACE.at(-1)!, s.agreed / ROOM, t);
        if (s.path > 0) field(s.spot - 1, SEA - W + (s.spot % W) + 1, 0, t);
        g.globalAlpha = 1;
        if (tool !== 'dig' && tool !== 'heap' && s[tool] >= 0) ring(spot(s[tool]), t);
        for (let i = marks.length - 1; i >= 0; i--) {
          const { i: cell, key, till } = marks[i]!;
          const left = (till - performance.now()) / 1000;
          if (left <= 0) marks.splice(i, 1);
          else {
            g.globalAlpha = Math.min(1, left / 2);
            squares([cell], key);
          }
        }
        g.globalAlpha = 1;
        squares(meant.cells, tool);
        squares(meant.not, tool, true);
        for (let i = spades.length - 1; i >= 0; i--) {
          const p = spades[i]!;
          const left = p.till - ms / 1000;
          if (left <= 0) {
            spades.splice(i, 1);
            continue;
          }
          g.globalAlpha = Math.min(1, left);
          stand('spade', p.x + size * 0.2, p.y + size * 0.2 - Math.max(0, left - 2.6) * size, 1.1, p.heap ? -0.5 : 0.35);
          g.globalAlpha = 1;
        }
        for (let i = grains.length - 1; i >= 0; i--) {
          const p = grains[i]!;
          p.age += dt * 2.4;
          if (p.age >= 1) {
            grains.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt * (1 - p.age);
          p.y += p.vy * dt * (1 - p.age);
          g.fillStyle = `rgba(110, 98, 74, ${0.8 * (1 - p.age)})`;
          g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
        }
        if (aim?.finger && !aim.out) lens(aim.x, aim.y);
      },
      destroy() {
        watcher.disconnect();
        map.destroy();
        stage.closest('#game')!.classList.remove('dark');
      },
    };
  },
};
