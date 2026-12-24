import { H, N, W } from './water.ts';

/** What the chart is drawn from, one number a cell, already eased for the eye. */
export interface Fields {
  /** Ground, depth, reeds and how wet the ground still is, four to a cell, 0 … 1. */
  land: Float32Array;
  /** Which way the water runs and how fast, how much of it is the sea, and where a finger has been. */
  move: Float32Array;
}

/** Seconds from one frame to the next, both in milliseconds. A frame can be drawn for a moment before the last one, and what eases towards where it is would only get further off by going back, until nothing is left of the map. */
export const lapse = (from: number, to: number): number => Math.max(0, Math.min(0.1, (to - from) / 1000));

/** The squares that a finger has been drawn over, once it has gone on in a line from one to another: back over them they get fewer, and one that `can` not be meant after so many is left out. */
export function drawn(cells: readonly number[], from: number, to: number, can: (i: number, after: number) => boolean): number[] {
  const all = [...cells];
  const [fx, fy, dx, dy] = [from % W, Math.floor(from / W), (to % W) - (from % W), Math.floor(to / W) - Math.floor(from / W)];
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let k = 1; k <= steps; k++) {
    const i = Math.round(fy + (dy * k) / steps) * W + Math.round(fx + (dx * k) / steps);
    const at = all.indexOf(i);
    if (at >= 0) all.length = at + 1;
    else if (can(i, all.length)) all.push(i);
  }
  return all;
}

/** Something on the chart, in pixels: from the left, from above, how wide and how high. */
export type Box = readonly [x: number, y: number, wide: number, high: number];
const meet = (a: Box, b: Box): boolean => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
/** Where the name of a place stands beside it (`at`): over nobody and over no other name (`taken`), and all of it on a chart that is so wide and so high. It stays where it `was` for as long as it can. Nowhere, where there is no room: its place is marked all the same. */
export function beside([x, y]: readonly [number, number], [wide, high]: readonly [number, number], size: number, taken: readonly Box[], [across, down]: readonly [number, number], was = 0): { box: Box; way: number } | undefined {
  const near = size * 0.32;
  const left = Math.max(0, Math.min(across - wide, x - wide / 2));
  const ways: Box[] = [[left, y - near - high, wide, high], [left, y + near, wide, high], [x + near, y - high / 2, wide, high], [x - near - wide, y - high / 2, wide, high], [left, y - near - size - high, wide, high], [left, y + near + size, wide, high]];
  const fits = (box: Box) => box[0] >= 0 && box[1] >= 0 && box[0] + wide <= across && box[1] + high <= down && !taken.some((b) => meet(box, b));
  const way = [was, ...ways.keys()].find((i) => fits(ways[i]!));
  return way === undefined ? undefined : { box: ways[way]!, way };
}

/** Squares in which a hand has just done something, and what. */
export interface Mark {
  i: number;
  key: 'dig' | 'heap';
}
/** Whether using this there would take back what has just been done there. */
export const takesBack = (marks: readonly Mark[], i: number, tool: string): boolean => marks.some((x) => x.i === i && x.key !== tool);

export interface Look {
  /** Seconds, for ripples only. */
  t: number;
  /** 0 by candlelight, 1 in the dark. */
  night: number;
  /** Lying on its side, the hills to the left. */
  turned: boolean;
  /** 0 clear, 1 nothing to be seen but where a finger has been. */
  fog: number;
  frost: number;
}

export interface Chart {
  draw(f: Fields, look: Look): void;
  destroy(): void;
}

const VERTEX = `#version 300 es
in vec2 a; out vec2 v;
void main() { v = a * .5 + .5; gl_Position = vec4(a, 0, 1); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D land, move;
uniform float t, night, turned, fog, frost;
const vec2 size = vec2(${W}., ${H}.);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/** Smooth between cells: four taps that make up a cubic. */
vec4 soft(sampler2D s, vec2 p) {
  p -= .5;
  vec2 i = floor(p), f = p - i, f2 = f * f, f3 = f2 * f;
  vec2 a = (1. - f) * (1. - f) * (1. - f) / 6., b = (4. - 6. * f2 + 3. * f3) / 6., d = f3 / 6., c = 1. - a - b - d;
  vec2 g = a + b, h = c + d, u = (i - .5 + b / g) / size, w = (i + 1.5 + d / h) / size;
  return g.y * (g.x * texture(s, u) + h.x * texture(s, vec2(w.x, u.y))) + h.y * (g.x * texture(s, vec2(u.x, w.y)) + h.x * texture(s, w));
}
float line(float h, float w) { float d = abs(fract(h - .5) - .5) / fwidth(h); return 1. - smoothstep(w - .6, w + .6, d); }

void main() {
  vec2 p = turned > .5 ? vec2(v.y, v.x) * size : vec2(v.x, 1. - v.y) * size;
  float grain = noise(p * 2.7) * .6 + noise(p * 7.1) * .3 + noise(p * 19.) * .1 - .5;
  vec4 a = soft(land, p), m = soft(move, p);
  float ground = a.r + grain * .018, depth = a.g + grain * -.022 * smoothstep(.12, .0, a.g);
  vec2 slope = vec2(soft(land, p + vec2(.2, 0)).r - soft(land, p - vec2(.2, 0)).r, soft(land, p + vec2(0, .2)).r - soft(land, p - vec2(0, .2)).r) / .4;
  vec2 light = turned > .5 ? vec2(-.6, .8) : vec2(.6, .8);
  float relief = clamp(1. + dot(slope, light) * 2.6 + grain * .05, .55, 1.4);

  vec3 mud = vec3(.60, .57, .49), sand = vec3(.86, .80, .66), high = vec3(.93, .90, .80), green = vec3(.71, .74, .57);
  vec3 col = mix(mud, sand, smoothstep(.12, .34, ground));
  col = mix(col, high, smoothstep(.36, .6, ground));
  col = mix(col, green, smoothstep(.42, .7, ground + grain * .1) * .6 * (1. - a.a));
  col *= mix(vec3(1), vec3(.72, .74, .74), a.a);
  col = mix(col, vec3(.45, .52, .33), clamp(a.b * 1.1, 0., .75) * (.75 + grain));
  col *= relief;
  col = mix(col, vec3(.95, .97, 1.), frost * .55 * (1. - smoothstep(.0, .03, depth)));

  float speed = length(m.rg), wet = smoothstep(.004, .02, depth);
  // Ripples ride on the water: two sets of them, each fading out before it has been pulled too far.
  float u1 = fract(t * .5), u2 = fract(t * .5 + .5);
  vec2 q = p * vec2(4.2);
  float r = mix(noise(q - m.rg * u1 * 9. + 7.), noise(q - m.rg * u2 * 9.), abs(u1 * 2. - 1.));
  r = mix(r, mix(noise(q * 2.6 - m.rg * u1 * 22.), noise(q * 2.6 - m.rg * u2 * 22. + 3.), abs(u1 * 2. - 1.)), .45);
  float swell = noise(p * 1.7 + vec2(t * .16, -t * .22)) * .6 + noise(p * 3.9 + vec2(-t * .2, -t * .3)) * .4;
  r = mix(r, swell, m.b * (1. - smoothstep(.1, .5, speed)));
  vec3 water = mix(vec3(.62, .79, .73), vec3(.25, .56, .58), smoothstep(.01, .10, depth));
  water = mix(water, vec3(.07, .29, .36), smoothstep(.08, .30, depth));
  water += (r - .5) * .16 * (.5 + min(speed * 1.6, 1.));
  float glint = smoothstep(.66, .74, r) * smoothstep(.10, .7, speed);
  water = mix(water, vec3(.93, .97, .93), glint * .55);
  // The sea arrives in lines.
  float lap = sin(depth * 95. + t * 1.5 + swell * 5.);
  water = mix(water, vec3(.94, .97, .93), m.b * smoothstep(.72, .98, lap) * smoothstep(.11, .012, depth) * .7);
  float crack = abs(noise(p * 2.3 + 11.) - .5) + abs(noise(p * 5.1) - .5) * .35;
  water = mix(water, mix(vec3(.93, .97, .99), vec3(.80, .89, .93), smoothstep(.0, .05, crack)), frost * smoothstep(.45, .1, speed) * (.72 + grain * .3));
  float edge = wet * (1. - smoothstep(.02, .035, depth));
  col = mix(col, water, wet * mix(.62, .96, smoothstep(.0, .07, depth)));
  col = mix(col, vec3(.97, .98, .94), edge * (.25 + .5 * smoothstep(.1, .6, speed)) * (.6 + r * .6));

  // It is a chart, so the ground is told in lines, and the lines go on under the water.
  float ink = max(line(ground * 18., .5) * .20, line(ground * 4.5, .9) * .34) * mix(1., .55, wet);
  col = mix(col, vec3(.13, .24, .27), ink);
  col = mix(col, vec3(1., .98, .9), m.a * .16);

  if (night > .001) {
    vec3 dark = col * vec3(.17, .24, .32) + wet * vec3(-.02, .015, .035);
    // What moves in dark water shines.
    float glow = wet * (smoothstep(.05, .6, speed) * smoothstep(.42, .75, r) + m.a * smoothstep(.3, .7, r));
    dark += glow * vec3(.16, .85, .80);
    col = mix(col, dark, night);
  }
  if (fog > .001) col = mix(col, vec3(.80, .83, .82) * mix(1., .16, night), fog * (.90 + .1 * noise(p * .8 + t * .07)) * (1. - m.a));
  o = vec4(col, 1);
}`;

function program(g: WebGL2RenderingContext): WebGLProgram | undefined {
  const made = g.createProgram();
  for (const [kind, text] of [[g.VERTEX_SHADER, VERTEX], [g.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const part = g.createShader(kind)!;
    g.shaderSource(part, text);
    g.compileShader(part);
    if (!g.getShaderParameter(part, g.COMPILE_STATUS)) {
      console.warn(g.getShaderInfoLog(part));
      return undefined;
    }
    g.attachShader(made, part);
  }
  g.linkProgram(made);
  return g.getProgramParameter(made, g.LINK_STATUS) ? made : undefined;
}

export function chart(canvas: HTMLCanvasElement): Chart {
  const g = canvas.getContext('webgl2', { alpha: false, antialias: false });
  const made = g && program(g);
  if (!g || !made) return plain(canvas, !!g);
  g.useProgram(made);
  const box = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, box);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(g.getAttribLocation(made, 'a'), 2, g.FLOAT, false, 0, 0);
  const at = (name: string) => g.getUniformLocation(made, name);
  const sheets = ['land', 'move'].map((name, i) => {
    const sheet = g.createTexture();
    g.activeTexture(g.TEXTURE0 + i);
    g.bindTexture(g.TEXTURE_2D, sheet);
    for (const [key, value] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]] as const)
      g.texParameteri(g.TEXTURE_2D, key, value);
    g.uniform1i(at(name), i);
    return sheet;
  });
  const uniform = Object.fromEntries(['t', 'night', 'turned', 'fog', 'frost'].map((name) => [name, at(name)]));
  return {
    draw(f, look) {
      g.viewport(0, 0, canvas.width, canvas.height);
      for (const [i, data] of [f.land, f.move].entries()) {
        g.activeTexture(g.TEXTURE0 + i);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, W, H, 0, g.RGBA, g.FLOAT, data);
      }
      g.uniform1f(uniform.t!, look.t);
      g.uniform1f(uniform.night!, look.night);
      g.uniform1f(uniform.turned!, Number(look.turned));
      g.uniform1f(uniform.fog!, look.fog);
      g.uniform1f(uniform.frost!, look.frost);
      g.drawArrays(g.TRIANGLES, 0, 3);
    },
    destroy() {
      for (const sheet of sheets) g.deleteTexture(sheet);
      g.deleteBuffer(box);
      g.deleteProgram(made);
      g.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/** Where nothing better is to be had: one flat colour a cell. */
function plain(canvas: HTMLCanvasElement, spoilt: boolean): Chart {
  // A canvas that has been asked for one kind of drawing gives no other.
  const own = spoilt ? document.createElement('canvas') : canvas;
  if (spoilt) canvas.after(own);
  const g = own.getContext('2d')!;
  return {
    draw({ land, move }, { night, turned, fog }) {
      if (own !== canvas) [own.width, own.height] = [canvas.width, canvas.height];
      const k = 1 - night * 0.8;
      const [cols, rows] = turned ? [H, W] : [W, H];
      const [w, h] = [own.width / cols, own.height / rows];
      for (let i = 0; i < N; i++) {
        const [x, y] = turned ? [Math.floor(i / W), W - 1 - (i % W)] : [i % W, Math.floor(i / W)];
        const [ground, depth, reeds] = [land[i * 4]!, land[i * 4 + 1]!, land[i * 4 + 2]!];
        const [r, gr, b] = depth > 0.01 ? [120 - depth * 300, 180 - depth * 300, 180 - depth * 250] : [150 + ground * 120, 145 + ground * 115 + reeds * 20, 120 + ground * 110 - reeds * 40];
        g.fillStyle = `rgb(${r * k} ${gr * k} ${b * k})`;
        g.fillRect(x * w, y * h, w + 1, h + 1);
        const veil = fog * 0.92 * (1 - move[i * 4 + 3]!);
        if (veil < 0.01) continue;
        g.fillStyle = `rgba(${204 * k}, ${212 * k}, ${209 * k}, ${veil})`;
        g.fillRect(x * w, y * h, w + 1, h + 1);
      }
    },
    destroy: () => { if (own !== canvas) own.remove(); },
  };
}
