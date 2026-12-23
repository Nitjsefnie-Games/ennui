import type { Beside } from '../../core/types.ts';
import { waysOf } from './deal.ts';
import { DARK, effect, glance, holds, longest, withWay, type Card, type Evening } from './hour.ts';

/** They are going to slip a card in over here, and have been heard asking for it. There is one page left in the player's own book. */
export interface Home {
  /** The player's cards as they hung when somebody asked: what is judged is that wall, whatever is written meanwhile. */
  wall: Card[];
  /** The evenings there are to choose from, the latest last. */
  from: Evening[];
  /** What they could try tonight, and which of those evenings would show it up. */
  cards: { id: number; key: string; kind: string; dark: number; no: number[] }[];
  /** The kinds of card they have asked for. */
  kinds: string[];
  /** What became of it: which evening was kept, what they slipped in, and whether that showed it up. */
  done: { kept: number; card: number; held: boolean } | null;
}

/** So many kinds of card they ask for at a time, and so many evenings there are to choose from. */
const ASKED = 2;
const CHOICE = 3;

const shows = (cards: Home['cards'], i: number) => cards.every((c) => c.no.includes(i));

/** What they could try tonight, when there is something to choose about it: one of three evenings shows up all of it, and the others do not. */
export function asks(beside: Beside, tonight: Evening, past: readonly Evening[], wall: readonly Card[], learnt: readonly string[]): Home | null {
  const was = glance(beside, tonight, wall);
  const before = past.map((e) => glance(beside, e, wall));
  const all = learnt.toReversed().map((kind) => ({ kind, cards: wall.flatMap((h) => waysOf(beside, tonight, wall, h).filter((w) => w.kind === kind).flatMap((w) => {
    const next = withWay(wall, h.id, w.draft);
    const dark = longest(effect(was, glance(beside, tonight, wall, next)));
    if (dark < DARK) return [];
    return [{ id: h.id, key: w.key, kind, dark, no: past.flatMap((e, i) => (holds(before[i]!, glance(beside, e, wall, next)) ? [] : [i])) }];
  })) })).filter(({ cards }) => cards.length > 0 && cards.every((c) => c.no.length > 0));
  // Two questions, or else one.
  for (let n = ASKED; n > 0; n--) for (let i = 0; i + n <= all.length; i++) {
    const cards = all.slice(i, i + n).flatMap((x) => x.cards);
    const [good, bad] = [true, false].map((is) => past.flatMap((_, k) => (shows(cards, k) === is ? [k] : []))) as [number[], number[]];
    if (good.length === 0 || bad.length < CHOICE - 1) continue;
    const from = [good.at(-1)!, ...bad.slice(1 - CHOICE)].toSorted((a, b) => a - b);
    return {
      wall: [...wall], from: from.map((k) => past[k]!), kinds: all.slice(i, i + n).map((x) => x.kind), done: null,
      cards: cards.map((c) => ({ ...c, no: c.no.flatMap((k) => (from.includes(k) ? [from.indexOf(k)] : [])) })),
    };
  }
  return null;
}

/** They try whatever the evening that was kept lets through, and what the fewest would show up first. */
export function tried({ cards }: Home, kept: number): NonNullable<Home['done']> {
  const through = cards.filter((c) => !c.no.includes(kept));
  const best = (through.length > 0 ? through : cards).toSorted((a, b) => a.no.length - b.no.length || b.dark - a.dark)[0]!;
  return { kept, card: cards.indexOf(best), held: through.length === 0 };
}

/** The evening a habit would keep: the one that would show up most, the one that has, or the last one. */
export function choose({ from, cards }: Home, how: string, saved: Readonly<Record<string, number>>): number {
  const by = (i: number) => (how === '@last' ? i : how === '@saved' ? saved[from[i]!.n] ?? 0 : cards.filter((c) => c.no.includes(i)).length);
  return from.reduce((best, _, i) => (by(i) >= by(best) ? i : best), 0);
}
