import { expect, test } from 'vitest';
import { FINGER } from '../src/pastimes/hamlet/rows.ts';
import { writeNames } from '../src/pastimes/hamlet/names.ts';

/** How wide the names of the village are in the size of their letters, in bold: those that are wider than most, and a few of the others. */
const LONG = [4.4, 4.22, 3.89, 3.87, 3.85, 3.75, 3.45, 3.32, 3.24, 3.22];
const SHORT = [2.9, 2.7, 2.6, 2.4, 2.1, 1.6];

test('whoever stands side by side has a name that can be read, none over another, and nearly always on one line', () => {
  let [seed, twice] = [7, 0];
  const roll = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 7) % n; };
  for (let i = 0; i < 2000; i++) {
    const n = 1 + (i % 7);
    // Nobody shares their name.
    const all = [...LONG, ...SHORT];
    const widths = Array.from({ length: n }, () => all.splice(roll(all.length), 1)[0]!);
    const { size, lines, at } = writeNames(widths, FINGER, n * FINGER);
    expect(size).toBeGreaterThanOrEqual(11);
    twice += Number(lines > 1);
    const boxes = at.map(({ shift, line }, k) => ({ line, left: (k + 0.5) * FINGER + shift - (widths[k]! * size) / 2, right: (k + 0.5) * FINGER + shift + (widths[k]! * size) / 2 }));
    for (const [k, x] of boxes.entries()) {
      expect(x.line, `${widths}`).toBeGreaterThanOrEqual(0);
      expect(x.left).toBeGreaterThan(-5);
      expect(x.right).toBeLessThan(n * FINGER + 5);
      for (const y of boxes.slice(k + 1)) if (y.line === x.line) expect(x.right <= y.left || y.right <= x.left, `${widths}`).toBe(true);
    }
  }
  expect(twice).toBeLessThan(100);
});

test('names are only written smaller, or on more lines, when there is no room for them otherwise', () => {
  expect(writeNames([2.8, 2.8, 2.8], 46, 284)).toMatchObject({ size: 12, lines: 1, at: [{ shift: 0 }, { shift: 0 }, { shift: 0 }] });
  expect(writeNames([4.4, 4.2, 4.2, 4.2], FINGER, 4 * FINGER).lines).toBe(2);
});
