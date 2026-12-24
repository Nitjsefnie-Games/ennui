import { passes } from '../../core/habits.ts';
import type { Beside, Lived } from '../../core/types.ts';
import { FEW, foreseen, waysOf, type Way } from './deal.ts';
import { asked, DARK, effect, glance, holds, live, LONG, longest, STEP, withWay, type Card, type Evening } from './hour.ts';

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

/** One kind of card, and what each evening of the book has to say to it. */
interface Kind {
  kind: string;
  cards: Home['cards'];
  each: {
    /** Rings at which it says no, whatever number they write. */
    noes: number;
    /** The number that stands out most there. */
    most: number;
    /** It shows up all of them, and that can be seen coming; or one of them gets past, although it says no. */
    end: 'shown' | 'past' | 'unclear';
  }[];
}

function kindOf(kind: string, h: Card, all: { w: Way; dark: number }[], beside: Beside, past: readonly Evening[], before: readonly Lived[], wall: readonly Card[]): Kind {
  const [, key, op] = kind.split('.') as [string, 'wick', string];
  const nights = all.map(({ w }) => past.map((e) => glance(beside, e, wall, withWay(wall, h.id, w.draft))));
  const no = nights.map((x) => past.flatMap((_, i) => (holds(before[i]!, x[i]!) ? [] : [i])));
  const each = past.map((_, i): Kind['each'][number] => {
    const rings = asked(before[i]!, h);
    const says = all.map(({ w }) => rings.filter((saw) => !w.draft.ifs.every((c) => passes(c, saw[c.key as 'wick']))).length);
    const noes = Math.min(...says);
    const seen = all.every(({ w }, k) => {
      const { outs, spans } = effect(before[i]!, nights[k]![i]!);
      return foreseen(before[i]!, nights[k]![i]!, h, w, [...outs, ...spans.filter(([a, b]) => b - a >= LONG * STEP).map(([a]) => a)]);
    });
    const shown = no.every((x) => x.includes(i));
    // The one with the fewest noes is the one that can be thought through.
    const through = noes <= FEW && says.some((n, k) => n === noes && !no[k]!.includes(i));
    return { noes, most: Math.max(...rings.map((saw) => (op === 'under' ? saw[key] : -saw[key]))), end: noes === 0 ? 'unclear' : shown && seen ? 'shown' : through ? 'past' : 'unclear' };
  });
  return { kind, each, cards: all.map(({ w, dark }, k) => ({ id: h.id, key: w.key, kind, dark, no: no[k]! })) };
}

/** Where one of them stands among the others: 0 is before all, and 2 behind. */
function standing(all: readonly number[], n: number): number {
  const [more, less] = [all.some((x) => x > n), all.some((x) => x < n)];
  return more === less ? 1 : more ? 2 : 0;
}

/**
 * What they could try tonight, when there is something to choose about it: one of three evenings shows up all of it, and the others do not.
 * Both cards say no on each of the three, so that what matters is what comes of it. Where the right one stands among them, by how many noes
 * there are and by the number that stands out, is rolled, or either would be right without a thought.
 */
export function asks(beside: Beside, tonight: Evening, past: readonly Evening[], wall: readonly Card[], learnt: readonly string[], tries: readonly string[], roll: (i: number, n: number) => number): Home | null {
  const was = glance(beside, tonight, wall);
  const before = past.map((e) => live(beside, e, wall));
  const kinds = wall.flatMap((h) => {
    const ways = waysOf(beside, tonight, wall, h).flatMap((w) => {
      // What they asked for the last time they do not ask for again.
      if (!w.kind.includes('.') || !learnt.includes(w.kind) || tries.slice(0, 2).includes(w.kind)) return [];
      const dark = longest(effect(was, glance(beside, tonight, wall, withWay(wall, h.id, w.draft))));
      return dark < DARK ? [] : [{ w, dark }];
    });
    return [...new Set(ways.map(({ w }) => w.kind))].map((kind) => kindOf(kind, h, ways.filter(({ w }) => w.kind === kind), beside, past, before, wall));
  }).filter((k, i, all) => all.findIndex((x) => x.kind === k.kind) === i);

  // A little oftener there are fewer noes on it: where there are more, more comes of them.
  const want = [[0, 1, 2, 2][roll(0, 4)]!, roll(1, 3)] as const;
  let best: { off: number; from: number[]; two: Kind[] }[] = [];
  kinds.forEach((a, i) => kinds.slice(i + 1).forEach((b) => {
    const two = [a, b];
    const fair = past.flatMap((_, k) => (two.every((x) => x.each[k]!.end !== 'unclear') ? [k] : []));
    const good = fair.filter((k) => two.every((x) => x.each[k]!.end === 'shown'));
    const bad = fair.filter((k) => !good.includes(k));
    const again = two.filter((x) => tries.includes(x.kind)).length;
    for (const g of good) bad.forEach((x, n) => bad.slice(n + 1).forEach((y) => {
      const from = [g, x, y];
      // Only the noes of a card that gets past somewhere are held against each other.
      const open = two.filter((t) => t.each[x]!.end === 'past' || t.each[y]!.end === 'past');
      const noes = from.map((k) => open.reduce((sum, t) => sum + t.each[k]!.noes, 0));
      const stands = standing(noes, noes[0]!);
      // Nearly always the most noes would be on the right one, and then there is rather no question today.
      if (stands === 0 && want[0] !== 0) return;
      const ranks = from.map((k) => two.reduce((sum, t) => sum - from.filter((o) => t.each[o]!.most > t.each[k]!.most).length, 0));
      // What they have tried before comes only when there is nothing else.
      const off = again * 100 + Math.abs(stands - want[0]) * 10 + Math.abs(standing(ranks, ranks[0]!) - want[1]);
      if (off > (best[0]?.off ?? Infinity)) return;
      if (off < (best[0]?.off ?? Infinity)) best = [];
      best.push({ off, from, two });
    }));
  }));
  if (best.length === 0) return null;
  const { two, from } = best[roll(2, best.length)]!;
  from.sort((x, y) => x - y);
  return {
    wall: [...wall], from: from.map((k) => past[k]!), kinds: two.map((x) => x.kind), done: null,
    cards: two.flatMap((x) => x.cards).map((c) => ({ ...c, no: c.no.flatMap((k) => (from.includes(k) ? [from.indexOf(k)] : [])) })),
  };
}

/** What a card of theirs is remembered by. */
export const asTried = ({ kind, key }: Home['cards'][number]): string => `${kind} ${key.split('.').at(-1)}`;
/** They try whatever the evening that was kept lets through, one that they have not tried lately, and what the fewest would show up first. */
export function tried({ cards }: Home, kept: number, lately: readonly string[] = []): NonNullable<Home['done']> {
  const through = cards.filter((c) => !c.no.includes(kept));
  const old = (c: Home['cards'][number]) => lately.indexOf(asTried(c)) + 1;
  const best = (through.length > 0 ? through : cards).toSorted((a, b) => old(a) - old(b) || a.no.length - b.no.length || b.dark - a.dark)[0]!;
  return { kept, card: cards.indexOf(best), held: through.length === 0 };
}

/** The evening a habit would keep: the one that would show up most, the one that has, or the last one. */
export function choose({ from, cards }: Home, how: string, saved: Readonly<Record<string, number>>): number {
  const by = (i: number) => (how === '@last' ? i : how === '@saved' ? saved[from[i]!.n] ?? 0 : cards.filter((c) => c.no.includes(i)).length);
  return from.reduce((best, _, i) => (by(i) >= by(best) ? i : best), 0);
}
