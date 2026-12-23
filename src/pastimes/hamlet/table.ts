import { BARN, custom, folk, goatAt, handsOn, isAble, MUSHROOMS, soilSay, spelt, THIN, YEAR, type Hamlet, type Person, type Place } from './rules.ts';

/** How many of them are fed, year in, year out, by those who are at it now, and whether it is the barn that is too small for more. */
export interface Table {
  /** Bowls that are filled. There can be more of them than there are people. */
  full: number;
  /** Those who eat, the goat among them. */
  mouths: number;
  /** How many of them the Field fills, and how many what is found in the Wood does. The goat in the Field takes from the first. */
  field: number;
  wood: number;
  /** The Field would feed more, and what the barn holds is not enough for them in winter. */
  barn: boolean;
}

/** Days of a year on which something grows, and those of the snow. */
const SNOW = 6;
/**
 * What comes in on all days of a year, the soil being what it is and everybody staying where they are, shared out among all of its days: a sack fills a bowl. In the
 * snow it has to come out of the barn, which holds no more than it holds.
 */
export function table(s: Hamlet, light = 700): Table {
  const mouths = s.people.length;
  // Whoever spends the snow in bed eats half as much in it.
  const bed = s.hunger.why === 'winter';
  // One of six days may be too holy for the one or for the other.
  const [plain, holy] = [handsOn(s, 1), handsOn(s, 0)];
  const crop = (farmers: number) => { const n = Math.floor((farmers * 40 * s.soil) / 10_000); return light < 200 && !custom(s, 'lantern') ? n >> 1 : n; };
  const found = (cutters: number) => Math.floor(cutters / 3) + (cutters > 0 && s.bucket.at === 'wood' ? MUSHROOMS : 0);
  const days = (each: (x: typeof plain) => number) => (5 * each(plain) + each(holy)) / 6;
  const forage = days((x) => found(x.cutters));
  const wood = forage - (goatAt(s) === 'field' ? 15 : 0);
  const grown = days((x) => crop(x.farmers)) * (YEAR - SNOW);
  const year = Math.floor(bed ? (grown + wood * (YEAR - SNOW)) / (YEAR - SNOW / 2) : grown / YEAR + wood);
  const winter = Math.floor(bed ? (2 * BARN) / SNOW : BARN / SNOW + wood);
  const full = Math.max(0, Math.floor(Math.min(year, winter) / 10));
  const inWood = Math.min(full, Math.floor(forage / 10));
  return { full, mouths, field: full - inWood, wood: inWood, barn: winter < year };
}
/** How many bowls stay empty. */
export const empty = (s: Hamlet, light?: number): number => { const { full, mouths } = table(s, light); return Math.max(0, mouths - full); };

/** Whether it is the Field that they are missed in: more hands there would fill a bowl. */
export const starved = (s: Hamlet, light?: number): boolean => { const { full, mouths, barn } = table(s, light); return full < mouths && !barn; };
/** Where one more of them does the most: where bread is made for as long as a bowl stays empty, then where there is nobody, and then wherever there are fewest. */
export function missed(s: Hamlet, light?: number): Place {
  const n = (at: Place) => s.people.reduce((sum, p) => sum + Number(p.at === at && isAble(s, p)), 0);
  if (starved(s, light)) return 'field';
  return s.open.filter((x) => x !== 'edge').reduce((a, b) => (n(b) < n(a) ? b : a));
}
/** Whose bowl stays empty: the oldest go without. */
export function without(s: Hamlet, light?: number): Set<Person> {
  return new Set([...s.people].sort((a, b) => a.born - b.born).slice(0, empty(s, light)));
}

/** How it stands with the bowls, for whoever has had them put out: how many are filled, and by whom. What is to be done about it is seen by moving somebody. */
export function laid(s: Hamlet, light?: number): [string, string] {
  const { full, mouths, field, wood, barn } = table(s, light);
  const [n, over] = [spelt, full - mouths];
  const first = full === 0 ? 'The bowls are out. As they stand now none of them would be filled, taken over a whole year.'
    : over < 0 ? `The bowls are out. As they stand now ${full === 1 ? 'one is' : `${n(full)} are`} filled, taken over a whole year, and ${over === -1 ? 'one stays' : `${n(-over)} stay`} empty: the oldest go without.`
      : over === 0 ? 'The bowls are out. As they stand now each of them is filled, taken over a whole year, and there is none over for a child.'
        : `The bowls are out. As they stand now all of them are filled, taken over a whole year, and ${over === 1 ? 'one is' : `${n(over)} are`} over. That is when somebody thinks of a child.`;
  const at = (x: Place) => s.people.filter((p) => p.at === x && isAble(s, p)).length;
  const [up, there] = [at('field'), s.people.filter((p) => p.at === 'field' && p.trait !== 'goat').length];
  const by = [there === 0 ? 'Nobody is in the Field' : up === 0 ? 'Nobody in the Field is well enough to dig' : `${there > up ? `Of the ${n(there)} in the Field ${n(up)} can dig, and` : up === 1 ? 'The one in the Field' : `The ${n(up)} in the Field`} ${up === 1 ? 'fills' : 'fill'} ${field === 0 ? 'none' : n(field)}`, wood > 0 && `what is found in the Wood fills ${n(wood)}`].filter(Boolean).join(', and ');
  // What makes it less than it could be is to be seen as well, and is said where the bowls are.
  const less = field === 0 || barn ? '' : (light ?? 700) < 200 && !custom(s, 'lantern') ? ' Their sky is out, and in the dark the Field gives half.' : s.soil < THIN ? ` The soil is ${soilSay(s.soil)}. Black, it would fill ${n(Math.max(field + 1, Math.floor((field * 1000) / s.soil)))}.` : '';
  return [first, `${by}.${less}${barn ? ' The Field would give more. It is the barn that is full, and in winter they have to live on what is in there.' : ''}`];
}
/** How many there are, for whoever looks, and how many there were not long ago where that was many more. */
export function heads(s: Hamlet): string {
  const [n, big] = [folk(s), spelt(folk(s)).replace(/^./, (x) => x.toUpperCase())];
  return n * 4 <= s.most.n * 3 && s.most.n > 4 ? `${big} of them, and there were ${spelt(s.most.n)}` : `${big} of them`;
}
