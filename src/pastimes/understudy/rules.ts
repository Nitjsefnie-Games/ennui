import type { Args, Beside, Ctx, DeedSpec, Pastime } from '../../core/types.ts';
import { answers, anyTime, change, changesOf, chief, FEW, isRead, needs, place, plain, readingOf, sift, steps, thoughts, times, wallWith, wayOf, worth, type Found, type Known, type Sifting, type Thought, type Time, type Want } from './deal.ts';
import { ANY_TIME, blame, DARK, darker, darkest, does, effect, glance, holds, live, longest, PASSING, plainly, SPAN, STEP, withWay, type Blame, type Card, type Evening, type Goal } from './hour.ts';
import { against, asItWent, asTried, BEFORE, choose, ENOUGH_OF_IT, isFine, ownWall, seek, type Own, type Ready, type Seeking } from './own.ts';
import { hung, think, type Writing } from './pen.ts';
import { asks as asksAbout, nameOf, noFolk, PAGES_OF, sitterDeeds, THEM, THEY, turnUp, wearies, YOU, type Desk, type Folk } from './sitters.ts';
import { earns, left, QUESTIONS, selfSenses, writesDown, type Brought, type Lately, type Question } from './self.ts';
import { tales } from './words.ts';

/** A card that would do it tonight, or would have if their book did not show it up. */
export interface Answer {
  id: number;
  /** What is changed on it, and on a second card where it takes two: see `changesOf`. */
  key: string;
  kind: string;
  nays: number;
  no: number[];
  /** What there is to see before one can be sure of it. */
  tags: Thought[];
  /** The chief of them, and the same in the company it comes in: see `chief`. */
  main: [string, string];
  /** Seconds of darkness at a stretch. */
  long: number;
}

/** Looks for an evening worth having, a little in each beat. */
interface Looking extends Sifting {
  /** Which evening it is for. */
  n: number;
  /** So many have been looked at. */
  tried: number;
  /** What its thoughts have to be worth. In the end they have all been had, and any will do. Below 0 the search is on its way out: see `LEAST`. */
  least: number;
  /** What else could be wanted, once nothing is found for what is. */
  kinds: Goal['kind'][];
  /** What was wanted the evening before: nobody wants the same again. */
  before: Goal['kind'] | '';
  /** One that would do if nothing better turns up. */
  spare: Coming | null;
}

/** An evening that is ready, with their book as it will be by then. */
interface Coming {
  e: Evening;
  book: Evening[];
  open: Answer[];
  none: boolean;
  hole: Hole | null;
}

/** What is hung up over there on purpose, at a minute that comes again. */
interface Hole {
  id: number;
  key: string;
  at: number;
}

export interface Understudy {
  /** Their habits, which of them they have written themselves, and what will hang there tomorrow. */
  wall: Card[];
  wrote: number[];
  /** How often they have. */
  written: number;
  hang: Card | null;
  /** The card that was not there yesterday. */
  fresh: number;
  /** The evenings against which they check whatever is new on the wall, the last one last. */
  book: Evening[];
  tonight: Evening | null;
  /** The next one is looked for while the player still reads what came of the last, once they are done with writing. */
  writing: Writing | null;
  looking: Looking | null;
  coming: Coming | null;
  /** The same for when they are fooled by this card tonight and write one, or whoever fools them would have to wait for it. */
  ahead: (Pick<Understudy, 'writing' | 'looking' | 'coming' | 'hang'> & { id: number }) | null;
  /** What would do it tonight, the longest darkness first. With `none` it is what their book shows up. */
  open: Answer[];
  none: boolean;
  hole: Hole | null;
  /** How often each thought has been had, and which of them was the last. */
  met: Record<string, number>;
  last: string;
  /** What was wanted of the evening that began last. */
  before: Goal['kind'] | '';
  /** There is a page in their book, the last one, that the player has not seen. */
  unread: boolean;
  /** How often each of the things that are said in turn has been said. */
  told: Record<string, number>;
  /** Those that a habit can be told to look for. */
  words: Thought[];
  /** The kinds of card that have fooled them, each for as long as the card hangs that it was about. */
  known: Known[];
  /** Every kind that has, the latest last: what they have to try over here. */
  learnt: string[];
  /** What was slipped in, and what came of it. */
  slipped: {
    id: number;
    key: string;
    /** `caught`: it failed on an evening in the book. `dark`: it did what it was there for. `right`, `wrong` and `left`: nothing was slipped in. */
    end: 'caught' | 'dark' | 'right' | 'wrong' | 'left';
    /** Whom the player took for the card that somebody had been at, where that was wrong. */
    not?: number;
    /** Which evening of the book gave it away. */
    page: number;
    /** Seconds of darkness, and the longest stretch of it. */
    dark: number;
    long: number;
    why: Blame[];
    /** Since when, and whether a habit did it. */
    at: number;
    by: number;
    /** They wrote a card because of it. */
    due: boolean;
    /** It was in their own hand. */
    hand?: true;
  } | null;
  /** So many cards have come back tonight. */
  backs: number;
  /** So many more evenings on which it can be seen beforehand what their book would say to a card, and the pages of it that have shown one up tonight: those lie open. */
  peeks: number;
  shown: number[];
  /** Evenings the player has seen, those in the player's own book, and how often each of them has helped to find something. */
  past: Evening[];
  mine: Evening[];
  saved: Record<string, number>;
  /** What they have done to one of the player's own cards, for as long as that is there to be found or to be read, and the next one: it is looked for beforehand, and waits until it is due. */
  own: Own | null;
  ready: Ready | null;
  due: boolean;
  seeking: Seeking | null;
  /** The cards that they have tried over here, the latest first. */
  theirs: string[];
  /** So many cards in their own hand the player has: whatever is on one of those they try on no more of their book than `doubt` says. */
  pens: number;
  /** What stands on the front of each of those, the oldest first: what they had written over here, and the player has found. Of one from an older save it is not known. */
  fronts: Card[];
  /** On so many evenings of their book, the latest first, they try a card although it is in their own hand: one more each time that they have been fooled by that, and one less for each evening without. */
  doubt: number;
  evenings: number;
  won: number;
  caught: number;
  seen: number;
  /** How many of theirs the player was told of, and has found. */
  here: { past: number; held: number };
  /** The one of their cards that would do most good over here, once the player has been over there. */
  gift: Card | null;
  /** 1 and 2: the same hole twice. 3: nobody looks after anything. 4: the player has been over there. */
  end: number;
  /** When a habit was last asked about this evening. */
  asked: number;
  /** The player has been away for longer than an evening takes. */
  gone: boolean;
  /** Those from the village who have sat there. */
  folk: Folk;
  /** See `self.ts`. It is there only for as long as a habit asks about that. */
  lately?: Lately;
  /** What has been thought out by hand over there is worth a question that can be put to any card at home. Missing before the first. */
  brought?: Brought;
  /** For so many beats somebody has been there, and has been waiting for this evening. */
  there: number;
  waited: number;
}

/** So many evenings are in their book. */
export const PAGES = 3;
/** So many evenings the player remembers, tonight among them: with fewer there is hardly ever a choice over here. */
const REMEMBERED = 12;
/** Cards that may come back on one evening before it is over, and on the very first. */
const BACKS = 2;
const FIRST_BACKS = 4;
export const backsOf = (s: Understudy): number => (s.evenings === 0 ? FIRST_BACKS : BACKS);
/** With so many kinds learnt they come over here. */
const ARMED = 3;
/** On so many evenings with something to be fooled about what comes of a card in their book is seen before it is tried. */
const PEEKS = 2;
/** So many cards in their hand can be had at a time. */
const PENS = 3;
/** How many evenings are looked at for one of the kind that is wanted. */
const TRIES = 8;
/** By then the book has no page left, or a third first one, and the next evening is taken as it is. So no search goes on for ever. */
const LEAST = -PAGES;
/** With more ways than that to do it, anything would. */
const PLENTY = 8;
/** What it costs to make up an evening, in hours next door. */
const BEGUN = 9;
/** The same for the thoughts behind a card: each evening is lived twice, and closely. */
const THOUGHT = 12;
/** Hours next door that are lived in a beat while somebody looks at what came of an evening, and while they think about tonight or are in no hurry any more, unless somebody waits for them. */
const HOURS = 80;
const MEANWHILE = 36;
/** So many beats without an evening are enough. */
const IDLE = 8;
/** While everybody waits for the evening there are more in each beat, up to a limit. */
const MORE = 10;
const WAITING = 240;
/** Whoever has just come has a page to open first: for so many beats there are none, then a few, and twice as many in each beat after that. */
const ARRIVING = 2;
const arriving = ({ there }: Understudy): number => (there > ARRIVING ? 5 * 2 ** (there - ARRIVING) : 0);
const hoursNow = (s: Understudy): number => Math.min(arriving(s), (s.end >= 4 && (s.tonight || s.waited <= IDLE)) || (s.tonight && !s.slipped) ? MEANWHILE : s.tonight || s.end >= 4 ? HOURS : Math.min(WAITING, HOURS + MORE * s.waited));
/** A result that a habit has brought about is looked at for so long, and with nobody there for an hour. */
const LOOKED_AT = 40;
const HOUR = 3600;

/** From this evening on one more thing may have to be seen at once. */
const LATE = 10;

/** What an evening is to be like. */
interface Act {
  goal: Goal['kind'];
  want: Want;
  /** Who may come, each time one of these. */
  who: readonly (readonly string[])[];
  /** It is an evening of the book once more. */
  twin?: true;
  /** Whoever is fooled on it, or next after it, writes a card. */
  writes?: true;
  /** They come over here after it, unless they have been so often, not counting the time before the first evening. */
  home?: number;
}
const ANY = [['blow'], ['tallow'], ['matches'], ['matches', 'blow'], ['matches', 'tallow'], ['matches', 'gale'], ['blow', 'tallow'], ['blow', 'gale']];
const QUIET = [[], [], ['gale'], ['tallow'], ['matches']];
/** What puts it out, so that there is a darkness to be mended. */
const OUTS = [['blow'], ['gale'], ['matches', 'blow'], ['matches', 'gale'], ['matches']];
/**
 * No two that follow each other want the same. Before the first of them they have been over here (`comesFirst`), and whoever has found that out can read a card. Then each evening asks for one thing more: to have it dark with the card that
 * was found, which nobody tries, to read a card of theirs, to get past their book, and only then the right minute.
 */
const ACTS: readonly Act[] = [
  { goal: 'dark', want: 'look', who: [['blow']] },
  { goal: 'whose', want: 'any', who: [['blow'], ['tallow'], ['gale']] },
  { goal: 'dark', want: 'look', who: [['blow'], ['tallow'], ['matches']] },
  { goal: 'seen', want: 'look', who: [['gale'], ['blow'], ['tallow']], writes: true },
  { goal: 'reach', want: 'any', who: [['matches'], ['matches', 'gale'], ['matches', 'blow']] },
  { goal: 'dark', want: 'thought', who: [['blow'], ['matches'], ['matches', 'blow'], ['tallow']], home: 1 },
  { goal: 'both', want: 'any', who: ANY, writes: true },
  { goal: 'stay', want: 'any', who: ANY, home: 1 },
  { goal: 'dark', want: 'nothing', who: ANY, twin: true },
  { goal: 'page', want: 'any', who: ANY, writes: true },
  { goal: 'whose', want: 'any', who: ANY },
  { goal: 'two', want: 'any', who: ANY, home: 2 },
  { goal: 'burn', want: 'any', who: OUTS },
  { goal: 'both', want: 'any', who: ANY, writes: true, home: 2 },
  { goal: 'stay', want: 'any', who: ANY, home: 2 },
];
/** Whoever has been here before knows what a match does, and that somebody can pass. */
const AGAIN: readonly Act[] = [{ goal: 'seen', want: 'thought', who: QUIET, home: 1 }, ACTS[1]!, ACTS[7]!, ACTS[6]!, ACTS[12]!, ACTS[9]!, ACTS[11]!];
/** What they overlook on purpose is not hard to see. */
const HOLE: Act = { goal: 'dark', want: 'look', who: [['blow'], ['tallow'], ['blow', 'tallow']] };
/** Once both of them know, it goes on without an end, and now and then they are over here. */
const ALWAYS = Infinity;
const AFTER: readonly Act[] = [
  { goal: 'seen', want: 'thought', who: QUIET },
  { goal: 'both', want: 'any', who: ANY, writes: true, home: ALWAYS },
  { goal: 'whose', want: 'any', who: ANY },
  { goal: 'two', want: 'any', who: ANY },
  { goal: 'reach', want: 'any', who: ANY, home: ALWAYS },
  { goal: 'burn', want: 'any', who: OUTS },
  { goal: 'stay', want: 'any', who: ANY, writes: true },
  { goal: 'page', want: 'any', who: ANY, home: ALWAYS },
  { goal: 'seen', want: 'nothing', who: QUIET },
  { goal: 'both', want: 'any', who: ANY },
  { goal: 'dark', want: 'thought', who: ANY, writes: true, home: ALWAYS },
  { goal: 'whose', want: 'any', who: ANY },
  { goal: 'dark', want: 'nothing', who: ANY },
];

/** What else could be wanted where nothing is found for what is. */
const KINDS: readonly Goal['kind'][] = ['two', 'stay', 'dark', 'seen'];
/** What does not depend on a number that stands out, and is asked for whatever the player has thought of already. */
const FREELY: readonly Goal['kind'][] = ['both', 'page', 'whose', 'burn'];
/** The page that nobody has read. */
export const UNREAD = -2;

const actsOf = (ctx: Ctx) => (ctx.again > 0 ? AGAIN : ACTS);
const actOf = (s: Understudy, ctx: Ctx, n: number): Act => (s.end >= 4 ? AFTER[n % AFTER.length]! : actsOf(ctx)[n] ?? HOLE);

/** What anybody would write, for whoever has not. */
const ANYBODY = ([['draught', 'shield'], ['smoke', 'trim'], ['low', 'feed'], ['dark', 'light']] as const)
  .map(([key, act]) => ({ name: '', when: { p: 'ember', key }, ifs: [], dos: [{ p: 'ember', key: act, args: {} }] }));
const AGES = [300, 900, 1500, 2700];

/** Without the candle there is nobody next door to do anything to. */
const lives = (ctx: Ctx): boolean => !!ctx.beside;
/** What never comes next door: there the candle has one wick, and nobody sits beside it for whom a moth would be news. */
const ELSEWHERE = ['half', 'moth', 'thief', 'fox'];
/**
 * The cards on a wall: for each thing that wants an answer the habit that did most about it, and one more, since nobody can keep dozens
 * in sight. What no habit waits for, a hand sees to, and does what anybody would. Whoever has habits with which it is
 * dark for much of an ordinary evening has anybody's instead: there would be nothing left to make dark.
 */
function wallOf(beside: Beside, habits: Parameters<typeof plainly>[0]): Card[] {
  // What rests does nothing, and what cannot be read off a strip nobody could see through.
  const own = habits.filter((h) => (!('on' in h) || h.on) && h.when.p === 'ember' && !ELSEWHERE.includes(h.when.key) && h.ifs.every(isRead) && h.dos.every((d) => (d.p === 'ember' && !ELSEWHERE.includes(d.key)) || d.p === 'mind'));
  const most = own.toSorted((a, b) => ('done' in b ? b.done : 0) - ('done' in a ? a.done : 0));
  const four = ANYBODY.map((a) => {
    const waits = most.filter((h) => h.when.key === a.when.key);
    return waits.find((h) => h.dos[0]?.key === a.dos[0]!.key) ?? waits[0] ?? a;
  });
  const more = most.find((h) => !four.includes(h));
  const hangs = [...four, ...(more ? [more] : [])];
  // They keep the order of their turns.
  const wall = plainly([...own.filter((h) => hangs.includes(h)), ...ANYBODY.filter((a) => hangs.includes(a))]);
  const lit = glance(beside, { n: 0, seed: 1, age: AGES[0]!, sent: [], goal: ANY_TIME }, wall).fared.ember!.filter((x) => x > 0).length;
  return lit * STEP > SPAN * 0.75 ? wall : plainly(ANYBODY);
}
/** What looks after the candle in this life. */
export const wallHere = (beside: Beside): Card[] => wallOf(beside, beside.deal.length > 0 ? beside.live({ seconds: 1 })!.habits : []);
/** Their wall as it will be tomorrow. */
const wallNext = (s: Understudy): Card[] => (s.hang ? hung(s.wall, s.hang) : s.wall);
/** The wall as it hangs tonight, holes that they have made themselves included. */
export function wallTonight(s: Understudy, beside: Beside): Card[] {
  if (s.end === 3) return [];
  const way = s.hole && s.tonight && wayOf(beside, s.tonight, s.wall, s.hole.id, s.hole.key);
  return way ? withWay(s.wall, s.hole!.id, way.draft) : s.wall;
}

/** Whether an evening burns by itself. */
const glows = (beside: Beside, e: Evening, wall: Card[]): boolean => darkest(glance(beside, e, wall)) < DARK / 4;

/** An evening that has never been. */
function another(ctx: Ctx, n: number, wall: Card[], who: Act['who'], salt: number): Evening {
  const guests = who[ctx.roll(salt + 12, who.length)]!;
  // Without a match it stays dark by itself wherever draughts are slow and nobody waits for them at the door.
  const ages = guests.includes('matches') && !wall.some((h) => h.when.key === 'door') ? AGES.slice(0, 2) : AGES;
  const bare = (i: number): Evening => ({ n, seed: 1 + ctx.roll(salt + 10 + i * 1000, 100_000), age: ages[ctx.roll(salt + 11 + i * 1000, ages.length)]!, sent: [], goal: ANY_TIME });
  // It has to burn before anybody comes, or nobody could say what was their doing. That is soon seen, and to send somebody at the right moment is dear.
  let e = bare(0);
  for (let i = 1; i < 8 && !glows(ctx.beside!, e, wall); i++) e = bare(i);
  for (const [i, what] of guests.entries()) e = place(ctx.beside!, e, wall, what, (k, m) => ctx.roll(salt + 20 + i * 5 + k, m));
  return e;
}
const unread = (e: Pick<Evening, 'n'>) => e.n === UNREAD;
/** What stands in their book before the player has seen an evening. */
const firstPage = (ctx: Ctx, wall: Card[], salt: number): Evening => another(ctx, -1, wall, [['gale']], salt);
function next(s: Understudy, ctx: Ctx, l: Pick<Looking, 'want' | 'book' | 'n' | 'kind'>, salt: number): Evening {
  const { want, n, kind } = l;
  const usual = actOf(s, ctx, n);
  const act: Act = usual.goal === kind || usual === HOLE ? usual : { goal: kind, want, who: kind === 'seen' ? QUIET : ANY };
  const wall = wallNext(s);
  // It comes last, and in the place of the oldest one.
  l.book = l.book.filter((e) => !unread(e));
  if (kind === 'page') l.book = [...l.book.slice(1 - PAGES), { ...another(ctx, UNREAD, wall, ANY, salt + 3000) }];
  const { book } = l;
  // One of the book once more, but for one thing: that may be all it takes, and it may be nothing. Two of a kind in a book are enough.
  const single = book.filter((e) => !book.some((x) => x !== e && x.seed === e.seed && x.age === e.age));
  if (!(act.twin && want === 'nothing') && (single.length < book.length || want !== 'thought' || act.goal !== 'dark' || ctx.roll(salt + 2, 3) > 0)) return another(ctx, n, wall, act.who, salt);
  const from = single.length > 0 ? single : book;
  return { ...change(ctx.beside!, from[ctx.roll(salt + 3, from.length)]!, wall, (k, m) => ctx.roll(salt + 40 + k, m)), n, goal: ANY_TIME };
}

/** What there is always something for, and was not wanted the evening before. */
const other = (before: Looking['before']): Goal['kind'] => (before === 'dark' ? 'seen' : 'dark');
/** On so many evenings whatever is wanted can be looked up. */
const LOOKED_UP = 3;
/** Begins to look for the evening after this one. */
function look(s: Understudy, ctx: Ctx, n: number, book: Evening[]) {
  const { before } = s;
  const act = actOf(s, ctx, n);
  // What was wanted may have been something else than was meant.
  const again = act.goal === before && ends(s, ctx, n) === 0;
  // Where nobody can have been over here, somebody has been at a card of theirs: that is read as well, and asks for less.
  const kind = again ? other(before) : n === 0 && ctx.again === 0 && !hasCards(ctx) ? 'whose' : act.goal;
  const l = { want: again ? n < LOOKED_UP ? 'look' as const : 'thought' as const : kind === act.goal ? act.want : 'any' as const, n, book, kind };
  const e = next(s, ctx, l, 0);
  s.looking = { ...l, before, tried: 0, least: s.end >= 4 ? 1 : 2, kinds: s.end >= 4 ? KINDS.filter((k) => k !== kind && k !== before) : FREELY.includes(kind) ? [other(before)] : [], spare: null, e, at: 0, found: [], inks: [] };
}

const same = (a: Evening, b: Evening) => a.seed === b.seed && JSON.stringify(a.sent) === JSON.stringify(b.sent);
const answer = (f: Found, tags: Thought[], main: Answer['main']): Answer => ({ id: f.id, key: f.key, kind: f.kind, nays: f.nays, no: f.no, tags, main, long: longest(f) * STEP });
const NONE: Answer['main'] = ['', ''];
/** What it is to have thought of two cards: which two they are, by what they do. */
const pairMain = (wall: readonly Card[], { id, key }: Pick<Answer, 'id' | 'key'>): Answer['main'] => [`both ${changesOf(id, key).map((c) => wall.find((h) => h.id === c.id)?.dos[0]?.key ?? '').sort().join(' ')}`, 'both'];

/** With so many things to be read that would do something tonight it is a search, and no thought. The fewer there are, the sooner it is plain that nothing does it. */
const INKS = 9;
/** Of two cards the first only has to put it out for a moment, and more of them can. */
const INKS_BOTH = 14;
const PROOF = 5;
/** Somebody else has been at one of their cards: rather at one that it was not the last time, and what came of it is to be seen. */
function whose(s: Understudy, ctx: Ctx, { found, e }: Looking, wall: Card[], salt: number): ReturnType<typeof settle> {
  const beside = ctx.beside!;
  const does_ = (f: Found) => wall.find((h) => h.id === f.id)!.dos[0]?.key ?? '';
  const all = found.filter((f) => longest(f) >= DARK && plain(beside, e, wall, f));
  const ids = [...new Set(all.map((f) => f.id))].filter((id) => all.some((f) => f.id === id && `whose ${does_(f)}` !== s.last));
  const id = ids[ctx.roll(salt + 81, Math.max(1, ids.length))];
  const his = all.filter((f) => f.id === id);
  const f = his[ctx.roll(salt + 82, Math.max(1, his.length))];
  if (!f) return undefined;
  const name = `whose ${does_(f)}`;
  return { goal: { ...ANY_TIME, kind: 'whose' }, worth: 2, open: [answer(f, ['whose'], [name, name])] };
}
/** Whether this is the evening, now that all there is to do on it has been gone through, and what is wanted of it. */
function settle(s: Understudy, ctx: Ctx, l: Looking, salt: number, time: Time): { goal: Goal; open: Answer[]; worth: number; idle?: number } | undefined {
  const beside = ctx.beside!;
  const wall = wallNext(s);
  const { found, e, want } = l;
  // Nothing is gone through that has nothing to do with it.
  const few = want === 'nothing' ? PROOF : l.kind === 'both' ? INKS_BOTH : INKS;
  if (l.kind === 'whose') return whose(s, ctx, l, wall, salt);
  if (l.least > 0 && anyTime(l.kind) && l.inks.length > few) return undefined;
  if (want === 'nothing' && l.kind === 'dark') return found.length > 2 ? { goal: ANY_TIME, worth: 2, open: byLure(found.map((f) => answer(f, [], NONE))) } : undefined;
  const goals = times(l.kind, live(beside, e, wall), found, (i, n) => ctx.roll(salt + 60 + (i % 30), n));
  if (want === 'nothing') {
    const readings = (g: Goal) => new Set(found.filter((f) => does(g, f)).map((f) => `${f.id} ${readingOf(f.key, wall.find((h) => h.id === f.id)!)}`)).size;
    const goal = goals.find((g) => answers(g, found).length === 0 && readings(g) > 1 && readings(g) <= few);
    return goal && { goal, worth: 2, open: byLure(found.filter((f) => does(goal, f)).map((f) => answer(f, [], NONE))) };
  }
  const known = new Map<Found, Thought[]>();
  let best: { goal: Goal; all: Found[]; open: Answer[]; worth: number } | undefined;
  const from = ctx.roll(salt + 95, Math.max(1, goals.length));
  for (const goal of [...goals.slice(from), ...goals.slice(0, from)]) {
    // Nothing is worth more than a thought that is new, and to know each of them is dear.
    if (best?.worth === 2) break;
    const all = answers(goal, found);
    const easy = all.some((f) => f.nays === 0);
    if (all.length === 0 || (all.length > PLENTY && l.least >= 0) || (want === 'look' && !easy) || (want === 'thought' && (easy || all.every((f) => f.nays > FEW)))) continue;
    // Where nobody has read the last page, something has to get past the others and not past that one.
    if (l.kind === 'page' && !found.some((f) => f.no.length > 0 && does(goal, f))) continue;
    // Whatever is dark at another time leads astray.
    const astray = goal.kind === 'stay' ? found.some((f) => f.no.length === 0 && !all.includes(f)) : goal.kind === 'two' && found.some((f) => does({ ...goal, kind: 'stay', to: goal.at + PASSING }, f) && !does(goal, f));
    const open = all.map((f) => {
      const deed = (x: number) => wall.find((h) => h.id === x)!.dos[0]?.key ?? '';
      if (l.kind === 'both') return answer(f, ['both'], pairMain(wall, f));
      if (l.kind === 'burn') return answer(f, ['mend'], [`mend ${deed(f.id)}`, `mend ${deed(f.id)} ${f.key[0]}`]);
      if (!known.has(f)) time.left -= THOUGHT;
      const tags = known.get(f) ?? known.set(f, thoughts(beside, { ...e, goal }, l.book, wall, s.wrote, f)).get(f)!;
      return answer(f, astray ? [...tags, goal.kind === 'stay' ? 'elsewhere' : 'again'] : tags, chief(tags, deed(f.id), goal));
    });
    const least = Math.min(...open.map((a) => worth(a.main, s.met, s.last)));
    if (want !== 'look' && least < Math.min(1, l.least)) continue;
    // One of them has to be there for somebody to find, and not for whoever tries everything.
    if (l.least > 0 && !FREELY.includes(l.kind) && !all.some((f, i) => f.nays <= FEW && steps(open[i]!.tags) <= (l.n < LATE ? 2 : 3) && plain(beside, { ...e, goal }, wall, f))) continue;
    if (!best || least > best.worth) best = { goal, all, open, worth: want === 'look' ? 2 : least };
  }
  if (!best) return undefined;
  // Whoever has nothing to do with it does not come.
  const idle = needs(beside, { ...e, goal: best.goal }, wall, best.all).indexOf(false);
  return { goal: best.goal, open: l.kind === 'both' ? best.open.toSorted((a, b) => a.nays - b.nays) : byLength(best.open), worth: best.worth, ...(idle >= 0 && { idle }) };
}
/** The one that somebody might have tried comes first. */
const byLure = (all: Answer[]) => all.toSorted((a, b) => Number(a.key.startsWith('>')) - Number(b.key.startsWith('>')) || a.nays - b.nays || b.long - a.long).slice(0, PLENTY);
const byLength = (all: Answer[]) => all.toSorted((a, b) => b.long - a.long).slice(0, PLENTY);

/** Where it is out for longer than so many looks nobody would call it mended. */
const GLOOM = 40;
/** Goes on looking: with this evening, or with another one. */
function goOn(s: Understudy, ctx: Ctx, l: Looking, salt: number, time: Time) {
  const wall = wallNext(s);
  const pass = () => {
    [l.at, l.found, l.inks] = [0, [], []];
    // What can be looked up is soon seen, and what has been thought twice is taken once more only when there is nothing else for very long.
    if (++l.tried >= (l.want === 'look' || (l.want === 'any' && l.least > 0) ? (l.spare || FREELY.includes(l.kind) ? 2 : 5) * TRIES : TRIES)) {
      l.tried = 0;
      if (l.spare) {
        [s.coming, s.looking] = [l.spare, null];
        return;
      }
      // The first page of all is made up, and another will do as well: there are walls with which nothing whatever gets past some of them.
      if (l.n === 0) l.book = [firstPage(ctx, wall, salt + 500)];
      // Whoever knows all of it has something else wanted of them, and never what was wanted yesterday.
      if ((l.want === 'thought' || FREELY.includes(l.kind)) && l.kinds.length > 0) [l.kind, l.want] = [l.kinds.shift()!, 'thought'];
      // Hardly anything gets past a book like this one, so they have lost a page of it. Whoever wanted to sit down passes.
      else if (l.want === 'any' && l.least <= 0) {
        // Not even that: a page less each time, and nobody passes, until nothing in the book is in the way.
        l.least -= 1;
        l.kind = ends(s, ctx, l.n) > 0 ? 'dark' : other(l.before);
        if (l.n > 0) l.book = l.book.slice(1);
      } else if (l.book.length === PAGES && (l.kind === 'dark' || l.kind === 'seen')) l.book = l.book.slice(1);
      // Once somebody has passed, there is hardly an evening on which it could not go out before them.
      else if (l.want === 'thought' && l.kind !== 'seen' && l.before !== 'seen' && s.met.passer) l.kind = 'seen';
      else [l.want, l.least] = ['any', l.want === 'any' ? 0 : 1];
    }
    l.e = next(s, ctx, l, salt);
  };
  if (l.at === 0) {
    time.left -= BEGUN;
    const burns_ = darkest(glance(ctx.beside!, l.e, wall));
    if (l.book.some((e) => same(e, l.e)) || (l.kind === 'burn' ? burns_ * STEP < PASSING || burns_ > GLOOM : !(l.want === 'any' && l.least <= 0) && burns_ >= DARK / 4)) return pass();
  }
  const done = sift(ctx.beside!, l, wall, s.known, time);
  // To know what an answer asks for is dear, and waits for a beat that has time for it.
  if (done === 'more' || (done === 'over' && l.at > 0 && time.left < THOUGHT)) return;
  const is = done === 'over' ? settle(s, ctx, l, salt, time) : undefined;
  if (!is) {
    if (l.least > LEAST) return pass();
    // Every card has been gone through and none does it, so there is nothing for tonight, and that is true.
    [s.coming, s.looking] = [{ e: { ...l.e, goal: { ...ANY_TIME, kind: l.kind === 'seen' ? 'seen' : 'dark', ...(l.kind === 'seen' && { at: SPAN / 2, to: SPAN / 2 + PASSING }) } }, book: l.book, open: [], none: true, hole: null }, null];
    return;
  }
  if (is.idle !== undefined && l.e.sent.length > 0) {
    [l.e, l.at, l.found] = [{ ...l.e, sent: l.e.sent.filter((_, i) => i !== is.idle) }, 0, []];
    l.inks = [];
    return;
  }
  const none = l.want === 'nothing';
  let hole: Hole | null = null;
  if (ends(s, ctx, l.n) === 1) {
    const a = is.open.find((x) => x.nays === 0) ?? is.open[0];
    const way = wayOf(ctx.beside!, l.e, wall, a!.id, a!.key)!;
    const { spans } = effect(glance(ctx.beside!, l.e, wall), glance(ctx.beside!, l.e, wall, withWay(wall, a!.id, way.draft)));
    const [from] = spans.toSorted((x, y) => y[1] - y[0] - (x[1] - x[0]))[0]!;
    hole = { id: a!.id, key: a!.key, at: Math.ceil((from + 10) / 20) * 20 };
  }
  const found: Coming = { e: { ...l.e, goal: hole ? passes(hole) : is.goal }, book: l.book, open: is.open, none, hole };
  if (is.worth < l.least) {
    l.spare ??= found;
    return pass();
  }
  [s.coming, s.looking] = [found, null];
}
const passes = ({ at }: Hole): Goal => ({ kind: 'seen', at, to: at + PASSING });

/** Which evening of the end this would be, or 0. */
const ends = (s: Understudy, ctx: Ctx, n: number) => (s.end >= 4 ? 0 : Math.max(0, n - actsOf(ctx).length + 1));

/** The hole of yesterday, at the same minute on another evening. */
function sameHole(s: Understudy, ctx: Ctx, l: Looking) {
  const beside = ctx.beside!;
  const hole = s.hole!;
  for (let i = 0; i < 12; i++) {
    const e = another(ctx, l.n, s.wall, [['blow'], ['matches', 'blow'], ['gale'], ['tallow'], ['blow', 'tallow']], 100 * i);
    const way = wayOf(beside, e, s.wall, hole.id, hole.key);
    const { spans } = effect(glance(beside, e, s.wall), glance(beside, e, s.wall, way ? withWay(s.wall, hole.id, way.draft) : s.wall));
    const it = spans.some(([a, b]) => a <= hole.at && b >= hole.at + PASSING);
    // Nobody waits for it for ever: then it is another minute, and still the same card.
    const other = ++l.tried > 40 * TRIES ? spans.find(([a, b]) => b - a >= 2 * PASSING) : undefined;
    // And then it is yesterday once more, on which it is dark there for certain.
    const yesterday = l.tried > 80 * TRIES ? s.tonight ?? s.past.at(-1) : undefined;
    if (yesterday) {
      s.coming = { e: { ...yesterday, n: l.n }, book: l.book, open: s.open, none: false, hole };
      s.looking = null;
      return;
    }
    if (!it && !other) continue;
    const at = it ? hole.at : Math.ceil((other![0] + 10) / 20) * 20;
    s.coming = { e: { ...e, goal: passes({ ...hole, at }) }, book: l.book, open: s.open, none: false, hole: { ...hole, at } };
    s.looking = null;
    return;
  }
}

/** What is said when something is wanted for the first time. */
const NEWS: Readonly<Record<string, string>> = { veiled: 'veiled', seen: 'passer', stay: 'sitter', two: 'pair', burn: 'company', both: 'both', reach: 'reach', page: 'unread' };
/** Tells the next of the things that are said in turn. */
function tellNext(s: Understudy, ctx: Ctx, kind: string, weight = 8) {
  s.told[kind] = (s.told[kind] ?? 0) + 1;
  ctx.tell(kind, weight, { n: s.told[kind]! });
}
/** It gets dark, once there is an evening for it. */
function evening(s: Understudy, ctx: Ctx) {
  if (!s.coming || s.tonight || s.writing) return;
  hangUp(s, ctx);
  const { e, book, open, none, hole } = s.coming;
  const loose = book.length < Math.min(PAGES, s.evenings + 1);
  [s.tonight, s.book, s.open, s.none, s.hole, s.coming, s.backs, s.asked, s.shown] = [e, book, open, none, hole, null, 0, ctx.now, []];
  [s.before, s.unread] = [e.goal.kind, e.goal.kind === 'page'];
  const n = ends(s, ctx, s.evenings);
  if (n > 0) s.end = Math.min(3, n);
  const said = s.end === 1 ? 'hole' : s.end === 2 ? 'hole-again' : s.end === 3 ? 'empty'
    : NEWS[e.goal.kind] ?? (e.sent.some((x) => x.what === 'matches') ? 'borrowed' : '');
  if (n > 0 && s.end < 4) ctx.tell(said, 12);
  else if (e.goal.kind === 'whose') tellNext(s, ctx, 'whose', 10);
  else if (said && !s.met[said]) {
    s.met[said] = 1;
    ctx.first('rule', said);
    ctx.tell(said, 9);
  }
  else if (loose) tellNext(s, ctx, 'loose', 5);
  if (n === 0 && s.peeks === 0 && !s.met.veiled && e.goal.kind !== 'whose') {
    s.met.veiled = 1;
    ctx.first('rule', 'veiled');
    ctx.tell('veiled', 10);
  }
  for (const { what } of e.sent) ctx.first('rule', what);
  ctx.first('sense', 'goal');
  if (e.sent.length > 0) ctx.first('sense', 'guest');
  // Whoever thinks about tonight need not wait for tomorrow, whatever comes of tonight.
  if (s.end !== 3) {
    const next = [...s.book, e].slice(-PAGES);
    look(s, ctx, s.evenings + 1, next);
    if (!none && !hole && fools(e) && writesNow(s, ctx, s.won + 1)) {
      const then = { ...s };
      writes(then, ctx, open[0]!.id, next);
      look(then, ctx, s.evenings + 1, next);
      s.ahead = { id: open[0]!.id, writing: then.writing, looking: then.looking, coming: null, hang: null };
    }
  }
  ctx.signal('evening');
}

/** Whether whatever is done tonight is a trick. */
const fools = ({ goal: { kind } }: Evening): boolean => kind !== 'whose' && kind !== 'burn';
/** Whether a trick like this has fooled them, or like one of the two: for as long as that card hangs they find it. */
const knows = (s: Pick<Understudy, 'known'>, beside: Beside, e: Evening, wall: readonly Card[], { id, key }: Pick<Answer, 'id' | 'key'>): boolean =>
  s.known.length > 0 && changesOf(id, key).some((c) => { const kind = wayOf(beside, e, wall, c.id, c.key)?.kind; return s.known.some((k) => k.id === c.id && k.kind === kind); });
/** Tomorrow was looked for before anybody knew what would come of tonight. Whether it will still do. */
function still(s: Understudy, ctx: Ctx): boolean {
  const next = s.looking?.kind ?? s.coming?.e.goal.kind;
  // A search from before what was wanted yesterday was never wanted again.
  if (next === s.before && ends(s, ctx, s.evenings + 1) === 0) return false;
  const wall = wallNext(s);
  // What they know of a card is forgotten with it.
  const known = (e: Evening, a: Pick<Answer, 'id' | 'key'>) => knows({ ...s, known: s.known.filter((k) => k.id !== s.hang?.id) }, ctx.beside!, e, wall, a);
  const { want } = actOf(s, ctx, s.evenings + 1);
  const good = (c: Coming | null): boolean => {
    if (!c || c.hole || c.none || c.e.goal.kind === 'whose') return !!c;
    c.open = c.open.filter((a) => !known(c.e, a));
    if (FREELY.includes(c.e.goal.kind)) return c.open.length > 0;
    return c.open.some((a) => a.nays <= FEW) && (want !== 'look' || c.open.some((a) => a.nays === 0)) && (want !== 'thought' || c.open.every((a) => worth(a.main, s.met, s.last) > 0));
  };
  if (!s.looking) return good(s.coming);
  const { e } = s.looking;
  s.looking.found = s.looking.found.filter((f) => !known(e, f));
  if (!good(s.looking.spare)) s.looking.spare = null;
  return true;
}

/** It is over, and goes into their book, whatever came of it. */
function over(s: Understudy, ctx: Ctx, slipped: Omit<NonNullable<Understudy['slipped']>, 'at' | 'by' | 'due'>) {
  const due = slipped.end === 'dark' && fools(s.tonight!) && writesNow(s, ctx, s.won);
  // Nor was their book of any use where they have not opened it.
  if (s.peeks > 0 && s.tonight!.goal.kind !== 'whose' && !slipped.hand) s.peeks -= 1;
  s.slipped = { ...slipped, at: ctx.now, by: Math.max(0, ctx.habit), due };
  s.unread = false;
  ctx.signal('done');
  const e = s.tonight!;
  s.past = [...s.past, e].slice(-REMEMBERED);
  const book = [...s.book, e].slice(-PAGES);
  const { ahead } = s;
  s.ahead = null;
  if (slipped.end === 'dark' && s.end >= 4) s.folk.free = Math.min(PAGES, s.folk.free + 1);
  const foreseen = due && ahead?.id === slipped.id;
  if (foreseen) [s.writing, s.looking, s.coming, s.hang] = [ahead.writing, ahead.looking, ahead.coming, ahead.hang];
  else if (due) writes(s, ctx, slipped.id, book);
  if ((due && !foreseen) || !still(s, ctx)) {
    s.coming = null;
    look(s, ctx, s.evenings + 1, book);
  }
}
/** They write once for every evening that says so, and make up for it later where nobody was fooled. */
function writesNow(s: Understudy, ctx: Ctx, won: number): boolean {
  if (ends(s, ctx, s.evenings + 1) > 0) return false;
  const times = Array.from({ length: s.evenings + 1 }, (_, n) => actOf(s, ctx, n)).filter((a) => a.writes).length;
  return s.end >= 4 ? won % 2 === 0 : s.written < times;
}
const once = (met: Understudy['met'], main: readonly string[]) => ({ ...met, ...Object.fromEntries(main.map((t) => [t, (met[t] ?? 0) + 1])) });
/** What is looked for while tonight is still open is for afterwards, when tonight's thought has been had. */
const later = (s: Understudy): Understudy => (undecided(s) && !s.none && s.open[0] ? { ...s, met: once(s.met, s.open[0].main), last: s.open[0].main[0] } : s);
const have = (s: Understudy, main: readonly string[], tags: readonly Thought[], ctx: Ctx) => {
  s.met = once(s.met, main);
  s.last = main[0] ?? '';
  // Whoever looks a number up has not thought about the rest of it.
  const looked = tags.filter((t) => t === 'number' || t === 'word');
  for (const t of looked.length > 0 ? looked : tags) if (LOOKS_FOR[t] && !s.words.includes(t)) {
    s.words.push(t);
    ctx.first('rule', `thought-${t}`);
  }
};

function morning(s: Understudy, ctx: Ctx) {
  if (comesNow(s, ctx)) s.due = true;
  if (!s.slipped?.hand) s.doubt = Math.max(0, s.doubt - 1);
  [s.slipped, s.tonight, s.fresh] = [null, null, 0];
  s.evenings += 1;
  // Nobody remembers for ever what they have thought of before.
  if (s.end >= 4 && s.evenings % FORGETS === 0) s.met = toldOnly(s.met);
  wearies(s, ctx);
  evening(s, ctx);
}
/** Once it goes on without an end a thought is as good as new after so many evenings. */
const FORGETS = 8;
/** What has been told once is not told again because somebody else sits there. */
const TOLD = ['borrowed', ...Object.values(NEWS)];
const toldOnly = (met: Understudy['met']) => Object.fromEntries(Object.entries(met).filter(([t]) => TOLD.includes(t)));
/** Somebody else sits there from now on: it is their cards that hang there, their pages are the book, and nobody has fooled them yet. */
function sits(s: Understudy, ctx: Ctx, by: string) {
  const { folk } = s;
  const { wall, wrote, known, book, hang, writing } = s;
  folk.desks[folk.by] = { wall, wrote, known, book, hang, writing };
  const { pages, wall: theirs } = folk.found.find((f) => f.who === by) ?? { pages: [], wall: [] };
  const fresh: Desk = { wall: by === YOU ? wallHere(ctx.beside!) : theirs, wrote: [], known: [], book: pages, hang: null, writing: null };
  // The player goes by what they have at home, whatever that was the last time.
  Object.assign(s, (by !== YOU && folk.desks[by]) || fresh, { fresh: 0, ahead: null, coming: null, tonight: null, slipped: null, hole: null, open: [], none: false, backs: 0, shown: [], met: toldOnly(s.met) });
  Object.assign(folk, { by, since: s.evenings });
  delete folk.weary;
  look(s, ctx, s.evenings, s.book);
}
/** What they have written is on the wall before anybody comes. */
function hangUp(s: Understudy, ctx: Ctx) {
  const card = s.hang;
  if (!card) return;
  s.wall = hung(s.wall, card);
  if (!s.wrote.includes(card.id)) s.wrote.push(card.id);
  // What they knew was about the card that is gone.
  s.known = s.known.filter((k) => k.id !== card.id);
  [s.fresh, s.hang] = [card.id, null];
  s.written += 1;
  tellNext(s, ctx, 'wrote', 11);
  ctx.signal('written');
}

const isOpen = (s: Understudy) => !!s.own && !s.own.done;
/** Whether they come over after the evening that has just been. */
const comesNow = (s: Understudy, ctx: Ctx): boolean => {
  const { home } = actOf(s, ctx, s.evenings);
  return home !== undefined && s.here.past + s.here.held + (isOpen(s) ? 1 : 0) < home + (ctx.again > 0 ? 0 : 1) && ends(s, ctx, s.evenings) === 0;
};
/** Nobody has done anything here yet, on either side: before the player is asked for a card of their own they find out one of theirs, on their own wall, where they know every card. */
export const isUntouched = (s: Understudy): boolean => s.evenings === 0 && s.won + s.caught + s.here.past + s.here.held === 0 && !s.slipped;
/** What they did over here before the first evening is there to be found, or has just been. */
export const isFirstHere = (s: Understudy): boolean => !!s.own && s.evenings === 0 && s.theirs.length === 1 && s.won + s.caught === 0;
const comesFirst = (s: Understudy, ctx: Ctx): boolean => ctx.again === 0 && isUntouched(s) && !s.own && (s.seeking?.tried ?? 0) <= ENOUGH_OF_IT;
/** They think about the player's cards once they have learnt something, before the first evening, and whenever they are asked in. */
const thinks = (s: Understudy, ctx: Ctx): boolean => !s.ready && !isOpen(s) && (s.learnt.length >= ARMED || comesFirst(s, ctx) || (s.due && s.theirs.length > 0));
/** What came of the last one can be read for so long before there is another. */
const READ_FOR = HOUR;
/** What hangs over here. */
const mineNow = (ctx: Ctx) => ownWall(ctx.beside!.deal.length > 0 ? ctx.beside!.live({ seconds: 1 })!.habits : []);
/** There is nothing of the player's own to be at. */
const NEVER = 1000;
const hasCards = (ctx: Ctx): boolean => { const { wall, hands } = mineNow(ctx); return hands.length < wall.length; };
/** So many looks at the player's cards are taken in a beat while somebody waits for what comes of it. */
const AT_ONCE = 4;
const LONELY = [[], ['blow'], ['gale'], ['matches'], ['tallow'], ['matches', 'blow'], ['blow', 'gale']];
/** Looks for what they could do over here. There has to be a card of the player's own. */
function schemes(s: Understudy, ctx: Ctx): Pick<Understudy, 'seeking' | 'ready'> {
  if (!s.seeking || (s.seeking.n !== s.evenings && s.seeking.tried > ENOUGH_OF_IT)) {
    const mine = mineNow(ctx);
    const leaves = [...s.mine, ...s.past.toReversed().filter((e) => isFine(ctx.beside!, e, mine.wall))].filter((x, i, all) => all.findIndex((y) => y.n === x.n) === i).slice(0, PAGES + 1);
    s.seeking = { ...mine, leaves, n: s.evenings, tried: 0, e: null, at: 0, spare: null };
  }
  const l = s.seeking;
  if (l.hands.length === l.wall.length) l.tried = NEVER;
  // Every other one is an evening that has been next door, and the player has seen it there.
  const from = (i: number): Evening => {
    const seen = i % 2 === 0 && s.past.at(-1 - i / 2);
    const e = seen || another(ctx, 0, l.wall, LONELY, 20_000 + i * 50);
    return seen ? e : { ...e, n: BEFORE - e.seed };
  };
  let ready: Ready | null = null;
  for (let i = s.due || comesFirst(s, ctx) ? AT_ONCE : 1; i > 0 && !ready; i--) ready = seek(ctx.beside!, l, { from, learnt: s.learnt, lately: s.theirs, easy: s.theirs.length === 0 });
  return { seeking: ready ? null : l, ready };
}
/** How it stands with the next time that they are over here: something waits to be found, they are at it, they can think of nothing for these cards, or the player has not left the door open. */
export type Door = 'open' | 'thinking' | 'stuck' | 'shut';
export const doorOf = (s: Understudy): Door | undefined => (s.theirs.length === 0 ? undefined : isOpen(s) ? 'open' : !s.due ? 'shut' : !s.ready && s.seeking && s.seeking.tried > ENOUGH_OF_IT ? 'stuck' : 'thinking');
/** It has gone out over here, and that waits for the player for as long as it takes. */
function comes(s: Understudy, ctx: Ctx, kind?: string): boolean {
  if (!s.due || !s.ready || isOpen(s) || (s.own && ctx.now - s.own.at < READ_FOR)) return false;
  // Whoever has written something else on their wall since has it as it is now.
  if (JSON.stringify(mineNow(ctx).wall) !== JSON.stringify(s.ready.wall)) {
    s.ready = null;
    return false;
  }
  s.own = { ...s.ready, wrong: null, done: null, at: ctx.now, asked: ctx.now };
  s.theirs = [asTried(s.own), ...s.theirs].slice(0, 8);
  [s.ready, s.due] = [null, false];
  if (ctx.first('rule', 'own')) ctx.tell('here', 16, isUntouched(s) ? { first: 1 } : {});
  else if (kind) ctx.tell(kind, 12);
  else tellNext(s, ctx, 'here-past', 12);
  ctx.signal('own');
  return true;
}
/** It has been found, or told. Which evening goes into the player's own book is what is left to be said about it. */
function settled(s: Understudy, ctx: Ctx, done: 'found' | 'told') {
  Object.assign(s.own!, { done, at: ctx.now });
  s.here[done === 'found' ? 'held' : 'past'] += 1;
  if (done === 'found') s.fronts = [...s.fronts, asItWent(ctx.beside!, s.own!).find((c) => c.id === s.own!.id)!].slice(-PENS);
  if (done === 'found') for (const e of s.own!.book) s.saved[e.n] = (s.saved[e.n] ?? 0) + 1;
  tellNext(s, ctx, done === 'found' ? 'here-held' : 'here-told');
  ctx.signal('home');
}
/** The evenings that could go into the player's own book now: the one that it was about, and two more. */
export const keepable = (s: Understudy): Evening[] => (s.own?.done && !s.own.kept ? [s.own.e, ...s.past.toReversed()].filter((x, i, all) => !s.mine.some((y) => same(x, y)) && all.findIndex((y) => same(x, y)) === i).slice(0, PAGES) : []);
/** The player is out. What was wanted of tonight still is, and somebody comes over here. */
function visit(s: Understudy, ctx: Ctx) {
  if (s.tonight && !s.hole && ends(s, ctx, s.evenings) === 0) s.due = true;
  if (!comes(s, ctx, 'called')) ctx.tell(undecided(s) && !s.slipped ? 'waited' : 'reading', 5);
}
function goesOn(s: Understudy, ctx: Ctx) {
  if (s.slipped?.end === 'caught' && s.backs < backsOf(s)) s.slipped = null;
  else if (s.slipped) morning(s, ctx);
}

/** What a habit can be told to look for: thoughts that the player has had, each by what there is to see. */
const LOOKS_FOR: Readonly<Partial<Record<Thought, string>>> = {
  number: 'a number that stands out', word: 'a draught that stands out', twice: 'two noes in a row', lent: 'what a match would have mended', free: 'a no that costs nothing',
  sigh: 'a draught that the flame can take', blink: 'a hand that is missing just then', wick: 'a wick that is left too long', when: 'another “when”', theirs: 'what they wrote themselves',
  both: 'two cards that do it together', mend: 'what would have kept it burning',
};
const KEEPS: Readonly<Record<string, string>> = { '@most': 'the evening that would show up most', '@saved': 'the evening that has saved you', '@last': 'the last evening' };
const NAMES: Readonly<Record<string, string>> = { light: 'the match card', feed: 'the feeding card', shield: 'the hand card', trim: 'the trimming card' };
/** The cards on their wall, by what they do. The second of two hand cards is the second. */
const namesOf = (wall: readonly Card[]) => wall.map((h, i) => {
  const key = h.dos.find((d) => d.p === 'ember')?.key ?? 'none';
  const n = wall.slice(0, i).filter((x) => x.dos.some((d) => d.key === key)).length;
  return { id: h.id, value: n === 0 ? key : `${key}${n + 1}`, say: `${n === 0 ? '' : 'the other: '}${NAMES[key] ?? 'the odd card'}` };
});
/** What a card is called where another one can be meant as well: “The feeding card”, and “Your feeding card” where it is one of those that were changed. */
export function nameOn(wall: readonly Card[], id: number, changed: readonly number[], whose: string): string {
  const { say } = namesOf(wall).find((x) => x.id === id)!;
  return changed.includes(id) ? say.replace(/^.*the /, `${whose} `) : say.replace(': the', '').replace('the', 'The');
}
/** The card that a habit would slip in tonight. */
function pick(s: Understudy, { habit, way }: Args): Answer | undefined {
  if (s.none || s.hole) return undefined;
  const id = namesOf(s.wall).find((x) => x.value === habit)?.id;
  return s.open.find((a) => (habit === '@any' || a.id === id) && a.tags.includes(way!.slice(1) as Thought));
}
/** What a habit goes by that says which card somebody has been at: the one that was called last before it went out, or that was called oftenest and did nothing. */
const POINTS: Readonly<Record<string, string>> = { '@last': 'the card that was called last before it went dark', '@idle': 'the card that was called oftenest and did nothing' };
function pointed(s: Understudy, beside: Beside, how: string): number {
  if (!(how in POINTS)) return Number(how);
  const { id, key } = s.open[0]!;
  const night = live(beside, s.tonight!, s.wall, wallWith(beside, s.tonight!, s.wall, id, key));
  if (how === '@last') {
    const [from] = effect(live(beside, s.tonight!, s.wall), night).spans.toSorted((x, y) => y[1] - y[0] - (x[1] - x[0]))[0] ?? [SPAN];
    return night.calls.findLast((c) => c.at - night.from <= from)?.h ?? s.wall[0]!.id;
  }
  const idle = s.wall.map((h) => night.calls.filter((c) => c.h === h.id && c.did.length === 0).length);
  return s.wall[idle.indexOf(Math.max(...idle))]!.id;
}
const isWhose = (s: Understudy) => s.tonight?.goal.kind === 'whose';
const undecided = (s: Understudy) => !!s.tonight && !s.hole && s.end !== 3 && (!s.slipped || (s.slipped.end === 'caught' && s.backs < backsOf(s)));
const GOALS: Readonly<Record<string, string>> = {
  dark: 'a long darkness', seen: 'that it goes out before somebody', stay: 'darkness for somebody who sits there', two: 'darkness for one and light for the next', burn: 'light for somebody who passes', both: 'darkness by two cards',
  reach: 'darkness by the one card within reach', page: 'darkness, with a page that nobody has read', whose: 'to know whose card it was',
};
export const SAY: Readonly<Record<string, string>> = { gale: 'a gale', blow: 'somebody who blows', tallow: 'too much tallow', matches: 'matches borrowed' };

/** Only a hand that has thought of something itself has a question for it. */
function finds(s: Understudy, ctx: Ctx) { if (ctx.habit === 0) s.brought = earns(s.brought); }

/** Somebody has been at a card, and the player says at which: -1 is that they say nothing. */
function answered(s: Understudy, ctx: Ctx, id: number): boolean {
  const beside = ctx.beside!;
  const [a] = s.open as [Answer];
  const wall = wallWith(beside, s.tonight!, s.wall, a.id, a.key)!;
  const [was, night] = [live(beside, s.tonight!, s.wall), live(beside, s.tonight!, s.wall, wall)];
  const right = id === a.id;
  have(s, a.main, [], ctx);
  over(s, ctx, { id: a.id, key: a.key, end: right ? 'right' : 'wrong', page: -1, dark: darker(was, night), long: a.long, why: blame(was, night, wall), ...(!right && id > 0 && { not: id }) });
  tellNext(s, ctx, right ? 'whose-right' : 'whose-wrong');
  if (right) finds(s, ctx);
  return right;
}

const slipSlots: NonNullable<DeedSpec<Understudy>['slots']> = [
  { name: 'way', options: (s, forHabit) => (forHabit ? Object.entries(LOOKS_FOR).filter(([t]) => t === 'number' || s.words.includes(t as Thought)).map(([t, say]) => ({ value: `@${t}`, say })) : s.open.map((a) => ({ value: a.key, say: a.key }))) },
  { name: 'habit', options: (s, forHabit) => (forHabit ? [{ value: '@any', say: 'whichever card it is on' }, ...namesOf(s.wall)] : s.wall.map((h) => ({ value: String(h.id), say: String(h.id) }))) },
];
/** From which evening of their book on they try a card: all of them, or, where it is in their own hand, only as many as that has fooled them on lately. */
export const tries = (s: Pick<Understudy, 'book' | 'doubt'>, forged: boolean): number => (forged ? Math.max(0, s.book.length - s.doubt) : 0);
/** A card is slipped in. They try it on the evenings in their book, unless it is in their own hand: then they take it for one of theirs, for as long as that has not been too often. */
function slipIn(s: Understudy, args: Args, ctx: Ctx, forged: boolean): boolean {
  const beside = ctx.beside!;
  const chosen = args.way!.startsWith('@') ? pick(s, args)! : { id: Number(args.habit), key: args.way! };
  const { goal } = s.tonight!;
  const changes = changesOf(chosen.id, chosen.key);
  const wall = wallWith(beside, s.tonight!, s.wall, chosen.id, chosen.key);
  // Two cards at once they would notice on any other evening, and what is out of reach is out of reach.
  if (!wall || changes.length > (goal.kind === 'both' ? 2 : 1) || new Set(changes.map((c) => c.id)).size < changes.length || (goal.only !== undefined && goal.only !== chosen.id)) return false;
  if (knows(s, beside, s.tonight!, s.wall, chosen)) return false;
  // Whatever does nothing is not worth getting up for: the page says so before.
  const does_ = effect(live(beside, s.tonight!, s.wall), live(beside, s.tonight!, s.wall, wall));
  if (!does(goal, does_)) return false;
  const page = s.book.findIndex((e, i) => i >= tries(s, forged) && !holds(live(beside, e, s.wall), live(beside, e, s.wall, wall)));
  const on = page < 0 ? s.tonight! : s.book[page]!;
  const [without, night] = [live(beside, on, s.wall), live(beside, on, s.wall, wall)];
  const dark = darker(without, night);
  const what = { id: chosen.id, key: chosen.key, page, dark, long: longest(effect(without, night)) * STEP, why: goal.kind === 'burn' && page < 0 ? [] : blame(without, night, wall, page < 0 ? goal : ANY_TIME) };
  // There are more pairs than those that were looked for, and whoever finds one has had the same thought.
  const is: Pick<Answer, 'main' | 'tags'> | undefined = changes.length > 1 ? { main: pairMain(s.wall, chosen), tags: ['both'] } : s.open.find((a) => a.id === chosen.id && a.key === chosen.key);
  if (page >= 0) {
    // It comes back with the evening pinned to it.
    if (page === s.book.length - 1) s.unread = false;
    s.caught += 1;
    s.backs += 1;
    s.shown.push(page);
    ctx.first('failure', what.why[0]?.why ?? 'out');
    if (s.backs < backsOf(s)) s.slipped = { ...what, end: 'caught', at: ctx.now, by: Math.max(0, ctx.habit), due: false };
    else {
      have(s, s.open[0]?.main ?? [], s.open[0]?.tags ?? [], ctx);
      over(s, ctx, { ...what, end: 'caught' });
    }
    ctx.first('sense', 'backs');
    tellNext(s, ctx, forged ? 'doubted' : s.backs < backsOf(s) ? 'caught' : 'over');
    ctx.signal('back');
    return false;
  }
  s.won += 1;
  finds(s, ctx);
  if (forged) {
    if (s.fronts.length >= s.pens) s.fronts = s.fronts.slice(1);
    s.pens -= 1;
    // The hand is theirs, and it has not been them: they look twice from now on.
    if (s.doubt === 0) ctx.first('rule', 'doubt');
    s.doubt = Math.min(PAGES, s.doubt + 1);
  }
  // Of two at once they never make out which of them it was, and nobody is the wiser for a good turn.
  if (changes.length === 1 && fools(s.tonight!)) {
    const { kind } = wayOf(beside, s.tonight!, s.wall, chosen.id, chosen.key)!;
    s.known.push({ id: chosen.id, kind });
    s.learnt = [...s.learnt.filter((k) => k !== kind), kind];
    ctx.first('sense', 'knows');
  }
  have(s, is?.main ?? [], is?.tags ?? [], ctx);
  if (goal.kind !== 'dark') s.seen += 1;
  over(s, ctx, { ...what, end: 'dark', ...(forged && { hand: true }) });
  if (forged && fools(s.tonight!)) tellNext(s, ctx, 'forged', 9);
  else tellNext(s, ctx, goal.kind === 'dark' || goal.kind === 'seen' ? goal.kind : `did-${goal.kind}`);
  return true;
}

/** What they looked through first the last time. */
const EXPECTED = ['wick.under', 'wick.atLeast'];
/** Whoever has been here before finds that they have learnt as well: they know what everybody asks about first, and have hung up a card already. */
function moveIn(s: Understudy, ctx: Ctx) {
  for (const h of s.wall) for (const kind of EXPECTED) s.known.push({ id: h.id, kind: `${h.when.key}.${kind}` });
  writes(s, ctx, s.wall.find((h) => h.dos.some((d) => d.key === 'shield'))?.id ?? s.wall[0]!.id, []);
}
/** Some evenings that have nothing to do with anything, in every season. */
const ordinary = (ctx: Ctx, wall: Card[], n: number): Evening[] => Array.from({ length: n }, (_, i) => ({ ...another(ctx, -1, wall, QUIET, 700 + i * 40), age: AGES[i % AGES.length]! }));
function writes(s: Understudy, ctx: Ctx, id: number, book: Evening[]) {
  s.writing = { id, at: 0, best: null, on: [...book, ...ordinary(ctx, s.wall, 6)] };
}
/** The card of theirs that would do most good over here. */
function present(s: Understudy, ctx: Ctx): Card | null {
  const beside = ctx.beside!;
  const mine = wallHere(beside);
  const on = ordinary(ctx, mine, 4);
  const bright = (wall: Card[]) => on.reduce((sum, e) => sum + glance(beside, e, wall).fared.ember!.reduce((a, b) => a + b, 0), 0);
  const was = bright(mine);
  const next = Math.max(...mine.map((h) => h.id)) + 1;
  const good = s.wall.filter((h) => s.wrote.includes(h.id)).map((h) => {
    const like = mine.find((x) => x.when.key === h.when.key && x.dos[0]?.key === h.dos[0]?.key);
    const wall = hung(mine, { ...h, id: like?.id ?? next });
    return { h, by: on.every((e) => holds(glance(beside, e, mine), glance(beside, e, wall))) ? bright(wall) - was : 0 };
  }).filter((x) => x.by > 0).toSorted((a, b) => b.by - a.by);
  return good[0]?.h ?? null;
}

/** Goes on with what they write, or with the evening that is looked for, for as long as a beat has time. It touches nothing else. */
function search(s: Understudy, ctx: Ctx): Pick<Understudy, 'writing' | 'looking' | 'coming' | 'hang'> {
  if (s.writing) {
    if (think(ctx.beside!, s.writing, s.wall, hoursNow(s))) {
      s.hang = s.writing.best?.card ?? null;
      s.writing = null;
      if (s.looking) look(s, ctx, s.looking.n, s.looking.book);
    }
  } else if (s.looking) {
    const n = ends(s, ctx, s.looking.n);
    if (n >= 3) {
      s.coming = { e: { ...another(ctx, s.looking.n, s.wall, [[]], 0), goal: ANY_TIME }, book: s.looking.book, open: [], none: false, hole: null };
      s.looking = null;
    } else if (n === 2 && s.hole) sameHole(s, ctx, s.looking);
    else {
      const time = { left: hoursNow(s) };
      // Nor is an evening made up in what is left of a beat.
      for (let i = 0; s.looking && time.left > (i > 0 ? BEGUN : 0); i++) goOn(s, ctx, s.looking, i * 7000, time);
    }
  }
  const { writing, looking, coming, hang } = s;
  return { writing, looking, coming, hang };
}
/** So many beats of searching are kept: the last few minutes can be lived again, dozens of times over. */
const KEPT = 400;
const searches = new Map<string, string>();
/** The same, from memory where this very beat has been lived before. It all hangs on the state, the moment and the seed, and on the words of this life, which stay the same: nobody can tell. */
function remembered<T extends object = ReturnType<typeof search>>(s: Understudy, ctx: Ctx, by: (s: Understudy, ctx: Ctx) => T = search as never): T {
  const key = JSON.stringify([by.name, ctx.now, ctx.roll(1, 2 ** 31), ctx.roll(2, 2 ** 31), ctx.again, s]);
  const known = searches.get(key);
  if (known) return JSON.parse(known) as T;
  const found = by(s, ctx);
  searches.set(key, JSON.stringify(found));
  if (searches.size > KEPT) searches.delete(searches.keys().next().value!);
  return found;
}

/** A search that was under way when there was no other thing to be wanted yet, and nobody had sat there. */
function withKinds(old: Understudy): Understudy {
  const search = <T extends Pick<Understudy, 'looking'>>(x: T): T => ({ ...x, looking: x.looking && { ...x.looking, kinds: [] } });
  return { ...search(old), ahead: old.ahead && search(old.ahead), folk: noFolk() };
}

/** Before there was more to be wanted than darkness of some kind. The evening stays as it is, and the search for the next one goes through it once more. */
function withMore(old: Understudy): Understudy {
  const before = old.tonight?.goal.kind ?? old.past.at(-1)?.goal.kind ?? '';
  const again = (l: Looking) => ({ ...l, before, at: 0, found: [], inks: [], ...(l.kind === before && !(l.want === 'look' && l.n >= AGAIN.length) && { kind: other(before), want: 'thought' as const }) });
  const search = <T extends Pick<Understudy, 'looking'>>(x: T): T => ({ ...x, looking: x.looking && again(x.looking) });
  const { won, seen, caught, here, met, written } = old;
  return {
    ...search(old), ahead: old.ahead && search(old.ahead), last: '', before, unread: false, theirs: [],
    told: { dark: won - seen, seen, caught, 'here-held': here.held, 'here-past': here.past, right: (met.nothing ?? 0) + (met.still ?? 0), wrote: written },
  };
}

/** Before what they do over here waited to be found, and before their book was shut. Whatever they were asking about just then comes the new way, as soon as they have it. */
function withOwn({ home, tries: _, ...old }: Understudy & { home?: { done: unknown } | null; tries?: string[] }): Understudy {
  return { ...old, theirs: [], peeks: PEEKS, shown: [], mine: [], own: null, ready: null, due: !!home && !home.done, seeking: null, pens: 0, fronts: [], doubt: 0 };
}

export const understudy: Pastime<Understudy> = {
  id: 'understudy', no: 8, name: 'Understudy', v: 7, later: true, last: true, asks: true,
  migrations: { 1: (old) => ({ ...(old as Understudy), ahead: null, there: 0, waited: 0 }), 2: (old) => withKinds(old as Understudy), 3: (old) => withMore(old as Understudy), 4: (old) => withOwn(old as Understudy), 5: (old) => ({ ...(old as Understudy), fronts: [] }), 6: (old) => ({ ...(old as Understudy), doubt: 0 }) },
  begin(ctx) {
    ctx.tell(ctx.again > 0 ? 'begin-again' : 'begin', 9, lives(ctx) && hasCards(ctx) ? { over: 1 } : {});
    const s: Understudy = {
      wall: lives(ctx) ? wallOf(ctx.beside!, ctx.before) : [], wrote: [], written: 0, hang: null, fresh: 0, book: [], tonight: null, writing: null, looking: null, coming: null, ahead: null,
      open: [], none: false, hole: null, met: {}, last: '', before: '', unread: false, told: {}, words: [], known: [], learnt: [], slipped: null, backs: 0, peeks: PEEKS, shown: [], past: [], mine: [], saved: {}, own: null, ready: null, due: false, seeking: null, theirs: [], pens: 0, fronts: [], doubt: 0,
      evenings: 0, won: 0, caught: 0, seen: 0, here: { past: 0, held: 0 }, gift: null, end: 0, asked: 0, gone: false, there: 0, waited: 0, folk: noFolk(),
    };
    if (!lives(ctx)) return s;
    look(s, ctx, 0, [firstPage(ctx, s.wall, 500)]);
    if (ctx.again > 0) moveIn(s, ctx);
    return s;
  },

  beat(s, ctx) {
    writesDown(s, ctx);
    if (!lives(ctx)) return 60;
    // A search is dear, and stops with whoever it is for.
    const away = ctx.now > ctx.here;
    s.there = away ? 0 : s.there + 1;
    s.waited = away || s.tonight ? 0 : s.waited + 1;
    if (!away) {
      s.gone = false;
      if (comesFirst(s, ctx)) {
        // It is all that there is to do, so everything else waits for it.
        if (s.there > ARRIVING) Object.assign(s, { due: true }, remembered(s, ctx, schemes));
      } else if (hoursNow(s) > 0) {
        if (s.end >= 4) turnUp(s, ctx, () => wallHere(ctx.beside!));
        // Whether they will be fooled nobody knows, so both take turns.
        const ahead = s.ahead && !s.ahead.coming && (ctx.now % 2 === 0 || !s.looking) ? s.ahead : null;
        // Whoever has asked them in, and has their evening, waits for nothing else, until they have given it up.
        if (s.due && s.tonight && thinks(s, ctx) && (s.seeking?.tried ?? 0) <= ENOUGH_OF_IT) Object.assign(s, remembered(s, ctx, schemes));
        else if (ahead) Object.assign(ahead, remembered({ ...later(s), ...ahead }, ctx));
        else if (s.writing || s.looking) Object.assign(s, remembered(later(s), ctx));
        // Nobody waits for it, so it comes after all the rest.
        else if (thinks(s, ctx)) Object.assign(s, remembered(s, ctx, schemes));
      }
      // While everybody waits for the evening there is something to do over here.
      if ((s.end >= 4 || s.theirs.length > 0) && s.waited > IDLE && s.ready) s.due = true;
      comes(s, ctx);
    }
    const wait = away ? HOUR : LOOKED_AT;
    if (s.slipped && s.slipped.by > 0 && ctx.now - s.slipped.at >= wait && !s.writing && (s.coming || s.slipped.end === 'caught')) goesOn(s, ctx);
    evening(s, ctx);
    if (ctx.now - ctx.here > HOUR && !s.gone) {
      s.gone = true;
      visit(s, ctx);
    }
    // Whoever has gone away without deciding has perhaps left somebody who can, and a habit that has just been written has not heard of tonight.
    if (undecided(s) && !s.slipped && (away ? s.asked <= ctx.here : s.asked < ctx.written)) {
      s.asked = ctx.now;
      ctx.signal('evening');
    }
    // What waits over here waits for whoever would rather have it told as well.
    if (s.own && !s.own.done && s.own.asked < ctx.written) {
      s.own.asked = ctx.now;
      ctx.signal('own');
    }
    asksAbout(s, ctx);
    return away ? 60 : s.looking || s.writing || (s.ahead && !s.ahead.coming) || (s.folk.sat && s.folk.sat.pages.length < PAGES_OF) || (thinks(s, ctx) && (s.seeking?.tried ?? 0) <= ENOUGH_OF_IT) ? 1 : 5;
  },

  waits: (s) => (isOpen(s) ? [{ key: `own ${s.here.past + s.here.held}`, say: 'Somebody was at your own wall' }] : []),

  signals: {
    evening: { say: 'an evening begins next door' },
    back: { say: 'a card comes back under the door' },
    written: { say: 'they have hung up a card of their own' },
    own: { say: 'somebody has been at your own wall', quiet: true },
    home: { say: 'it is known what they did on your own wall' },
    done: { say: 'an evening is over next door' },
    page: { say: 'a page does not go by your cards', quiet: true },
    fits: { say: 'every page goes by your cards', quiet: true },
    found: { say: 'it is known who sat next door', quiet: true },
  },
  senses: {
    goal: { say: 'what is wanted', read: (s) => s.tonight?.goal.kind ?? 'dark', show: (v) => GOALS[String(v)]!, options: () => Object.entries(GOALS).map(([value, say]) => ({ value, say })) },
    guest: {
      say: 'whoever comes', read: (s) => s.tonight?.sent[0]?.what ?? 'nobody', show: (v) => SAY[String(v)] ?? 'nobody',
      options: () => [...Object.entries(SAY).map(([value, say]) => ({ value, say })), { value: 'nobody', say: 'nobody' }],
    },
    knows: { say: 'the number of tricks they know', read: (s) => s.known.length, steps: [1, 2, 3, 4, 6, 8] },
    sits: {
      say: 'whoever sits next door', read: (s) => s.folk.by || THEM, show: (v) => (v === THEM ? THEY : nameOf({ who: String(v), name: '' })),
      options: (s) => [{ value: THEM, say: THEY }, ...s.folk.found.map(({ who }) => ({ value: who, say: nameOf({ who, name: '' }) }))],
    },
    backs: { say: 'the number of cards given back tonight', read: (s) => s.backs, steps: [1, 2] },
    ...selfSenses,
  },

  deeds: {
    slip: {
      say: 'slip in {way}, on {habit}', chore: 'slipping cards in', answers: 'evening', tires: 6, thought: true,
      slots: slipSlots,
      called: ({ way }) => `slip in ${LOOKS_FOR[way?.slice(1) as Thought] ?? 'a card'}`,
      fits(s, { habit, way }) {
        const seen: readonly Thought[] = way!.includes('+') ? ['both'] : (s.open.find((a) => !s.none && a.id === Number(habit) && a.key === way)?.tags ?? []).filter((t) => LOOKS_FOR[t]);
        // What there is no word for yet is looked for as anybody would.
        return [...(seen.length > 0 ? seen : ['number']).map((t) => `way=@${t}`), ...namesOf(s.wall).filter((x) => x.id === Number(habit)).map((x) => `habit=${x.value}`)];
      },
      can: (s, args, ctx) => lives(ctx) && undecided(s) && !isWhose(s) && (args.way?.startsWith('@') ? !!pick(s, args) : !s.slipped && !!args.habit && !!args.way),
      because(s, { habit, way }) {
        if (!s.tonight || s.slipped) return 'there was no evening to slip a card into';
        if (s.hole || s.end === 3 || isWhose(s)) return 'nobody next door was asking for one';
        const card = namesOf(s.wall).find((x) => x.value === habit);
        if (habit !== '@any' && !card) return 'that card hangs on their wall no more';
        return `there was nothing to be seen of ${LOOKS_FOR[way?.slice(1) as Thought] ?? 'the kind'}${card ? ` on ${card.say}` : ''}`;
      },
      act: (s, args, ctx) => slipIn(s, args, ctx, false),
    },
    forge: {
      say: 'slip in {way}, on {habit}, in their own hand', chore: 'writing in their hand', answers: 'evening', tires: 6, thought: true,
      costs: () => 'a card in their hand',
      needs: (s) => s.pens > 0,
      slots: slipSlots,
      called: ({ way }) => `slip in ${LOOKS_FOR[way?.slice(1) as Thought] ?? 'a card'}, in their own hand`,
      can: (s, args, ctx) => s.pens > 0 && understudy.deeds.slip!.can(s, args, ctx),
      because: (s, args, ctx) => (s.pens > 0 ? understudy.deeds.slip!.because!(s, args, ctx) : 'there was no card in their hand to write on'),
      act: (s, args, ctx) => slipIn(s, args, ctx, true),
    },
    leave: {
      say: 'leave them alone tonight', answers: 'evening', light: true, thought: true,
      can: (s) => !!s.tonight && s.end !== 3 && (s.hole ? !s.slipped : undecided(s) && (s.evenings > 2 || s.none)),
      because: (s) => (!s.tonight || s.slipped ? 'there was no evening to leave them alone on' : 'you had not been at it for long enough to leave them alone'),
      act(s, _, ctx) {
        if (s.hole) {
          over(s, ctx, { id: s.hole.id, key: s.hole.key, end: 'left', page: -1, dark: 0, long: 0, why: [] });
          ctx.tell('left', 10);
          // It is only watched, and a hand has thought of nothing.
          return ctx.habit !== 0;
        }
        if (isWhose(s)) return answered(s, ctx, -1);
        const [a] = s.open;
        const end = s.none ? 'right' : 'wrong';
        const twin = s.book.some((e) => e.seed === s.tonight!.seed && e.age === s.tonight!.age);
        have(s, s.none ? [twin ? 'nothing' : 'still'] : a!.main, s.none ? [] : a!.tags, ctx);
        // Now and then there is not even one that they would have found.
        over(s, ctx, { id: a?.id ?? -1, key: a?.key ?? '', end, page: a?.no[0] ?? -1, dark: 0, long: a?.long ?? 0, why: [] });
        tellNext(s, ctx, end);
        if (s.none) finds(s, ctx);
        return s.none;
      },
    },
    point: {
      say: 'point at {card}', chore: 'saying which card it was', answers: 'evening', tires: 4, thought: true,
      slots: [{ name: 'card', options: (s, forHabit) => (forHabit ? Object.entries(POINTS).map(([value, say]) => ({ value, say })) : s.wall.map((h) => ({ value: String(h.id), say: String(h.id) }))) }],
      called: ({ card }) => `point at ${POINTS[card!] ?? 'a card'}`,
      needs: isWhose,
      fits: (s, { card }, ctx) => (isWhose(s) && ctx.beside ? Object.keys(POINTS).filter((how) => pointed(s, ctx.beside!, how) === Number(card)).map((how) => `card=${how}`) : []),
      can: (s, { card }, ctx) => lives(ctx) && isWhose(s) && undecided(s) && !!card && (card in POINTS || s.wall.some((h) => h.id === Number(card))),
      because: () => 'nobody had been at their cards but they themselves',
      act: (s, { card }, ctx) => answered(s, ctx, pointed(s, ctx.beside!, card!)),
    },
    // Whoever lets a habit do this would never find anything: what waits over here is for the player, or is told.
    find: {
      say: 'say that they had {way} on {card}', answers: 'own', handOnly: true, thought: true,
      // Whoever is wrong has something new to think about, and only what is found is once more the same.
      dull: (s, { way, card }, ctx) => { const guess = isOpen(s) && !!way && wallWith(ctx.beside!, s.own!.e, s.own!.wall, Number(card), way); return !!guess && !against(ctx.beside!, s.own!, guess); },
      slots: [
        { name: 'way', options: (s) => (isOpen(s) ? [{ value: s.own!.key, say: s.own!.key }] : []) },
        { name: 'card', options: (s) => (isOpen(s) ? s.own!.wall.filter((h) => !s.own!.hands.includes(h.id)).map((h) => ({ value: String(h.id), say: String(h.id) })) : []) },
      ],
      needs: isOpen,
      can: (s, { way, card }, ctx) => isOpen(s) && lives(ctx) && !!way && !!card,
      act(s, { way, card }, ctx) {
        const own = s.own!;
        const id = Number(card);
        const guess = own.hands.includes(id) ? undefined : wallWith(ctx.beside!, own.e, own.wall, id, way!);
        if (!guess) return false;
        if (against(ctx.beside!, own, guess)) {
          own.wrong = { id, key: way! };
          ctx.first('failure', 'own');
          return false;
        }
        s.pens = Math.min(PENS, s.pens + 1);
        ctx.first('rule', 'pen');
        finds(s, ctx);
        settled(s, ctx, 'found');
        return true;
      },
    },
    told: {
      say: 'let them tell you which card it was', answers: 'own', light: true,
      needs: isOpen,
      can: isOpen,
      because: () => 'nobody had been at your cards',
      act(s, _, ctx) {
        settled(s, ctx, 'told');
        return true;
      },
    },
    invite: {
      say: 'leave the door open for them', answers: 'home', light: true,
      can: (s, _, ctx) => lives(ctx) && doorOf(s) === 'shut',
      because: (s) => (s.theirs.length === 0 ? 'they had never been over here' : isOpen(s) ? 'what they did the last time had not been found yet' : 'the door was open already'),
      act(s, _, ctx) {
        s.due = true;
        comes(s, ctx);
        return true;
      },
    },
    keep: {
      say: 'keep {which} in your own book', chore: 'choosing evenings', answers: 'home', light: true,
      slots: [{ name: 'which', options: (s, forHabit) => (forHabit ? Object.entries(KEEPS).map(([value, say]) => ({ value, say })) : keepable(s).map((_, i) => ({ value: String(i), say: String(i) }))) }],
      called: ({ which }) => `keep ${KEEPS[which!] ?? 'an evening'}`,
      fits: (s, { which }, ctx) => (keepable(s).length > 0 && ctx.beside ? Object.keys(KEEPS).filter((how) => choose(ctx.beside!, s.own!, keepable(s), how, s.saved) === Number(which)).map((how) => `which=${how}`) : []),
      can: (s, { which }, ctx) => lives(ctx) && (which! in KEEPS ? keepable(s).length > 0 : !!keepable(s)[Number(which)]),
      because: (s) => (s.own?.kept ? 'an evening had been kept already' : 'there was nothing new about your own wall'),
      act(s, { which }, ctx) {
        const from = keepable(s);
        s.mine = [...s.mine, from[which! in KEEPS ? choose(ctx.beside!, s.own!, from, which!, s.saved) : Number(which)]!].slice(-PAGES);
        s.own!.kept = true;
        // What was looked for was not tried on this one.
        [s.ready, s.seeking] = [null, null];
        return true;
      },
    },
    bring: {
      say: 'take home {question}', handOnly: true, light: true,
      slots: [{ name: 'question', options: (s) => ((s.brought?.owed ?? 0) > 0 ? left(s.brought).map((value) => ({ value, say: selfSenses[value].say })) : []) }],
      can: (s, { question }) => (s.brought?.owed ?? 0) > 0 && left(s.brought).includes(question as Question),
      act(s, { question }, ctx) {
        const { owed, had } = s.brought!;
        s.brought = { owed: owed - 1, had: [...had, question as Question] };
        ctx.first('sense', question!);
        ctx.tell('question', 12, { n: QUESTIONS.indexOf(question as Question) });
        return true;
      },
    },
    close: {
      say: 'leave it at that', handOnly: true, light: true,
      can: (s) => !!s.own?.done,
      act(s) {
        s.own = null;
        return true;
      },
    },
    on: {
      say: 'go on', handOnly: true, light: true,
      can: (s) => !!s.slipped,
      act(s, _, ctx) {
        goesOn(s, ctx);
        return true;
      },
    },
    ...sitterDeeds(sits, (s) => isWhose(s) && undecided(s)),
    over: {
      say: 'go over', handOnly: true, light: true,
      can: (s) => s.end === 3 && !!s.tonight,
      act(s, _, ctx) {
        s.end = 4;
        s.met = { ...toldOnly(s.met), passer: 1 };
        s.gift = present(s, ctx);
        over(s, ctx, { id: 0, key: '', end: 'left', page: -1, dark: 0, long: 0, why: [] });
        ctx.tell('met', 20);
        ctx.crack();
        return true;
      },
    },
  },
  memories: {
    offer: (s) => (s.end < 4 ? [] : [{ kind: 'person', key: 'them', say: 'Whoever lives next door', more: 'They are bored, too. They write a good card.', parting: 'They ask whether you will be next door again.', data: s.folk.by ? s.folk.desks['']!.wall : s.wall }]),
    take(s, { data }, ctx) {
      s.wall = data as Card[];
      s.wrote = s.wall.map((h) => h.id);
      s.known = [];
      look(s, ctx, 0, [firstPage(ctx, s.wall, 500)]);
      moveIn(s, ctx);
      ctx.first('rule', 'them');
      ctx.tell('kept', 12);
    },
  },
  tales,
};
