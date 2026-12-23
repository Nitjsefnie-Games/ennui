/** Where the names of a row are written: how large, how far each is from under whoever has it, and on which line. */
export interface Written {
  size: number;
  lines: number;
  at: readonly { shift: number; line: number }[];
}
/** Pixels between two names on one line, and those by which a name may stick out of the row at either end. */
const GAP = 3;
const OUT = 4;
/** What is tried, the best to read first. Whoever stands in a crowd is thinner than their name, so names go on more lines before they get smaller than can be read. */
const WAYS: readonly (readonly [size: number, lines: number])[] = [[12, 1], [11, 1], [11, 2], [10, 2], [10.5, 3], [10, 3], [9.5, 3], [9.5, 4]];

/**
 * The names of those who stand side by side, each so many pixels wide, in a row of this width, so that every one is whole and none is over another. `widths` are those of
 * the names, in the size they are written in. Without a way to write them all it is the last of those that were tried, with whoever found no room on line -1.
 */
export function writeNames(widths: readonly number[], each: number, row: number): Written {
  let last: Written = { size: 12, lines: 1, at: [] };
  for (const [size, lines] of WAYS) {
    const ends = Array.from({ length: lines }, () => -Infinity);
    const at = widths.map((w, i) => {
      const [wide, middle] = [w * size, (i + 0.5) * each];
      const left = Math.max(-OUT, Math.min(middle - wide / 2, row + OUT - wide));
      // One after the other goes a line down, so that it is seen whose it is. A little to the side is as good as another line.
      const free = (line: number) => Math.max(left, ends[line]! + GAP);
      const order = ends.map((_, k) => (i + k) % lines);
      const line = order.find((k) => free(k) === left) ?? order.find((k) => free(k) - left <= each / 3 && free(k) + wide <= row + OUT) ?? -1;
      if (line < 0) return { shift: 0, line };
      const from = free(line);
      ends[line] = from + wide;
      return { shift: Math.round((from + wide / 2 - middle) * 10) / 10, line };
    });
    last = { size, lines, at };
    if (at.every((x) => x.line >= 0)) break;
  }
  return last;
}
