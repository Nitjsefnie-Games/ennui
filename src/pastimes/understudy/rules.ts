import type { Beside, Ctx, Pastime } from '../../core/types.ts';
import { change, FEW, needs, nightsOf, place, search, standsOut, theirs, waysOf, type Found, type Try, type Want } from './deal.ts';
import { blame, DARK, darker, darkFor, holds, live, plainly, SPAN, STEP, withWay, type Blame, type Card, type Evening } from './hour.ts';

/** Looks for an evening worth having, a little in each beat. */
interface Looking {
  want: Want | 'look';
  /** Which evening it is for, and what will be in their book by then. */
  n: number;
  book: Evening[];
  /** So many have been looked at. */
  tried: number;
  e: Evening;
  /** How many habits have been gone through for this one, and what they had to offer. */
  at: number;
  found: Found[];
  /** One that would do if nothing better turns up. */
  spare: Evening | null;
}

export interface Understudy {
  /** Their habits. */
  wall: Card[];
  /** The evenings against which they check whatever is new on the wall, the last one last. */
  book: Evening[];
  tonight: Evening | null;
  /** The next one is looked for while the player still reads what came of the last. */
  looking: Looking | null;
  coming: { e: Evening; book: Evening[]; open: Found[]; page: number } | null;
  /** What would do it tonight, the longest darkness first. When nothing would: a few that one evening of the book refuses, which is `page`. */
  open: Found[];
  page: number;
  /** The kinds of card that have fooled them last, the latest last. They hang by the door, and none of them is taken. */
  known: string[];
  /** Every kind that has, the latest last: what they have to try over here. */
  learnt: string[];
  /** What was slipped in, and what came of it. */
  slipped: {
    id: number;
    key: string;
    /** `caught`: it failed on an evening in the book. `dark`: it did what it was there for. `idle`: it did nothing. `right` and `wrong`: nothing was slipped in. */
    end: 'caught' | 'dark' | 'idle' | 'right' | 'wrong';
    /** Which evening of the book gave it away. */
    page: number;
    /** Seconds of darkness, and the longest stretch of it. */
    dark: number;
    long: number;
    why: Blame[];
  } | null;
  /** The same turned round: the player's own book, what was tried here tonight, and evenings that were let go. */
  here: { book: Evening[]; gone: Evening[]; tried: Try | null; past: number; held: number } | null;
  evenings: number;
  won: number;
  caught: number;
  /** All the darkness there has been, in seconds. */
  dark: number;
  /** The last evening on which nothing could be done, and the last on which a number that stood out was enough. */
  still: number;
  plain: number;
}

export const SAY: Readonly<Record<string, string>> = {
  gale: 'a gale', blow: 'somebody who blows', tallow: 'far too much tallow', matches: 'somebody who borrows the matches',
};

/** So many evenings are in a book, theirs and the player's. */
export const PAGES = 3;
/** So many kinds of card they remember. */
const KNOWN = 6;
/** So many kinds they have at hand to try over here. */
const ARMS = 8;
/** With so many of them they begin to try the same here. */
const ARMED = 3;
/** How many evenings are looked at for one of the kind that is wanted. */
const TRIES = 30;
/** With more ways than that to do it, anything would. */
const PLENTY = 8;

/** What anybody would write, for whoever has not. */
const ANYBODY = ([['draught', 'shield'], ['smoke', 'trim'], ['low', 'feed'], ['dark', 'light']] as const)
  .map(([key, does]) => ({ name: '', when: { p: 'ember', key }, ifs: [], dos: [{ p: 'ember', key: does, args: {} }] }));

const AGES = [300, 900, 1500, 2700];
/** Who comes, at first one at a time. */
const GUESTS = [
  [['blow'], ['tallow'], ['gale']],
  [['matches', 'blow'], ['matches', 'tallow'], ['blow', 'tallow'], ['matches', 'gale'], ['matches'], ['blow', 'gale'], ['blow'], ['tallow']],
];

/** Without the candle there is nobody next door to do anything to. */
const lives = (ctx: Ctx): boolean => !!ctx.beside?.deal.includes('ember');
/**
 * The cards on a wall. What no habit waits for, a hand sees to, and does what anybody would. Whoever has habits with which it is
 * dark for much of an ordinary evening has anybody's instead: there would be nothing left to make dark.
 */
function wallOf(beside: Beside, habits: Parameters<typeof plainly>[0]): Card[] {
  const own = habits.filter((h) => h.when.p === 'ember' && h.dos.every((d) => d.p === 'ember'));
  const wall = plainly([...own, ...ANYBODY.filter((a) => !own.some((h) => h.when.key === a.when.key))]);
  const lit = live(beside, { n: 0, seed: 1, age: AGES[0]!, sent: [] }, wall).fared.ember!.filter((x) => x > 0).length;
  return lit * STEP > SPAN * 0.75 ? wall : plainly(ANYBODY);
}
/** What looks after the candle in this life. */
export const wallHere = (beside: Beside): Card[] => wallOf(beside, beside.live({ seconds: 1 })!.habits);

/** An evening that has never been. */
function another(ctx: Ctx, n: number, wall: Card[], salt = 0): Evening {
  const sets = GUESTS[n < 3 ? 0 : 1]!;
  let e: Evening = { n, seed: 1 + ctx.roll(salt + 10, 100_000), age: AGES[ctx.roll(salt + 11, AGES.length)]!, sent: [] };
  for (const [i, what] of sets[ctx.roll(salt + 12, sets.length)]!.entries()) e = place(ctx.beside!, e, wall, what, (k, m) => ctx.roll(salt + 20 + i * 5 + k, m));
  return e;
}

/** Whether it is time again for an evening on which nothing can be done. */
const quiet = (s: Understudy, n: number) => n > 3 && n - s.still > 3;

/** What an evening is to be like. The first ones can be looked up. */
function wanted(s: Understudy, ctx: Ctx, n: number): Looking['want'] {
  if (n < 3) return 'look';
  return quiet(s, n) && ctx.roll(1, 4) === 0 ? 'nothing' : 'thought';
}

function next({ want, book, n }: Pick<Looking, 'want' | 'book' | 'n'>, ctx: Ctx, wall: Card[], salt = 0): Evening {
  if (want !== 'nothing' && (want !== 'thought' || ctx.roll(salt + 2, 2) === 0)) return another(ctx, n, wall, salt);
  // One of the book once more, but for one thing: that may be all it takes, and it may be nothing.
  return { ...change(ctx.beside!, book[ctx.roll(salt + 3, book.length)]!, wall, (k, m) => ctx.roll(salt + 40 + k, m)), n };
}

/** Begins to look for the evening after this one. */
function look(s: Understudy, ctx: Ctx, n: number, book: Evening[]) {
  const l = { want: wanted(s, ctx, n), n, book };
  s.looking = { ...l, tried: 0, e: next(l, ctx, s.wall), at: 0, found: [], spare: null };
}

/** Most answers have to do with the match, and with what it is struck over. */
const ORDER = ['dark', 'low', 'draught', 'smoke'];
const same = (a: Evening, b: Evening) => a.seed === b.seed && JSON.stringify(a.sent) === JSON.stringify(b.sent);

/** Goes through two habits, and at the end of them says whether this is the evening. */
function goOn(s: Understudy, ctx: Ctx, l: Looking, salt: number) {
  const beside = ctx.beside!;
  const wall = s.wall.toSorted((a, b) => ORDER.indexOf(a.when.key) - ORDER.indexOf(b.when.key));
  const pass = () => {
    [l.at, l.found] = [0, []];
    if (++l.tried < TRIES) {
      l.e = next(l, ctx, s.wall, salt);
      return;
    }
    // Hardly anything gets past a book like this one, so they have lost a page of it.
    if (l.book.length === PAGES && l.n - s.plain < 4) l.book = l.book.slice(1);
    else l.want = l.want === 'any' || (l.want === 'thought' && quiet(s, l.n)) ? 'nothing' : 'any';
    l.e = (l.want === 'any' && l.spare) || next(l, ctx, s.wall, salt);
    [l.tried, l.spare] = [0, null];
  };
  if (l.at === 0 && l.book.some((e) => same(e, l.e))) return pass();
  const nights = nightsOf(beside, l.e, l.book, s.wall);
  if (l.at === 0) {
    if (l.want === 'thought' && standsOut(beside, nights, l.e, s.wall, s.known)) {
      l.spare ??= l.e;
      return pass();
    }
  }
  for (const h of wall.slice(l.at, l.at + 2)) {
    const found = search(beside, nights, l.e, l.book, s.wall, h, s.known, l.want === 'look' ? 'any' : l.want);
    if (!found) return pass();
    l.found.push(...found);
  }
  l.at += 2;
  if (l.at < wall.length) return;
  const open = l.found.toSorted((a, b) => b.dark - a.dark).slice(0, PLENTY);
  if (open.length === 0) return pass();
  const page = l.want === 'nothing' ? l.book.findIndex((_, i) => l.found.every((f) => f.no.includes(i))) : -1;
  if (l.want === 'nothing') {
    if (page < 0) return pass();
    s.still = l.n;
  } else {
    if (l.want === 'look' && open.every((f) => f.nays > 0)) return pass();
    if (l.want === 'thought' && (l.found.length > PLENTY || open.every((f) => f.nays > FEW))) return pass();
    // Whoever has nothing to do with it does not come.
    const all = open.map((f) => needs(beside, l.e, s.wall, f));
    const idle = l.e.sent.findIndex((_, i) => !all.some((x) => x[i]));
    if (idle >= 0) {
      const sent = l.e.sent.filter((_, i) => i !== idle);
      const fewer = { ...l.e, sent };
      pass();
      if (sent.length > 0) l.e = fewer;
      return;
    }
    if (open.some((f) => f.nays === 0)) s.plain = l.n;
  }
  s.coming = { e: l.e, book: l.book, open, page };
  s.looking = null;
}

/** It gets dark, once there is an evening for it. */
function evening(s: Understudy, ctx: Ctx) {
  if (!s.coming || s.tonight) return;
  if (s.coming.book.length < Math.min(PAGES, s.evenings + 1)) ctx.tell('loose', 8);
  [s.tonight, s.book, s.open, s.page] = [s.coming.e, s.coming.book, s.coming.open, s.coming.page];
  s.coming = null;
}

/** It is over, and goes into their book, whatever came of it. */
function over(s: Understudy, ctx: Ctx, slipped: NonNullable<Understudy['slipped']>) {
  s.slipped = slipped;
  look(s, ctx, s.evenings + 1, [...s.book, s.tonight!].slice(-PAGES));
}
function morning(s: Understudy, ctx: Ctx) {
  [s.slipped, s.tonight] = [null, null];
  s.evenings += 1;
  evening(s, ctx);
}

export const understudy: Pastime<Understudy> = {
  id: 'understudy', no: 8, name: 'Understudy', v: 1, later: true, asks: true,
  begin(ctx) {
    ctx.tell('begin', 9);
    const s: Understudy = {
      wall: lives(ctx) ? wallOf(ctx.beside!, ctx.before) : [], book: [], tonight: null, looking: null, coming: null, open: [], page: -1, known: [], learnt: [], slipped: null, here: null,
      evenings: 0, won: 0, caught: 0, dark: 0, still: 0, plain: 0,
    };
    if (!lives(ctx)) return s;
    look(s, ctx, 0, [another(ctx, -1, s.wall, 500)]);
    return s;
  },
  beat(s, ctx) {
    if (ctx.now - ctx.here > 60 || !lives(ctx)) return 60;
    for (let i = 0; i < 4 && s.looking; i++) goOn(s, ctx, s.looking, i * 100);
    evening(s, ctx);
    return 1;
  },
  signals: {},
  senses: {},
  deeds: {
    slip: {
      say: 'slip in {card}', handOnly: true, light: true,
      slots: [{ name: 'habit', options: () => [] }, { name: 'way', options: () => [] }],
      can: (s, { habit, way }, ctx) => lives(ctx) && !!s.tonight && !s.slipped && !!habit && !!way,
      act(s, args, ctx) {
        const beside = ctx.beside!;
        const h = s.wall.find((x) => x.id === Number(args.habit));
        const way = h && waysOf(beside, s.tonight!, s.wall, h).find((w) => w.key === args.way);
        if (!way || s.known.includes(way.kind)) return false;
        const wall = withWay(s.wall, h.id, way.draft);
        const page = s.book.findIndex((e) => !holds(live(beside, e, s.wall), live(beside, e, s.wall, wall)));
        const on = page < 0 ? s.tonight! : s.book[page]!;
        const [without, night] = [live(beside, on, s.wall), live(beside, on, s.wall, wall)];
        const [dark, long] = [darker(without, night), darkFor(without, night)];
        const end = page >= 0 ? 'caught' : long >= DARK ? 'dark' : 'idle';
        if (end === 'caught') s.caught += 1;
        if (end === 'dark') {
          s.won += 1;
          s.dark += dark;
          s.known = [...s.known, way.kind].slice(-KNOWN);
          s.learnt = [...s.learnt.filter((k) => k !== way.kind), way.kind].slice(-ARMS);
        }
        over(s, ctx, { id: h.id, key: way.key, end, page, dark, long: long * STEP, why: end === 'idle' ? [] : blame(without, night, 0, wall) });
        ctx.tell(end, 8);
        return end === 'dark';
      },
    },
    leave: {
      say: 'leave it for tonight', handOnly: true, light: true,
      can: (s) => !!s.tonight && !s.slipped && s.evenings > 2,
      act(s, _, ctx) {
        const [f] = s.open;
        const end = s.page >= 0 ? 'right' : 'wrong';
        over(s, ctx, { id: f!.id, key: f!.key, end, page: s.page, dark: 0, long: 0, why: [] });
        ctx.tell(end, 8);
        return end === 'right';
      },
    },
    on: {
      say: 'go on', handOnly: true, light: true,
      can: (s) => !!s.slipped && !s.here?.tried,
      act(s, _, ctx) {
        if (!s.here && s.learnt.length >= ARMED) {
          s.here = { book: [], gone: [], tried: null, past: 0, held: 0 };
          ctx.tell('here', 9);
        }
        if (!s.here) {
          morning(s, ctx);
          return true;
        }
        const t = s.here.tried = theirs(ctx.beside!, s.tonight!, s.here.book, wallHere(ctx.beside!), s.learnt, s.here.gone);
        if (t.end === 'past') s.here.past += 1;
        if (t.end === 'held') s.here.held += 1;
        ctx.tell(`here-${t.end}`, 8);
        return true;
      },
    },
    keep: {
      say: 'keep this evening', handOnly: true, light: true,
      slots: [{ name: 'out', options: () => [] }],
      can: (s, { out }) => !!s.here?.tried && !!out,
      act(s, { out }, ctx) {
        const h = s.here!;
        const all = [...h.book, s.tonight!];
        // Whoever has room keeps everything.
        const gone = all.length > PAGES ? all.find((e) => String(e.n) === out) ?? s.tonight! : undefined;
        h.book = all.filter((e) => e !== gone);
        if (gone) h.gone = [...h.gone, gone].slice(-6);
        h.tried = null;
        morning(s, ctx);
        return true;
      },
    },
  },
  tales: {
    begin: { say: [() => 'Somebody has moved in next door, with your candle and your habits. Whatever is new on the wall they try on the evenings in their book. They do not know who comes tonight. You do.'] },
    caught: { bad: true, say: [() => 'They have found it, and slip it back under your door.', () => 'It comes back under your door, folded very small.'] },
    dark: { say: [() => 'It is dark next door. They tried it. It was fine on every evening they had.', () => 'Next door somebody says, in the dark, that it had always worked.'] },
    idle: { say: [() => 'Nobody has noticed anything, and there was nothing to notice. You fetch it back.'] },
    right: { say: [() => 'You leave them alone tonight. They sleep very well, and so do you, which is new.'] },
    wrong: { say: [() => 'You leave them alone tonight. It would have been a good night for it.'] },
    loose: { say: [() => 'A page has come out of their book. It is lying in the yard, and says that it was a quiet evening.', () => 'One evening is missing from their book. They have not missed it yet.'] },
    here: { say: [() => 'There is a card on your own wall that is not in your hand. It says what you have been telling them.'] },
    'here-past': { bad: true, say: [() => 'It is dark over here. It was fine on every evening you had kept.', () => 'You sit in the dark, and it had always worked.'] },
    'here-held': { say: [() => 'You find it before the evening does, and slip it back under their door.', () => 'They have tried again. You hand it back over the wall without a word.'] },
    'here-idle': { say: [() => 'Nothing on your wall tonight that is not yours.'] },
  },
};
