/** A place in the picture: how wide what it is known by is, how many stand there, and how wide what is said of it is, the longest way of saying it first. */
export interface Room {
  site: number;
  n: number;
  notes: readonly number[];
  /** It has a row of its own wherever there is room for that. */
  alone?: true;
}
/** Where it is, in pixels. Whoever stands there stands in so many `ranks`, one above the other, `per` in each. `note` is which way of saying it has room, `above` everybody’s head or beside them. */
export interface Cell {
  left: number;
  top: number;
  width: number;
  height: number;
  ranks: number;
  per: number;
  each: number;
  note: number;
  above: boolean;
}
/** `tall` is how high one rank is. What is higher than there is room for is rolled: nobody is ever drawn smaller for it. */
export interface Laid {
  cells: Cell[];
  tall: number;
  height: number;
}

/** A finger wants so many pixels for each of them, across and down. */
export const FINGER = 44;
export const LEAST = 45;
/** Where some of them would be out of sight otherwise a rank is a little lower, and all of them are there. */
export const LOWEST = 40;
/** Pixels that somebody is given at most, and those at which nobody has to share a row for the sake of the others. */
const MOST = 52;
const GOOD = 60;
/** Pixels between two places, between a place and the first who stands there, between the last and what is said of the place, and those that it takes above their heads. */
const GAP = 10;
export const PAD = 6;
const NEXT = 12;
const OVER = 13;

type Row = { ranks: number; above: boolean; cells: Pick<Cell, 'left' | 'width' | 'note'>[] };

/** Whether these can share a row, and in how many ranks they then stand. */
function share(rooms: readonly Room[], width: number): Row | undefined {
  const room = width - GAP * (rooms.length - 1);
  for (let ranks = 1; ranks <= Math.max(1, ...rooms.map((x) => x.n)); ranks++) {
    const needs = rooms.map((x) => x.site + (x.n > 0 ? PAD + Math.ceil(x.n / ranks) * FINGER : 0));
    if (needs.reduce((a, b) => a + b) > room) continue;
    // Beside them it takes no height, so it is said more shortly before it goes above their heads. Where all of it has room in equal parts it gets them, and nothing moves when somebody comes or goes.
    for (const [above, way, most] of [[false, 0, room / rooms.length], [false, 1, room / rooms.length], [false, 0, room], [false, 1, room], [true, 0, room], [true, 1, room]] as const) {
      const note = rooms.map((x) => Math.min(way, x.notes.length - 1));
      const wide = needs.map((x, i) => (note[i]! < 0 ? x : above ? Math.max(x, rooms[i]!.notes[note[i]!]!) : x + NEXT + rooms[i]!.notes[note[i]!]!));
      if (wide.reduce((a, b) => a + b) > room || Math.max(...wide) > most) continue;
      let left = 0;
      return { ranks, above, cells: even(wide, room).map((x, i) => {
        const cell = { left, width: x, note: note[i]! };
        left += x + GAP;
        return cell;
      }) };
    }
  }
  return undefined;
}
/** Shares out what is left over so that they are as equally wide as they can be. */
function even(wide: readonly number[], room: number): number[] {
  let [over, all] = [wide.map((_, i) => i), room];
  for (;;) {
    const level = all / over.length;
    const more = over.filter((i) => wide[i]! > level);
    if (more.length === 0) return wide.map((x, i) => (over.includes(i) ? level : x));
    over = over.filter((i) => !more.includes(i));
    all -= more.reduce((a, i) => a + wide[i]!, 0);
  }
}

const lowest = (rows: readonly Row[]) => rows.reduce((a, x) => a + x.ranks * LEAST + (x.above ? OVER : 0), 0);
/** The rows that take the least height, with the places in their order and at most so many to a row. */
function stack(rooms: readonly Room[], width: number, most: number, alone: boolean): Row[] {
  const best: Row[][] = [[]];
  for (let i = rooms.length - 1; i >= 0; i--) {
    const ways: Row[][] = [];
    for (let k = 1; k <= Math.min(most, rooms.length - i); k++) {
      const these = rooms.slice(i, i + k);
      const row = k > 1 && alone && these.some((x) => x.alone) ? undefined : share(these, width);
      if (row) ways.push([row, ...best[k - 1]!]);
    }
    // Where there is no room even for one of them it has a row to itself all the same.
    best.unshift(ways.reduce<Row[] | undefined>((a, b) => (a && lowest(a) <= lowest(b) ? a : b), undefined) ?? [{ ranks: rooms[i]!.n || 1, above: true, cells: [{ left: 0, width, note: rooms[i]!.notes.length - 1 }] }, ...best[0]!]);
  }
  return best[0]!;
}

/** Everybody where they can be told apart and pressed: two places to a row, and more only when nobody would be drawn as large as they should be otherwise. No rank is higher than `best`. */
export function lay(rooms: readonly Room[], width: number, height: number, best: number): Laid {
  const ways = [...(rooms.length <= 3 ? [[1, true]] : []), [2, true], [2, false], [3, false]] as [number, boolean][];
  let [rows, tall]: [Row[], number] = [[], -Infinity];
  for (const [most, alone] of ways) {
    const now = stack(rooms, width, most, alone);
    const high = (height - now.filter((x) => x.above).length * OVER) / Math.max(1, now.reduce((a, x) => a + x.ranks, 0));
    if (high > tall) [rows, tall] = [now, high];
    if (tall >= GOOD) break;
  }
  tall = Math.floor(Math.max(tall < LOWEST ? LEAST : LOWEST, Math.min(best, tall)));
  const cells: Cell[] = [];
  let top = 0;
  for (const { ranks, above, cells: these } of rows) {
    const high = ranks * tall + (above ? OVER : 0);
    for (const x of these) {
      const { n, site } = rooms[cells.length]!;
      const per = Math.max(1, Math.ceil(n / ranks));
      cells.push({ ...x, top, height: high, ranks, per, above, each: Math.max(FINGER, Math.min(MOST, (x.width - site - PAD - (above || x.note < 0 ? 0 : NEXT + rooms[cells.length]!.notes[x.note]!)) / per)) });
    }
    top += high;
  }
  return { cells, tall, height: top };
}
