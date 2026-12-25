import type { Game } from '../core/game.ts';
import type { Life } from '../core/types.ts';
import { live, pageBefore, type Answers, type Asked } from './sleeper.ts';

/**
 * Whatever a page finds out goes on here, a little in each frame. All of it together has the time of one: whoever finds out ten things at once draws no less often for it. What has the most of a frame
 * comes first, and of those what was begun first. The nights that all of it waits for are lived elsewhere where the browser can do that, and here where it cannot. They come to the same.
 */

/** Milliseconds of each frame for all of it. */
export const BUDGET = 12;
/** For what somebody has just opened, and looks at: it comes before all that the page finds out by itself. */
export const OPENED = BUDGET + 1;
/** For what stands further down a page, and waits until what is above it is known. */
export const BELOW = 6;

/** A night that is lived elsewhere. */
interface Job {
  asked: Asked;
  /** Somebody is living it, or has. */
  out?: true;
  answer?: Answers[keyof Answers];
}
/** Something that a page is finding out. */
interface Going {
  weight: number;
  alive(): boolean;
  /** Goes on until this moment at the latest, and says whether it is over. */
  on(until: number): boolean;
  /** The nights that it waits for. */
  wants: Set<Job>;
}
const all: Going[] = [];
/** What is going on at this moment, and whether it can only wait. */
let now: Going | undefined;
let waits = false;
let turn = 0;

function frame(): void {
  const until = performance.now() + BUDGET;
  // Whatever was asked for by a page that is closed goes first, also where there is no time to come to it.
  all.splice(0, all.length, ...all.filter((x) => x.alive()));
  try { for (const it of [...all]) {
    if (!all.includes(it)) continue;
    const old = it.wants;
    [now, it.wants] = [it, new Set()];
    let over = true;
    // What fails is over, and the others go on.
    try { over = it.on(until); } finally {
      now = undefined;
      if (over) all.splice(all.indexOf(it), 1);
    }
    // What it had no time to come to this time it still waits for.
    if (!waits) for (const x of old) it.wants.add(x);
    if (performance.now() >= until) break;
  } } finally { goOn(); }
  if (those?.some((x) => x.at && ++x.for > SILENT)) failed('somebody has not come back');
  sendOut();
}
/** Only the last that asked for a frame has it. */
function goOn(): void {
  const mine = ++turn;
  if (all.length > 0) requestAnimationFrame(() => { if (mine === turn) frame(); });
}
/** Goes on with something for as long as anybody wants to know. `weight` is how much of a frame it would have if it were the only one: what has less waits for what has more. `each` hears of it in every frame in which it had a turn, and `busy` lets it rest for a while. */
export function inFrames<T>(work: Generator<T, T>, alive: () => boolean, weight = BUDGET, { each, busy, clock }: { each?(so: T, over: boolean): void; busy?(): boolean; clock?: { ms: number } } = {}): void {
  const it: Going = { weight, alive, wants: new Set(), on(until) {
    waits = false;
    if (!alive()) return true;
    const begun = performance.now();
    const end = Math.min(until, begun + weight);
    let next: IteratorResult<T, T> | undefined;
    while (!waits && !busy?.() && performance.now() < end) if ((next = work.next()).done) break;
    if (next) each?.(next.value, !!next.done);
    if (clock) clock.ms += performance.now() - begun;
    return !!next?.done;
  } };
  const at = all.findIndex((x) => x.weight < weight);
  all.splice(at < 0 ? all.length : at, 0, it);
  goOn();
}
/** Goes on with so many of these at a time as there are nights lived side by side, the first of them first. Here it is one after the other. */
export function* abreast(works: Iterable<Generator<void, void>>): Generator<void, void> {
  const rest = works[Symbol.iterator]();
  const going: Generator<void, void>[] = [];
  const most = now ? Math.max(1, sleepers().length) : 1;
  for (;;) {
    while (going.length < most) { const { done, value } = rest.next(); if (done) break; going.push(value); }
    if (going.length === 0) return;
    let idle = true;
    for (const x of [...going]) {
      waits = false;
      if (x.next().done) going.splice(going.indexOf(x), 1);
      else if (waits) continue;
      idle = waits = false;
      yield;
    }
    if (!idle) continue;
    waits = true;
    yield;
  }
}

/** One of those who live nights elsewhere. */
interface Sleeper {
  worker: Worker;
  /** What it is living, and the evenings that it knows, the last of them last. */
  at?: Job | undefined;
  /** For how many frames it has been at that. */
  for: number;
  knows: number[];
  /** Which of the other nights it has begun, by the evening: what goes on until a later one begins takes it longer than most nights do, and is there for all others that begin the same. */
  begun: Set<string>;
}
/** What one of them is told: which evening it is, the evening itself where that is a new one, and which it can forget. */
export interface Told {
  eve: number;
  /** As it is written in a save: what is read from text has the shape that the engine knows from the game's own things, and what is sent as it is has another, with which each night takes a tenth longer. */
  comes?: { life: string; page: string };
  goes?: number | undefined;
  asked: Omit<Asked, 'life'>;
}
/** So many of them at most, with one core left for the page, and so many evenings that each of them keeps. */
const [MOST, KEEPS] = [4, 4];
/** After so many frames, about a minute of them, whoever has not answered is gone: a browser can end one without a word. No time is counted in which nothing is drawn, as while a machine sleeps. */
const SILENT = 3600;
let those: Sleeper[] | undefined;
function sleepers(): Sleeper[] {
  if (those) return those;
  those = [];
  if (typeof Worker === 'undefined') return those;
  try {
    for (let n = Math.min(MOST, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)); n > 0; n--) {
      const it: Sleeper = { worker: new Worker(new URL('./sleeper.worker.ts', import.meta.url), { type: 'module' }), for: 0, knows: [], begun: new Set() };
      it.worker.addEventListener('message', ({ data }: MessageEvent<{ answer: Answers[keyof Answers] }>) => {
        if (it.at) it.at.answer = data.answer;
        it.at = undefined;
        // What that night was for may ask for another one in the next frame, and that goes before all that can wait.
        sendOut(BUDGET);
      });
      for (const wrong of ['error', 'messageerror']) it.worker.addEventListener(wrong, (e) => failed((e as ErrorEvent).message ?? 'nobody else could be had'));
      those.push(it);
    }
  } catch (error) { failed(String(error)); }
  return those;
}
/** Whatever went wrong there, all of it can be done here. */
function failed(why: string): void {
  console.warn(`Nights are lived on the page from now on: ${why}`);
  for (const { worker } of those ?? []) worker.terminate();
  those = [];
}

const numbers = new WeakMap<Life, number>();
let last = 0;
const numberOf = (life: Life): number => numbers.get(life) ?? numbers.set(life, ++last).get(life)!;
/** How a night begins: the same for whichever habits. */
const beginning = ({ asked: { life, i, later } }: Job): string => `${numberOf(life)} ${i ?? 0} ${later ?? ''}`;
/** Of those that come next one that begins as another did that this one has lived, or else as nobody has yet. */
function nextFor(it: Sleeper, least: number): Job | undefined {
  for (const { wants, weight } of all) {
    if (weight < least) return undefined;
    const free = [...wants].filter((x) => !x.out);
    if (free.length > 0) return free.find((x) => it.begun.has(beginning(x))) ?? free.find((x) => !those!.some((y) => y.begun.has(beginning(x)))) ?? free[0];
  }
  return undefined;
}
/** Gives whoever has nothing to do the first night that somebody still waits for. What nobody waits for any more is not lived, and what has less than the `least` weight is not begun yet. */
function sendOut(least = 0): void {
  let told = false;
  for (const it of those ?? []) {
    if (it.at) continue;
    const job = nextFor(it, least);
    if (!job) return;
    const { life, ...asked } = job.asked;
    const eve = numberOf(life);
    const isNew = !it.knows.includes(eve);
    // To tell somebody of an evening takes the page a while, so that is one of them in a frame.
    if (isNew && told) continue;
    told ||= isNew;
    it.knows = [...it.knows.filter((x) => x !== eve), eve];
    const goes = it.knows.length > KEEPS ? it.knows.shift() : undefined;
    if (goes !== undefined) for (const x of it.begun) if (x.startsWith(`${goes} `)) it.begun.delete(x);
    it.begun.add(beginning(job));
    [it.at, it.for, job.out] = [job, 0, true];
    // What cannot be sent can be lived here.
    try { it.worker.postMessage({ eve, ...(isNew && { comes: { life: JSON.stringify(life), page: pageBefore(life) } }), goes, asked } satisfies Told); } catch (error) { return failed(String(error)); }
  }
}

/** Those that are asked for just now, by the evening they begin with: whoever else asks for the same waits for the same one. */
const jobs = new WeakMap<Life, Map<string, Job>>();
/** A night by what is asked about it, lived elsewhere where that is possible, while whatever asks goes on in frames. `key` is what tells it from the others of that evening. */
export interface Wanted<K extends keyof Answers> {
  key: string;
  asked: Asked<K>;
  /** Hears of it. */
  then(answer: Answers[K]): void;
}
/** Lives all of these, and side by side where that is possible. */
export function* liveAll<K extends keyof Answers>(game: Game, nights: readonly Wanted<K>[]): Generator<void, void> {
  let left = nights.map((x) => {
    const mine = jobs.get(x.asked.life) ?? jobs.set(x.asked.life, new Map()).get(x.asked.life)!;
    const key = `${x.asked.what} ${x.key}`;
    return { ...x, mine, key, job: undefined as Job | undefined };
  });
  while (left.length > 0) {
    if (!now || sleepers().length === 0) {
      for (const { asked, then } of left) then(yield* live(game, asked));
      return;
    }
    for (const x of left) {
      x.job ??= x.mine.get(x.key) ?? { asked: x.asked };
      x.mine.set(x.key, x.job);
      if (x.job.answer === undefined) { now.wants.add(x.job); continue; }
      x.mine.delete(x.key);
      x.then(x.job.answer as Answers[K]);
    }
    left = left.filter((x) => x.job!.answer === undefined);
    if (left.length === 0) return;
    waits = true;
    yield;
  }
}
/** One of them. */
export function* liveOne<K extends keyof Answers>(game: Game, key: string, asked: Asked<K>): Generator<void, Answers[K]> {
  let answer: Answers[K];
  yield* liveAll(game, [{ key, asked, then(x) { answer = x; } }]);
  return answer!;
}
