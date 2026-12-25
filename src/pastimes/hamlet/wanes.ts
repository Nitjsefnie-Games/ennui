import { breadIn, custom, folk, HANDFUL, isAble, isHeld, kin, kinOut, mayStand, MOST, PLACE_SAY, rooted, season, spelt, suits, WALK, type Hamlet, type Person, type Place } from './rules.ts';
import type { Ease } from '../../core/types.ts';
import { remedies, type Remedy } from './short.ts';
import { because } from './since.ts';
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
/**
 * What helps, the most helpful first. In 36 villages of fourteen saves, with their habits, with 7.9 of them on average and nine chances each, there were 8.0 and 8.3 in the two years after that, and with all of this done on the first day 10.7 and 9.2. Done whenever it stands there it stays at 11.
 * Whoever goes to the Edge and finds others who have been getting fewer as well does the most in one go (1.1 more over the first year). Then it is bread: whoever would like to be in the Field brings in more and is not taken away by a kind habit, so they go first.
 */
export function helps(s: Hamlet, light: number): Help[] {
  const at = (x: Place | '') => s.people.filter((p) => p.at === x && isAble(s, p)).length;
  const fit = (to: Place, days: number) => s.people.filter((p) => p.at !== to && isAble(s, p) && p.trait !== 'goat' && !rooted(p) && p.name !== s.soul && p.till - s.day > days && mayStand(s, p, to))
    // Whoever has nothing to do, then whoever is missed least where they are.
    .sort((a, b) => Number(a.at !== '') - Number(b.at !== '') || Number(b.wish === to) - Number(a.wish === to) || Number(a.kept) - Number(b.kept) || at(b.at) - at(a.at) || b.till - a.till || a.id - b.id);
  const all = fit('field', SPAN);
  const full = (n: number) => bowls(moved(s, all.slice(0, n), 'field'), light);
  let [n, most] = [0, full(0)];
  // With one over somebody thinks of a child.
  for (let i = 1; i <= Math.min(MANY, all.length) && most <= s.people.length; i++) if (full(i) > most) [n, most] = [i, full(i)];
  const field: Help[] = n > 0 ? [{ to: 'field', who: all.slice(0, n), full: most }] : [];
  const kin = kinOut(s);
  // Of that nobody is told who has not seen it happen, but for whom all of them are waiting out there.
  const walks = !s.people.some((p) => p.at === 'edge') && s.people.length < MOST && (kin || (n === 0 && (custom(s, 'post') || (s.people.length < HANDFUL && s.told.met))));
  const walker = walks ? fit('edge', THERE).sort((a, b) => Number(a.at === 'field') - Number(b.at === 'field') || a.knows - b.knows)[0] : undefined;
  return [...(walker ? [{ to: 'edge' as const, who: [walker] }] : []), ...field];
}

/**
 * Why there are still so many fewer of them, where nobody has gone for a while: they have been told that there are too many of them (`mouths`), nobody goes home with anybody (`apart`), there is not bread enough for a child (`bread`), or it only
 * takes its time (`soon`). It is what is so today, and not what they were lost to.
 */
export function few(s: Hamlet, light = 700): 'mouths' | 'bread' | 'apart' | 'soon' | undefined {
  if (!isFewer(s) || wanes(s) !== undefined) return undefined;
  const none = table(s, light).full <= s.people.length;
  if (none && s.hunger.why === 'mouths') return 'mouths';
  if (breadIn(s, light) !== 0) return 'bread';
  return !s.people.some((p) => p.love !== 0) ? 'apart' : none && wantsHands(s, light) ? 'bread' : 'soon';
}
/** Whoever could be put beside somebody, so that the two of them would go home together: those who have the most time left for it. */
export function match(s: Hamlet): { who: Person; to: Place; with: Person } | undefined {
  const all = s.people.filter((p) => p.trait !== 'goat' && p.at !== '' && p.at !== 'edge' && p.love === 0 && p.hate === 0 && isAble(s, p) && p.name !== s.soul && p.till - s.day > SPAN);
  const left = (p: Person) => p.till - s.day;
  let best: { who: Person; to: Place; with: Person; days: number } | undefined;
  for (const who of all) for (const other of all) {
    const days = Math.min(left(who), left(other)) - Number(isHeld(s, who));
    if (who.id === other.id || kin(who, other) || !suits(who, other) || rooted(who) || (best && best.days >= days)) continue;
    // They stand side by side already, and there is nothing to be done but to wait: better that than another one torn from their place.
    if (who.at === other.at) return undefined;
    if (mayStand(s, who, other.at as Place)) best = { who, to: other.at as Place, with: other, days };
  }
  return best;
}
/** The same in a sentence, and what would help. */
export function sayFew(s: Hamlet, light: number): string {
  const help = sayHelp(s, light);
  switch (few(s, light)) {
    case 'mouths': return `Nobody has a child until a bowl is over, since you had said that there are too many of them. ${help}`.trim();
    case 'bread': return isBowls(help) ? help : `${sayBread(s, light)} ${help}`.trim();
    case 'apart': { const two = match(s); return `There is bread for a child, and no two of them go home together. ${two ? `${two.who.name} and ${two.with.name} have nobody, and never meet.` : help}`.trim(); }
    case 'soon': return help || 'It takes its time.';
    default: return '';
  }
}
/** Until when it takes, where nothing more can be done about the bread. */
function sayBread(s: Hamlet, light: number): string {
  const days = breadIn(s, light);
  return days === 0 ? '' : days === undefined ? 'There is not bread enough for a child.' : `There will be bread for a child in ${inDays(days)} or so.`;
}

/** Whether more bowls would be filled with more of them in the Field, also where the soil gets worse under those who are there: whoever hears of the one has to hear of the other. */
export const wantsHands = (s: Hamlet, light = 700): boolean => empty(s, light) > 0 && helps(s, light).some((x) => x.to === 'field');
/** What helps most, in a sentence, or who is seeing to it, and until when. */
export function sayHelp(s: Hamlet, light: number): string {
  const out = s.people.find((p) => p.at === 'edge' && p.seeks);
  if (out) return `${out.name} has gone to the Edge, and is back in ${inDays(Math.max(1, WALK - (s.day - out.since)))}.`;
  const [help] = helps(s, light);
  return !help ? '' : help.to === 'field' ? sayDig(s, light, help) : kinOut(s) ? 'Others out there are getting fewer as well. Somebody could go to the Edge and ask.' : 'Somebody who goes to the Edge and brings somebody back would help most.';
}
/** Whether that says how many bowls are filled, which nobody has to read twice. */
export const isBowls = (help: string): boolean => /bowls? (is|are) filled|no bowl is over/.test(help);
/** How many bowls are filled, and next year as well where the soil wears out over it. */
function filled(s: Hamlet, light: number): string {
  const [mouths, now, next] = [s.people.length, table(s, light).full, later(s, light).full];
  const [of, wears, goat] = [`of ${spelt(mouths)} bowls`, next < now, mouths > folk(s) ? ', the goat’s among them' : ''];
  if (Math.min(now, next) > mouths) return `every bowl is filled, and ${Math.min(now, next) - mouths === 1 ? 'one is' : `${spelt(Math.min(now, next) - mouths)} are`} over`;
  if (Math.min(now, next) === mouths) return `${wears ? 'next year ' : ''}no bowl is over for a child`;
  if (now >= mouths) return `every bowl is filled, and next year ${spelt(next)} ${of}, since the soil wears out`;
  return `${now === 0 ? 'none' : spelt(now)} ${of} ${now <= 1 ? 'is' : 'are'} filled${wears ? `, and next year ${spelt(next)}, since the soil wears out` : now > 0 ? goat : ''}`;
}
/** The same by itself, beside what was so in all the days before. */
export const sayFilled = (s: Hamlet, light: number): string => `Now ${filled(s, light)}.`;
/** The same with how many dig, and how many it would be by next year with more of them. */
function sayDig(s: Hamlet, light: number, { who, full }: Help): string {
  const [dig, over] = [s.people.filter((p) => p.at === 'field' && isAble(s, p)).length, full! - s.people.length];
  const more = bowls(s, light) >= s.people.length ? `${spelt(over)} would be` : `it would be ${over < 0 ? spelt(full!) : `all of them${over > 0 ? `, and ${spelt(over)} over` : ''}`}`;
  return `${dig === 0 ? 'Nobody digs' : `${big(dig)} ${dig === 1 ? 'digs' : 'dig'}`}, and ${filled(s, light)}. With ${spelt(who.length)} more in the Field ${more}${season(s.day) === 3 ? ', once the snow goes' : ''}.`;
}
/** What comes of going to the Edge once the post is found, and for as long as there are few of them: by the time that somebody is back there may be more. */
export const comesBack = (s: Hamlet): string => (custom(s, 'post') ? 'Whoever goes out there comes back with somebody.' : `Whoever goes out there comes back with somebody, if there are still fewer than ${spelt(HANDFUL)} of them by then.`);
const big = (n: number): string => spelt(n).replace(/^./, (x) => x.toUpperCase());
const heads = (s: Hamlet): string => `${big(folk(s))} of them`;
const inDays = (days: number): string => (days === 1 ? 'a day' : `${spelt(days)} days`);
/** What becomes of them if it goes on like that, for whoever has pressed what the page says. */
export const sayRate = (days: number): string => `At this rate it is ${spelt(LEAST)} in ${inDays(days)}.`;
/**
 * On the page, for as long as it goes on: what they are fewer for, and what helps, since a phone has room for three lines or four. The bowls say what they are fewer for as well, and where a habit is `named` for it that does: what they died of stands
 * behind the press then.
 */
export const sayWanes = (s: Hamlet, light: number, named = false): string => `${sayFewer(s, named || isBowls(sayHelp(s, light)))} ${sayHelp(s, light) || sayBread(s, light)}`.trim();
/** The same where something else is lacking as well and leads to what can be done about it. */
export const sayFewer = (s: Hamlet, named = false): string => `${heads(s)}, and there were ${spelt(s.most.n)}.${named ? '' : ` ${because(s) || 'Why?'}`}`;

/** What can be pressed for it, one of them at a time, and which of it is up to whoever presses. */
export function sends(s: Hamlet, light: number): Remedy[] {
  const why = few(s, light);
  if (why === undefined && wanes(s) === undefined) return [];
  const two = why === 'apart' ? match(s) : undefined;
  return [...(two ? [{ key: 'put', args: { who: `p${two.who.id}`, to: two.to }, say: `send ${two.who.name} to ${PLACE_SAY[two.to]}`, guess: `${two.with.name} is there. Nobody has ever gone home with somebody whom they never meet.` }] : []),
    ...helps(s, light).filter((x) => !two || x.to === 'edge').map(({ to, who: [p, ...more], full }) => ({ key: 'put', args: { who: `p${p!.id}`, to }, say: `send ${p!.name} to ${to === 'field' ? 'the Field' : 'the Edge'}`,
      guess: to === 'edge' ? (kinOut(s) ? 'It takes some days. Whoever comes along comes hungry.' : comesBack(s))
        : `Children are born while a bowl is over. ${full! > s.people.length ? `With ${more.length === 0 ? 'one more there' : `${spelt(more.length + 1)} more there, and ${p!.name} is one of them,`} it would be${season(s.day) === 3 ? ', once the snow goes' : ''}.` : 'It would be nearer to that.'}` }))];
}

/** Said of whoever has just been sent somewhere. */
export const sayWent = ({ name }: Pick<Person, 'name'>, to: Place): string => `${name} has gone to ${PLACE_SAY[to]}.`;
/** Whom a hand can send somewhere now about what is lacking there: first those who stand behind the bowls, and then those whom the place itself names. Who is to go without is asked on the page alone. */
export function eases(s: Hamlet, at: string, light: number, bleak: number): Ease[] {
  const all = [...(at === 'field' ? sends(s, light) : []), ...remedies(s, at, light, bleak)].flatMap(({ key, args, say, guess }) => {
    const p = key === 'put' && s.people.find((x) => `p${x.id}` === args.who);
    return p ? [{ key, args, say, guess, done: sayWent(p, args.to as Place) }] : [];
  });
  return all.filter((x, i) => all.findIndex((y) => y.args.to === x.args.to) === i);
}
