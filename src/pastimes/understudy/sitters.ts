import { passes } from '../../core/habits.ts';
import type { Args, Beside, Ctx, DeedSpec, IfCard, Lived, Value } from '../../core/types.ts';
import { keptElsewhere, type Gifts } from '../gifts.ts';
import { cardBy } from './deal.ts';
import { ANY_TIME, live, READ, SPAN, STEP, withWay, type Card, type Evening } from './hour.ts';
import type { Understudy } from './rules.ts';

/**
 * Some pages of their book are about evenings on which somebody from the village sat with the candle, and nobody has written down who. The player writes cards until each page goes by them,
 * and so finds out. Whoever is known can be asked over again, and then it is their cards that hang there, with those pages for a book.
 */

/** Whose pages these are, by their temper in pastime 2, or `you`. */
export interface Sat {
  who: string;
  /** '' where nobody of that temper was alive when their pages turned up. */
  name: string;
  /** What they went by, and what the player has made out of it. */
  wall: Card[];
  mine: Card[];
  pages: Evening[];
  /** So many of the pages have been turned over, and so many of those have cost something. */
  open: number;
  paid: number;
  /** For so many beats evenings of theirs have been looked through. */
  tried: number;
  /** They all go by the player's cards, and that waits for somebody to say it to. */
  done?: true;
  /** When habits were last asked about them, or -1 where something has changed since and they are to be asked again. */
  asked: number;
}
export type Sitter = Pick<Sat, 'who' | 'name' | 'wall' | 'pages'>;
const STRANGERS: Readonly<Record<string, string>> = {
  stubborn: 'somebody who will not be told', tells: 'somebody who tells everybody everything', hungry: 'somebody hungry', gentle: 'somebody gentle', thrifty: 'somebody who throws nothing away',
  afraid: 'somebody afraid of the dark', sings: 'somebody who sings', counts: 'somebody who counts', restless: 'somebody restless', why: 'somebody who asks why', you: 'you',
};
const SHORT: Readonly<Record<string, string>> = {
  stubborn: 'Will not', tells: 'Tells', hungry: 'Hungry', gentle: 'Gentle', thrifty: 'Thrifty', afraid: 'Afraid', sings: 'Sings', counts: 'Counts', restless: 'Restless', why: 'Why', you: 'You',
};
/** Whoever lives there, where somebody is to be chosen. */
export const THEM = 'them';
export const THEY = 'whoever lives there';
/** What stands on their sheet, where there is little room. */
export const shortOf = ({ who, name }: Pick<Sitter, 'who' | 'name'>): string => name || SHORT[who]!;
/** Whether somebody goes by what anybody would. */
export const isPlain = (wall: readonly Card[]): boolean => JSON.stringify(wall) === JSON.stringify(PLAIN);
export const nameOf = ({ who, name }: Pick<Sitter, 'who' | 'name'>): string => name || STRANGERS[who]!;
/** What hangs next door while somebody sits there, and what is known of it. */
export type Desk = Pick<Understudy, 'wall' | 'wrote' | 'known' | 'book' | 'hang' | 'writing'>;
export interface Folk {
  /** Whether any of their pages have turned up yet. */
  begun: boolean;
  sat: Sat | null;
  found: Sitter[];
  /** So many pages will be turned for nothing, whatever is on them. */
  free: number;
  /** Who sits there at present: '' is whoever lives there. */
  by: string;
  desks: Record<string, Desk>;
  /** On which evening they sat down, and whether they have asked to be relieved since. An older save knows neither. */
  since?: number;
  weary?: true;
}
export const noFolk = (): Folk => ({ begun: false, sat: null, found: [], free: 0, by: '', desks: {} });

type If = [key: string, op: 'under' | 'atLeast', v: number];
const card = (id: number, when: string, does: string, ...ifs: If[]): Card => ({ id, name: '', when: { p: 'ember', key: when }, ifs: ifs.map(([key, op, v]) => ({ p: 'ember', key, op, v })), dos: [{ p: 'ember', key: does, args: {} }] });
/** One nail for each thing there is to do, and what anybody would write on it. */
export const PLAIN: readonly Card[] = [card(1, 'dark', 'light'), card(2, 'low', 'feed'), card(3, 'draught', 'shield'), card(4, 'smoke', 'trim')];
const [, TALLOW, HAND, WICK] = [1, 2, 3, 4];
export const doesOf = (h: Card): string => h.dos.find((d) => d.p === 'ember')?.key ?? '';

type Roll = (n: number) => number;
/** What somebody of each temper goes by, where that is not what anybody would: a card, or the number of a nail with nothing on it. The later ones have more that is odd about them. */
export const TEMPERS: readonly Readonly<Record<string, (roll: Roll) => (Card | number)[]>>[] = [
  {
    stubborn: () => [card(HAND, 'draught', 'shield', ['force', 'atLeast', 2])],
    tells: () => [card(HAND, 'draught', 'shield', ['force', 'under', 3])],
  },
  {
    hungry: (r) => [card(TALLOW, 'draught', 'feed', ['wax', 'under', 400 + 100 * r(3)])],
    gentle: (r) => [WICK, card(HAND, 'draught', 'shield', ['wick', 'under', 600 + 100 * r(2)])],
    thrifty: () => [card(TALLOW, 'low', 'feed', ['wax', 'under', 200]), card(WICK, 'smoke', 'trim', ['wick', 'atLeast', 800])],
  },
  {
    afraid: (r) => [card(HAND, 'dark', 'shield'), card(WICK, 'draught', 'trim', ['wick', 'atLeast', 400 + 100 * r(2)])],
    sings: (r) => [card(HAND, 'draught', 'shield', ['wax', 'under', 500 + 100 * r(2)]), card(WICK, 'low', 'trim')],
    counts: (r) => [card(HAND, 'draught', 'shield', ['wick', 'atLeast', 300 + 100 * r(2)]), card(TALLOW, 'draught', 'feed', ['wax', 'under', 500])],
    restless: (r) => [card(HAND, 'door', 'shield'), card(WICK, 'draught', 'trim', ['wick', 'atLeast', 300 + 100 * r(3)])],
    why: (r) => [card(HAND, 'smoke', 'shield'), card(TALLOW, 'draught', 'feed', ['wax', 'under', 400 + 100 * r(2)])],
  },
];
export const YOU = 'you';
/** How hard the first ones are to make out, each time by its place above, and how many there are with the player, who comes last. */
const HARD = [0, 1, 1, 2, 2, 2, 2];
export const FOLK = HARD.length + 1;
/** Whose pages turn up next. Rather somebody who is alive, and can be met elsewhere. */
function next({ found }: Folk, ctx: Ctx): Pick<Sat, 'who' | 'name'> | undefined {
  if (found.length >= FOLK) return undefined;
  if (found.length === HARD.length) return { who: YOU, name: '' };
  const new_ = (who: string) => !found.some((f) => f.who === who);
  const usual = Object.keys(TEMPERS[HARD[found.length]!]!).filter(new_);
  const people = ctx.world<Gifts['people']>('people', []).filter((p) => TEMPERS.some((x) => p.trait in x) && new_(p.trait));
  const fit = people.filter((p) => usual.includes(p.trait));
  // The first is one that is easily made out, whoever is alive.
  const from = fit.length > 0 || found.length === 0 ? fit : people;
  const one = from[ctx.roll(1301, Math.max(1, from.length))];
  const who = one?.trait ?? (usual.length > 0 ? usual : TEMPERS.flatMap((x) => Object.keys(x)).filter(new_))[ctx.roll(1302, Math.max(1, usual.length))]!;
  return { who, name: one?.name ?? '' };
}
const oddOf = (who: string, roll: Roll) => TEMPERS.find((x) => x[who])![who]!(roll);
export const wallBy = (who: string, roll: Roll): Card[] => oddOf(who, roll).reduce<Card[]>((wall, x) => (typeof x === 'number' ? wall.filter((c) => c.id !== x) : withWay(wall, x.id, x)), [...PLAIN]);
/** The player's own, one for each nail: what hangs there of theirs, for the one thing that is done there, or what anybody would. */
export const wallByYou = (wall: readonly Card[]): Card[] => PLAIN.map((c) => ({ ...(wall.find((h) => doesOf(h) === doesOf(c) && h.when.key === c.when.key) ?? wall.find((h) => doesOf(h) === doesOf(c)) ?? c), id: c.id, name: '', dos: c.dos }));

/** An evening of theirs as it went, or as it would have gone from the same moment on by other cards. */
export const pageOf = (beside: Beside, e: Evening, { wall }: Pick<Sat, 'wall'>, mine: readonly Card[] = wall): Lived => live(beside, e, wall, mine);
/** Everything that was done on an evening, and by which card. */
export const doings = (night: Lived) => night.calls.flatMap((c) => c.did.map((d) => ({ at: c.at - night.from, does: d.key, h: c.h })));
export interface Parts {
  at: number;
  does: string;
  /** It was done on the page and is not by the player's cards, or the other way round. */
  theirs: boolean;
}
/** Where two evenings first part, and over what. */
export function parts(page: Lived, mine: Lived): Parts | undefined {
  const [a, b] = [doings(page), doings(mine)];
  const same = (x: (typeof a)[number]) => (y: (typeof a)[number]) => x.at === y.at && x.does === y.does;
  const [x, y] = [a.find((d) => !b.some(same(d))), b.find((d) => !a.some(same(d)))];
  if (!x && !y) return undefined;
  // Within one moment they are asked in their order, and what the first of them does can keep the next from doing anything.
  const theirs = !!x && (!y || x.at < y.at || (x.at === y.at && x.h <= y.h));
  const { at, does } = theirs ? x : y!;
  return { at, does, theirs };
}
/** The first page of those that have been turned which does not go by the player's cards, or -1. */
export const astray = (beside: Beside, sat: Sat): number => sat.pages.slice(0, sat.open).findIndex((e) => parts(pageOf(beside, e, sat), pageOf(beside, e, sat, sat.mine)));

/** Each time something came up on a page, and whether this was done then. Undefined is where it could not have been: a hand that is up already, or no match in the house. */
export function rings(night: Lived, when: string, does: string): { at: number; saw: Readonly<Record<string, Value>>; did: boolean | undefined }[] {
  return night.heard!.filter((x) => x.key === when).map(({ at, saw }) => {
    const did = night.calls.some((c) => c.at === at && c.did.some((d) => d.key === does));
    const could = does === 'shield' ? saw.hand === 'down' && saw.lit === 'lit' : does === 'light' ? saw.lit === 'out' && saw.lent === 'here' : true;
    return { at: at - night.from, saw, did: did || (could ? false : undefined) };
  });
}

const WHENS = ['draught', 'door', 'smoke', 'low', 'dark'];
const TENTHS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const STEPS: Readonly<Record<(typeof READ)[number], readonly number[]>> = { force: [1, 2, 3], wax: TENTHS, stale: [2, 4, 6, 8, 10], wick: TENTHS };
/** What a page can be told apart by: something that is waited for, and where that is not all, every number on one side of which it was always done, and on the other never. */
export interface Reading {
  when: string;
  key?: (typeof READ)[number];
  op?: 'under' | 'atLeast';
  fit: readonly number[];
}
export function readings(pages: readonly Lived[], does: string): Reading[] {
  return WHENS.flatMap((when): Reading[] => {
    const all = pages.map((n) => rings(n, when, does));
    // Something was done although nothing of the kind had come up.
    if (pages.some((n, i) => doings(n).some((d) => d.does === does && !all[i]!.some((r) => r.at === d.at)))) return [];
    const [yes, no] = [true, false].map((x) => all.flat().filter((r) => r.did === x).map((r) => r.saw as Record<string, number>)) as [Record<string, number>[], Record<string, number>[]];
    if (yes.length === 0) return [];
    if (no.length === 0) return [{ when, fit: [] }];
    return READ.flatMap((key) => (['under', 'atLeast'] as const).flatMap((op): Reading[] => {
      const says = (v: number) => (saw: Record<string, number>) => passes({ p: 'ember', key, op, v }, saw[key]!);
      const fit = STEPS[key].filter((v) => yes.every(says(v)) && !no.some(says(v)));
      return fit.length > 0 ? [{ when, key, op, fit }] : [];
    }));
  });
}
const PICKS: Readonly<Record<string, string>> = { '@middle': 'a number in the middle of what fits', '@least': 'the smallest number that fits', '@most': 'the largest number that fits' };
/** The card that a page speaks for, for whoever goes by a rule about it: what waits for the usual comes first, and then what most numbers fit. */
function readOff(all: readonly Lived[], nail: Card, pick: string): Card | null {
  const [best] = readings(all, doesOf(nail)).toSorted((a, b) => Number(b.when === nail.when.key) - Number(a.when === nail.when.key) || b.fit.length - a.fit.length);
  if (!best) return null;
  const { when, key, op, fit } = best;
  const v = fit[pick === '@least' ? 0 : pick === '@most' ? fit.length - 1 : fit.length >> 1];
  const ifs: IfCard[] = key && op && v !== undefined ? [{ p: 'ember', key, op, v }] : [];
  return { ...nail, when: { p: 'ember', key: when }, ifs };
}

export const PAGES_OF = 3;
const AGES = [300, 900, 1500, 2700];
const lit = (night: Lived) => night.fared.ember!.filter((x) => x > 0).length * STEP;
/** After so many beats in which too few would do something else is tried. */
const PATIENCE = 60;
/** Looks at an evening of somebody's: whether it is worth reading. It has to burn for the most part, and show what is odd about one of their cards, each in turn. */
function leafThrough(beside: Beside, sat: Sat, salt: number, roll: (salt: number, n: number) => number) {
  const { wall, pages } = sat;
  const what = [[], ['blow'], ['gale'], ['matches']][(pages.length + roll(1, 4)) % 4]!;
  const e: Evening = { n: -1, seed: 1 + roll(10 + salt, 100_000), age: AGES[roll(20 + salt, 4)]!, sent: what.map((x) => ({ what: x, at: 200 + STEP * roll(30 + salt, 70) })), goal: ANY_TIME };
  const night = live(beside, e, wall);
  if (lit(night) < SPAN * 0.6) return;
  const odd = PLAIN.filter((c) => JSON.stringify(wall.find((x) => x.id === c.id)) !== JSON.stringify(c));
  const nail = odd[pages.length % Math.max(1, odd.length)];
  // Whoever goes by what anybody would has nothing odd about them.
  if (!nail || parts(night, live(beside, e, wall, PLAIN.flatMap((x) => (x === nail ? [x] : wall.filter((y) => y.id === x.id)))))) pages.push(e);
}
/** How many evenings are looked at in a beat. */
const LEAVES = 3;
/** Their pages turn up one after the other, for whoever is there. Whose they are is found out when somebody is there to hear it. */
export function turnUp(s: Understudy, ctx: Ctx, mine: () => Card[]) {
  const { folk } = s;
  if (folk.sat?.done) return known(s, ctx);
  if (!folk.sat) {
    const one = next(folk, ctx);
    if (!one) return;
    folk.begun = true;
    const { who } = one;
    folk.sat = { ...one, wall: who === YOU ? wallByYou(mine()) : wallBy(who, (n) => ctx.roll(1200, n)), mine: [...PLAIN], pages: [], open: 0, paid: 0, tried: 0, asked: ctx.now };
  }
  const { sat } = folk;
  if (sat.pages.length === PAGES_OF) return;
  for (let i = 0; i < LEAVES && sat.pages.length < PAGES_OF; i++) leafThrough(ctx.beside!, sat, i * 100, (salt, n) => ctx.roll(1200 + salt, n));
  sat.tried += 1;
  // A wall that hardly burns is the player's own: then what is odd about it goes, one card after the other.
  if (sat.tried % PATIENCE === 0) sat.wall = sat.wall.map((c, i) => (i < sat.tried / PATIENCE ? PLAIN.find((x) => x.id === c.id)! : c));
  if (sat.pages.length < PAGES_OF) return;
  if (sat.who === YOU) return ctx.tell('glued', 10);
  sat.open = 1;
  sat.asked = -1;
  ctx.tell(folk.found.length === 0 ? 'sat' : 'sat-next', folk.found.length === 0 ? 12 : 8);
  ctx.first('rule', 'pages');
}

/** After so many evenings whoever sits there would like to go home. */
const WEARY = 3;
/** An evening is over. That somebody can be asked over is said by whoever would be glad of it, once each time. */
export function wearies(s: Understudy, ctx: Ctx) {
  const { folk } = s;
  if (folk.weary || folk.found.length === 0 || folk.by === YOU || s.evenings - (folk.since ?? 0) < WEARY || ctx.now > ctx.here) return;
  folk.weary = true;
  const sits = folk.found.find((f) => f.who === folk.by);
  ctx.tell('weary', 10, { ...(sits && { who: nameOf(sits) }), ...(folk.found.some((f) => f.who === YOU) && { you: 1 }) });
}

/** What it takes to turn a page that does not go by the player's cards, and to loosen the last ones. */
export const PRICE = 8;
const MORE = 4;
export const GLUE = 40;
export const priceOf = (sat: Sat): number => (sat.open === 0 ? GLUE : PRICE + MORE * sat.paid);
/** What a hand can spend, and what a habit can. */
const purse = (ctx: Ctx) => (ctx.habit === 0 ? ctx.ennui : ctx.ennui - keptElsewhere(ctx));

function known(s: Understudy, ctx: Ctx) {
  const { folk } = s;
  const { who, name, wall, pages } = folk.sat!;
  folk.found.push({ who, wall, pages, name });
  folk.sat = null;
  ctx.first('rule', `sat-${who}`);
  ctx.first('sense', 'sits');
  ctx.tell('found', who === YOU ? 20 : 12, { temper: who, who: nameOf({ who, name }), ...(isPlain(wall) && { plain: 1 }) });
  ctx.signal('found');
}
/** Whoever is asked to see to the pages: after each change, once more in an absence, and when a habit has been written since. */
export function asks(s: Understudy, ctx: Ctx) {
  const { sat } = s.folk;
  if (!sat?.open || sat.done || (sat.asked >= 0 && (ctx.now > ctx.here ? sat.asked > ctx.here : sat.asked >= ctx.written))) return;
  sat.asked = ctx.now;
  ctx.signal(astray(ctx.beside!, sat) < 0 ? 'fits' : 'page');
}
/** Something has been written or turned. Once all of them have been turned over and go by the player's cards it is known who it was. */
function goesOn(s: Understudy, ctx: Ctx) {
  const sat = s.folk.sat!;
  sat.asked = -1;
  if (sat.open < PAGES_OF || astray(ctx.beside!, sat) >= 0) return;
  // With nobody there nobody hears of it.
  if (ctx.now > ctx.here && ctx.habit > 0) sat.done = true;
  else known(s, ctx);
}

const CARDS: Readonly<Record<string, string>> = { '@parts': 'the card over which they part', light: 'the match card', feed: 'the feeding card', shield: 'the hand card', trim: 'the trimming card' };
const nailOf = (beside: Beside, sat: Sat, card: string): Card | undefined => {
  if (card !== '@parts') return PLAIN.find((c) => doesOf(c) === card);
  const e = sat.pages[astray(beside, sat)];
  const does = e && parts(pageOf(beside, e, sat), pageOf(beside, e, sat, sat.mine))!.does;
  return PLAIN.find((c) => doesOf(c) === does);
};
/** What a habit would write: '' where nothing on the pages says anything else than what is written already. */
function written(s: Understudy, { card, way }: Args, ctx: Ctx): { id: number; card: Card | null } | undefined {
  const { sat } = s.folk;
  const nail = sat?.open && nailOf(ctx.beside!, sat, card!);
  if (!nail) return undefined;
  const read = readOff(sat.pages.slice(0, sat.open).map((e) => pageOf(ctx.beside!, e, sat)), nail, way!);
  return JSON.stringify(read ?? undefined) === JSON.stringify(sat.mine.find((c) => c.id === nail.id)) ? undefined : { id: nail.id, card: read };
}

/** `asked` is whether they want to hear something from the player first: a question is not lost because something else was pressed as it came. */
export const sitterDeeds = (sits: (s: Understudy, ctx: Ctx, who: string) => void, asked: (s: Understudy) => boolean): Readonly<Record<string, DeedSpec<Understudy>>> => ({
  guess: {
    say: 'write {way} on {card} of whoever sat there', chore: 'making out what somebody went by', answers: 'page', tires: 6,
    slots: [
      // What a hand writes comes from the page: these are only two of the ways.
      { name: 'way', options: (_, forHabit) => (forHabit ? Object.entries(PICKS).map(([value, say]) => ({ value, say })) : ['none', 'plain'].map((x) => ({ value: x, say: x }))) },
      { name: 'card', options: (_, forHabit) => (forHabit ? Object.entries(CARDS).map(([value, say]) => ({ value, say })) : PLAIN.map((c) => ({ value: String(c.id), say: String(c.id) }))) },
    ],
    called: ({ way }) => `write down ${PICKS[way!] ?? 'what they went by'}`,
    needs: (s) => !!s.folk.sat?.open,
    fits(s, { card, way }, ctx) {
      const nail = PLAIN.find((c) => String(c.id) === card);
      if (!nail || way === 'none' || way === 'plain') return [];
      const like = JSON.stringify(cardBy(ctx.beside!, s.folk.sat!.pages[0]!, s.folk.sat!.mine, nail.id, way!)?.ifs);
      const over = nailOf(ctx.beside!, s.folk.sat!, '@parts') === nail;
      return [...(over ? ['card=@parts'] : []), `card=${doesOf(nail)}`, ...Object.keys(PICKS).filter((x) => JSON.stringify(written(s, { card: doesOf(nail), way: x }, ctx)?.card?.ifs) === like).map((x) => `way=${x}`)];
    },
    can: (s, args, ctx) => !!s.folk.sat?.open && !!ctx.beside && (args.card! in CARDS ? !!written(s, args, ctx) : !!args.card && !!args.way),
    because: (s, { card }) => (!s.folk.sat?.open ? 'there was no page to make anything of' : card === '@parts' ? 'every page that had been turned went by what was written already' : `the pages said nothing else about ${CARDS[card!] ?? 'that card'}`),
    act(s, args, ctx) {
      const sat = s.folk.sat!;
      const id = args.card! in CARDS ? 0 : Number(args.card);
      const read = id === 0 ? written(s, args, ctx) : { id, card: args.way === 'none' ? null : args.way === 'plain' ? PLAIN.find((c) => c.id === id)! : cardBy(ctx.beside!, sat.pages[0]!, sat.mine, id, args.way!) };
      if (!read || read.card === undefined) return false;
      const next = read.card && { ...read.card, id: read.id };
      sat.mine = PLAIN.flatMap((c) => (c.id === read.id ? (next ? [next] : []) : sat.mine.filter((x) => x.id === c.id)));
      goesOn(s, ctx);
      return true;
    },
  },
  turn: {
    say: 'turn a page of whoever sat there', answers: 'fits', light: true,
    costs: (s) => (!s.folk.sat ? undefined : s.folk.sat.open === 0 ? `${GLUE} ennui` : s.folk.free > 0 ? undefined : `${priceOf(s.folk.sat)} ennui, unless it goes by your cards`),
    needs: (s) => s.folk.sat?.pages.length === PAGES_OF && s.folk.sat.open < PAGES_OF,
    can: (s, _, ctx) => s.folk.sat?.pages.length === PAGES_OF && s.folk.sat.open < PAGES_OF && !!ctx.beside && ((s.folk.free > 0 && s.folk.sat.open > 0) || purse(ctx) >= priceOf(s.folk.sat)),
    because: (s, _, ctx) => (s.folk.sat?.pages.length !== PAGES_OF || s.folk.sat.open >= PAGES_OF ? 'there was no page left to turn' : ctx.ennui >= priceOf(s.folk.sat) ? 'what there was had been put by for something else' : `it takes ${priceOf(s.folk.sat)} ennui to ${s.folk.sat.open === 0 ? 'loosen what is glued' : 'turn a page that may not go by your cards'}, and there was less than that`),
    act(s, _, ctx) {
      const { folk } = s;
      const sat = folk.sat!;
      if (sat.open === 0) {
        ctx.spend(GLUE, 'to loosen the last pages of a book');
        sat.open = 1;
        sat.asked = -1;
        return true;
      }
      const price = priceOf(sat);
      sat.open += 1;
      const e = sat.pages[sat.open - 1]!;
      if (!parts(pageOf(ctx.beside!, e, sat), pageOf(ctx.beside!, e, sat, sat.mine))) {
        ctx.tell('page-good', 3);
        goesOn(s, ctx);
        return true;
      }
      if (folk.free > 0) folk.free -= 1;
      else {
        ctx.spend(price, 'to turn a page that did not go by your cards');
        sat.paid += 1;
      }
      ctx.tell('page-bad', 3);
      goesOn(s, ctx);
      return true;
    },
  },
  ask: {
    say: 'have {who} sit next door', answers: 'found', light: true,
    slots: [{ name: 'who', options: (s, forHabit) => [{ value: THEM, say: THEY }, ...(forHabit ? [{ value: '@next', say: 'the next of those who have sat there' }] : []), ...s.folk.found.map((f) => ({ value: f.who, say: nameOf(f) }))] }],
    called: ({ who }) => (who === THEM ? 'let them have their own candle back' : 'ask somebody over'),
    needs: (s) => s.folk.found.length > 0,
    can: (s, { who }, ctx) => s.folk.found.length > 0 && !asked(s) && !!ctx.beside && nextBy(s, who!) !== undefined && nextBy(s, who!) !== s.folk.by,
    because: (s, { who }) => (nextBy(s, who!) === undefined ? 'nobody knew yet who had sat there' : asked(s) ? 'they wanted to hear from you first which card somebody had been at' : 'they were sitting there already'),
    act(s, { who }, ctx) {
      const by = nextBy(s, who!)!;
      sits(s, ctx, by);
      ctx.first('rule', 'asked');
      ctx.tell(by === '' ? 'back' : by === YOU ? 'asked-you' : 'asked', 6, by === '' ? {} : { who: nameOf(s.folk.found.find((f) => f.who === by)!) });
      return true;
    },
  },
});
/** Who would sit there then: '' is whoever lives there, and nobody where it is not known yet. */
function nextBy({ folk: { found, by } }: Understudy, who: string): string | undefined {
  if (who === THEM) return '';
  if (who === '@next') return found[(found.findIndex((f) => f.who === by) + 1) % found.length]?.who;
  return found.find((f) => f.who === who)?.who;
}
