import type { Beside, Lived, Tick } from '../../core/types.ts';
import { changesOf, readingOf, wallWith } from './deal.ts';
import { asked, effect, holds, live, STEP, type Card, type Evening } from './hour.ts';
import { refuses } from './own.ts';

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

/** So many things that led nowhere, and it comes. After so many it looks at something. */
export const COMES = 3;
export const LOOKS = 6;
/** What it does once so many things have been tried. The last of them may still be it. */
export const foxAt = (tried: number): 'away' | 'sits' | 'looks' => (tried > LOOKS ? 'looks' : tried > COMES ? 'sits' : 'away');
/** What a change to a card is about: another number is no other thing. */
export const aboutOf = (id: number, key: string): string => `${id} ${key.startsWith('>') ? key : key.replace(/\.[^.]*$/, '')}`;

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
