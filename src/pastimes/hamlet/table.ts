import { asked } from './bucket.ts';
import { helpsToLie, kept, lasts, lies, lingers, restLeft, withRests } from './fallow.ts';
import { BARN, BREAD, custom, folk, goatAt, hands, isAble, isTold, mayStand, MOST, MUSHROOMS, RICH, rooted, season, soilGoes, soilSay, spelt, starves, THIN, turns, wise, WORN, YEAR, type Hamlet, type Person, type Place } from './rules.ts';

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
  const plain = hands(s, 1);
  const holy = s.holy === '' ? plain : hands(s, 0);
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
/** Those who dig, and do half of it because they know what they are going to be told. */
export const halfway = (s: Hamlet): Person[] => (wise(s) ? s.people.filter((p) => p.at === 'field' && p.trait !== 'goat' && isAble(s, p) && isTold(p)) : []);
/**
 * The soil of the next year but one, if everybody stays where they are: what it is on average while something grows. It has worn out by then, or has come back. Of a day on which it lies there is nothing to be had, and
 * where a habit lets it lie that is what goes on.
 */
function soon(s: Hamlet): number {
  const [plain, holy, rests] = [hands(s, 1).farmers, hands(s, 0).farmers, kept(s)];
  let [soil, sum, till] = [s.soil, 0, s.fallow.till];
  for (let day = s.day + 1; day <= s.day + 2 * YEAR; day++) {
    const winter = season(day) === 3;
    const farmers = day < till ? 0 : day % 6 === 0 ? holy : plain;
    if (day > s.day + YEAR && !winter && day >= till) sum += soil;
    soil = Math.max(WORN, Math.min(RICH, soil + turns(s, winter, farmers, soil)));
    if (rests && soil < THIN && day >= till && season(day + 1) !== 3) till = day + lasts(soil, day, lingers(s)) + 1;
  }
  return Math.floor(sum / (YEAR - SNOW));
}
/** How many are fed by then. */
export const later = (s: Hamlet, light?: number): Table => table({ ...s, soil: soon(s) }, light);
/** The village with somebody put somewhere else by hand, to see what would come of it. */
export const moved = (s: Hamlet, who: readonly Person[], at: Place): Hamlet => ({ ...s, people: s.people.map((p) => (who.includes(p) ? { ...p, at, kept: true } : p)) });
/** What comes first about a soil that goes, with how many bowls that would fill by next year: a day to itself whenever it begins to give less, or so many more hands, and there is enough of it all the same, with no more moved than it takes. */
export function wayOut(s: Hamlet, light?: number): { to: 'rest' | 'field'; n: number; full: number } | undefined {
  const { full, mouths } = later(s, light);
  // Whoever is sent there while it lies only sits down with the others.
  if (lies(s)) return undefined;
  const rested = withRests(s, light);
  if (helpsToLie(s, light)) return rested > full ? { to: 'rest', n: 1, full: rested } : undefined;
  const more = s.people.filter((p) => p.at !== 'field' && isAble(s, p) && !rooted(p) && mayStand(s, p, 'field'));
  let [n, most] = [0, full];
  for (let i = 1; i <= more.length && most < mouths; i++) {
    const x = later(moved(s, more.slice(0, i), 'field'), light).full;
    if (x > most) [n, most] = [i, x];
  }
  // Below that it is hands for as long as it cannot lie, and where bread for a child is what they lack it is hands as long as the soil is good.
  const waits = s.soil < THIN || (s.plight?.why === 'bread' && !s.plight.done);
  return rested > full && rested >= most && !waits ? { to: 'rest', n: 1, full: rested } : n > 0 ? { to: 'field', n, full: most } : undefined;
}
/** Whether the bowls are put out without anybody having asked, the first time that the soil goes: some would stay empty over it, and nothing else has to be said first. */
export const wears = (s: Hamlet, light?: number): boolean => s.laid === 0 && s.soil < THIN && s.day >= COUNTED && season(s.day) !== 3 && s.choice === '' && s.waits === '' && !asked(s)
  && starves(s, light ?? 700, 0) === undefined && later(s, light).full < Math.min(s.people.length, table(s, light).full);
/** From this day on there are so many of them that it says something how many. */
export const COUNTED = 11;

/** How many bowls stay empty. */
export const empty = (s: Hamlet, light?: number): number => { const { full, mouths } = table(s, light); return Math.max(0, mouths - full); };

/** How many stretches of six days there are between two winters, which are one each. */
const STRETCHES = 3;
/**
 * Whether the soil would be worse with every year under those who dig there now: seven on grey soil fill fewer bowls than four on black. While it is black nobody has to think of that yet, and once it is grey there is
 * nothing left to spare: then only more hands bring in more.
 */
const wearing = (s: Hamlet, rested: number): boolean => !kept(s) && rested <= RESTED && s.soil < GOOD && s.soil >= GREY && STRETCHES * soilGoes(s).six + SNOW * turns(s, true, 0) < 0;
const [GREY, GOOD] = [600, 900];
/** So many bowls are filled by as many as can dig on black soil and leave it black: four of them. Where there are more to be filled it takes many hands, and the soil is grey under them. */
const RESTED = 12;
/** Whether it is the Field that they are missed in: more hands there would fill a bowl, or have one over (`over`), and not only for a year or two. */
export const starved = (s: Hamlet, light?: number, over = 0): boolean => { const { full, mouths, barn, wood } = table(s, light); return full < mouths + over && !barn && !wearing(s, mouths + over - wood); };
/** Where one more of them does the most: where bread is made until a bowl is over, or whoever falls ill in autumn is an empty bowl in winter, then where there is nobody, and then wherever there are fewest. */
export function missed(s: Hamlet, light?: number): Place {
  const n = (at: Place) => s.people.reduce((sum, p) => sum + Number(p.at === at && isAble(s, p)), 0);
  if (starved(s, light, 1)) return 'field';
  return s.open.filter((x) => x !== 'edge').reduce((a, b) => (n(b) < n(a) ? b : a));
}
/**
 * What each place says while the bowls are out: how many would be filled if whoever is in hand were there, and next year, where that is another number. With nobody in hand the Field says it as they
 * stand now. It is said where they are, and where it would be another one: of a place that makes no difference it is no matter.
 */
export function bowlsAt(s: Hamlet, me: Person | undefined, places: readonly Place[], light?: number): Partial<Record<Place, string>> {
  const say = (as: Hamlet) => { const [now, then] = [table(as, light).full, later(as, light).full]; return now === then ? `${now}` : `${now}, then ${then}`; };
  const now = say(s);
  if (!me) return { field: now };
  const other = places.filter((x) => x !== me.at).map((x) => [x, say(moved(s, [me], x))] as const).filter(([, says]) => says !== now);
  return other.length === 0 ? {} : Object.fromEntries([...places.filter((x) => x === me.at).map((x) => [x, now] as const), ...other]);
}
/** Whose bowl stays empty: the oldest go without. */
export function without(s: Hamlet, light?: number): Set<Person> {
  return new Set([...s.people].sort((a, b) => a.born - b.born).slice(0, empty(s, light)));
}

const sayWay = (x: ReturnType<typeof wayOut>, old: boolean): string => (!x ? '' : x.to === 'rest' ? old ? `They know by heart when it is to lie. Said in other words it would be ${spelt(x.full)}.` : `With a day to itself whenever it begins to give less it would be ${spelt(x.full)}.` : `With ${spelt(x.n)} more in the Field it would be ${spelt(x.full)}, out of grey soil.`);
/** How it stands with the bowls, for whoever has had them put out: how many are filled, and by whom. What is to be done about it is seen by moving somebody. `brief` where it is said already how many more there should be in the Field. */
export function laid(s: Hamlet, light?: number, brief = false): [string, string] {
  const { full, mouths, field, wood, barn } = table(s, light);
  const [n, over] = [spelt, full - mouths];
  const next = later(s, light).full;
  // What a year comes to is no help to anybody on a day on which there is nothing, and is not said as if it were so already.
  const bare = s.grain <= mouths * BREAD && over >= 0;
  // Where it is not going to stay like that, what it comes to is said, and what there is to be done about it.
  if (next < full) {
    const diggers = s.people.filter((p) => p.at === 'field' && isAble(s, p)).length;
    const bowls = (x: number) => (x === 1 ? 'one bowl' : `${n(x)} bowls`);
    return [`${n(diggers).replace(/^./, (x) => x.toUpperCase())} ${diggers === 1 ? 'digs' : 'dig'}${lies(s) ? ` again after ${restLeft(s)}` : ''}, and ${bowls(full)} ${bare ? 'would be' : full === 1 ? 'is' : 'are'} filled for ${n(folk(s))} of them${mouths > folk(s) ? ' and the goat' : ''}${bare ? ', once they have brought in a year’s' : ''}. Next year it is ${n(next)}, since the soil wears out${kept(s) ? ' between its days off' : lies(s) || s.holy === 'field' ? '' : ', and there is never a day on which nobody digs'}.`,
      next < mouths ? sayWay(brief && !helpsToLie(s, light) ? undefined : wayOut(s, light), kept(s)) : ''];
  }
  const first = bare ? `There is ${s.grain < mouths * 10 ? 'no' : 'little'} grain today. As they stand now every bowl is filled once they have brought in a year’s, and ${over === 0 ? 'none is over for a child' : `${over === 1 ? 'one is' : `${n(over)} are`} over`}.`
    : full === 0 ? 'As they stand now not one bowl is filled, year in, year out.'
    : over < 0 ? `As they stand now ${full === 1 ? 'one bowl is' : `${n(full)} bowls are`} filled, year in, year out, and ${over === -1 ? 'one stays' : `${n(-over)} stay`} empty.`
      : over === 0 ? 'As they stand now every bowl is filled, year in, year out, and none is over for a child.'
        : `As they stand now every bowl is filled, year in, year out, and ${over === 1 ? 'one is' : `${n(over)} are`} over. That is when somebody thinks of a child.`;
  const at = (x: Place) => s.people.filter((p) => p.at === x && isAble(s, p)).length;
  const [up, there] = [at('field'), s.people.filter((p) => p.at === 'field' && p.trait !== 'goat').length];
  const by = [there === 0 ? 'Nobody is in the Field' : up === 0 ? 'Nobody in the Field is well enough to dig' : `${there > up ? `Of the ${n(there)} in the Field ${n(up)} can dig, and` : up === 1 ? 'The one in the Field' : `The ${n(up)} in the Field`} ${up === 1 ? 'fills' : 'fill'} ${field === 0 ? 'none' : n(field)}`, wood > 0 && `the Wood ${n(wood)}`].filter(Boolean).join(', and ');
  // What makes it less than it could be is to be seen as well, and is said where the bowls are.
  const bored = halfway(s).length;
  const less = field === 0 || barn ? '' : bored > 0 && over < 0 ? ` ${bored === up ? (up === 1 ? 'They know' : 'All of them know') : `${n(bored).replace(/^./, (x) => x.toUpperCase())} of them ${bored === 1 ? 'knows' : 'know'}`} what you are going to say, and ${bored === 1 && up > 1 ? 'does' : 'do'} half of what they could.` : (light ?? 700) < 200 && !custom(s, 'lantern') ? ' Their sky is out, and that is half of what it would be.' : s.soil < THIN ? ` The soil is ${soilSay(s.soil)}. If it were black, they would fill ${n(Math.max(field + 1, Math.floor((field * 1000) / s.soil)))}.` : '';
  return [first, `${by}.${less}${barn && over < 2 ? ' It would be more, but no more than that fits into the barn, and the winter is eaten out of it.' : ''}`];
}
/** Whether there were a good many more of them not long ago. */
export const isFewer = (s: Hamlet): boolean => folk(s) * 4 <= s.most.n * 3 && s.most.n > 4;
/** How many there are, for whoever looks, and how many there were not long ago where that was many more, unless something else has to be read there (`brief`). */
export function heads(s: Hamlet, brief = false): string {
  const big = spelt(folk(s)).replace(/^./, (x) => x.toUpperCase());
  if (s.people.length >= MOST) return `${big} of them${s.people.length > folk(s) ? ' and the goat' : ''}, and no room for another`;
  return !brief && isFewer(s) ? `${big} of them, and there were ${spelt(s.most.n)}` : `${big} of them`;
}
