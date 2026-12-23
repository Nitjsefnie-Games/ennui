/** Where the names of a row are written: how large, how far each is from under whoever has it, and on which line. */
export interface Written {
  size: number;
  lines: number;
  at: readonly { shift: number; line: number }[];
}
/** Pixels between two names on one line, and those by which a name may stick out of the row at either end. */
const GAP = 3;
const OUT = 4;
/** The sizes that are tried on one line. Everybody has as much room as a finger wants, so there is hardly ever a second line, and never letters that are smaller than can be read. */
const SIZES = [12, 11.5, 11] as const;
const LEAST = 11;
const LINES = 2;

/**
 * The names of those who stand side by side, each so many pixels wide, in a row of this width, so that every one is whole and none is over another. `widths` are those of
 * the names, in the size they are written in. Whoever finds no room on two lines either is on line -1.
 */
export function writeNames(widths: readonly number[], each: number, row: number): Written {
  for (const size of SIZES) {
    const near = beside(widths.map((w) => w * size), each, row);
    if (near) return { size, lines: 1, at: near.map((shift) => ({ shift, line: 0 })) };
  }
  const ends = Array.from({ length: LINES }, () => -Infinity);
  return { size: LEAST, lines: LINES, at: widths.map((w, i) => {
    const [wide, middle] = [w * LEAST, (i + 0.5) * each];
    const left = Math.max(-OUT, Math.min(middle - wide / 2, row + OUT - wide));
    // One after the other goes a line down, so that it is seen whose it is. A little to the side is as good as another line.
    const free = (line: number) => Math.max(left, ends[line]! + GAP);
    const order = ends.map((_, k) => (i + k) % LINES);
    const line = order.find((k) => free(k) === left) ?? order.find((k) => free(k) - left <= each / 3 && free(k) + wide <= row + OUT) ?? -1;
    if (line < 0) return { shift: 0, line };
    const from = free(line);
    ends[line] = from + wide;
    return { shift: Math.round((from + wide / 2 - middle) * 10) / 10, line };
  }) };
}

/** How far each has to go to the side for all of them to be on one line, when nobody's is then further off than under the next one's feet. */
function beside(wide: readonly number[], each: number, row: number): number[] | undefined {
  let end = -OUT - GAP;
  const from = wide.map((w, i) => {
    const left = Math.max(end + GAP, (i + 0.5) * each - w / 2);
    end = left + w;
    return left;
  });
  // Whoever has been pushed over the end pushes back.
  let next = row + OUT + GAP;
  for (let i = wide.length - 1; i >= 0; i--) next = from[i] = Math.min(from[i]!, next - GAP - wide[i]!);
  const shifts = from.map((left, i) => Math.round((left + wide[i]! / 2 - (i + 0.5) * each) * 10) / 10);
  return next >= -OUT && shifts.every((x) => Math.abs(x) <= each / 3) ? shifts : undefined;
}
