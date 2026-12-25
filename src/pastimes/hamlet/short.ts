import { bareAfter, BREAD, CRAFT_SAY, crafts, eldest, faster, fasts, goatAt, goesShort, isAble, lasting, listed, LOW, mayStand, NUMBER, outlook, patient, PLACE_SAY, rooted, season, soilSay, spelt, spent, wintering, type Hamlet, type Outlook, type Person, type Place } from './rules.ts';
import { helpsToLie, lieDown, lies, offers, sayField } from './fallow.ts';
import { standsThere } from './button.ts';
import { moved, table } from './table.ts';
import { broke } from './vow.ts';

/** A few names, and how many more there are. */
export const some = (all: readonly string[]): string => listed(all.length > 4 ? [...all.slice(0, 3), `${all.length - 3} others`] : all);

/** Roughly how long that is. */
const inDays = (n: number): string => (n <= 2 ? 'in a day or two' : n <= 5 ? 'in a few days' : n <= 9 ? 'in about a week' : n <= 16 ? 'in two weeks or so' : 'in a good while');
/** How many of them something is enough for that is not enough for all. */
const part = (share: number): string => (share < 12 ? 'hardly any of them' : share < 29 ? 'about a quarter of them' : share < 42 ? 'about a third of them' : share < 59 ? 'about half of them' : share < 71 ? 'about two thirds of them' : share < 88 ? 'most of them' : 'nearly all of them');

const working = (s: Hamlet, at: Place): number => s.people.filter((p) => p.at === at && isAble(s, p)).length;
/** Who is at work there, by name, and what there is to say where nobody is. */
function workers(s: Hamlet, at: 'field' | 'wood'): { all: string[]; one: boolean; nobody: string } {
  const there = s.people.filter((p) => p.at === at && p.trait !== 'goat');
  const all = there.filter((p) => isAble(s, p)).map((p) => p.name);
  const place = at === 'field' ? 'in the Field' : 'in the Wood';
  return { all, one: all.length === 1, nobody: there.length > 0 ? `${some(there.map((p) => p.name))} ${there.length === 1 ? 'is' : 'are'} ${place}, and in no state to work.` : goatAt(s) === at ? `Only the goat is ${place}.` : `Nobody is ${place}.` };
}

/** What those in the Wood find to eat there, also in winter. */
function foraged(s: Hamlet): string {
  const { all } = workers(s, 'wood');
  if (all.length === 0) return '';
  const fed = Math.floor(all.length / 3);
  return fed === 0 ? '' : `What ${some(all)} find in the Wood feeds ${NUMBER[fed]}. `;
}
/** Whether what is brought in is enough, and until when it goes on like that. */
function grain(s: Hamlet, o: Outlook, none: boolean, light: number): string {
  const { all, one, nobody } = workers(s, 'field');
  const enough = o.share >= 100;
  const more = o.share >= 115 ? 'more than is eaten' : 'just about what is eaten';
  const gone = o.out === undefined ? 'will do for a good while' : `will be gone ${inDays(o.out)}`;
  if (o.winter) {
    const goes = `the snow goes, ${inDays(o.till)}`;
    const now = none ? `Nothing grows until ${goes}.` : o.out !== undefined && o.out < o.till ? `What there is ${gone}, and nothing grows until ${goes}.` : lasting(s, 'grain', 0, light)!.short > 0 ? `What there is will be gone just before the snow is, ${inDays(o.till)}.` : `What there is lasts until ${goes}${bareAfter(s, light) ? ', and no longer' : ''}.`;
    const found = none ? foraged(s) : '';
    if (all.length === 0) return `${now} ${found}${nobody}`;
    return `${now} ${found}Then the Field ${enough ? (bareAfter(s, light) ? 'feeds all of them from one day to the next, and nothing is left over' : 'feeds all of them') : `will feed ${part(o.share)}`}.`;
  }
  if (all.length === 0) return `${nobody} Next to nothing comes in${none ? '' : `, and what there is ${gone}`}.`;
  const soon = o.over !== undefined && o.over < o.till ? `there is something over again ${inDays(o.over)}` : undefined;
  if (!enough) return `What ${some(all)} ${one ? 'brings' : 'bring'} in feeds ${part(o.share)}, and ${!none ? `what there is ${gone}` : soon ? `${soon}, and not for long` : 'it does not end like that'}.`;
  return `${some(all)} ${one ? 'brings' : 'bring'} in ${more}. ${!none ? `It is getting better${o.out === undefined ? '' : ', and will not last through the winter'}.`
    : soon ? `T${soon.slice(1)}${o.again ? ', but not enough for the winter' : ''}.` : 'There will be nothing over before the snow comes, all the same.'}`;
}
/** So many are not named as the first of all. */
const FEW = 4;
/** For how long it holds what was said about that. */
const HOLDS = (s: Hamlet) => (s.without.who === 'all' && season(s.day) >= 2 ? 'That is until the snow goes.' : `That is until there is something over again${season(s.day) === 3 ? ', or the snow goes' : ''}.`);
/** Whether what there is will not last until the snow goes, or only just, so that it can be seen before there is none. */
function falls(s: Hamlet, light: number): boolean {
  const lasts = lasting(s, 'grain', 0, light);
  return !!lasts && (lasts.short > 0 || lasts.just || bareAfter(s, light));
}
/** What the winter is going to eat, and what there will be of it, for whoever asks the Field from summer on. */
export function winterEats(s: Hamlet, light = 700): string {
  const lasts = lasting(s, 'grain', 0, light);
  const but = lasts && lasts.short > 0 && broke(s, light) ? `It would have lasted, but ${broke(s, light)}.` : '';
  if (season(s.day) === 0 || season(s.day) === 3) return but;
  const eats = `The winter eats ${wintering(s)} sacks with so many of them${s.without.who === 'all' ? ', or half of that as thin soup' : ''}`;
  return !lasts ? `${eats}.` : lasts.short > 0 ? `${eats}, and with everybody where they are now it is ${lasts.short} short.${but && ` ${but}`}` : bareAfter(s, light) ? `${eats}, and with everybody where they are now that is all there is: it is gone when the snow is.` : lasts.just ? `${eats}, and with everybody where they are now it is only just enough.` : `${eats}, and there will be enough.`;
}
/** What the lack of it does, and to whom. */
function hunger(s: Hamlet, o: Outlook): string {
  // Whoever eats what has come in on the same day goes without nothing.
  const told = faster(s);
  // Whatever has been said about it stands under this, so it says until when nobody has to.
  if (s.without.who === 'all' && o.winter) return `They have thin soup, so that it lasts twice as long. For as long as it would not last otherwise each of them is two days older every evening, and not one. ${HOLDS(s)} Nobody has a child.`;
  if (!goesShort(o)) return 'Nobody goes without for as long as that is enough for the day, but nobody has a child either.';
  if (s.without.who === 'all') return `They all go without, a little, and every evening each of them is two days older and not one. ${HOLDS(s)} Nobody has a child.`;
  if (patient(s) > 0) return `Nobody goes without yet. They wait ${NUMBER[patient(s)]} ${patient(s) === 1 ? 'day' : 'days'} more to be told who. Nobody has a child.`;
  const p = told ?? eldest(s)!;
  // What it costs them stands on the answers under it.
  return `${p.trait === 'goat' ? 'The goat' : p.name} goes without${told ? `, ${s.without.hand ? 'because you said so' : 'out of habit'}. ${HOLDS(s)}` : '.'} Nobody has a child.`;
}

function wood(s: Hamlet, o: Outlook, none: boolean): string {
  const { all, one, nobody } = workers(s, 'wood');
  const cut = `What ${some(all)} ${one ? 'cuts' : 'cut'}`;
  if (!o.winter) return all.length === 0 ? `${nobody} The snow comes all the same.`
    : `${some(all)} ${one ? 'cuts' : 'cut'} for the winter. ${o.out === undefined ? 'If it goes on like that, there is enough.' : 'If it goes on like that, the pile is gone before the snow is.'}`;
  const goes = `The snow goes ${inDays(o.till)}.`;
  const lasts = runsOut(o) ? `will be gone ${inDays(o.out!)}` : 'lasts until then';
  if (all.length === 0) return `${goes} ${none ? '' : `What there is ${lasts}. `}${nobody}`;
  return `${goes} ${!none ? `With what ${some(all)} ${one ? 'cuts' : 'cut'}, the pile ${lasts}.` : o.share >= 100 ? `${cut} is burnt on the same day, and is enough.` : `${cut} keeps ${part(o.share)} warm.`}`;
}
/** Whether somebody will be cold before the snow goes. */
const runsOut = (o: Outlook) => o.out !== undefined && o.out < o.till;

/** What a place says of itself that has run out of what everybody needs, or soon will have: whether what is done there is enough, until when, and what the lack does to whom. */
export function shortAt(s: Hamlet, at: string, light: number, bleak: number): [string, string] | undefined {
  const n = Math.max(1, s.people.length);
  if (at === 'field' && (s.grain < n * 10 * LOW || falls(s, light))) {
    const [o, none] = [outlook(s, 'grain', light, bleak), s.grain < n * 10];
    return [[none && 'There is no grain.', falls(s, light) && winterEats(s, light), grain(s, o, none, light)].filter(Boolean).join(' '), none ? hunger(s, o) : `${s.grain <= n * BREAD ? 'Nobody has a child on so little. ' : ''}${lies(s) || offers(s) ? sayField(s, light) : `The soil is ${soilSay(s.soil)}.`}`];
  }
  if (at === 'wood' && s.fuel < n * 7 * LOW && season(s.day) >= 2) {
    const [o, none] = [outlook(s, 'fuel', light, bleak), s.fuel < n * 7];
    return [`${none ? 'There is no wood. ' : ''}${wood(s, o, none)}`, none && o.winter && runsOut(o) ? 'They are burning the chairs. Every cold day makes each of them a day older than it should.' : ''];
  }
  return undefined;
}

/** Whoever is missed where it runs short and stays elsewhere for a button, by name, where that makes a difference: no habit brings them. */
export function sewnAway(s: Hamlet, at: string, light: number): string {
  const who = s.people.filter((p) => standsThere(p) && p.at !== at && isAble(s, p));
  if (who.length === 0 || (at !== 'field' && at !== 'wood')) return '';
  const more = at === 'field' ? table(moved(s, who, at), light).full - table(s, light).full : Number(working(s, at) === 0);
  if (more <= 0) return '';
  const [one, places] = [who.length === 1, [...new Set(who.map((p) => PLACE_SAY[p.at as Place]))]];
  return `${listed(who.map((p) => p.name))} ${one ? 'stays' : 'stay'} at ${listed(places)} for ${one ? 'a button' : 'their buttons'}, and no habit brings them here${at === 'field' ? `: ${more === 1 ? 'one more bowl' : `${spelt(more)} more bowls`} would be filled with ${one ? 'one' : spelt(who.length)} more` : ''}.`;
}

/** Something that can be done now about what a place has run out of: a deed, what it is called, and what anybody there could guess about it. */
export interface Remedy {
  key: string;
  args: Record<string, string>;
  say: string;
  guess: string;
  /** Of that what it takes, what is lost by it and until when, in a few words: it stays in sight where a phone has no room for the rest. */
  cost?: string;
  /** It is so already. */
  on?: true;
}
/** So many days before somebody has to go without it can be said who. */
const SOON = 5;
/** So few days are hardly worth the way. */
const BRIEF = 4;
/** Somebody who could go and see to it: whoever has nothing to do where they are, and then one of where there are most of them. */
function hand(s: Hamlet, to: Place, from: readonly (Place | '')[]): Person | undefined {
  // Whoever cannot stand somebody who is there would not stay.
  const odds = (p: Person) => Number(s.people.some((x) => x.id === p.hate && x.at === to));
  // Whoever has hardly any days left would only die there.
  const brief = (p: Person) => Number(p.till - s.day <= BRIEF);
  const can = (p: Person) => isAble(s, p) && !rooted(p) && p.name !== s.soul && mayStand(s, p, to);
  for (const at of from) {
    const all = s.people.filter((p) => p.at === at && can(p)).sort((a, b) => odds(a) - odds(b) || brief(a) - brief(b) || Number(a.kept) - Number(b.kept) || a.since - b.since || a.id - b.id);
    if (all[0]) return all[0];
  }
  return undefined;
}
/** What can be done about it by hand at this moment. Without grain that is never nothing: somebody goes without, and it can be said who. */
export function remedies(s: Hamlet, at: string, light: number, bleak: number): Remedy[] {
  if (!shortAt(s, at, light, bleak)) return [];
  const winter = season(s.day) === 3;
  const most = s.open.filter((x) => x !== 'edge' && x !== 'field' && x !== 'wood').sort((a, b) => working(s, b) - working(s, a)).filter((x) => working(s, x) > 1);
  const to: Place = at === 'wood' || winter ? 'wood' : 'field';
  // More than is eaten can be too little for the winter all the same.
  const early = at === 'field' && falls(s, light);
  const enough = at === 'field' && !winter && !early && outlook(s, 'grain', light, bleak).share >= 115;
  // Whoever is sent there while it lies only sits down with the others, and where a day off comes first it is not hands that are asked for.
  const rest = at === 'field' && helpsToLie(s, light);
  const p = enough || (to === 'field' && (rest || lies(s))) ? undefined : hand(s, to, to === 'wood' ? ['', 'field'] : ['', ...most, 'wood']);
  const left = !p || p.at === '' || (p.at === 'field' && winter) ? '' : ` There would be one less at ${PLACE_SAY[p.at]}.`;
  const sent: Remedy[] = p ? [{ key: 'put', args: { who: `p${p.id}`, to }, say: `send ${p.name} to ${PLACE_SAY[to]}`,
    guess: `${at === 'wood' ? (!winter ? 'What is cut now need not be cut in the snow.' : s.fuel < s.people.length * 7 ? 'What is cut today is burnt today.' : 'The pile would last for longer.') : winter ? 'Where nothing grows, three who look find enough for one.' : early ? 'What comes in now is there when it snows.' : 'What comes in is eaten on the same day.'}${left}`, ...(left && { cost: left.trim() }) }] : [];
  const all = [...(rest ? [lieDown(s, light)] : []), ...sent];
  // In autumn it can be said beforehand, and nobody has to go without bread altogether.
  if (early && season(s.day) === 2 && s.short.winter && s.grain >= s.people.length * 10 * LOW) return [...all, { key: 'thin', args: {}, say: 'thin soup, once it snows', guess: 'It lasts twice as long. Each day of it makes every one of them a day older, for as long as there would not be enough otherwise.', cost: 'Each day of it makes every one of them a day older.', ...(s.without.who === 'all' && { on: true as const }) }];
  // Nobody is told to go without while there is something for some days yet, unless somebody has been.
  const soon = outlook(s, 'grain', light, bleak).out;
  if (at !== 'field' || s.grain >= s.people.length * 10 * LOW || (s.grain >= s.people.length * 10 && (soon ?? Infinity) > SOON && s.without.who === '' && !s.without.hand)) return all;
  const old = eldest(s)!;
  const last = old.trait === 'goat' ? undefined : crafts(old.knows).find((c) => s.people.every((x) => x === old || !crafts(x.knows).includes(c)));
  return [...all,
    { key: 'without', args: { who: '@oldest' }, say: old.trait === 'goat' ? 'the goat goes without' : `${old.name} goes without`, ...(s.without.who !== 'all' && !faster(s) && (s.without.hand || old.trait === 'goat') && { on: true as const }),
      guess: old.trait === 'goat' ? 'It is the oldest, and eats the sacks.' : `The oldest. A day of it is as long as five${last ? `, and nobody else knows ${CRAFT_SAY[last]}` : ''}.`, cost: old.trait === 'goat' ? 'It eats the sacks.' : `A day of it is as long as five${last ? `, and nobody else knows ${CRAFT_SAY[last]}` : ''}.` },
    { key: 'without', args: { who: '@all' }, say: 'everybody, a little', guess: `Nobody dies of it at once. They all get old sooner, ${winter ? 'as long as the snow lies' : 'until there is some again'}.`, cost: `They all get old sooner, ${winter ? 'as long as the snow lies' : 'until there is some again'}.`, ...(s.without.who === 'all' && { on: true as const }) },
  ];
}
/** Whom it would cost more than the others, each of them by name, before anybody is told to go without: whoever is the last to know something, and whoever is not likely to get through it. */
export function risks(s: Hamlet, light: number, bleak: number): string {
  const all = s.people.filter((p) => fasts(s, p));
  const last = all.filter((p) => crafts(p.knows).some((c) => s.people.every((x) => x === p || !crafts(x.knows).includes(c))));
  const names = (who: readonly Person[]) => listed(who.map((p) => p.name));
  const o = outlook(s, 'grain', light, bleak);
  // What somebody is told holds until there is something over again, also when nobody goes without for some days yet. Whoever does not live to see that is not asked.
  const ends = all.filter((p) => p.till - s.day > (o.bare[0] ?? Infinity)).map((p) => ({ p, in: spent(s, p, o) }));
  const weak = ends.filter((x) => x.in !== undefined);
  const first = weak.filter((x) => x.in === Math.min(...weak.map((y) => y.in!))).map((x) => x.p);
  // Nobody is promised that they would: whoever is born or comes along meanwhile eats as well.
  const through = weak.length === 0 ? '' : weak.length * 2 <= ends.length ? `${names(weak.map((x) => x.p))} would hardly get through it.`
    : `${weak.length === ends.length ? 'Nobody' : 'Hardly anybody'} would get through all of it${first.length < FEW ? `, and ${names(first)} least of all` : ''}.`;
  return [last.length > 0 && `Nobody else knows what ${names(last)} ${last.length === 1 ? 'knows' : 'know'}.`, through].filter(Boolean).join(' ');
}
