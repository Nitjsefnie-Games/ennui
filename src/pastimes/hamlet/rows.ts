/** A place on a phone: what it needs so that whoever stands there can be pressed one by one, and whether it always has a row of its own. */
export interface Room {
  need: number;
  whole?: boolean;
}
/** Where it is: its row and, in hundredths of the width, from where to where. One that is `tall` takes two rows, with half of them in each. */
export interface Cell {
  row: number;
  from: number;
  to: number;
  half: boolean;
  tall: boolean;
}

/** A finger wants so many pixels for each of them. */
export const FINGER = 24;
/** Pixels between two places in a row. */
const GAP = 10;

/**
 * Two places to a row, in their order, for as long as there is room in it for everybody who stands in either. Both have half of it, unless one needs more, and one that would
 * leave too little for the next has it to itself.
 */
export function lay(rooms: readonly Room[], width: number): { cells: Cell[]; rows: number } {
  const cells: Cell[] = [];
  let row = 1;
  for (let i = 0; i < rooms.length; i++) {
    const [a, b] = [rooms[i]!, rooms[i + 1]];
    if (b && !a.whole && !b.whole && a.need + b.need + GAP <= width) {
      const first = Math.max(a.need, Math.min((width - GAP) / 2, width - GAP - b.need));
      cells.push({ row, from: 0, to: Math.ceil((first * 100) / width), half: true, tall: false }, { row, from: Math.floor(((first + GAP) * 100) / width), to: 100, half: true, tall: false });
      i += 1;
      row += 1;
      continue;
    }
    const tall = a.need > width;
    cells.push({ row, from: 0, to: 100, half: false, tall });
    row += tall ? 2 : 1;
  }
  return { cells, rows: row - 1 };
}
