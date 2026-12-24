/** What the yardstick takes on the slowest of the machines that CI runs on, which is also the usual one, in milliseconds. The others take from half of that. */
const USUAL = 17.6;

/** What the yardstick last made. Once nothing of the kind is left, the engine throws away what it has compiled for it, and the next time would be slower for that. */
const alive: unknown[] = [];

interface Thing {
  id: number;
  kind: string;
  at: string;
  n: number;
  seen: { at: number; what: string }[];
}

/**
 * Work of the same kind as the game's, that no change to the game can make slower: things of many kinds that are looked up by name, asked
 * and told to do something, each in its own way, and a story of it that is counted and kept. One tight loop is no measure for that. There
 * are machines on which it takes half as long and the game does not.
 */
function yardstick(): number {
  const kinds = new Map<string, { asks: Record<string, (x: Thing) => boolean>; does: Record<string, (x: Thing, now: number) => boolean> }>();
  for (let k = 0; k < 24; k++) kinds.set(`kind${k}`, {
    ...(k % 3 === 0 && { odd: k }), ...(k % 4 === 0 && { heavy: true }),
    asks: { [`a${k}`]: (x: Thing) => x.n % (k + 2) === 0, [`b${k % 5}`]: (x: Thing) => x.at === `place${k % 7}` },
    does: {
      [`d${k}`]: (x: Thing, now: number) => {
        x.n += k + 1;
        x.at = `place${(now + k) % 7}`;
        return x.n % 3 !== 0;
      },
    },
  });
  let things = Array.from({ length: 400 }, (_, i): Thing => ({ id: i, kind: `kind${i % 24}`, at: `place${i % 7}`, n: i, seen: [] }));
  const counts: Record<string, number> = {};
  const told: { at: number; who: number; what: string; w: number }[] = [];
  let quiet = 0;
  for (let now = 0; now < 40_000; now++) {
    const x = things[(now * 7919) % 400]!;
    const k = x.id % 24;
    const { asks, does } = kinds.get(x.kind)!;
    if (!asks[`a${k}`]!(x) && !asks[`b${k % 5}`]!(x)) quiet += 1;
    const what = `${x.kind}.${does[`d${k}`]!(x, now) ? 'good' : 'bad'}`;
    counts[what] = (counts[what] ?? 0) + 1;
    x.seen.push({ at: now, what });
    if (x.seen.length > 5) x.seen.shift();
    told.push({ at: now, who: x.id, what, w: Math.floor(100 / counts[what]) });
    if (told.length > 24) told.shift();
    if (now % 2000 === 0) things = things.map((t) => ({ ...t, seen: t.seen.map((s) => ({ ...s })) }));
  }
  alive[0] = [kinds, things, counts, told];
  return quiet + told.length;
}

/** Node knows only since 23.9 what one thread has done, and before that what all of them have. */
const used = (process.threadCpuUsage as typeof process.threadCpuUsage | undefined) ?? process.cpuUsage;

/**
 * Milliseconds that the processor has worked for this thread so far, however many others it did something for meanwhile. The engine compiles and clears away on threads of its own, for
 * which no player waits, and what those do differs from one time to the next. How much of it was the system's is only guessed at by the clock tick, so either part alone can come out a
 * third too short, and the best of many tries would be the luckiest guess.
 */
export function worked(): number {
  const { user, system } = used();
  return (user + system) / 1000;
}
const time = (work: () => void) => {
  const before = worked();
  work();
  return worked() - before;
};

/** Milliseconds between two times that the yardstick is laid beside something long, and how often it is laid then, in one go: the clock of a thread goes in steps of four milliseconds. */
const BESIDE = 700;
const AT_ONCE = 3;

/**
 * Lays the yardstick again and again beside work that takes many seconds, whenever that calls `lay`: a machine that is shared is not the same
 * from one second to the next, and what it was like before or after says little. `ms` is how long all of that took, which is not the
 * work's, and `slowness` how many times slower than usual the machine was on the whole: below 1 when it was faster.
 */
export function pacer() {
  const laid: number[] = [];
  let [ms, next] = [0, 0];
  // The first few time the compiler.
  for (let i = 0; i < 5; i++) yardstick();
  return {
    lay() {
      if (performance.now() < next) return;
      // At first it has to be fetched, and that is not the machine's fault.
      ms += time(yardstick);
      const all = time(() => { for (let i = 0; i < AT_ONCE; i++) yardstick(); });
      laid.push(all / AT_ONCE);
      ms += all;
      next = performance.now() + BESIDE;
    },
    ms: () => ms,
    slowness: () => middle(laid) / USUAL,
  };
}

/** The first tries time the compiler and not the game, and are not counted. */
const COLD = 3;

const middle = (all: readonly number[]): number => all.toSorted((a, b) => a - b)[all.length >> 1]!;

/**
 * The milliseconds `work` takes, as they would be on a CI machine of the usual speed: a limit is kept or broken by the game and not by
 * the machine that happens to run it. The yardstick is laid before and after each try, as often in a row as takes about as long, and each
 * try is held against its own two: on a machine that others use as well, the best of the one and the best of the other need not have had the
 * same company. What counts is the middle one of the `tries`.
 */
export const took = (what: string, limit: number, work: () => void, tries = 10): number => steady(limit, () => measured(what, work, tries));

/**
 * The same work still comes to a fifth more or less from one time to the next. So what is not under its `limit` is measured twice more, and the middle of the three counts:
 * what is really too slow is so again, and what was so by chance is not. By then the engine knows the work, and is about a tenth quicker at it: so much over the limit can pass.
 */
export function steady(limit: number, measure: () => number): number {
  const first = measure();
  return first < limit ? first : middle([first, measure(), measure()]);
}

function measured(what: string, work: () => void, tries: number): number {
  const [ms, yard] = [[] as number[], [] as number[]];
  let times = 1;
  const lay = () => { yard.push(time(() => { for (let i = 0; i < times; i++) yardstick(); }) / times); };
  lay();
  for (let i = 0; i < COLD + tries; i++) {
    ms.push(time(work));
    times = Math.max(1, Math.round(ms[i]! / yard[i]!));
    lay();
  }
  const usual = middle(ms.map((x, i) => (x * USUAL * 2) / (yard[i]! + yard[i + 1]!)).slice(COLD));
  console.log(`${what}: ${ms.map(Math.round).join(', ')} ms, the yardstick ${yard.map((x) => x.toFixed(1)).join(', ')} ms, so ${Math.round(usual)} ms`);
  return usual;
}
