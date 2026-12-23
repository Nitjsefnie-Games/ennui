import type { Ctx, Pastime } from '../../core/types.ts';
import { blame, DARK, darker, darkFor, holds, live, opens, plainly, waysOf, withWay, type Blame, type Card, type Evening } from './hour.ts';

export interface Understudy {
  /** Their habits. */
  wall: Card[];
  /** The evenings against which they check whatever is new on the wall, the last one last. */
  book: Evening[];
  tonight: Evening;
  /** What was slipped in, and what came of it. */
  slipped: {
    id: number;
    wall: Card[];
    /** `caught`: it failed on an evening in the book. `dark`: it did what it was there for. `nothing`: it is still there. */
    end: 'caught' | 'dark' | 'nothing';
    /** Which evening of the book gave it away. */
    page: number;
    /** Seconds of darkness. */
    dark: number;
    why: Blame[];
  } | null;
  evenings: number;
  won: number;
  caught: number;
  /** All the darkness there has been, in seconds. */
  dark: number;
}

export const THINGS = ['gale', 'blow', 'tallow'] as const;
export const SAY: Readonly<Record<string, string>> = { gale: 'a gale', blow: 'somebody who blows', tallow: 'far too much tallow' };

/** So many evenings are in the book. */
export const PAGES = 3;
/** Evenings after which two come in one. */
const COMPANY = 5;
/** How many evenings are looked at for one in which something can be done. */
const TRIES = 20;

/** What anybody would write, for whoever has not. */
const ANYBODY = ([['draught', 'shield'], ['smoke', 'trim'], ['low', 'feed'], ['dark', 'light']] as const)
  .map(([key, does]) => ({ name: '', when: { p: 'ember', key }, ifs: [], dos: [{ p: 'ember', key: does, args: {} }] }));

const AGES = [300, 1500, 2700, 900];

function evening(ctx: Ctx, n: number, salt: number, until: Card[]): Evening {
  const roll = (i: number, m: number) => ctx.roll(salt * 10 + i, m);
  const sent = Array.from({ length: n >= COMPANY ? 2 : 1 }, (_, i) => ({ what: THINGS[roll(i * 3 + 1, 3)]!, at: 120 + 10 * roll(i * 3 + 2, 72) }));
  return { seed: 1 + roll(0, 100_000), age: AGES[roll(7, 4)]!, sent: sent.sort((a, b) => a.at - b.at), until };
}

/** Without the candle there is nobody next door to do anything to. */
const lives = (ctx: Ctx): boolean => !!ctx.beside?.deal.includes('ember');

function next(s: Pick<Understudy, 'wall' | 'book' | 'evenings'>, ctx: Ctx): Evening {
  let e = evening(ctx, s.evenings, 1, s.wall);
  for (let i = 2; lives(ctx) && i <= TRIES && !opens(ctx.beside!, e, s.book, s.wall); i++) e = evening(ctx, s.evenings, i, s.wall);
  return e;
}

export const understudy: Pastime<Understudy> = {
  id: 'understudy', no: 8, name: 'Understudy', v: 1, later: true, asks: true,
  begin(ctx) {
    ctx.tell('begin', 9);
    const own = ctx.before.filter((h) => h.when.p === 'ember' && h.dos.every((d) => d.p === 'ember'));
    const wall = plainly(own.length < 3 ? ANYBODY : own);
    const book = [evening(ctx, 0, 50, wall)];
    return { wall, book, tonight: next({ wall, book, evenings: 0 }, ctx), slipped: null, evenings: 0, won: 0, caught: 0, dark: 0 };
  },
  beat: () => 60,
  signals: {},
  senses: {},
  deeds: {
    slip: {
      say: 'slip in {card}', handOnly: true, light: true,
      slots: [{ name: 'habit', options: () => [] }, { name: 'way', options: () => [] }],
      can: (s, { habit, way }, ctx) => lives(ctx) && !s.slipped && !!habit && !!way,
      act(s, args, ctx) {
        const beside = ctx.beside!;
        const h = s.wall.find((x) => x.id === Number(args.habit));
        const way = h && waysOf(beside, s.tonight, s.wall, h)[Number(args.way)];
        if (!way) return false;
        const wall = withWay(s.wall, h.id, way.draft);
        const page = s.book.findIndex((e) => !holds(live(beside, e, s.wall), live(beside, e, wall)));
        const on = page < 0 ? s.tonight : s.book[page]!;
        const [without, night] = [live(beside, on, s.wall), live(beside, on, wall)];
        const dark = darker(without, night);
        const end = page >= 0 ? 'caught' : darkFor(without, night) >= DARK ? 'dark' : 'nothing';
        s.slipped = { id: h.id, wall, end, page, dark, why: end === 'nothing' ? [] : blame(without, night, 0, wall) };
        if (end === 'caught') s.caught += 1;
        if (end === 'dark') {
          s.won += 1;
          s.dark += dark;
        }
        ctx.tell(end, 8);
        return end === 'dark';
      },
    },
    on: {
      say: 'go on to the next evening', handOnly: true, light: true,
      can: (s) => !!s.slipped,
      act(s, _, ctx) {
        if (s.slipped!.end === 'nothing') s.wall = s.slipped!.wall;
        s.book = [...s.book, s.tonight].slice(-PAGES);
        s.slipped = null;
        s.evenings += 1;
        s.tonight = next(s, ctx);
        return true;
      },
    },
  },
  tales: {
    begin: { say: [() => 'Somebody has moved in next door, with your candle and your habits. Whatever is new on the wall they try on the evenings in their book. They do not know who comes tonight. You do.'] },
    caught: { bad: true, say: [() => 'They have found it, and slip it back under your door.', () => 'It comes back under your door, folded very small.'] },
    dark: { say: [() => 'It is dark next door. They tried it. It was fine on every evening they had.', () => 'Next door somebody says, in the dark, that it had always worked.'] },
    nothing: { say: [() => 'Nobody has noticed anything, and there was nothing to notice. It is still there.'] },
  },
};
