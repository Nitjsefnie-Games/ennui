import { lonely, sitting, ways } from './between.ts';
import { helpsToLie, kept, lieDown, lies, withRests } from './fallow.ts';
import { custom, folk, HANDFUL, isAble, kinOut, mayStand, MOST, PLACE_SAY, rooted, season, spelt, WALK, type Hamlet, type Person, type Place } from './rules.ts';
import type { Ease } from '../../core/types.ts';
import { remedies, type Remedy } from './short.ts';
import { empty, isFewer, later, moved, table } from './table.ts';

/** From so few on somebody comes by every day, and there are hardly ever fewer. */
const LEAST = 4;
/** It is over once there is one more of them than there were at the fewest, or there have been as many for so many days. */
const STILL = 8;
/** What is further off than that is no news today. */
const SOON = 36;
/** For as long as they are getting fewer and fewer: in how many days there are only `LEAST` of them left, if it goes on as it has since there were the most of them. */
export function wanes(s: Hamlet): number | undefined {
  const [n, { most }] = [folk(s), s];
  if (!isFewer(s) || n <= LEAST || n > most.low.n || s.day - most.low.day > STILL) return undefined;
  const days = Math.ceil(((s.day - most.day) * (n - LEAST)) / (most.n - n));
  return days <= SOON ? days : undefined;
}

/** So many are sent to the Field at most, and whoever has fewer days than that would hardly get there, or come back from the Edge. */
const [MANY, SPAN, THERE] = [4, 4, 8];
export interface Help {
  to: 'field' | 'edge';
  /** Who should go, the first one first. */
  who: readonly Person[];
  /** How many bowls are filled then, with everybody in the Field who should be, also by next year. */
  full?: number;
}
/** How many are filled this year and by the next. */
const bowls = (s: Hamlet, light: number): number => Math.min(table(s, light).full, later(s, light).full);
/** Who could go there, and has some days left for it: whoever has nothing to do, then whoever would like to, then whoever is missed least where they are. */
export function spared(s: Hamlet, to: Place, days = SPAN): Person[] {
  const at = (x: Place | '') => s.people.filter((p) => p.at === x && isAble(s, p)).length;
  return s.people.filter((p) => p.at !== to && isAble(s, p) && p.trait !== 'goat' && !rooted(p) && p.name !== s.soul && p.till - s.day > days && mayStand(s, p, to))
    .sort((a, b) => Number(a.at !== '') - Number(b.at !== '') || Number(b.wish === to) - Number(a.wish === to) || Number(a.kept) - Number(b.kept) || at(b.at) - at(a.at) || b.till - a.till || a.id - b.id);
}
/**
 * What helps, the most helpful first. In 36 villages of fourteen saves, with their habits, with 7.9 of them on average and nine chances each, there were 8.0 and 8.3 in the two years after that, and with all of this done on the first day 10.7 and 9.2. Done whenever it stands there it stays at 11.
 * Whoever goes to the Edge and finds others who have been getting fewer as well does the most in one go (1.1 more over the first year). Then it is bread: whoever would like to be in the Field brings in more and is not taken away by a kind habit, so they go first.
 */
export function helps(s: Hamlet, light: number): Help[] {
  const all = spared(s, 'field');
  const full = (n: number) => bowls(moved(s, all.slice(0, n), 'field'), light);
  let [n, most] = [0, full(0)];
  // With one over somebody thinks of a child.
  for (let i = 1; i <= Math.min(MANY, all.length) && most <= s.people.length; i++) if (full(i) > most) [n, most] = [i, full(i)];
  const field: Help[] = n > 0 ? [{ to: 'field', who: all.slice(0, n), full: most }] : [];
  const kin = kinOut(s);
  // Of that nobody is told who has not seen it happen, but for whom all of them are waiting out there.
  const walks = !s.people.some((p) => p.at === 'edge') && s.people.length < MOST && (kin || (n === 0 && (custom(s, 'post') || (s.people.length < HANDFUL && s.told.met))));
  const walker = walks ? spared(s, 'edge', THERE).sort((a, b) => Number(a.at === 'field') - Number(b.at === 'field') || a.knows - b.knows)[0] : undefined;
  return [...(walker ? [{ to: 'edge' as const, who: [walker] }] : []), ...field];
}

/** Whether more bowls would be filled with more of them in the Field, also where the soil gets worse under those who are there: whoever hears of the one has to hear of the other. */
export const wantsHands = (s: Hamlet, light = 700): boolean => empty(s, light) > 0 && helps(s, light).some((x) => x.to === 'field');
/** How many bowls are filled, and next year as well where the soil wears out over it. */
function filled(s: Hamlet, light: number): string {
  const [mouths, now, next] = [s.people.length, table(s, light).full, later(s, light).full];
  const [of, wears, goat] = [`of ${spelt(mouths)} bowls`, next < now, mouths > folk(s) ? ', the goat’s among them' : ''];
  if (Math.min(now, next) > mouths) return `every bowl is filled, and ${Math.min(now, next) - mouths === 1 ? 'one is' : `${spelt(Math.min(now, next) - mouths)} are`} over`;
  if (Math.min(now, next) === mouths) return `${wears ? 'next year ' : ''}no bowl is over for a child`;
  if (now >= mouths) return `every bowl is filled, and next year ${spelt(next)} ${of}, since the soil wears out`;
  return `${now === 0 ? 'none' : spelt(now)} ${of} ${now <= 1 ? 'is' : 'are'} filled${wears ? `, and next year ${spelt(next)}, since the soil wears out` : now > 0 ? goat : ''}`;
}
/** The same by itself. */
const sayFilled = (s: Hamlet, light: number): string => `Now ${filled(s, light)}.`;
/** Whether it is couples that they lack most: then more hands for the Field are no advice beside that. */
const lacksPairs = (s: Hamlet): boolean => s.plight?.why === 'apart' && !s.plight.done;
/** How it stands with the bread, for whoever has pressed that they are fewer: how many dig, how many bowls that fills, and what more of them there would come to. */
export const sayBowls = (s: Hamlet, light: number): string => { const field = lacksPairs(s) ? undefined : helps(s, light).find((x) => x.to === 'field'); return field ? sayDig(s, light, field) : sayFilled(s, light); };
/** The same with how many dig, and how many it would be by next year with more of them. */
function sayDig(s: Hamlet, light: number, { who, full }: Help): string {
  const [dig, over] = [s.people.filter((p) => p.at === 'field' && isAble(s, p)).length, full! - s.people.length];
  // It is one of the two that it wants more, and that is the one that is said.
  const [lie, rest] = [helpsToLie(s, light), withRests(s, light)];
  const more = bowls(s, light) >= s.people.length ? `${spelt(over)} would be` : `it would be ${over < 0 ? spelt(full!) : `all of them${over > 0 ? `, and ${spelt(over)} over` : ''}`}`;
  return `${lies(s) ? 'The Field lies' : dig === 0 ? 'Nobody digs' : `${big(dig)} ${dig === 1 ? 'digs' : 'dig'}`}, and ${filled(s, light)}. ${lie || lies(s) ? (!lie || rest <= bowls(s, light) ? '' : `${kept(s) ? 'Said in other words' : 'With a day to itself whenever the soil begins to give less'} it would be ${rest >= s.people.length ? 'all of them' : spelt(rest)}.`) : `With ${spelt(who.length)} more in the Field ${more}${season(s.day) === 3 ? ', once the snow goes' : ''}.`}`;
}
/** What comes of going to the Edge once the post is found, and for as long as there are few of them: by the time that somebody is back there may be more. */
export const comesBack = (s: Hamlet): string => (custom(s, 'post') ? 'Whoever goes out there comes back with somebody.' : `Whoever goes out there comes back with somebody, if there are still fewer than ${spelt(HANDFUL)} of them by then.`);
const big = (n: number): string => spelt(n).replace(/^./, (x) => x.toUpperCase());
export const inDays = (days: number): string => (days === 1 ? 'a day' : `${spelt(days)} days`);
/** What becomes of them if it goes on like that, for whoever has pressed what the page says. */
export const sayRate = (days: number): string => `At this rate it is ${spelt(LEAST)} in ${inDays(days)}.`;
/** What can be pressed for it, one of them at a time, and which of it is up to whoever presses. */
export function sends(s: Hamlet, light: number, ennui = 0): Remedy[] {
  if (!isFewer(s) && !s.plight) return [];
  const two = lonely(s, light);
  const pairs = two ? ways(s, ...two, light, ennui) : [];
  const hands = helps(s, light).sort((a, b) => (s.plight?.why === 'bread' ? Number(b.to === 'field') - Number(a.to === 'field') : 0)).map(({ to, who: [p, ...more], full }) => ({ key: 'put', args: { who: `p${p!.id}`, to }, say: `send ${p!.name} to ${to === 'field' ? 'the Field' : 'the Edge'}`,
      guess: to === 'edge' ? `It takes ${spelt(WALK)} days, and nobody can be called back. ${kinOut(s) ? 'Whoever comes along comes hungry.' : comesBack(s)}`
        : `Children are born while a bowl is over. ${full! > s.people.length ? `With ${more.length === 0 ? 'one more there' : `${spelt(more.length + 1)} more there, and ${p!.name} is one of them,`} it would be${season(s.day) === 3 ? ', once the snow goes' : ''}.` : 'It would be nearer to that.'}`, ...(to === 'edge' && { cost: `${big(WALK)} days, and nobody can be called back.` }) }));
  // There is room for three, and what they lack most comes first.
  return (lacksPairs(s) && pairs.length > 0 ? pairs : [...(helpsToLie(s, light) ? [lieDown(s, light), ...hands.filter((x) => x.args.to !== 'field')] : hands), ...pairs]).slice(0, 3);
}

/** Said of whoever has just been sent somewhere. */
export const sayWent = ({ name }: Pick<Person, 'name'>, to: Place): string => `${name} has gone to ${PLACE_SAY[to]}.`;
/** What a hand can do now about what is lacking there: first what stands behind the bowls, and then those whom the place itself names. A candle is only offered to somebody who can pay for it (`ennui`), and who is to go without is asked on the page alone. */
export function eases(s: Hamlet, at: string, light: number, bleak: number, ennui = 0): Ease[] {
  const all = [...(at === 'field' ? sends(s, light, ennui) : []), ...remedies(s, at, light, bleak)].flatMap(({ key, args, say, guess }) => {
    const by = (id: string | undefined) => s.people.find((x) => `p${x.id}` === id);
    const [p, other] = [by(args.who), by(args.with ?? args.to?.replace(/^@by-/, ''))];
    if (key === 'candle' && p && other) return ennui < sitting(s) ? [] : [{ key, args, say, guess, done: `${p.name} and ${other.name} go home together.` }];
    if (key === 'lie') return [{ key, args, say, guess, done: 'The Field lies.' }];
    return key === 'put' && p ? [{ key, args, say, guess, done: sayWent(p, (other?.at ?? args.to) as Place) }] : [];
  });
  return all.filter((x, i) => all.findIndex((y) => y.key === x.key && y.args.to === x.args.to) === i);
}
