import type { Got, Shape, Size } from './hall.ts';
import { figure } from './hands.ts';
import type { Roofs } from './roofs.ts';
import { vanes } from './shadows.ts';

/** The wall as it is while somebody holds up their hands: roofs, those who sit before them, and what is larger than either. */
export interface Scene {
  what: Shape | '';
  size: Size;
  got: Got | '';
  loud: boolean;
  /** Who sits there, and who of them has just yawned. */
  folk: readonly number[];
  bored: readonly number[];
  /** How many pictures there have been. */
  n: number;
  restless: 0 | 1 | 2;
  /** Somebody down there is about to hold up a hand. */
  hand: boolean;
  lamps: number;
  /** A chair stands in the middle, and nobody sits on it. */
  chair: boolean;
  /** Which part of theirs there is to be seen. */
  theirs?: number;
  /** What stands on the sign, once there is one. */
  sign: Shape | '' | undefined;
  /** What evenings before this one have left on the roofs, and whether a draught is coming. */
  roofs: Roofs;
  windy: boolean;
}

/** Roofs on both sides of an empty place: the middle, the width and the height, in thousandths of the wall. */
const ROOFS = [[52, 96, 210], [142, 84, 300], [226, 78, 190], [304, 70, 310], [700, 74, 230], [786, 86, 250], [880, 104, 220]] as const;
/** In which order the lamps are lit. */
const ORDER = [3, 4, 1, 5, 2, 6, 0];
/** How tall each of the pictures is, of all the room there is. */
const TALL = [0.085, 0.36, 1] as const;
/** Somebody on the way to a chair, on it, or on the way home. */
interface Walker { id: number; x: number; gone: boolean; side: number }

export function theatre() {
  // What was there a moment ago, so that it can turn into something else.
  let shown: Shape | '' = '';
  let next: Shape | '' = '';
  let turned = 1;
  let tall = 0;
  let count = 0;
  let felt = -9;
  let walkers: Walker[] = [];
  const lit = ROOFS.map(() => 0);
  let empty = true;
  const vane = vanes();

  /** `strength` is how dark a shadow is by this light, and `lean` how far the flame bends it. */
  return function draw(g: CanvasRenderingContext2D, scene: Scene, box: { w: number; top: number; floor: number }, light: { strength: number; lean: number; flicker: number; lamp: (much: number) => string }, t: number, dt: number, calm: number) {
    const { w, top, floor } = box;
    const high = Math.max(60, floor - top);
    const wide = Math.min(w, high * 1.7);
    const u = wide / 1000;
    const left = (w - wide) / 2;
    if (scene.what !== next) [next, turned] = [scene.what, 0];
    if (scene.n !== count) [count, felt] = [scene.n, t];
    const before = turned;
    // For whoever wants nothing to move a thing is another one at once, and is at once where it is going to be.
    const slow = calm === 1;
    turned = slow ? Math.min(1, turned + dt * 6) : 1;
    if ((before < 0.5 && turned >= 0.5) || !slow) shown = next;
    tall += (TALL[scene.size] - tall) * (slow ? Math.min(1, dt * 7) : 1);
    if (scene.what === '') tall = TALL[1];
    const ink = (much: number) => `rgba(14, 7, 4, ${Math.min(1, light.strength * much)})`;
    const back = floor - Math.min(52, high * 0.2);

    // The nearer it is to the flame the larger it is, and the paler at its edges. It stands behind the roofs, and over them.
    if (shown !== '') {
      const size = high * tall * 0.93;
      const squeeze = Math.max(0.03, Math.abs(Math.cos(turned * Math.PI)));
      const sway = light.lean * (0.35 + 0.65 * tall);
      const breath = 1 + (light.flicker - 1) * 0.5;
      const at = (x: number, y: number) => [w / 2 + (x - 50) * (size / 100) * squeeze * breath + sway * (y / 100) * size * 0.45 + Math.sin(t * 2.3 + y * 0.05) * calm * size * 0.006, back - (y / 100) * size * breath] as const;
      if (tall > 0.7) {
        g.fillStyle = ink(0.22);
        figure(g, shown, t * calm, (x, y) => at((x - 50) * 1.05 + 50.5, y * 1.03), 'rgba(0,0,0,0)');
      }
      g.fillStyle = ink(tall > 0.7 ? 0.82 : 1);
      // So near the flame whatever is before the houses is hardly in its way: one goes on seeing who sits there.
      if (tall > 0.45) {
        const fades = g.createLinearGradient(0, back - high * 0.2, 0, back + 6);
        const much = Math.min(1, (tall - 0.45) * 3);
        fades.addColorStop(0, ink(0.82));
        fades.addColorStop(1, ink(0.82 - 0.6 * much));
        g.fillStyle = fades;
      }
      figure(g, shown, t * calm, at, light.lamp(0.55));
    }

    if (scene.theirs !== undefined) somebody(g, scene.theirs, w / 2, back, high, light.lean, t * calm, ink, light.lamp);

    ROOFS.forEach(([x, wd, hh], i) => {
      lit[i]! += ((ORDER.indexOf(i) < scene.lamps ? 1 : 0) - lit[i]!) * Math.min(1, dt * 14);
      const roof = hh * 0.00105 * high;
      const [cx, half] = [left + x * u, (wd * u) / 2];
      const tilt = light.lean * roof * 0.4;
      g.fillStyle = ink(0.8);
      g.beginPath();
      g.moveTo(cx - half, back + 2);
      g.lineTo(cx - half + tilt * 0.6, back - roof * 0.62);
      g.lineTo(cx + tilt, back - roof);
      g.lineTo(cx + half + tilt * 0.6, back - roof * 0.62);
      g.lineTo(cx + half, back + 2);
      g.fill();
      const stands = scene.roofs[i];
      if (stands) vane(g, i, stands, cx + tilt, back - roof, high * 0.11, scene.windy, t * calm, dt, ink(0.95));
      const pane = half * 0.42;
      if (lit[i]! > 0.02) {
        const glow = g.createRadialGradient(cx + tilt * 0.3, back - roof * 0.36, 1, cx + tilt * 0.3, back - roof * 0.36, pane * 4.5);
        glow.addColorStop(0, `rgba(255, 200, 110, ${0.5 * lit[i]!})`);
        glow.addColorStop(1, 'rgba(255, 180, 90, 0)');
        g.fillStyle = glow;
        g.fillRect(cx - pane * 5, back - roof * 0.36 - pane * 5, pane * 10, pane * 10);
      }
      g.fillStyle = lit[i]! > 0.02 ? `rgba(255, 216, 140, ${0.12 + 0.88 * lit[i]!})` : light.lamp(0.1);
      g.fillRect(cx - pane / 2 + tilt * 0.3, back - roof * 0.36 - pane / 2, pane, pane * 1.1);
    });
    g.fillStyle = ink(0.5);
    g.fillRect(0, back, w, 2);

    if (scene.sign !== undefined && scene.theirs === undefined) board(g, left + 616 * u, back, high, ink, scene.sign, light.lamp);

    if (scene.chair) {
      const k = Math.min(46, (w - 20) / 8) / 50;
      [g.strokeStyle, g.lineCap] = [ink(1.2), 'round'];
      const line = lines(g);
      const at = (px: number, py: number): [number, number] => [w / 2 + px * k, floor + 4 + py * k];
      line(2.6 * k, at(-9, -38), at(-8, -15), at(-9, 0));
      line(2.6 * k, at(9, -38), at(8, -15), at(9, 0));
      for (const y of [-36, -28, -15]) line(2.6 * k, at(-8.5, y), at(8.5, y));
    }

    const since = t - felt;
    // Nobody sits before the arm: some on the left of it, and some on the right.
    const each = Math.min(58, (w - 20) / 9);
    const place = (i: number) => (Math.floor(i / 2) + 1.35) * (i % 2 ? 1 : -1);
    // Whoever is still on the way home from the last one is not in the way of the next.
    if (scene.n === 0 && !empty) walkers = [];
    empty = scene.n === 0;
    for (const x of walkers) x.gone ||= !scene.folk.includes(x.id);
    scene.folk.forEach((id) => {
      if (walkers.some((x) => x.id === id && !x.gone)) return;
      const sides = walkers.filter((x) => !x.gone);
      const side = sides.filter((x) => x.side > 0).length < sides.filter((x) => x.side < 0).length ? 1 : -1;
      // Whoever was there from the beginning sits there already.
      walkers.push({ id, side, gone: false, x: scene.n > 0 ? side * (w / 2 + 30) : 1e6 });
    });
    for (const side of [-1, 1]) {
      let k = 0;
      for (const x of walkers) {
        if (x.side !== side) continue;
        const goal = x.gone ? side * (w / 2 + 40) : place(2 * k + (side > 0 ? 1 : 0)) * each;
        if (!x.gone) k += 1;
        const far = goal - x.x;
        x.x = x.x === 1e6 ? goal : x.x + Math.sign(far) * (slow ? Math.min(Math.abs(far), dt * (x.gone ? 90 : 170)) : Math.abs(far));
        const walks = Math.abs(goal - x.x) > 3;
        const size = Math.min(46, each * 1.12) * (x.id === 3 ? 0.76 : x.id === 5 ? 1.14 : 1);
        const [cx, lit] = [w / 2 + x.x, ink(1.2)];
        if (walks) strolls(g, cx, floor + 4, size, Math.sign(goal - x.x), x.id, t, lit);
        else sits(g, cx, floor + 4, size, -side, x.id, k + (side > 0 ? 3 : 0), scene, since, t * calm, lit, slow);
      }
    }
    walkers = walkers.filter((x) => !x.gone || Math.abs(x.x) < w / 2 + 38);
  };
}

/** How many hands there are in each part of theirs, and how large it is. */
const HANDS = [0, 2, 6, 15, 15, 2, 0] as const;
/** Somebody with a candle, as those see it who have had to look at that for a long time. */
function somebody(g: CanvasRenderingContext2D, part: number, x: number, back: number, high: number, lean: number, t: number, ink: (much: number) => string, lamp: (much: number) => string) {
  const size = high * (part === 4 ? 0.86 : part === 6 ? 0.3 : 0.52);
  const bored = part === 4 ? 0.34 : 0.1;
  const at = (px: number, py: number): [number, number] => [x + (px + lean * py * 0.12) * size * 0.01, back - py * size * 0.01];
  const line = (thick: number, ...all: [number, number][]) => { g.lineWidth = thick * size * 0.01; g.beginPath(); for (const [px, py] of all) g.lineTo(...at(px, py)); g.stroke(); };
  [g.fillStyle, g.strokeStyle, g.lineCap, g.lineJoin] = [ink(0.95), ink(0.95), 'round', 'round'];
  // The chair, and whoever has been sitting on it for so long.
  line(4, [-26, 66], [-24, 28], [-26, 0]);
  line(4, [-24, 28], [8, 28], [10, 0]);
  line(12, [-14, 34], [12, 34], [14, 3], [22, 3]);
  line(21, [-14, 38], [-13, 66]);
  const [hx, hy] = at(-10 + bored * 26, 88 - bored * 14);
  g.beginPath();
  g.ellipse(hx, hy, size * 0.115, size * 0.135, 0.2 + bored, 0, Math.PI * 2);
  g.fill();
  line(3, [-1 + bored * 26, 87 - bored * 22], [4 + bored * 24, 83 - bored * 24]);
  if (part < 6) {
    line(9, [44, 2], [44, 40]);
    line(1.6, [44, 40], [44, 46]);
    const [fx, fy] = at(44, 54);
    for (const [r, much] of [[0.17, 0.2], [0.09, 0.4], [0.036, 1]] as const) {
      g.fillStyle = lamp(much);
      g.beginPath();
      g.ellipse(fx, fy, size * r, size * r * (r < 0.05 ? 2 : 1), 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = ink(0.95);
  }
  const many = HANDS[part]!;
  for (let i = 0; i < many; i++) {
    // Two of them are the first two, and the others come out from behind the back.
    const held = part === 5;
    const turn = held ? (i === 0 ? 0.5 : 0.95) : many === 2 ? 1.15 + i * 0.5 : -1.5 + (i * 3.5) / (many - 1);
    const far = (held ? 34 : 38 + (i % 3) * 9) + 2 * Math.sin(t * 1.3 + i * 1.7);
    const wave = turn + 0.07 * Math.sin(t * 1.1 + i * 2.3);
    const [ex, ey] = [-12 + Math.sin(wave) * far, 60 + Math.cos(wave) * far];
    line(5, [-12, 60], [-12 + Math.sin(wave + 0.35) * far * 0.55, 60 + Math.cos(wave + 0.35) * far * 0.55], [ex, ey]);
    const s = 0.17;
    figure(g, 'hand', 0, (px, py) => {
      const [dx, dy] = [(px - 50) * s, (Math.max(py, 0) - 8) * s];
      return at(ex + dx * Math.cos(wave) + dy * Math.sin(wave), ey - dx * Math.sin(wave) + dy * Math.cos(wave));
    }, 'rgba(0,0,0,0)');
  }
  // On the wall behind that candle there is something as well.
  if (part === 5) figure(g, 'hen', t, (px, py) => at(66 + px * 0.2, 60 + Math.max(0, py) * 0.2), lamp(0.6));
}

/** A board on two posts, and what somebody has drawn on it. */
function board(g: CanvasRenderingContext2D, x: number, back: number, high: number, ink: (much: number) => string, what: Shape | '', lamp: (much: number) => string) {
  const s = high * 0.1;
  [g.strokeStyle, g.lineWidth, g.lineCap] = [ink(0.9), Math.max(1.5, s * 0.08), 'round'];
  for (const k of [-0.42, 0.42]) { g.beginPath(); g.moveTo(x + k * s, back); g.lineTo(x + k * s, back - s * 1.75); g.stroke(); }
  g.fillStyle = lamp(0.85);
  g.fillRect(x - s * 0.62, back - s * 1.85, s * 1.24, s * 1.12);
  g.strokeRect(x - s * 0.62, back - s * 1.85, s * 1.24, s * 1.12);
  if (what === '') return;
  g.fillStyle = 'rgb(14 7 4)';
  figure(g, what, 0, (a, b) => [x + (a - 50) * s * 0.0088, back - s * 0.82 - Math.max(0, b) * s * 0.0088], lamp(0.85));
}

type Line = (thick: number, ...at: [number, number][]) => void;
const lines = (g: CanvasRenderingContext2D): Line => (thick, ...at) => { g.lineWidth = thick; g.beginPath(); for (const [px, py] of at) g.lineTo(px, py); g.stroke(); };
/** A head, seen from the side, and what one knows them by. */
function head(g: CanvasRenderingContext2D, id: number) {
  const line = lines(g);
  const blob = (x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const shape = (...at: [number, number][]) => { g.beginPath(); for (const [px, py] of at) g.lineTo(px, py); g.fill(); };
  blob(0, 0, id === 9 ? 7.6 : 6.6);
  shape([5.5, -2.5], [9.2, 1], [5.5, 2.5]);
  switch (id) {
    case 0: g.fillRect(-8.5, -6.6, 17, 2.2); g.fillRect(-5.4, -13, 10.8, 7.5); break;
    case 1: blob(-5.5, -5.5, 3.8); break;
    case 2: shape([-7.4, 3], [-5, -5], [2, -15], [6.6, -2]); break;
    case 3: line(2.4, [-2, -6], [-1, -10], [2, -12]); break;
    case 4: shape([6.4, 1.5], [6, 13], [1, 10], [-4, 5]); break;
    case 5: line(3, [-5, -4], [0, -7], [5, -4]); break;
    case 6: line(2.6, [-5, -1], [-10, 5], [-9, 11]); line(2.6, [-3, -5], [-9, -3]); break;
    case 7: line(1.8, [6, 3.6], [11, 5.4], [11, 2]); blob(11.2, 2.6, 1.7); break;
    case 8: line(2, [-3, -5], [-8, -13], [-12, -14]); g.fillRect(-7, -6.4, 13, 2.6); break;
    case 10: line(2.2, [-7, -3], [0, -8], [8, -4]); break;
    case 11: line(4, [-5, 6], [4, 7]); line(3, [-5, 7], [-12, 11], [-11, 16]); break;
  }
}
/** On the way to a chair, or home. */
function strolls(g: CanvasRenderingContext2D, x: number, floor: number, size: number, faces: number, id: number, t: number, ink: string) {
  const line = lines(g);
  g.save();
  g.translate(x, floor);
  g.scale((faces * size) / 50, size / 50);
  [g.strokeStyle, g.fillStyle, g.lineCap, g.lineJoin] = [ink, ink, 'round', 'round'];
  const k = Math.sin(t * 9 + id) * 6;
  line(5, [0, -20], [k, 0]);
  line(5, [0, -20], [-k, 0]);
  line(id === 9 ? 14 : 10, [0, -22], [1, -36]);
  line(3.4, [1, -35], [6 + k * 0.5, -24]);
  if (id === 10) line(2, [9 + k * 0.5, -26], [10 + k, 0]);
  g.translate(2, -47);
  head(g, id);
  g.restore();
}

/** One of them, on a chair. How they sit says what they make of it. */
function sits(g: CanvasRenderingContext2D, x: number, floor: number, size: number, faces: number, id: number, i: number, { got, loud, bored, restless, hand, theirs }: Scene, since: number, t: number, ink: string, slow: boolean) {
  const s = size / 50;
  const late = Math.max(0, since - i * 0.05);
  /** At once, and then it wears off. */
  const now = slow ? Math.exp(-late * (loud ? 0.9 : 1.6)) : 0.6;
  const yawns = bored.includes(id);
  const door = !yawns && (restless === 2 ? i % 2 === 1 : restless === 1 && i === 1);
  let [lean, arm, hop, nod] = [0.04 * Math.sin(t * 0.7 + i * 1.9), 0, 0, 0];
  if (yawns) { const wide = slow ? Math.sin(Math.min(1, late / 1.8) * Math.PI) : 0.8; [lean, nod, arm] = [0.16 - 0.25 * wide, 0.4 - 0.9 * wide, 2.1 * wide]; }
  else if (got === 'gasp') [lean, arm, hop] = [-0.16 - 0.24 * now, 0.55 + (loud ? 1.5 : 0.7) * now, (loud ? 12 : 5) * now * Math.abs(Math.sin(Math.min(late * 5, Math.PI)))];
  else if (got === 'laugh') { const shake = slow ? Math.sin(late * 17 + i) * now : 0; [lean, nod, hop] = [-0.12 * now + 0.12 * shake, -0.5 * now, (loud ? 5 : 2) * Math.abs(shake)]; arm = loud ? 0.5 * now : 0.1; }
  else if (got === 'hush') [lean, nod] = [0.3, 0.12];
  else if (got === 'murmur') nod = 0.1 * Math.sin(t * 1.3 + i * 2.2);
  if (!slow) hop = 0;
  if (door) { faces = -faces; lean = 0.06; nod = 0; arm = 0; }
  if (hand && i === 1) arm = 2.6;
  if (theirs !== undefined) [lean, nod, arm, hop] = [-0.1, -0.2, 2.2 + 0.15 * Math.sin(t * 1.7 + i), 0];
  g.save();
  g.translate(x, floor);
  g.scale(faces * s, s);
  [g.strokeStyle, g.fillStyle, g.lineCap, g.lineJoin] = [ink, ink, 'round', 'round'];
  const line = lines(g);
  // The chair, and the legs of whoever sits on it.
  line(2.2, [-9, -34], [-8, -14], [-9, 0]);
  line(2.2, [-8, -14], [7, -14], [8, 0]);
  g.translate(0, -hop);
  line(6, [-3, -17], [9, -17], [10, -1], [14, -1]);
  const [sin, cos] = [Math.sin(lean), Math.cos(lean)];
  const up = (px: number, py: number): [number, number] => [-3 + px * cos + py * sin, -17 - py * cos + px * sin];
  line(id === 9 ? 15 : 10, up(0, 1), up(0, 14));
  const [sx, sy] = up(1, 15);
  const reach = 0.35 + arm;
  for (const k of [0, 1]) line(3.4, [sx, sy], [sx + Math.sin(reach + k * 0.25) * 9, sy + Math.cos(reach + k * 0.25) * 9], [sx + Math.sin(reach + 0.7 + k * 0.3) * 17, sy + Math.cos(reach + 0.7 + k * 0.3) * 17]);
  const [hx, hy] = up(1, 25);
  g.translate(hx, hy);
  g.rotate(nod + lean * 0.5);
  head(g, id);
  g.restore();
}
