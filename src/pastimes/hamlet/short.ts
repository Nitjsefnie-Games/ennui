import { eldest, isAble, outlook, season, soilSay, type Hamlet, type Outlook } from './rules.ts';

const listed = (all: readonly string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);
/** A few names, and how many more there are. */
export const some = (all: readonly string[]): string => listed(all.length > 4 ? [...all.slice(0, 3), `${all.length - 3} others`] : all);

/** Roughly how long that is. */
const inDays = (n: number): string => (n <= 2 ? 'in a day or two' : n <= 5 ? 'in a few days' : n <= 9 ? 'in about a week' : n <= 16 ? 'in two weeks or so' : 'in a good while');
/** How many of them something is enough for that is not enough for all. */
const part = (share: number): string => (share < 12 ? 'hardly any of them' : share < 29 ? 'about a quarter of them' : share < 42 ? 'about a third of them' : share < 59 ? 'about half of them' : share < 71 ? 'about two thirds of them' : share < 88 ? 'most of them' : 'nearly all of them');

/** Who is at work there, by name. */
const workers = (s: Hamlet, at: 'field' | 'wood') => s.people.filter((p) => p.at === at && isAble(s, p)).map((p) => p.name);

/** Whether what is brought in is enough, and until when it goes on like that. */
function grain(s: Hamlet, o: Outlook, none: boolean): string {
  const all = workers(s, 'field');
  const does = (one: string, more: string) => (all.length === 1 ? one : more);
  const enough = o.share >= 100;
  const begins = o.winter ? `Nothing grows until the snow goes, ${inDays(o.till)}.` : '';
  if (all.length === 0) return `${begins || 'Nothing comes in.'} Nobody is in the Field${none ? '' : `, and what there is will be gone ${o.out === undefined ? 'before long' : inDays(o.out)}`}.`;
  if (!enough) return `${begins && `${begins} Then what`}${begins ? '' : 'What'} ${some(all)} ${does('brings', 'bring')} in ${o.winter ? 'will feed' : 'feeds'} ${part(o.share)}, and ${none ? 'it does not end like that' : `what there is will be gone ${o.out === undefined ? 'before long' : inDays(o.out)}`}.`;
  const more = o.share >= 115 ? 'more than is eaten' : 'just about what is eaten';
  if (o.winter) return `${begins} Then ${some(all)} will bring in ${more}${o.over === undefined ? '' : `, and there is something over again ${inDays(o.over)}`}.`;
  const snow = o.over === undefined || o.over >= o.till;
  return `${some(all)} ${does('brings', 'bring')} in ${more}. ${none ? (snow ? 'There will be nothing over before the snow comes, all the same.' : `There is something over again ${inDays(o.over!)}${o.again ? ', but not enough for the winter' : ''}.`)
    : o.out !== undefined ? 'It is getting better, and will not last through the winter.' : 'It is getting better.'}`;
}
/** What the lack of it does, and to whom. */
function hunger(s: Hamlet, o: Outlook): string {
  // Whoever eats what has come in on the same day goes without nothing.
  if (o.out === undefined || o.out > 2) return 'Nobody goes without meanwhile, but nobody has a child either.';
  const p = eldest(s)!;
  return `${p.trait === 'goat' ? 'The goat is the oldest, so it is the goat that goes without. It eats the sacks.' : `${p.name} is the oldest and goes without, and is not getting any younger by it: a day of that is as long as five.`} Nobody has a child.`;
}

function wood(s: Hamlet, o: Outlook, none: boolean): string {
  const all = workers(s, 'wood');
  const [who, cuts] = [some(all), all.length === 1 ? 'cuts' : 'cut'];
  const enough = o.share >= 100;
  if (!o.winter) return all.length === 0 ? 'Nobody is in the Wood, and the snow comes all the same.'
    : `${who} ${cuts} for the winter. ${o.out === undefined ? 'If it goes on like that, there is enough.' : 'If it goes on like that, the pile is gone before the snow is.'}`;
  const goes = `The snow goes ${inDays(o.till)}.`;
  if (all.length === 0) return `Nobody is in the Wood.${none ? '' : ` What there is lasts ${o.out === undefined ? 'until the snow goes' : 'for a few days'}.`} ${goes}`;
  return `${enough ? `What ${who} ${cuts} is burnt on the same day, and is enough.` : `What ${who} ${cuts} keeps ${part(o.share)} warm.`} ${goes}`;
}

/** Days for which there has to be something before nobody asks how long it lasts. */
const LOW = 3;
/** What a place says of itself that has run out of what everybody needs, or soon will have: whether what is done there is enough, until when, and what the lack does to whom. */
export function shortAt(s: Hamlet, at: string, light: number, bleak: number): [string, string] | undefined {
  const n = Math.max(1, s.people.length);
  if (at === 'field' && s.grain < n * 10 * LOW) {
    const [o, none] = [outlook(s, 'grain', light, bleak), s.grain < n * 10];
    return [`${none ? 'There is no grain. ' : ''}${grain(s, o, none)}`, none ? hunger(s, o) : `The soil is ${soilSay(s.soil)}.`];
  }
  if (at === 'wood' && s.fuel < n * 7 * LOW && season(s.day) >= 2) {
    const [o, none] = [outlook(s, 'fuel', light, bleak), s.fuel < n * 7];
    return [`${none ? 'There is no wood. ' : ''}${wood(s, o, none)}`, none && o.winter && o.share < 100 ? 'They are burning the chairs. Every cold day makes each of them a day older than it should.' : ''];
  }
  return undefined;
}
