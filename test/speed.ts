/** What the yardstick takes at its best on the faster of the machines that CI runs on, in milliseconds. The slower ones take up to 41. */
const USUAL = 24;

/** Work of the same kind as a beat, small objects and short strings, that no change to the game can make slower. */
function yardstick(): number {
  let life: Record<string, { n: number; name: string }> = {};
  for (let i = 0; i < 200; i++) life[`p${i}`] = { n: i, name: `person ${i}` };
  let sum = 0;
  for (let day = 0; day < 1500; day++) {
    life = { ...life, [`p${day % 200}`]: { n: day, name: `person ${day}` } };
    for (const x of Object.values(life).filter((p) => p.n % 3 === day % 3)) sum += x.name.length;
  }
  return sum;
}

/**
 * What the processor had to do, however many others it did something for meanwhile. How much of that was the system's is only guessed at
 * by the clock tick, so either part alone can come out a third too short, and the best of many tries would be the luckiest guess.
 */
const time = (work: () => void) => {
  const before = process.cpuUsage();
  work();
  const { user, system } = process.cpuUsage(before);
  return (user + system) / 1000;
};

/** How many times slower than usual this machine is, going by the best of what the yardstick took: below 1 when it is faster. */
const slower = (yard: readonly number[]): number => Math.min(...yard) / USUAL;
export const slowness = (): number => slower(Array.from({ length: 10 }, () => time(yardstick)));

/** So many tries running have to be no faster than the best before them. */
const SETTLED = 4;

/**
 * The milliseconds `work` takes, as they would be on a CI machine of the usual speed: a limit is kept or broken by the game and not by
 * the machine that happens to run it. The best of at least `tries` counts, since the first few time the compiler and not the game, and
 * they go on for as long as they still get faster, up to three times as many. The yardstick is laid as often in a row as takes about as
 * long, or it would now and then catch a fast moment that is over before the work is.
 */
export function took(what: string, work: () => void, tries = 10): number {
  const [ms, yard] = [[] as number[], [] as number[]];
  let times = 1;
  while (ms.length < tries || (ms.length < 3 * tries && ms.indexOf(Math.min(...ms)) >= ms.length - SETTLED)) {
    yard.push(time(() => { for (let i = 0; i < times; i++) yardstick(); }) / times);
    ms.push(time(work));
    times = Math.max(1, Math.round(ms.at(-1)! / yard.at(-1)!));
  }
  const best = Math.min(...ms) / slower(yard);
  console.log(`${what}: ${ms.map(Math.round).join(', ')} ms, the yardstick ${yard.map((x) => x.toFixed(1)).join(', ')} ms, so ${Math.round(best)} ms`);
  return best;
}
