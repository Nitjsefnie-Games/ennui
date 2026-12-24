import type { Hall, How, Mood, Picture, Play, Shape, Size } from './hall.ts';

/**
 * What an evening leaves behind on the roofs down there: a weathercock, cut out like the last thing that was held up. The highest roof has that of the best evening so far. Under each of
 * the others somebody lives who would like an evening of a certain kind, and puts up theirs once they have had it.
 */
export const HIGHEST = 3;
/** The best evening so far: what it was worth, and how it ended. */
export interface Best { worth: number; size: Size; mood: Mood | '' }

type Seen = Pick<Play, 'row' | 'n' | 'mood'>;
interface Wish {
  house: number;
  /** Who of those who live there. */
  who: number;
  /** Completes “one …”, and so “an evening …”. */
  one: string;
  /** It cannot be that any more, whatever is still to come. */
  off?(play: Seen): boolean;
  /** Whether it is that if it ends here. */
  is?(play: Seen): boolean;
  /** An evening of fewer pictures, or with fewer lamps after it, is not much of one. */
  least: number;
  lamps: number;
}
/** What has been on the wall by somebody's doing. What the candle does by itself, the hand of a habit and a moth have only come by, and nobody has a wish spoilt by them. */
const things = ({ row }: Seen): Picture[] => row.filter((x) => !x.by || x.by === 'them');
export const WISHES: readonly Wish[] = [
  { house: 2, who: 3, one: 'without a fright', off: (play) => things(play).some((x) => x.got === 'gasp'), least: 4, lamps: 1 },
  { house: 5, who: 10, one: 'that ends with what it began with', is: (play) => { const all = things(play); return all[0]?.what === all.at(-1)?.what && all.some((x) => x.what !== all[0]!.what); }, least: 5, lamps: 2 },
  { house: 1, who: 4, one: 'that is over before the soup is cold', off: ({ n }) => n > 4, least: 2, lamps: 2 },
  { house: 4, who: 1, one: 'that ends quietly', is: (play) => things(play).at(-1)?.got === 'hush', least: 4, lamps: 3 },
  { house: 0, who: 9, one: 'with the same thing in it all along', off: (play) => { const all = things(play); return all.some((x) => x.what !== all[0]!.what); }, least: 4, lamps: 1 },
  { house: 6, who: 7, one: 'at which nobody yawns', off: ({ row }) => row.some((x) => x.got === 'yawn' || !!x.bored?.length), least: 6, lamps: 1 },
];
export const wishOf = (house: number): Wish | undefined => WISHES.find((x) => x.house === house);

/** Who asks for the next evening. Nobody does before there has been a good one. */
export const wanted = ({ best, roofs }: Pick<Hall, 'best' | 'roofs'>): Wish | undefined => (best ? WISHES.find((x) => !roofs[x.house]) : undefined);
export type Came = 'got' | 'poor' | 'not';
/** What becomes of a wish if it ends here and with so many lamps: they have got it, or it was that and not much of an evening, or it was something else. */
export function came(wish: Wish, play: Seen, lit: number): Came {
  if (wish.off?.(play) || wish.is?.(play) === false) return 'not';
  return play.n >= wish.least && lit >= wish.lamps ? 'got' : 'poor';
}

/** Whether somebody's wish is still possible, and would not be once another hand is up with this. */
export function spoils({ best, roofs, play }: Pick<Hall, 'best' | 'roofs' | 'play'>, what: Shape, got: Picture['got']): boolean {
  const wish = wanted({ best, roofs });
  return !!wish?.off && !!play && !wish.off(play) && wish.off({ ...play, row: [...play.row, { what, size: play.size, got, by: 'them' }] });
}

/** An evening is over that was worth so much. Says on which roof there is something new, if any: whoever has asked comes first, then anybody else who has waited for just that, and then the highest. */
export function putsUp(hall: Hall, play: Play, how: How, worth: number, lit: number): number | undefined {
  if (how === 'empty' || lit === 0) return undefined;
  const { what, size } = play.row.at(-1)!;
  // Whoever has not seen a good one yet has not thought of asking.
  const wish = hall.best ? WISHES.find((x) => !hall.roofs[x.house] && came(x, play, lit) === 'got') : undefined;
  const best = worth > (hall.best?.worth ?? 0);
  // What it ended on is only so where nobody had yawned at the end.
  if (best) [hall.best, hall.roofs[HIGHEST]] = [{ worth, size, mood: hall.ended }, what];
  if (wish) hall.roofs[wish.house] = what;
  return wish ? wish.house : best ? HIGHEST : undefined;
}
export const noRoofs = (): Pick<Hall, 'best' | 'roofs'> => ({ best: null, roofs: {} });
export const allUp = ({ roofs }: Pick<Hall, 'roofs'>): boolean => WISHES.every((x) => roofs[x.house]);
export type Roofs = Partial<Record<number, Shape>>;
