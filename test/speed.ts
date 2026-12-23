/** What the yardstick takes on a CI machine that has nothing else to do, in milliseconds. */
const USUAL = 35;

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

/** What the processor had to do, however many others it did something for meanwhile. */
const time = (work: () => void) => {
  const before = process.cpuUsage();
  work();
  return process.cpuUsage(before).user / 1000;
};

/** How many times slower than usual this machine is, going by the best of what the yardstick took. A faster one is given no credit. */
const slower = (yard: readonly number[]): number => Math.max(1, Math.min(...yard) / USUAL);
export const slowness = (): number => slower(Array.from({ length: 10 }, () => time(yardstick)));

/**
 * The milliseconds `work` takes, as they would be on a CI machine of the usual speed: some are half as fast. A faster
 * machine is given no credit for it. The best of `tries` counts, since the first few time the compiler and not the game.
 */
export function took(what: string, work: () => void, tries = 10): number {
  const [ms, yard] = [[] as number[], [] as number[]];
  for (let i = 0; i < tries; i++) {
    yard.push(time(yardstick));
    ms.push(time(work));
  }
  const best = Math.min(...ms) / slower(yard);
  console.log(`${what}: ${ms.map(Math.round).join(', ')} ms, the yardstick ${yard.map(Math.round).join(', ')} ms, so ${Math.round(best)} ms`);
  return best;
}
