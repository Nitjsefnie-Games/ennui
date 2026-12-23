import type { Shape } from './hall.ts';

/** What two hands can hold up before a flame. Drawn by hand as well: outlines in a box of a hundred by a hundred, from the ground up, that a flame can bend. */
type Point = readonly [x: number, y: number, corner: boolean];
interface Part {
  points: readonly Point[];
  /** It moves: round this point, by so much at most, this many times a second. */
  hinge?: readonly [x: number, y: number, much: number, often: number];
}
interface Figure {
  parts: readonly Part[];
  /** Where the light comes through: an eye, a slit. */
  holes: readonly (readonly [x: number, y: number, rx: number, ry: number])[];
}

/** An outline: "x,y" for each point of it, with a "!" behind the ones that are corners. */
const part = (say: string, hinge?: Part['hinge']): Part => ({
  points: say.split(' ').map((p) => { const [x, y] = p.replace('!', '').split(',').map(Number) as [number, number]; return [x, y, p.endsWith('!')] as const; }),
  ...(hinge && { hinge }),
});
const mirrored = (p: Part): Part => ({ points: p.points.map(([x, y, c]) => [100 - x, y, c] as const), ...(p.hinge && { hinge: [100 - p.hinge[0], p.hinge[1], -p.hinge[2], p.hinge[3]] as const }) });
const CLAW = part('38,40! 24,44 14,56 10,70 2,84 8,98! 15,84! 22,97! 30,82 28,68 26,58 42,50!', [34, 44, 0.09, 0.8]);
const LEG = part('34,34! 16,36 6,22 2,0! 12,18 22,27 36,24!');
const LEG2 = part('38,26! 26,24 20,12 20,0! 27,10 34,17 44,18!');

export const FIGURES: Readonly<Record<Shape, Figure>> = {
  dog: {
    parts: [part('8,-30! 10,10 11,34 13,52 19,66 20,80 25,95! 33,82 38,73 52,69 66,62 84,57 92,51 88,45 64,44! 54,32 47,14 45,-30!'), part('48,42! 62,42 80,37 86,31 80,25 62,24 46,18!', [50, 36, 0.13, 0.9])],
    holes: [[45, 59, 2.6, 2.2]],
  },
  fox: {
    parts: [part('12,-30! 14,10 17,34 16,52 12,72 13,97! 22,80 28,72 33,75 37,95! 43,78 46,66 60,57 78,50 98,44! 92,39 70,40 58,38! 50,28 47,10 46,-30!'), part('52,36! 66,37 84,37 78,32 62,28 50,25!', [52, 33, 0.09, 0.6])],
    holes: [[42, 58, 3, 1.5]],
  },
  hen: {
    parts: [part('36,-30! 37,6 36,16 22,22 12,34 7,48 0,66! 11,60 5,80! 18,66 15,89! 27,70 28,88! 35,64 44,55 52,60 55,72 54,80 50,89! 57,86 59,96! 64,88 69,95! 71,85 76,80 79,75 92,70! 80,67 77,58 78,46 74,32 64,20 55,14 56,-30!'), part('78,67! 82,60 78,54 74,60!', [77, 66, 0.25, 1.1])],
    holes: [[69, 77, 2.2, 2.2]],
  },
  goose: {
    parts: [part('0,18! 8,34 22,42 36,40 44,50 45,64 40,78 44,90 56,96 67,92 74,86 96,84! 94,79! 72,77 63,72 62,58 66,40 66,22 60,4 58,-30! 26,-30! 24,2 12,8!'), part('66,79! 80,76 90,72 78,69 64,71!', [66, 75, 0.2, 1.3])],
    holes: [[58, 87, 2.2, 2.2]],
  },
  goat: {
    parts: [part('10,-30! 12,8 14,32 18,50 25,62 26,72 18,82 6,83 1,93! 16,97 31,90 36,76 40,84 38,94 32,100! 46,98 50,84 47,71 58,66 70,54 80,44 82,36 76,31 62,33! 52,22 47,8 46,-30!'), part('54,36! 64,35 72,32 70,24 62,20 61,2! 53,18 50,28!', [56, 34, 0.12, 1.2]), part('24,60! 14,58 6,50 14,49 26,53!', [24, 57, 0.2, 0.5])],
    holes: [[52, 58, 2.6, 1.6]],
  },
  cat: {
    parts: [part('24,-30! 24,0! 16,8 16,26 24,42 32,50 28,60 28,76 27,96! 38,86 47,84 56,86 67,96! 66,76 66,60 62,50 70,42 78,26 78,8 70,0! 70,-30!'), part('70,2! 88,2 98,16 95,34 88,46 93,56! 84,54 80,46 87,32 86,18 72,14!', [74, 6, 0.12, 0.35])],
    holes: [[39, 71, 3.4, 2.4], [55, 71, 3.4, 2.4]],
  },
  boot: {
    parts: [part('18,100! 50,97! 51,74 54,56 62,46 78,41 92,34 97,22 96,9! 96,0! 46,0! 44,9! 38,9! 37,0! 16,0! 16,12! 19,40 19,72!'), part('24,96! 14,110 8,108 12,99 18,90!', [22, 94, 0.2, 0.5])],
    holes: [[53, 66, 1.3, 3.4], [57, 57, 1.4, 3], [64, 50, 2.6, 1.6]],
  },
  boat: {
    parts: [part('2,34! 9,18 20,7 34,3 70,3 86,10 95,22 100,40! 84,31 60,27 34,27 16,30!'), part('49,24! 49,100! 53,100! 54,24!'), part('56,92! 70,76 82,56 86,40! 72,36 56,35!'), part('46,84! 36,68 24,52 18,42! 32,38 46,37!')],
    holes: [],
  },
  crab: {
    parts: [part('26,34 34,46 50,50 66,46 74,34 66,20 50,15 34,20'), CLAW, mirrored(CLAW), LEG, mirrored(LEG), LEG2, mirrored(LEG2), part('42,46! 41,60 45,61 46,47!'), part('58,46! 59,60 55,61 54,47!')],
    holes: [[43, 58, 1.3, 1.3], [57, 58, 1.3, 1.3]],
  },
  helmet: {
    parts: [part('14,-30! 16,8 26,22 38,28 38,38 32,46 20,49 10,46! 12,54! 24,57 27,72 38,84 50,87 51,100! 57,100! 58,86 70,79 77,66 78,56! 90,52! 88,47! 77,48! 79,40 87,34! 80,31 81,24 77,17 64,17 60,10 74,4 82,-10 84,-30!')],
    holes: [[69, 43, 4.2, 1.5]],
  },
  clerk: {
    parts: [part('8,-30! 10,16 18,36 30,44 32,52 25,62 24,76 32,87 45,90 55,84 58,75 66,68! 59,65 60,57 52,53 48,44 58,40 60,-30!'), part('44,40! 60,36 72,40 80,54 82,64 90,66 92,56 88,42 78,26 60,20 46,24!', [50, 32, 0.08, 0.7]), part('80,60! 78,90! 84,91! 88,62!', [50, 32, 0.08, 0.7]), part('22,80! 18,92 34,99 50,95 58,84!')],
    holes: [[49, 74, 5.4, 4.6]],
  },
  moth: { parts: [part('48,30! 30,18 14,24 12,40 2,62 10,82 30,78 46,62!', [50, 50, 0.24, 2.6]), part('52,30! 70,18 86,24 88,40 98,62 90,82 70,78 54,62!', [50, 50, -0.24, 2.6]), part('50,16 45,36 46,60 50,72 54,60 55,36'), part('49,70! 42,84 34,90! 44,87 51,72!'), part('51,70! 58,84 66,90! 56,87 49,72!')], holes: [[26, 60, 5, 5], [74, 60, 5, 5]] },
  hand: { parts: [part('30,-30! 32,8 26,26 14,38 4,54 6,62 14,58 28,48 27,70 22,90 28,95 34,88 40,62 42,80 43,98 50,100 53,92 53,62 60,82 65,94 72,92 71,82 66,58 76,70 84,78 89,73 84,60 76,40 70,20 68,-30!')], holes: [] },
};

/** Where a point is drawn. */
export type Place = (x: number, y: number) => readonly [number, number];
/** Goes along an outline as the hand that drew it did: straight into a corner, and round everywhere else. */
export function along({ points, hinge }: Part, t: number, at: Place, move: (x: number, y: number) => void, curve: (...six: [number, number, number, number, number, number]) => void) {
  const turn = hinge ? hinge[2] * Math.max(0, Math.sin(t * hinge[3] * Math.PI * 2)) : 0;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const all = points.map(([x, y, c]) => {
    const [dx, dy] = hinge ? [x - hinge[0], y - hinge[1]] : [0, 0];
    return [...at(hinge ? hinge[0] + dx * cos + dy * sin : x, hinge ? hinge[1] - dx * sin + dy * cos : y), c] as const;
  });
  const n = all.length;
  const lean = (i: number, axis: 0 | 1) => (all[i]![2] ? 0 : (all[(i + 1) % n]![axis] - all[(i + n - 1) % n]![axis]) / 6);
  move(all[0]![0], all[0]![1]);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, (i + 1) % n];
    curve(all[a]![0] + lean(a, 0), all[a]![1] + lean(a, 1), all[b]![0] - lean(b, 0), all[b]![1] - lean(b, 1), all[b]![0], all[b]![1]);
  }
}

/** Fills it in, with the light coming through where it is not. */
export function figure(g: CanvasRenderingContext2D, what: Shape, t: number, at: Place, light: string) {
  const { parts, holes } = FIGURES[what];
  // One at a time: where two of them lie over each other there is no light either.
  for (const p of parts) {
    g.beginPath();
    along(p, t, at, (x, y) => g.moveTo(x, y), (...c) => g.bezierCurveTo(...c));
    g.fill();
  }
  if (holes.length === 0) return;
  const paint = g.fillStyle;
  g.fillStyle = light;
  // An eye shuts now and then.
  const open = Math.sin(t * 0.9) > 0.985 ? 0.15 : 1;
  for (const [x, y, rx, ry] of holes) {
    const [[cx, cy], [ex], [, ey]] = [at(x, y), at(x + rx, y), at(x, y + ry)];
    g.beginPath();
    g.ellipse(cx, cy, Math.abs(ex - cx), Math.abs(ey - cy) * open, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = paint;
}
