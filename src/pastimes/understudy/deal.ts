import type { Beside, IfCard, Lived } from '../../core/types.ts';
import type { Variant } from '../../core/vary.ts';
import { asked, DARK, darkFor, glance, holds, live, planOf, READ, SPAN, STEP, withWay, type Card, type Evening, type Sent } from './hour.ts';

/** One changed card, by a name that means the same on every evening. */
export interface Way extends Variant {
  key: string;
  /** What they know it by once it has fooled them: whose card it is, what it asks about, and which way round. */
  kind: string;
}

const isRead = (c: IfCard) => READ.some((k) => k === c.key);

/** Every way to change one card of a habit that can be read off the page. */
export function waysOf(beside: Beside, e: Evening, wall: readonly Card[], h: Card): Way[] {
  return beside.variants(planOf(e, wall), h).flatMap((v): Way[] => {
    const own = h.when.key;
    if (v.card === 0) return [{ ...v, key: `>${v.draft.when.key}`, kind: `${own}>${v.draft.when.key}` }];
    if (v.card > 0 && v.draft.ifs.length < h.ifs.length) return [{ ...v, key: `-${v.card}`, kind: `${own}-${h.ifs[v.card - 1]!.key}` }];
    const c = v.draft.ifs.at(v.card > 0 ? v.card - 1 : -1);
    if (!c || !isRead(c)) return [];
    return [{ ...v, key: `${Math.max(0, v.card)}${c.key}.${c.op}.${c.v}`, kind: `${own}.${c.key}.${c.op}` }];
  });
}

/** So often a card can say no in the book, and somebody can still think it through. */
export const FEW = 3;
const MANY = 99;

/** What came of one way that makes it dark. */
export interface Found {
  id: number;
  key: string;
  kind: string;
  /** Looks of darkness at a stretch. */
  dark: number;
  /** The evenings of the book that refuse it. */
  no: number[];
  /**
   * How often it says no in the book, and does no harm by it. At 0 a number stands out and leads straight to it. A few can be
   * thought through, and nobody can say what comes of many: each of them changes what is so at the next.
   */
  nays: number;
}

const pass = (c: IfCard, saw: Record<string, number>) => (c.op === 'under' ? saw[c.key]! < (c.v as number) : saw[c.key]! >= (c.v as number));

/** What is looked for in an evening: any answer, only ones that need a thought, or that there is none. */
export type Want = 'any' | 'thought' | 'nothing';

/** Tonight and the evenings of the book, as they go with nothing changed. */
export const nightsOf = (beside: Beside, tonight: Evening, book: readonly Evening[], wall: readonly Card[]): Lived[] => [tonight, ...book].map((e) => live(beside, e, wall));

/** The ways of one habit that could change anything tonight, and how often each would say no on every evening as it went: tonight first, then the book. */
function weigh(beside: Beside, nights: readonly Lived[], tonight: Evening, wall: readonly Card[], h: Card, known: readonly string[]) {
  const rings = nights.map((n) => asked(n, h) as unknown as Record<string, number>[]);
  return waysOf(beside, tonight, wall, h).filter((w) => !known.includes(w.kind)).map((w) => {
    // One more *if* changes nothing on an evening on which it never says no.
    const more = w.card === -1 ? w.draft.ifs.at(-1)! : undefined;
    const nays = rings.map((all) => (more ? all.filter((saw) => !pass(more, saw)).length : 1));
    return { w, nays, inBook: nays.slice(1).reduce((a, b) => a + b, 0), next: withWay(wall, h.id, w.draft) };
  }).filter((x) => x.nays[0]! > 0);
}

/** Whether there is a card for tonight that says yes on every evening of the book: a number that stands out leads straight to it. */
export const standsOut = (beside: Beside, nights: readonly Lived[], tonight: Evening, wall: readonly Card[], known: readonly string[]): boolean =>
  wall.some((h) => weigh(beside, nights, tonight, wall, h, known).some((x) => x.inBook === 0 && darkFor(nights[0]!, glance(beside, tonight, wall, x.next)) >= DARK));

/** Everything one habit has to offer for tonight. Nothing at all when there is an answer and none is wanted. */
export function search(beside: Beside, nights: readonly Lived[], tonight: Evening, book: readonly Evening[], wall: readonly Card[], h: Card, known: readonly string[], want: Want = 'any'): Found[] | undefined {
  // A match that is refused stays refused for minutes: whatever stops it once in the book is found out.
  if (want === 'thought' && h.when.key === 'dark' && h.ifs.length === 0) return [];
  const found: Found[] = [];
  for (const { w, nays: before, inBook, next } of weigh(beside, nights, tonight, wall, h, known)) {
    if (want === 'thought' && (inBook === 0 || inBook > FEW + 1)) continue;
    const dark = darkFor(nights[0]!, glance(beside, tonight, wall, next));
    if (dark < DARK) continue;
    const no: number[] = [];
    let nays = inBook > 0 && (w.card === 0 || w.key.startsWith('-')) ? MANY : 0;
    for (const [i, e] of book.entries()) {
      if (before[i + 1] === 0) continue;
      const night = glance(beside, e, wall, next);
      nays += night.calls.filter((c) => c.h === h.id && c.card === (w.card < 0 ? w.draft.ifs.length : w.card)).length;
      if (holds(nights[i + 1]!, night)) continue;
      no.push(i);
      if (want !== 'nothing') break;
    }
    if (no.length === 0 && want === 'nothing') return undefined;
    if (no.length === 0 || want === 'nothing') found.push({ id: h.id, key: w.key, kind: w.kind, dark, no, nays });
  }
  return found;
}

/** Whether each of those who come has something to do with it: without them the card would do nothing. */
export function needs(beside: Beside, tonight: Evening, wall: readonly Card[], f: Pick<Found, 'id' | 'key'>): boolean[] {
  const h = wall.find((x) => x.id === f.id)!;
  const next = withWay(wall, h.id, waysOf(beside, tonight, wall, h).find((w) => w.key === f.key)!.draft);
  return tonight.sent.map((_, i) => {
    const e = { ...tonight, sent: tonight.sent.filter((_x, j) => j !== i) };
    return darkFor(glance(beside, e, wall), glance(beside, e, wall, next)) < DARK;
  });
}

/** Has somebody come just when it matters: a little before or after something is asked for next door. */
export function place(beside: Beside, e: Evening, wall: readonly Card[], what: string, roll: (i: number, n: number) => number): Evening {
  const near: Record<string, [string, number][]> = {
    blow: [['low', -10], ['low', -20], ['smoke', 10], ['smoke', -10], ['draught', -10], ['low', 60]],
    tallow: [['low', 10], ['low', 60], ['low', -10], ['low', -40]],
    gale: [['low', -20], ['low', -40], ['smoke', -20], ['dark', 20]],
    matches: [['draught', -20], ['low', -20], ['draught', -100], ['dark', -20]],
  };
  const night = live(beside, e, wall);
  const [key, off] = near[what]![roll(0, near[what]!.length)]!;
  const rings = night.heard!.filter((x) => x.key === key).map((x) => x.at - night.from + off).filter((t) => t >= 60 && t <= SPAN - 240);
  const at = rings.length > 0 ? rings[roll(1, rings.length)]! : 60 + STEP * roll(2, 80);
  const sent: Sent[] = [...e.sent, { what, at }];
  return { ...e, sent: sent.sort((a, b) => a.at - b.at) };
}

/** The same evening once more, with one thing about it that is not as it was. */
export function change(beside: Beside, e: Evening, wall: readonly Card[], roll: (i: number, n: number) => number): Evening {
  const sent = e.sent.map((x) => ({ ...x }));
  const which = sent[roll(0, sent.length)];
  const how = roll(1, 4);
  const other = ['blow', 'tallow', 'gale', 'matches'][roll(2, 4)]!;
  if (how === 0 && sent.length < 3 || !which) return place(beside, { ...e, sent }, wall, other, (i, n) => roll(10 + i, n));
  if (how === 1 && sent.length > 1) sent.splice(sent.indexOf(which), 1);
  else if (how === 2) which.what = other;
  else which.at = Math.max(60, Math.min(960, which.at + [-60, -40, -20, -10, 10, 20, 40, 60][roll(3, 8)]!));
  return { ...e, sent: sent.sort((a, b) => a.at - b.at) };
}

/** What was slipped in over here. */
export interface Try {
  /** `past`: nobody noticed, and it went dark. `held`: an evening in the book refused all they had. `idle`: they had nothing for tonight. */
  end: 'past' | 'held' | 'idle';
  id: number;
  key: string;
  /** Looks of darkness at a stretch. */
  dark: number;
  /** The evening in the book that refused it, or one that was let go and would have. */
  by: Evening | null;
  /** No other in the book did. */
  only?: boolean;
}

/** They try whatever has fooled them, and the player's book has to refuse all of it. What came nearest to it is what is heard of. */
export function theirs(beside: Beside, tonight: Evening, book: readonly Evening[], wall: readonly Card[], known: readonly string[], gone: readonly Evening[]): Try {
  const was = live(beside, tonight, wall);
  const before = book.map((e) => live(beside, e, wall));
  let best: Try = { end: 'idle', id: 0, key: '', dark: 0, by: null };
  let least = Infinity;
  for (const h of wall) for (const w of waysOf(beside, tonight, wall, h)) {
    if (!known.includes(w.kind)) continue;
    const next = withWay(wall, h.id, w.draft);
    const dark = darkFor(was, glance(beside, tonight, wall, next));
    if (dark < DARK) continue;
    const by = book.filter((e, i) => !holds(before[i]!, glance(beside, e, wall, next)));
    if (by.length > least || (by.length === least && dark <= best.dark)) continue;
    least = by.length;
    best = { end: by.length > 0 ? 'held' : 'past', id: h.id, key: w.key, dark, by: by[0] ?? null };
    if (!best.by) best.by = gone.findLast((e) => !holds(live(beside, e, wall), glance(beside, e, wall, next))) ?? null;
    best.only = by.length === 1;
  }
  return best;
}
