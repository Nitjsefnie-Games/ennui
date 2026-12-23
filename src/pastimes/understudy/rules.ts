import type { Args, Beside, Ctx, Pastime } from '../../core/types.ts';
import { answers, change, chief, FEW, isRead, needs, place, plain, sift, steps, thoughts, times, wayOf, worth, type Found, type Known, type Sifting, type Thought, type Time, type Want } from './deal.ts';
import { asks, choose, tried, type Home } from './home.ts';
import { ANY_TIME, blame, DARK, darker, darkest, does, effect, glance, holds, live, longest, PASSING, plainly, SPAN, STEP, withWay, type Blame, type Card, type Evening, type Goal } from './hour.ts';
import { hung, think, type Writing } from './pen.ts';
import { asks as asksAbout, nameOf, noFolk, PAGES_OF, sitterDeeds, THEM, THEY, turnUp, YOU, type Desk, type Folk } from './sitters.ts';
import { tales } from './words.ts';

/** A card that would do it tonight, or would have if their book did not show it up. */
export interface Answer {
  id: number;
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
  /** How often each thought has been had. */
  met: Record<string, number>;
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
  } | null;
  /** So many cards have come back tonight. */
  backs: number;
  /** Evenings the player has seen, how often each has saved them, and the evening over here. */
  past: Evening[];
  saved: Record<string, number>;
  home: Home | null;
  /** What they have asked for over here already: they begin with something else. */
  tries: string[];
  evenings: number;
  won: number;
  caught: number;
  seen: number;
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
/** With so many kinds learnt they begin to ask over here. */
const ARMED = 3;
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
/** Hours next door that are lived in a beat while somebody looks at what came of an evening, and while they think about tonight or are in no hurry any more. */
const HOURS = 80;
const MEANWHILE = 36;
/** While everybody waits for the evening there are more in each beat, up to a limit. */
const MORE = 10;
const WAITING = 240;
/** Whoever has just come has a page to open first: for so many beats there are none, then a few, and twice as many in each beat after that. */
const ARRIVING = 2;
const arriving = ({ there }: Understudy): number => (there > ARRIVING ? 5 * 2 ** (there - ARRIVING) : 0);
const hoursNow = (s: Understudy): number => Math.min(arriving(s), s.end >= 4 || (s.tonight && !s.slipped) ? MEANWHILE : s.tonight ? HOURS : Math.min(WAITING, HOURS + MORE * s.waited));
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
  /** They are over here after it, if there is something to choose, unless they have been so often. */
  home?: number;
}
const ANY = [['blow'], ['tallow'], ['matches'], ['matches', 'blow'], ['matches', 'tallow'], ['matches', 'gale'], ['blow', 'tallow'], ['blow', 'gale']];
const QUIET = [[], [], ['gale'], ['tallow'], ['matches']];
const ACTS: readonly Act[] = [
  { goal: 'dark', want: 'look', who: [['blow']] },
  { goal: 'dark', want: 'look', who: [['gale'], ['blow']] },
  { goal: 'dark', want: 'look', who: [['tallow'], ['blow', 'tallow']] },
  { goal: 'dark', want: 'thought', who: [['blow'], ['matches'], ['matches', 'blow'], ['tallow']], writes: true },
  { goal: 'dark', want: 'thought', who: [['matches'], ['matches', 'gale'], ['matches', 'blow']] },
  { goal: 'dark', want: 'nothing', who: ANY, twin: true },
  { goal: 'seen', want: 'look', who: [[]] },
  { goal: 'dark', want: 'thought', who: ANY, writes: true },
  { goal: 'seen', want: 'thought', who: QUIET },
  { goal: 'dark', want: 'thought', who: ANY, home: 1 },
  { goal: 'seen', want: 'thought', who: QUIET, home: 1 },
  { goal: 'stay', want: 'thought', who: ANY, writes: true, home: 1 },
  { goal: 'seen', want: 'nothing', who: QUIET, home: 2 },
  { goal: 'seen', want: 'thought', who: QUIET, writes: true, home: 2 },
  { goal: 'two', want: 'thought', who: ANY, home: 2 },
];
/** Whoever has been here before knows what a match does, and that somebody can pass. */
const AGAIN: readonly Act[] = [ACTS[6]!, ACTS[7]!, ACTS[8]!, ACTS[11]!, ACTS[12]!, ACTS[13]!, ACTS[14]!];
/** What they overlook on purpose is not hard to see. */
const HOLE: Act = { goal: 'dark', want: 'look', who: [['blow'], ['tallow'], ['blow', 'tallow']] };
/** Once both of them know, it goes on without an end, and now and then they are over here. */
const ALWAYS = Infinity;
const AFTER: readonly Act[] = [
  { goal: 'seen', want: 'thought', who: QUIET },
  { goal: 'dark', want: 'thought', who: ANY, writes: true, home: ALWAYS },
  { goal: 'two', want: 'any', who: ANY },
  { goal: 'stay', want: 'any', who: ANY, home: ALWAYS },
  { goal: 'dark', want: 'thought', who: ANY, writes: true },
  { goal: 'dark', want: 'nothing', who: ANY, home: ALWAYS },
];

const KINDS: readonly Goal['kind'][] = ['two', 'stay', 'dark', 'seen'];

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
/** What stands in their book before the player has seen an evening. */
const firstPage = (ctx: Ctx, wall: Card[], salt: number): Evening => another(ctx, -1, wall, [['gale']], salt);
function next(s: Understudy, ctx: Ctx, { want, book, n }: Pick<Looking, 'want' | 'book' | 'n'>, salt: number): Evening {
  const act = actOf(s, ctx, n);
  const wall = wallNext(s);
  // One of the book once more, but for one thing: that may be all it takes, and it may be nothing. Two of a kind in a book are enough.
  const single = book.filter((e) => !book.some((x) => x !== e && x.seed === e.seed && x.age === e.age));
  if (!(act.twin && want === 'nothing') && (single.length < book.length || want !== 'thought' || act.goal !== 'dark' || ctx.roll(salt + 2, 3) > 0)) return another(ctx, n, wall, act.who, salt);
  const from = single.length > 0 ? single : book;
  return { ...change(ctx.beside!, from[ctx.roll(salt + 3, from.length)]!, wall, (k, m) => ctx.roll(salt + 40 + k, m)), n, goal: ANY_TIME };
}

/** Begins to look for the evening after this one. */
function look(s: Understudy, ctx: Ctx, n: number, book: Evening[]) {
  const { goal, want } = actOf(s, ctx, n);
  const l = { want, n, book };
  s.looking = { ...l, kind: goal, tried: 0, least: s.end >= 4 ? 1 : 2, kinds: s.end >= 4 ? KINDS.filter((k) => k !== goal && k !== s.tonight?.goal.kind) : [], spare: null, e: next(s, ctx, l, 0), at: 0, found: [] };
}

const same = (a: Evening, b: Evening) => a.seed === b.seed && JSON.stringify(a.sent) === JSON.stringify(b.sent);
const answer = (f: Found, tags: Thought[], main: Answer['main']): Answer => ({ id: f.id, key: f.key, kind: f.kind, nays: f.nays, no: f.no, tags, main, long: longest(f) * STEP });
const NONE: Answer['main'] = ['', ''];

/** Whether this is the evening, now that all there is to do on it has been gone through, and what is wanted of it. */
function settle(s: Understudy, ctx: Ctx, l: Looking, salt: number, time: Time): { goal: Goal; open: Answer[]; worth: number; idle?: number } | undefined {
  const beside = ctx.beside!;
  const wall = wallNext(s);
  const { found, e, want } = l;
  if (want === 'nothing' && l.kind === 'dark') return found.length > 2 ? { goal: ANY_TIME, worth: 2, open: byLure(found.map((f) => answer(f, [], NONE))) } : undefined;
  const goals = times(l.kind, live(beside, e, wall), found, (i, n) => ctx.roll(salt + 60 + (i % 30), n));
  if (want === 'nothing') {
    const goal = goals.find((g) => answers(g, found).length === 0 && found.filter((f) => does(g, f)).length > 1);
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
    // Whatever is dark at another time leads astray.
    const astray = goal.kind === 'stay' ? found.some((f) => f.no.length === 0 && !all.includes(f)) : goal.kind === 'two' && found.some((f) => does({ ...goal, kind: 'stay', to: goal.at + PASSING }, f) && !does(goal, f));
    const open = all.map((f) => {
      if (!known.has(f)) time.left -= THOUGHT;
      const tags = known.get(f) ?? known.set(f, thoughts(beside, { ...e, goal }, l.book, wall, s.wrote, f)).get(f)!;
      return answer(f, astray ? [...tags, goal.kind === 'stay' ? 'elsewhere' : 'again'] : tags, chief(tags, wall.find((h) => h.id === f.id)!.dos[0]?.key ?? '', goal));
    });
    const least = Math.min(...open.map((a) => worth(a.main, s.met)));
    if (want !== 'look' && least < Math.min(1, l.least)) continue;
    // One of them has to be there for somebody to find, and not for whoever tries everything.
    if (l.least > 0 && !all.some((f, i) => f.nays <= FEW && steps(open[i]!.tags) <= (l.n < LATE ? 2 : 3) && plain(beside, { ...e, goal }, wall, f))) continue;
    if (!best || least > best.worth) best = { goal, all, open, worth: want === 'look' ? 2 : least };
  }
  if (!best) return undefined;
  // Whoever has nothing to do with it does not come.
  const idle = needs(beside, { ...e, goal: best.goal }, wall, best.all).indexOf(false);
  return { goal: best.goal, open: byLength(best.open), worth: best.worth, ...(idle >= 0 && { idle }) };
}
/** The one that somebody might have tried comes first. */
const byLure = (all: Answer[]) => all.toSorted((a, b) => Number(a.key.startsWith('>')) - Number(b.key.startsWith('>')) || a.nays - b.nays || b.long - a.long).slice(0, PLENTY);
const byLength = (all: Answer[]) => all.toSorted((a, b) => b.long - a.long).slice(0, PLENTY);

/** Goes on looking: with this evening, or with another one. */
function goOn(s: Understudy, ctx: Ctx, l: Looking, salt: number, time: Time) {
  const wall = wallNext(s);
  const pass = () => {
    [l.at, l.found] = [0, []];
    // What can be looked up is soon seen, and what has been thought twice is taken once more only when there is nothing else for very long.
    if (++l.tried >= (l.want === 'look' || (l.want === 'any' && l.least > 0) ? 5 * TRIES : TRIES)) {
      l.tried = 0;
      if (l.spare) {
        [s.coming, s.looking] = [l.spare, null];
        return;
      }
      // The first page of all is made up, and another will do as well: there are walls with which nothing whatever gets past some of them.
      if (l.n === 0) l.book = [firstPage(ctx, wall, salt + 500)];
      // Whoever knows all of it has something else wanted of them, and rather not what was wanted yesterday.
      if (l.want === 'thought' && l.kinds.length > 0) l.kind = l.kinds.shift()!;
      // Hardly anything gets past a book like this one, so they have lost a page of it. Whoever wanted to sit down passes.
      else if (l.want === 'any' && l.least <= 0) {
        // Not even that: a page less each time, and nobody passes, until nothing in the book is in the way.
        l.least -= 1;
        l.kind = 'dark';
        if (l.n > 0) l.book = l.book.slice(1);
      } else if (l.book.length === PAGES && (l.kind === 'dark' || l.kind === 'seen')) l.book = l.book.slice(1);
      // Once somebody has passed, there is hardly an evening on which it could not go out before them.
      else if (l.want === 'thought' && l.kind !== 'seen' && s.met.passer) l.kind = 'seen';
      else [l.want, l.least] = ['any', l.want === 'any' ? 0 : 1];
    }
    l.e = next(s, ctx, l, salt);
  };
  if (l.at === 0) {
    time.left -= BEGUN;
    if (l.book.some((e) => same(e, l.e)) || (!(l.want === 'any' && l.least <= 0) && !glows(ctx.beside!, l.e, wall))) return pass();
  }
  const done = sift(ctx.beside!, l, wall, s.known, time);
  // To know what an answer asks for is dear, and waits for a beat that has time for it.
  if (done === 'more' || (done === 'over' && l.at > 0 && time.left < THOUGHT)) return;
  const is = done === 'over' ? settle(s, ctx, l, salt, time) : undefined;
  if (!is) {
    if (l.least > LEAST) return pass();
    // Every card has been gone through and none does it, so there is nothing for tonight, and that is true.
    [s.coming, s.looking] = [{ e: { ...l.e, goal: ANY_TIME }, book: l.book, open: [], none: true, hole: null }, null];
    return;
  }
  if (is.idle !== undefined && l.e.sent.length > 0) {
    [l.e, l.at, l.found] = [{ ...l.e, sent: l.e.sent.filter((_, i) => i !== is.idle) }, 0, []];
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

/** It gets dark, once there is an evening for it. */
function evening(s: Understudy, ctx: Ctx) {
  if (!s.coming || s.tonight || s.writing) return;
  hangUp(s, ctx);
  const { e, book, open, none, hole } = s.coming;
  const loose = book.length < Math.min(PAGES, s.evenings + 1);
  [s.tonight, s.book, s.open, s.none, s.hole, s.coming, s.backs, s.asked] = [e, book, open, none, hole, null, 0, ctx.now];
  const n = ends(s, ctx, s.evenings);
  if (n > 0) s.end = Math.min(3, n);
  const said = s.end === 1 ? 'hole' : s.end === 2 ? 'hole-again' : s.end === 3 ? 'empty'
    : ({ seen: 'passer', stay: 'sitter', two: 'pair' } as Record<string, string>)[e.goal.kind] ?? (e.sent.some((x) => x.what === 'matches') ? 'borrowed' : '');
  if (n > 0 && s.end < 4) ctx.tell(said, 12);
  else if (said && !s.met[said]) {
    s.met[said] = 1;
    ctx.first('rule', said);
    ctx.tell(said, 9);
  }
  else if (loose) ctx.tell('loose', 8);
  for (const { what } of e.sent) ctx.first('rule', what);
  ctx.first('sense', 'goal');
  if (e.sent.length > 0) ctx.first('sense', 'guest');
  // Whoever thinks about tonight need not wait for tomorrow, whatever comes of tonight.
  if (s.end !== 3) {
    const next = [...s.book, e].slice(-PAGES);
    look(s, ctx, s.evenings + 1, next);
    if (!none && !hole && writesNow(s, ctx, s.won + 1)) {
      const then = { ...s };
      writes(then, ctx, open[0]!.id, next);
      look(then, ctx, s.evenings + 1, next);
      s.ahead = { id: open[0]!.id, writing: then.writing, looking: then.looking, coming: null, hang: null };
    }
  }
  ctx.signal('evening');
}

/** Tomorrow was looked for before anybody knew what would come of tonight. Whether it will still do. */
function still(s: Understudy, ctx: Ctx): boolean {
  // What they know of a card is forgotten with it.
  const known = (x: { id: number; kind: string }) => x.id !== s.hang?.id && s.known.some((k) => k.id === x.id && k.kind === x.kind);
  const { want } = actOf(s, ctx, s.evenings + 1);
  const good = (c: Coming | null): boolean => {
    if (!c || c.hole || c.none) return !!c;
    c.open = c.open.filter((a) => !known(a));
    return c.open.some((a) => a.nays <= FEW) && (want !== 'look' || c.open.some((a) => a.nays === 0)) && (want !== 'thought' || c.open.every((a) => worth(a.main, s.met) > 0));
  };
  if (!s.looking) return good(s.coming);
  s.looking.found = s.looking.found.filter((f) => !known(f));
  if (!good(s.looking.spare)) s.looking.spare = null;
  return true;
}

/** It is over, and goes into their book, whatever came of it. */
function over(s: Understudy, ctx: Ctx, slipped: Omit<NonNullable<Understudy['slipped']>, 'at' | 'by' | 'due'>) {
  const due = slipped.end === 'dark' && writesNow(s, ctx, s.won);
  s.slipped = { ...slipped, at: ctx.now, by: Math.max(0, ctx.habit), due };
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
const later = (s: Understudy): Understudy => (undecided(s) && !s.none && s.open[0] ? { ...s, met: once(s.met, s.open[0].main) } : s);
const have = (s: Understudy, main: readonly string[], tags: readonly Thought[], ctx: Ctx) => {
  s.met = once(s.met, main);
  // Whoever looks a number up has not thought about the rest of it.
  const looked = tags.filter((t) => t === 'number' || t === 'word');
  for (const t of looked.length > 0 ? looked : tags) if (LOOKS_FOR[t] && !s.words.includes(t)) {
    s.words.push(t);
    ctx.first('rule', `thought-${t}`);
  }
};

function morning(s: Understudy, ctx: Ctx) {
  [s.slipped, s.tonight, s.home, s.fresh] = [null, null, null, 0];
  s.evenings += 1;
  // Nobody remembers for ever what they have thought of before.
  if (s.end >= 4 && s.evenings % FORGETS === 0) s.met = toldOnly(s.met);
  evening(s, ctx);
}
/** Once it goes on without an end a thought is as good as new after so many evenings. */
const FORGETS = 8;
/** What has been told once is not told again because somebody else sits there. */
const TOLD = ['passer', 'sitter', 'pair', 'borrowed'];
const toldOnly = (met: Understudy['met']) => Object.fromEntries(Object.entries(met).filter(([t]) => TOLD.includes(t)));
/** Somebody else sits there from now on: it is their cards that hang there, their pages are the book, and nobody has fooled them yet. */
function sits(s: Understudy, ctx: Ctx, by: string) {
  const { folk } = s;
  const { wall, wrote, known, book, hang, writing } = s;
  folk.desks[folk.by] = { wall, wrote, known, book, hang, writing };
  const { pages, wall: theirs } = folk.found.find((f) => f.who === by) ?? { pages: [], wall: [] };
  const fresh: Desk = { wall: by === YOU ? wallHere(ctx.beside!) : theirs, wrote: [], known: [], book: pages, hang: null, writing: null };
  // The player goes by what they have at home, whatever that was the last time.
  Object.assign(s, (by !== YOU && folk.desks[by]) || fresh, { fresh: 0, ahead: null, coming: null, tonight: null, slipped: null, home: null, hole: null, open: [], none: false, backs: 0, met: toldOnly(s.met) });
  folk.by = by;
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
  ctx.tell('wrote', 11, { n: s.written });
  ctx.signal('written');
}

/** The evening is over next door. If there is something to choose over here, it is not over yet. */
function goHome(s: Understudy, ctx: Ctx): boolean {
  return !s.home && s.here.past + s.here.held < (actOf(s, ctx, s.evenings).home ?? 0) && ends(s, ctx, s.evenings) === 0 && theyAsk(s, ctx);
}
/** They ask about the player's own cards, if there is something to choose. */
function theyAsk(s: Understudy, ctx: Ctx): boolean {
  if (s.learnt.length < ARMED) return false;
  const beside = ctx.beside!;
  s.home = asks(beside, s.tonight!, s.past.filter((e) => e.n !== s.tonight!.n), wallHere(beside), s.learnt, s.tries, (i, n) => ctx.roll(900 + i, n));
  if (!s.home) return false;
  s.tries = [...s.home.kinds, ...s.tries.filter((k) => !s.home!.kinds.includes(k))];
  if (ctx.first('rule', 'home')) ctx.tell('here', 9);
  ctx.signal('home');
  return true;
}
/** The player is out. What was wanted of tonight still is, and somebody comes over here. */
function visit(s: Understudy, ctx: Ctx) {
  const ordinary = s.tonight && !s.hole && s.end !== 3;
  if (ordinary && !s.home && theyAsk(s, ctx)) ctx.tell('called', 9);
  else ctx.tell(undecided(s) && !s.slipped ? 'waited' : 'reading', 5);
}
function goesOn(s: Understudy, ctx: Ctx) {
  if (!s.slipped) {
    s.home = null;
    return;
  }
  const { end } = s.slipped;
  if (end === 'caught' && s.backs < backsOf(s)) [s.slipped, s.home] = [null, null];
  else if ((s.home && s.home.done) || !goHome(s, ctx)) morning(s, ctx);
}

/** What a habit can be told to look for: thoughts that the player has had, each by what there is to see. */
const LOOKS_FOR: Readonly<Partial<Record<Thought, string>>> = {
  number: 'a number that stands out', word: 'a draught that stands out', twice: 'two noes in a row', lent: 'what a match would have mended', free: 'a no that costs nothing',
  sigh: 'a draught that the flame can take', blink: 'a hand that is missing just then', wick: 'a wick that is left too long', when: 'another “when”', theirs: 'what they wrote themselves',
};
const KEEPS: Readonly<Record<string, string>> = { '@most': 'the evening that would show up most', '@saved': 'the evening that has saved you', '@last': 'the last evening' };
const NAMES: Readonly<Record<string, string>> = { light: 'the match card', feed: 'the feeding card', shield: 'the hand card', trim: 'the trimming card' };
/** The cards on their wall, by what they do. The second of two hand cards is the second. */
const namesOf = (wall: readonly Card[]) => wall.map((h, i) => {
  const key = h.dos.find((d) => d.p === 'ember')?.key ?? 'none';
  const n = wall.slice(0, i).filter((x) => x.dos.some((d) => d.key === key)).length;
  return { id: h.id, value: n === 0 ? key : `${key}${n + 1}`, say: `${n === 0 ? '' : 'the other: '}${NAMES[key] ?? 'the odd card'}` };
});
/** The card that a habit would slip in tonight. */
function pick(s: Understudy, { habit, way }: Args): Answer | undefined {
  if (s.none || s.hole) return undefined;
  const id = namesOf(s.wall).find((x) => x.value === habit)?.id;
  return s.open.find((a) => (habit === '@any' || a.id === id) && a.tags.includes(way!.slice(1) as Thought));
}
const undecided = (s: Understudy) => !!s.tonight && !s.home && !s.hole && s.end !== 3 && (!s.slipped || (s.slipped.end === 'caught' && s.backs < backsOf(s)));
const GOALS: Readonly<Record<string, string>> = { dark: 'a long darkness', seen: 'that it goes out before somebody', stay: 'darkness for somebody who sits there', two: 'darkness for one and light for the next' };
export const SAY: Readonly<Record<string, string>> = { gale: 'a gale', blow: 'somebody who blows', tallow: 'too much tallow', matches: 'matches borrowed' };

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
function remembered(s: Understudy, ctx: Ctx): ReturnType<typeof search> {
  const key = JSON.stringify([ctx.now, ctx.roll(1, 2 ** 31), ctx.roll(2, 2 ** 31), ctx.again, s]);
  const known = searches.get(key);
  if (known) return JSON.parse(known) as ReturnType<typeof search>;
  const found = search(s, ctx);
  searches.set(key, JSON.stringify(found));
  if (searches.size > KEPT) searches.delete(searches.keys().next().value!);
  return found;
}

/** A search that was under way when there was no other thing to be wanted yet, and nobody had sat there. */
function withKinds(old: Understudy): Understudy {
  const search = <T extends Pick<Understudy, 'looking'>>(x: T): T => ({ ...x, looking: x.looking && { ...x.looking, kinds: [] } });
  return { ...search(old), ahead: old.ahead && search(old.ahead), folk: noFolk() };
}

export const understudy: Pastime<Understudy> = {
  id: 'understudy', no: 8, name: 'Understudy', v: 3, later: true, last: true, asks: true,
  migrations: { 1: (old) => ({ ...(old as Understudy), ahead: null, there: 0, waited: 0 }), 2: (old) => withKinds(old as Understudy) },
  begin(ctx) {
    ctx.tell(ctx.again > 0 ? 'begin-again' : 'begin', 9);
    const s: Understudy = {
      wall: lives(ctx) ? wallOf(ctx.beside!, ctx.before) : [], wrote: [], written: 0, hang: null, fresh: 0, book: [], tonight: null, writing: null, looking: null, coming: null, ahead: null,
      open: [], none: false, hole: null, met: {}, words: [], known: [], learnt: [], slipped: null, backs: 0, past: [], saved: {}, home: null, tries: [],
      evenings: 0, won: 0, caught: 0, seen: 0, here: { past: 0, held: 0 }, gift: null, end: 0, asked: 0, gone: false, there: 0, waited: 0, folk: noFolk(),
    };
    if (!lives(ctx)) return s;
    look(s, ctx, 0, [firstPage(ctx, s.wall, 500)]);
    if (ctx.again > 0) moveIn(s, ctx);
    return s;
  },

  beat(s, ctx) {
    if (!lives(ctx)) return 60;
    // A search is dear, and stops with whoever it is for.
    const away = ctx.now > ctx.here;
    s.there = away ? 0 : s.there + 1;
    s.waited = away || s.tonight ? 0 : s.waited + 1;
    if (!away) {
      s.gone = false;
      if (hoursNow(s) > 0) {
        if (s.end >= 4) turnUp(s, ctx, () => wallHere(ctx.beside!));
        // Whether they will be fooled nobody knows, so both take turns.
        const ahead = s.ahead && !s.ahead.coming && (ctx.now % 2 === 0 || !s.looking) ? s.ahead : null;
        if (ahead) Object.assign(ahead, remembered({ ...later(s), ...ahead }, ctx));
        else if (s.writing || s.looking) Object.assign(s, remembered(later(s), ctx));
      }
    }
    const wait = away ? HOUR : LOOKED_AT;
    if (s.slipped && s.slipped.by > 0 && ctx.now - s.slipped.at >= wait && !s.writing && (s.coming || s.slipped.end === 'caught') && (!s.home || s.home.done)) goesOn(s, ctx);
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
    asksAbout(s, ctx);
    return away ? 60 : s.looking || s.writing || (s.ahead && !s.ahead.coming) || (s.folk.sat && s.folk.sat.pages.length < PAGES_OF) ? 1 : 5;
  },

  signals: {
    evening: { say: 'an evening begins next door' },
    back: { say: 'a card comes back under the door' },
    written: { say: 'they have hung up a card of their own' },
    home: { say: 'they ask about your own cards' },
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
      options: (s) => [{ value: THEM, say: THEY }, ...s.folk.found.map((f) => ({ value: f.who, say: nameOf(f) }))],
    },
    backs: { say: 'the number of cards given back tonight', read: (s) => s.backs, steps: [1, 2] },
  },

  deeds: {
    slip: {
      say: 'slip in {way}, on {habit}', chore: 'slipping cards in', answers: 'evening', tires: 6,
      slots: [
        { name: 'way', options: (s, forHabit) => (forHabit ? Object.entries(LOOKS_FOR).filter(([t]) => t === 'number' || s.words.includes(t as Thought)).map(([t, say]) => ({ value: `@${t}`, say })) : s.open.map((a) => ({ value: a.key, say: a.key }))) },
        { name: 'habit', options: (s, forHabit) => (forHabit ? [{ value: '@any', say: 'whichever card it is on' }, ...namesOf(s.wall)] : s.wall.map((h) => ({ value: String(h.id), say: String(h.id) }))) },
      ],
      called: ({ way }) => `slip in ${LOOKS_FOR[way?.slice(1) as Thought] ?? 'a card'}`,
      fits(s, { habit, way }) {
        const seen = (s.open.find((a) => !s.none && a.id === Number(habit) && a.key === way)?.tags ?? []).filter((t) => LOOKS_FOR[t]);
        // What there is no word for yet is looked for as anybody would.
        return [...(seen.length > 0 ? seen : ['number']).map((t) => `way=@${t}`), ...namesOf(s.wall).filter((x) => x.id === Number(habit)).map((x) => `habit=${x.value}`)];
      },
      can: (s, args, ctx) => lives(ctx) && undecided(s) && (args.way?.startsWith('@') ? !!pick(s, args) : !s.slipped && !!args.habit && !!args.way),
      because(s, { habit, way }) {
        if (!s.tonight || s.slipped) return 'there was no evening to slip a card into';
        if (s.hole || s.end === 3) return 'nobody next door was asking for one';
        const card = namesOf(s.wall).find((x) => x.value === habit);
        if (habit !== '@any' && !card) return 'that card hangs on their wall no more';
        return `there was nothing to be seen of ${LOOKS_FOR[way?.slice(1) as Thought] ?? 'the kind'}${card ? ` on ${card.say}` : ''}`;
      },
      act(s, args, ctx) {
        const beside = ctx.beside!;
        const chosen = args.way!.startsWith('@') ? pick(s, args)! : { id: Number(args.habit), key: args.way! };
        const way = wayOf(beside, s.tonight!, s.wall, chosen.id, chosen.key);
        if (!way || s.known.some((k) => k.id === chosen.id && k.kind === way.kind)) return false;
        const wall = withWay(s.wall, chosen.id, way.draft);
        const { goal } = s.tonight!;
        // Whatever does nothing is not worth getting up for: the page says so before.
        const does_ = effect(live(beside, s.tonight!, s.wall), live(beside, s.tonight!, s.wall, wall));
        if (!does(goal, does_)) return false;
        const page = s.book.findIndex((e) => !holds(live(beside, e, s.wall), live(beside, e, s.wall, wall)));
        const on = page < 0 ? s.tonight! : s.book[page]!;
        const [without, night] = [live(beside, on, s.wall), live(beside, on, s.wall, wall)];
        const dark = darker(without, night);
        const what = { id: chosen.id, key: chosen.key, page, dark, long: longest(effect(without, night)) * STEP, why: blame(without, night, wall, page < 0 ? goal : ANY_TIME) };
        const is = s.open.find((a) => a.id === chosen.id && a.key === chosen.key);
        if (page >= 0) {
          s.caught += 1;
          s.backs += 1;
          ctx.first('failure', what.why[0]?.why ?? 'out');
          if (s.backs < backsOf(s)) s.slipped = { ...what, end: 'caught', at: ctx.now, by: Math.max(0, ctx.habit), due: false };
          else {
            have(s, s.open[0]?.main ?? [], s.open[0]?.tags ?? [], ctx);
            over(s, ctx, { ...what, end: 'caught' });
          }
          ctx.first('sense', 'backs');
          ctx.tell(s.backs < backsOf(s) ? 'caught' : 'over', 8, { n: s.caught });
          ctx.signal('back');
          return false;
        }
        s.won += 1;
        s.known.push({ id: chosen.id, kind: way.kind });
        s.learnt = [...s.learnt.filter((k) => k !== way.kind), way.kind];
        ctx.first('sense', 'knows');
        have(s, is?.main ?? [], is?.tags ?? [], ctx);
        if (goal.kind !== 'dark') s.seen += 1;
        over(s, ctx, { ...what, end: 'dark' });
        ctx.tell(goal.kind === 'dark' ? 'dark' : 'seen', 8, { n: goal.kind === 'dark' ? s.won - s.seen : s.seen });
        return true;
      },
    },
    leave: {
      say: 'leave them alone tonight', answers: 'evening', light: true,
      can: (s) => !!s.tonight && s.end !== 3 && (s.hole ? !s.slipped : undecided(s) && (s.evenings > 2 || s.none)),
      because: (s) => (!s.tonight || s.slipped ? 'there was no evening to leave them alone on' : 'you had not been at it for long enough to leave them alone'),
      act(s, _, ctx) {
        if (s.hole) {
          over(s, ctx, { id: s.hole.id, key: s.hole.key, end: 'left', page: -1, dark: 0, long: 0, why: [] });
          ctx.tell('left', 10);
          return true;
        }
        const [a] = s.open;
        const end = s.none ? 'right' : 'wrong';
        const twin = s.book.some((e) => e.seed === s.tonight!.seed && e.age === s.tonight!.age);
        have(s, s.none ? [twin ? 'nothing' : 'still'] : a!.main, s.none ? [] : a!.tags, ctx);
        // Now and then there is not even one that they would have found.
        over(s, ctx, { id: a?.id ?? -1, key: a?.key ?? '', end, page: a?.no[0] ?? -1, dark: 0, long: a?.long ?? 0, why: [] });
        ctx.tell(end, 8, { n: (s.met.nothing ?? 0) + (s.met.still ?? 0) });
        return s.none;
      },
    },
    keep: {
      say: 'keep {which} in your own book', chore: 'choosing evenings', answers: 'home',
      slots: [{ name: 'which', options: (s, forHabit) => (forHabit ? Object.entries(KEEPS).map(([value, say]) => ({ value, say })) : (s.home?.from ?? []).map((_, i) => ({ value: String(i), say: String(i) }))) }],
      called: ({ which }) => `keep ${KEEPS[which!] ?? 'an evening'}`,
      fits: (s, { which }) => (s.home ? Object.keys(KEEPS).filter((how) => choose(s.home!, how, s.saved) === Number(which)).map((how) => `which=${how}`) : []),
      can: (s, { which }) => !!s.home && !s.home.done && (which! in KEEPS || !!s.home.from[Number(which)]),
      because: () => 'nobody was asking about your cards',
      act(s, { which }, ctx) {
        const h = s.home!;
        h.done = tried(h, which! in KEEPS ? choose(h, which!, s.saved) : Number(which));
        const { held, kept } = h.done;
        const { n } = h.from[kept]!;
        if (held) s.saved[n] = (s.saved[n] ?? 0) + 1;
        s.here[held ? 'held' : 'past'] += 1;
        if (s.slipped) Object.assign(s.slipped, { at: ctx.now, by: Math.max(0, ctx.habit) });
        ctx.signal('done');
        ctx.tell(held ? 'here-held' : 'here-past', 8, { n: held ? s.here.held : s.here.past });
        return held;
      },
    },
    on: {
      say: 'go on', handOnly: true, light: true,
      can: (s) => (s.home ? !!s.home.done : !!s.slipped),
      act(s, _, ctx) {
        goesOn(s, ctx);
        return true;
      },
    },
    ...sitterDeeds(sits),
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
