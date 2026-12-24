import type { Beside } from '../../core/types.ts';
import { waysOf } from './deal.ts';
import { glance, grown, holds, SPAN, withWay, type Card, type Evening, type Glance } from './hour.ts';

/** They have been fooled, and think about it: every way to write that card anew, and every card that could be put beside it. */
export interface Writing {
  /** The card that gave way. */
  id: number;
  /** What it is tried on: their book, and some evenings more, or their wall might go dark by itself. */
  on: Evening[];
  at: number;
  best: { gain: number; card: Card } | null;
}

/** So many cards fit on their nails. */
const NAILS = 6;
/** What makes everything worse than this is not hung up, harmless or not. */
const WORSE = -5;

const cardsOf = ({ when, ifs, dos }: Card) => JSON.stringify([when.key, ifs, dos.map((d) => d.key)]);
const brightness = (night: Glance) => { const all = night.fared.ember!; return all.reduce((a, b) => a + b, 0) / all.length; };

/** Everything they could write. */
function drafts(beside: Beside, { id, on }: Writing, wall: readonly Card[]): Card[] {
  const e = on[0]!;
  const own = wall.find((h) => h.id === id)!;
  const ways = waysOf(beside, e, wall, own);
  const changed = ways.map((w): Card => ({ ...w.draft, id }));
  if (wall.length >= NAILS) return changed;
  const whens = [...new Set([...wall.map((h) => h.when.key), ...ways.filter((w) => w.card === 0).map((w) => w.draft.when.key)])];
  const deeds = [...new Set(wall.flatMap((h) => h.dos.map((d) => d.key)))];
  const next = Math.max(...wall.map((h) => h.id)) + 1;
  const more = whens.flatMap((key) => deeds.map((does): Card => ({ id: next, name: '', when: { p: 'ember', key }, ifs: [], dos: [{ p: 'ember', key: does, args: {} }] })));
  return [...changed, ...more.filter((c) => !wall.some((h) => h.when.key === c.when.key && h.dos.some((d) => d.key === c.dos[0]!.key)))];
}
export const hung = (wall: readonly Card[], card: Card): Card[] => (wall.some((h) => h.id === card.id) ? withWay(wall, card.id, card) : [...wall, card]);

/** Tries so many hours' worth of them, and keeps the one with which everything goes best. True when all have been tried. */
export function think(beside: Beside, w: Writing, wall: readonly Card[], hours: number): boolean {
  const all = drafts(beside, w, wall);
  const was = w.on.map((e) => glance(beside, e, wall));
  hours -= w.on.length;
  for (; w.at < all.length; w.at++) {
    if (hours <= 0) return false;
    const card = all[w.at]!;
    if (wall.some((h) => cardsOf(h) === cardsOf(card))) continue;
    const next = hung(wall, card);
    // It has to do from the evening on which it is hung up, and also once it has hung there for long: that is dear, since a house has to grow old for it.
    if (!w.on.every((e, i) => { hours--; return holds(was[i]!, glance(beside, e, wall, next)); })) continue;
    let [gain, moved] = [0, 0];
    const fine = w.on.every((e, i) => {
      hours -= 1 + e.age / SPAN;
      const night = grown(beside, e, wall, next);
      const by = brightness(night) - brightness(was[i]!);
      gain += by;
      if (Math.abs(by) > 1) moved += 1;
      return holds(was[i]!, night);
    });
    gain = Math.round(gain / w.on.length);
    if (fine && moved > 1 && gain >= WORSE && gain > (w.best?.gain ?? -Infinity)) w.best = { gain, card };
  }
  return true;
}
