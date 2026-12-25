import type { Beside, Lived, Tick } from '../../core/types.ts';
import { changesOf, readingOf, wallWith, waysOf, type Way } from './deal.ts';
import { asked, does, effect, glance, holds, live, STEP, withWay, type Card, type Evening } from './hour.ts';
import { refuses } from './own.ts';
import { tries, UNREAD, type Understudy } from './rules.ts';

/**
 * Where to look, for somebody who has tried several things that led nowhere: the fox, who likes it dark as well, sits down on the picture at the minute with which it would begin. Later it looks at what decides it there.
 * It never says on which card, nor with which number.
 */
export interface Spot {
  at: Tick;
  /** What decides it: one of the four things that a card can ask about, or that it waits for something else. */
  on: 'wick' | 'wax' | 'stale' | 'force' | 'when';
  /** The evening of the book on which it sits, where nothing gets past that. */
  page?: number;
}

/** So many things that led nowhere, and it comes. After so many what has been tried for nothing is grey, whatever its number, and after so many it looks at something. */
export const COMES = 3;
export const GREYS = 4;
export const LOOKS = 6;
/** After so many it turns over a page of their book, and another one after so many more: whatever comes of a card is seen on that before they see it. */
const TURNS = 7;
const MORE = 2;
export const turnedBy = (tried: number): number => Math.max(0, Math.ceil((tried - TURNS) / MORE));
/** What it does once so many things have been tried. The last of them may still be it. */
export const foxAt = (tried: number): 'away' | 'sits' | 'looks' => (tried > LOOKS ? 'looks' : tried > COMES ? 'sits' : 'away');
/** What a change to a card is about: another number is no other thing. */
export const aboutOf = (id: number, key: string): string => `${id} ${key.startsWith('>') ? key : key.replace(/\.[^.]*$/, '')}`;

/** The evenings that can be in the way of a card, as far as the player knows them. Whoever has a card in their own hand can have it tried on fewer of them. */
export const inTheWay = (s: Pick<Understudy, 'book' | 'unread' | 'pens' | 'doubt'>): Evening[] => s.book.filter((e, i) => i >= tries(s, s.pens > 0) && !(s.unread && e.n === UNREAD));
/** The page that is turned over next, of those that do not lie open: the one that shows up what hangs there, or the one on which the fox sits, or the latest. Never the one that nobody has shown to the player. */
export function toTurn({ book, unread }: Pick<Understudy, 'book' | 'unread'>, isOpen: (i: number) => boolean, showsUp: (e: Evening) => boolean, sits?: number): number | undefined {
  const shut = book.map((_, i) => i).filter((i) => !isOpen(i) && !(unread && book[i]!.n === UNREAD)).reverse();
  return shut.find((i) => showsUp(book[i]!)) ?? shut.find((i) => i === sits) ?? shut[0];
}

/** Which of the things that have been tried on a card do nothing for tonight with any number, or are shown up by one of these evenings with each that does. */
export function hopeless(beside: Beside, e: Evening, book: readonly Evening[], wall: readonly Card[], h: Card, tried: ReadonlySet<string>): ReadonlySet<string> {
  const good = (w: Way) => {
    const on = withWay(wall, h.id, w.draft);
    const gets = (x: Evening) => { const was = live(beside, x, wall); return { was, night: glance(beside, x, wall, on, was) }; };
    const tonight = gets(e);
    return does(e.goal, effect(tonight.was, tonight.night)) && book.every((x) => { const { was, night } = gets(x); return holds(was, night); });
  };
  const ways = waysOf(beside, e, wall, h);
  return new Set([...tried].filter((what) => { const these = ways.filter((w) => aboutOf(h.id, w.key) === what); return these.length > 0 && !these.some(good); }));
}

/** The last of these before it goes dark, or the first of them. */
const lastBefore = (all: readonly Tick[], dark: Tick): Tick | undefined => all.findLast((t) => t <= dark + STEP) ?? all[0];

/** When the change to a card has begun to matter on an evening, for the darkness (or, where it is to burn, the light) that is wanted of it. Of two cards it is the one that has not been changed yet. */
export function spotOf(beside: Beside, e: Evening, wall: readonly Card[], id: number, key: string, changed: readonly number[] = []): Spot | undefined {
  const both = changesOf(id, key);
  const first = both.find((x) => !changed.includes(x.id)) ?? both[0]!;
  const h = wall.find((c) => c.id === first.id)!;
  const on = wallWith(beside, e, wall, id, key);
  if (!on) return undefined;
  const [was, night] = [live(beside, e, wall), live(beside, e, wall, on)];
  const { spans, outs: out, lit } = effect(was, night);
  const { kind, at, to } = e.goal;
  const starts = kind === 'burn' ? lit.filter(([a, b]) => a <= at && b >= to).map(([a]) => a)
    : kind === 'seen' ? [...out, ...spans.map(([a]) => a)].filter((t) => t < to && (t >= at || spans.some(([a, b]) => a === t && b > at)))
    : kind === 'stay' || kind === 'two' ? spans.filter(([a, b]) => a <= at && b > at).map(([a]) => a)
    : spans.toSorted((a, b) => b[1] - b[0] - (a[1] - a[0])).slice(0, 1).map(([a]) => a);
  const dark = Math.min(...(starts.length > 0 ? starts : [...out, ...spans.map(([a]) => a)]));
  if (dark === Infinity) return undefined;
  const next = on.find((c) => c.id === h.id)!;
  // The last no before it is what it comes of. Where the card says yes to more, or waits for something else, it is what is done otherwise.
  const noes = first.key.startsWith('>') ? [] : asked(night, next).filter((saw) => refuses(next, saw) && !refuses(h, saw)).map((saw) => saw.at);
  const did = (n: Lived) => n.calls.filter((c) => c.h === h.id && c.did.length > 0).map((c) => c.at - n.from);
  const [before, after] = [did(was), did(night)];
  const from = lastBefore(noes.length > 0 ? noes : [...before.filter((t) => !after.includes(t)), ...after.filter((t) => !before.includes(t))].sort((x, y) => x - y), dark);
  return from === undefined ? undefined : { at: from, on: readingOf(first.key, h) as Spot['on'] };
}

/** The same on the page of their book that shows a card up, for an evening on which there is nothing to be done. */
export function spotIn(beside: Beside, book: readonly Evening[], e: Evening, wall: readonly Card[], id: number, key: string): Spot | undefined {
  const page = book.findIndex((x) => { const on = wallWith(beside, x, wall, id, key); return !!on && !holds(live(beside, x, wall), live(beside, x, wall, on)); });
  const is = page < 0 ? undefined : spotOf(beside, { ...book[page]!, goal: { ...e.goal, kind: 'dark' } }, wall, id, key);
  return is && { ...is, page };
}

const LOOKS_AT: Readonly<Record<Spot['on'], string>> = {
  wick: 'and looks at the wick', wax: 'and looks at the tallow', stale: 'and holds its breath', force: 'and has its ears flat, as after a draught', when: 'and waits for something',
};
export const saySpot = ({ on }: Spot, who: string, minute: string, looks: boolean): string => `${who} sits at ${minute}${looks && LOOKS_AT[on] ? `, ${LOOKS_AT[on]}` : ''}.`;
