import { passes } from '../../core/habits.ts';
import type { Beside, Habit, HabitDraft, Lived } from '../../core/types.ts';
import { foreseen, readingOf, wallWith, waysOf, type Way } from './deal.ts';
import { asked, DARK, darkest, effect, glance, holds, live, LONG, longest, outs, plainly, STEP, withWay, type Card, type Evening } from './hour.ts';
import { doesOf, parts, PLAIN, rings, type Parts } from './sitters.ts';

/**
 * The same thing the other way round. They have been at one of the player's own cards for an evening, it went out, and since then the card says again what the player wrote.
 * What is left of it is the evening, and the evenings on which they had tried it first: whoever knows their own rules can read there which card it was, and what stood on it.
 */
export interface Own {
  /** The player's cards as they hung there, and which of them stand for a hand, since no habit does that. */
  wall: Card[];
  hands: number[];
  /** The evening on which it went out, and those in the player's own book, on which nothing came of it. */
  e: Evening;
  book: Evening[];
  /** What they had written, and on which card. */
  id: number;
  key: string;
  /** What the player has said last that it was, and was not. */
  wrong: { id: number; key: string } | null;
  /** They have it from the player. */
  yours: boolean;
  done: 'found' | 'told' | null;
  /** Since when it has been there, and once it is done, since then. */
  at: number;
  /** When habits were last asked about it. */
  asked: number;
  /** An evening has been put into the player's own book after it. */
  kept?: true;
}
export type Ready = Pick<Own, 'wall' | 'hands' | 'e' | 'book' | 'id' | 'key' | 'yours'>;

/** Looks for such an evening, one card of it in each beat. */
export interface Seeking extends Pick<Own, 'wall' | 'hands'> {
  /** For which evening next door. */
  n: number;
  /** What could be in the player's own book: what they have kept, and evenings that burn well by their own cards. */
  leaves: Evening[];
  tried: number;
  /** The evening that is looked at, and so many of the cards on it. */
  e: Evening | null;
  at: number;
  /** One that would do if nothing better turns up, and how good it is. */
  spare: (Ready & { worth: number }) | null;
}

/** What somebody next door can see of a wall through the window: what is done about the candle, by whichever card. */
const DEEDS = ['light', 'feed', 'shield', 'trim'];
/** What never comes on such an evening. */
const ELSEWHERE = ['half', 'moth', 'thief', 'fox', 'sit', 'murmur', 'hush', 'gasp'];
/** So many cards are on the table, those that do most. */
const TABLE = 6;
/** The player's own habits about the candle, whatever they ask, and for each thing that none of them does what a hand does about it. */
export function ownWall(habits: readonly (Habit | HabitDraft)[]): Pick<Own, 'wall' | 'hands'> {
  const all = habits.filter((h) => (!('on' in h) || h.on) && h.when.p === 'ember' && !ELSEWHERE.includes(h.when.key) && h.ifs.every((c) => c.p === 'ember') && h.dos.every((d) => d.p === 'ember' && DEEDS.includes(d.key)));
  const done = (h: Habit | HabitDraft) => ('done' in h ? h.done : 0);
  const most = all.toSorted((a, b) => done(b) - done(a)).slice(0, TABLE);
  const mine = all.filter((h) => most.includes(h));
  const wall = plainly([...mine, ...PLAIN.filter((c) => !mine.some((h) => h.dos.some((d) => d.key === doesOf(c))))]);
  return { wall, hands: wall.slice(mine.length).map((c) => c.id) };
}

/** What a card is remembered by, so that they do not try the same again too soon. */
export const asTried = ({ wall, id, key }: Pick<Own, 'wall' | 'id' | 'key'>): string => { const h = wall.find((c) => c.id === id)!; return `${h.when.key} ${readingOf(key, h)} ${key.split('.')[1] ?? key}`; };

const noes = (h: Card, saw: Readonly<Record<string, unknown>>) => h.ifs.some((c) => !passes(c, saw[c.key] as number));
/** Each time a card was asked on an evening, and whether it says yes to what there was to see. */
const says = (night: Lived, h: Card): boolean[] => night.heard!.filter((x) => x.key === h.when.key).map(({ saw }) => !noes(h, saw));

/** Whether a card says no to what there was to see. */
export const refuses = (c: Pick<Card, 'ifs'>, saw: object): boolean => c.ifs.some((x) => !passes(x, (saw as Record<string, number>)[x.key]!));
/** One time at which one of the player's cards was asked on the evening on which something else stood on it. */
export interface Answer {
  at: number;
  saw: ReturnType<typeof asked>[number];
  /** By what the player wrote it would have said no. */
  own: boolean;
  /** Whether it did anything. Undefined where that says nothing: it had to say no, or could not have done it. */
  did: boolean | undefined;
}
/** Each of those times, on that evening as it went. */
export function answersOf(night: Lived, card: Card): Answer[] {
  const called = night.calls.filter((c) => c.h === card.id);
  const seen = rings(night, card.when.key, doesOf(card));
  const all = asked(night, card);
  return all.map((saw, i) => {
    // Asked twice in one moment it may have answered once.
    const did = called.length === all.length ? called[i]!.did.length > 0 : called.some((c) => c.at - night.from === saw.at && c.did.length > 0);
    const own = refuses(card, seen[i]!.saw);
    return { at: saw.at, saw, own, did: did ? (own ? undefined : true) : !own && seen[i]!.did === false ? false : undefined };
  });
}
/** Whether a card says no each time that it did not answer that evening, and never when it did. On any older evening nobody had been at it, and what it says there is no matter of this. */
export function fitsAll(all: readonly Answer[], c: Pick<Card, 'ifs'>): boolean {
  const none = all.filter((q) => q.did === false);
  return none.length > 0 && none.every((q) => refuses(c, q.saw)) && !all.some((q) => q.did && refuses(c, q.saw));
}

/** One way to change a card for an evening. */
export interface Trick {
  id: number;
  key: string;
  /** See `Way`. */
  kind: string;
  /** Seconds of darkness. */
  long: number;
  /** So many things that the card could have asked come to the same on that evening. */
  like: number;
  /** It said yes twice at least that evening as well: with less than that there is hardly anything to tell apart. */
  clear?: true;
}
/** What stands on a changed card, whatever its number is. */
const lineOf = (w: Way, h: Card) => (w.card === 0 || w.key.startsWith('-') ? w.key : `${readingOf(w.key, h)} ${w.key.split('.')[1]}`);
/**
 * Every way to change this card with which it goes out once more on that evening, or is dark for longer, while nothing in the book shows it, and that can be read off all that:
 * the card did not do what it says, and did at another time, and of the things that it could have asked the book leaves only one.
 */
export function tricks(beside: Beside, { wall, e, book }: Pick<Own, 'wall' | 'e' | 'book'>, h: Card): Trick[] {
  const was = live(beside, e, wall);
  const before = book.map((x) => live(beside, x, wall));
  const ways = waysOf(beside, e, wall, h);
  const isHidden = (w: Way): boolean => book.every((x, i) => holds(before[i]!, glance(beside, x, wall, withWay(wall, h.id, w.draft), before[i])));
  return ways.flatMap((w): Trick[] => {
    const next = withWay(wall, h.id, w.draft);
    const glimpse = glance(beside, e, wall, next, was);
    if (holds(was, glimpse) || !isHidden(w)) return [];
    const did = effect(was, glimpse);
    if (!foreseen(was, glimpse, h, w, [...did.outs, ...did.spans.filter(([a, b]) => b - a >= LONG * STEP).map(([a]) => a)])) return [];
    const is = { id: h.id, key: w.key, kind: w.kind, long: longest(did) * STEP, like: 1 };
    if (w.card === 0) return [is];
    const night = live(beside, e, wall, next);
    const [mine, theirs] = [says(night, h), says(night, { ...w.draft, id: h.id })];
    if (!theirs.some((yes, i) => !yes && mine[i]) || !theirs.some((yes, i) => yes && mine[i])) return [];
    // On an evening on which it says yes and no at the same times it is the same evening.
    const like = ways.filter((x) => x.card !== 0 && says(night, { ...x.draft, id: h.id }).join() === theirs.join());
    return new Set(like.filter(isHidden).map((x) => lineOf(x, h))).size === 1 ? [{ ...is, like: new Set(like.map((x) => lineOf(x, h))).size, ...(theirs.filter((yes, i) => yes && mine[i]).length > 1 && { clear: true as const }) }] : [];
  });
}

/** How good it has to be after so many evenings, and after how many of them nobody looks any further until tomorrow. */
const ENOUGH = [[6, 4], [14, 2], [24, 1], [36, -9]] as const;
export const ENOUGH_OF_IT = 60;
/** How well an evening burns by these cards: it is dark for so many looks at a stretch, and goes out so many times. By some walls hardly any burns well, so in the end nearly any will do. */
const FINE = [[15, 1], [30, 3]] as const;
export function isFine(beside: Beside, e: Evening, wall: readonly Card[], tried = 0): boolean {
  const most = FINE.find(([n]) => tried < n)?.[1];
  const night = glance(beside, e, wall);
  return tried >= ENOUGH_OF_IT || (darkest(night) < DARK / 2 && (most === undefined || outs(night).length <= most));
}
/** So many of the last ones they do not try again. */
const LATELY = 4;
/** On the first of them a curtain was drawn, since that is what every card next door will ask for. After so many evenings, those that burn badly among them, something else will do. */
const CURTAINS = 40;
const isCurtain = (key: string): boolean => /^\d/.test(key);
/** What the card is that one of those was on, by what it waits for. */
const cardOf = (tried: string | undefined): string => tried?.split(' ')[0] ?? '';
/** What it is worth less to be at the same card as the last time: nothing but that is found on walls where one card alone gives anything away. Twice running is the most in any case, since by the third time somebody looks there first. */
const SAME = 9;
/** So many evenings are in a book, and one more is looked for in case it is the one that is asked about. */
const LEAVES = 4;
/** So many evenings are looked at in a beat. */
const A_BEAT = 3;
/** From here on down are the numbers of evenings that nobody has seen next door, each by its seed, so that no two are taken for one. */
export const BEFORE = -10;
/** Goes on looking. `from` gives an evening by its number. With `easy` it is one that the evening says by itself. */
export function seek(beside: Beside, l: Seeking, { from, learnt, lately, easy }: { from: (i: number) => Evening; learnt: readonly string[]; lately: readonly string[]; easy: boolean }): Ready | null {
  if (l.tried > ENOUGH_OF_IT) return null;
  /** The next evening that burns well, if there is one among a few. */
  const burning = (at: (i: number) => Evening, n: 'at' | 'tried'): Evening | undefined => {
    for (let i = 0; i < A_BEAT; i++) {
      const e = at(l[n]);
      if (isFine(beside, e, l.wall, l[n])) return e;
      l[n] += 1;
    }
    return undefined;
  };
  if (l.leaves.length < LEAVES) {
    // An odd number is an evening that has never been next door.
    const e = burning((i) => from(2 * i + 1), 'at');
    if (e) l.leaves.push(e);
    if (l.leaves.length === LEAVES) l.at = 0;
    return null;
  }
  if (!l.e) {
    l.e = burning(from, 'tried') ?? null;
    return null;
  }
  const { e, wall, hands } = l;
  const mine = wall.filter((c) => !hands.includes(c.id));
  const h = mine[l.at];
  const [last, before] = [cardOf(lately[0]), cardOf(lately[1])];
  if (h && h.when.key === last && last === before && mine.some((c) => c.when.key !== last)) {
    l.at += 1;
    return null;
  }
  if (h) {
    const book = l.leaves.filter((x) => x.n !== e.n).slice(0, LEAVES - 1).sort((a, b) => b.n - a.n);
    for (const t of tricks(beside, { wall, e, book }, h)) {
      const name = asTried({ wall, id: t.id, key: t.key });
      if (lately.slice(0, LATELY).includes(name) || (easy && !isCurtain(t.key) && l.tried < CURTAINS)) continue;
      const yours = learnt.includes(t.kind);
      const worth = ((t.like === 1) === easy ? 3 : 0) + ((easy ? isCurtain(t.key) : yours) ? 1 : 0) + (easy && t.clear ? 1 : 0) - (last === h.when.key ? SAME : 0) + (t.long >= DARK * STEP ? 1 : 0);
      if (worth > (l.spare?.worth ?? -Infinity)) l.spare = { wall, hands, e, book, id: t.id, key: t.key, yours, worth };
    }
    l.at += 1;
    return null;
  }
  [l.e, l.at, l.tried] = [null, 0, l.tried + 1];
  if (!l.spare || !(l.spare.worth >= (easy ? 6 : 5) || ENOUGH.some(([n, least]) => l.tried >= n && l.spare!.worth >= least))) return null;
  const { worth: _, ...is } = l.spare;
  return is;
}

/** That evening as it went. */
export const asItWent = (beside: Beside, o: Pick<Own, 'wall' | 'e' | 'id' | 'key'>): Card[] => wallWith(beside, o.e, o.wall, o.id, o.key)!;
/** What speaks against a card that somebody thinks it was: that evening, or one in the player's own book that would have shown it. Nothing where it is as good as theirs. */
export type Against = ({ how: 'evening' } & Parts) | { how: 'book'; page: number };
export function against(beside: Beside, o: Pick<Own, 'wall' | 'e' | 'id' | 'key' | 'book'>, guess: readonly Card[]): Against | undefined {
  const part = parts(live(beside, o.e, o.wall, asItWent(beside, o)), live(beside, o.e, o.wall, guess));
  if (part) return { how: 'evening', ...part };
  const page = o.book.findIndex((e) => !holds(live(beside, e, o.wall), live(beside, e, o.wall, guess)));
  return page < 0 ? undefined : { how: 'book', page };
}

/** The evening that a habit would keep in the player's own book: the one that would show up most of what could be done with that card, the one that has helped oftenest, or the last one. */
export function choose(beside: Beside, { wall, id, e: on }: Own, from: readonly Evening[], how: string, saved: Readonly<Record<string, number>>): number {
  const h = wall.find((c) => c.id === id)!;
  const shows = (e: Evening) => { const was = live(beside, e, wall); return waysOf(beside, on, wall, h).filter((w) => !holds(was, glance(beside, e, wall, withWay(wall, id, w.draft), was))).length; };
  if (how === '@last') return 0;
  const all = from.map((e) => (how === '@saved' ? saved[e.n] ?? 0 : shows(e)));
  return all.indexOf(Math.max(...all));
}
