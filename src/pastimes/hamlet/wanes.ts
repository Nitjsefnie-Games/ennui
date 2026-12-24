import { folk, HANDFUL, isAble, mayStand, rooted, season, soilGoes, spelt, type Hamlet, type Person, type Place } from './rules.ts';
import type { Remedy } from './short.ts';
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

/** So many are sent to the Field at most, and so many bowls have to be over for it to be worth a child or two. */
const [MANY, OVER] = [4, 2];
/** Whoever has fewer days than that would hardly get there. */
const SPAN = 4;
export interface Help {
  to: 'field' | 'edge';
  /** Who should go, the first one first. */
  who: readonly Person[];
  /** Whether a bowl is over then. */
  over: boolean;
}
/**
 * What helps most, and that is bread: in 69 villages of three saves that were getting fewer, each lived on for a year without habits, there were 5.3, 5.3 and 6.2 of them on average, and with two more in the Field 6.1, 9.4 and 6.7.
 * One alone, or somebody who goes and brings a stranger from the Edge, made half of that at most. Where there is bread enough it is the Edge all the same.
 */
export function helps(s: Hamlet, light: number): Help | undefined {
  const at = (x: Place | '') => s.people.filter((p) => p.at === x && isAble(s, p)).length;
  const fit = (to: Place) => s.people.filter((p) => p.at !== to && isAble(s, p) && !rooted(p) && p.name !== s.soul && p.till - s.day > SPAN && mayStand(s, p, to))
    // Whoever has nothing to do, then whoever is missed least where they are.
    .sort((a, b) => Number(a.at !== '') - Number(b.at !== '') || Number(a.kept) - Number(b.kept) || at(b.at) - at(a.at) || b.till - a.till || a.id - b.id);
  const all = fit('field');
  const full = (n: number) => { const there = moved(s, all.slice(0, n), 'field'); return Math.min(table(there, light).full, later(there, light).full); };
  let [n, most] = [0, full(0)];
  for (let i = 1; i <= Math.min(MANY, all.length) && most < s.people.length + OVER; i++) if (full(i) > most) [n, most] = [i, full(i)];
  if (n > 0) return { to: 'field', who: all.slice(0, n), over: most > s.people.length };
  // Of that nobody is told who has not seen it happen.
  const walker = folk(s) < HANDFUL && s.told.met ? fit('edge').sort((a, b) => a.knows - b.knows)[0] : undefined;
  return walker && { to: 'edge', who: [walker], over: false };
}

/** Whether more bowls would be filled with more of them in the Field, also where the soil gets worse under those who are there: whoever hears of the one has to hear of the other. */
export const wantsHands = (s: Hamlet, light = 700): boolean => empty(s, light) > 0 && helps(s, light)?.to === 'field';
/** What helps most, in a sentence, where anything does. */
export function sayHelp(s: Hamlet, light: number): string {
  const help = helps(s, light);
  return !help ? '' : help.to === 'edge' ? 'Somebody who goes to the Edge and brings somebody back would help most.' : `${help.who.length === 1 ? 'One' : spelt(help.who.length).replace(/^./, (x) => x.toUpperCase())} more in the Field would help most${soilGoes(s).six < 0 && season(s.day) !== 3 ? ', worn soil and all' : ''}.`;
}
const heads = (s: Hamlet): string => `${spelt(folk(s)).replace(/^./, (x) => x.toUpperCase())} of them`;
const inDays = (days: number): string => (days === 1 ? 'a day' : `${spelt(days)} days`);
/** What becomes of them if it goes on like that, for whoever has pressed what the page says. */
export const sayRate = (days: number): string => `At this rate it is ${spelt(LEAST)} in ${inDays(days)}.`;
/** On the page, for as long as it goes on: what they are fewer for, and what helps, since a phone has room for three lines or four. Where a habit is `named` for it that takes the place of what they died of, which stands behind the press. */
export const sayWanes = (s: Hamlet, light: number, named = false): string => `${sayFewer(s, named)} ${sayHelp(s, light)}`.trim();
/** The same where something else is lacking as well and leads to what can be done about it. */
export const sayFewer = (s: Hamlet, named = false): string => `${heads(s)}, and there were ${spelt(s.most.n)}.${named ? '' : ` ${because(s) || 'Why?'}`}`;

/** What can be pressed for it: one of them at a time. */
export function sends(s: Hamlet, light: number): Remedy[] {
  const help = wanes(s) === undefined ? undefined : helps(s, light);
  if (!help) return [];
  const [p, n] = [help.who[0]!, help.who.length];
  const place = help.to === 'field' ? 'the Field' : 'the Edge';
  return [{ key: 'put', args: { who: `p${p.id}`, to: help.to }, say: `send ${p.name} to ${place}`,
    guess: help.to === 'edge' ? 'There are so few of them that whoever goes out there comes back with somebody.'
      : `Children are born while a bowl is over. ${help.over ? `With ${n === 1 ? 'one more there' : `${spelt(n)} more there, and ${p.name} is one of them,`} it would be${season(s.day) === 3 ? ', once the snow goes' : ''}.` : 'It would be nearer to that.'}` }];
}
