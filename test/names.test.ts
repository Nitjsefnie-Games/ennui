import { expect, test } from 'vitest';
import { writeNames } from '../src/pastimes/hamlet/names.ts';

/** How wide the names of the village are in the size of their letters, in bold: the shortest, one like most of them, the longest, and one from another life. */
const [UNA, MOSS, SUNNIVA, GOAT] = [2.2, 2.8, 4.1, 4.4];

test.each([['a whole row on a phone', 284, 14], ['half a row on a phone', 114, 9]])('as many as have ever stood side by side have names that can be read, none over another, in %s', (_, row, most) => {
  for (let n = 1; n <= most; n++) {
    const widths = Array.from({ length: n }, (_, i) => (i === 1 ? GOAT : [MOSS, SUNNIVA, UNA, MOSS][i % 4]!));
    const each = Math.min(46, row / n);
    const { size, lines, at } = writeNames(widths, each, row);
    expect(size, `${n} of them`).toBeGreaterThanOrEqual(9.5);
    const boxes = at.map(({ shift, line }, i) => ({ line, left: (i + 0.5) * each + shift - (widths[i]! * size) / 2, right: (i + 0.5) * each + shift + (widths[i]! * size) / 2 }));
    for (const [i, x] of boxes.entries()) {
      expect(x.line).toBeGreaterThanOrEqual(0);
      expect(x.line).toBeLessThan(lines);
      expect(x.left).toBeGreaterThan(-5);
      expect(x.right).toBeLessThan(row + 5);
      for (const y of boxes.slice(i + 1)) if (y.line === x.line) expect(x.right <= y.left || y.right <= x.left, `${n} of them`).toBe(true);
    }
  }
});

test('names are only written smaller, or on more lines, when there is no room for them otherwise', () => {
  expect(writeNames([MOSS, MOSS, MOSS], 46, 284)).toMatchObject({ size: 12, lines: 1, at: [{ shift: 0 }, { shift: 0 }, { shift: 0 }] });
  expect(writeNames(Array(4).fill(MOSS), 28.5, 114).lines).toBe(2);
});
