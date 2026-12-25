import type { Args, Ctx, DeedSpec, Option, Pastime, TaleData, Tick, Value, Waiting } from '../../core/types.ts';
import {
  CARRIED, comesOf, errand, GOODS, KINDS, NAMES, ORDERS, QUALITIES, QUALITY_SAY, ROAD_SAY, sayBoth, sayWant, STORY, type Kind, type Quality, type Road, type Want,
} from './goods.ts';
import { across, cardKey, carries, carry, choice, pins, sayCard, settles, type Card, type Over } from './over.ts';
import { awake, comes, foreseen, napDeeds, napTales, saving, type Nap } from './nap.ts';
import { bendDeeds, bendTales, stops } from './bend.ts';
import * as so from './occasion.ts';
import { CONTENT, disturbedBy, leansOn, metNeeds, minds, noParcels, parcelTales, readWrong, sayWrong, type Parcels } from './parcel.ts';
import { closes, hung, lotOf, LOTS, lots, minutes, noSales, saleDeeds, sells, saleTales, type Lot, type Nail, type Sale, type Sales } from './sale.ts';
import { believed, type Fame, famous, goesRound, storyDeeds, storyTales } from './story.ts';
import { gives, isHeldUp, lostTales, pledged, returnable, seesAgain, type Lost } from './lost.ts';
import { snatchDeeds, snatched, isOpen, snatchTales, spared, STANDS, type Snatch } from './snatch.ts';
import { became, comeFor, gave, helps, inRow, newSigns, painted, paints, saysSo, signDeeds, signTales, went, type Signs } from './signs.ts';
import type { Gifts } from '../gifts.ts';
import { attend, hears, newVoice, noticed, type Voice, yes } from '../tongue.ts';
import { paying, tales } from './tales.ts';
import { tasks } from './tasks.ts';
import { ASKED, tell, told } from './tongue.ts';
import { bids, byLetter, isWay, pays, price, readable, takes, unveiled, yoursTales, type Way } from './yours.ts';

/** A beat is four seconds, two and a half minutes when nobody has been here for an hour, and three once folded and not looked at. */
const BEAT = 4;
const LONG = 150;
/** Once nobody has been here for this long, a beat is four of those: whoever waits does so for as many deals as ever, and only fewer come in a day. */
const DESERTED = 3 * 86_400;
const IDLE = 30;
const FOLDED = 180;
const HOUR = 3600;
const DAY = 24 * HOUR;
const MINUTE = 60 / BEAT;
export const PLACES = 5;
const STANDING = 3;
const PATIENCE = 15;
/** Beats after which somebody comes again who will not deal with a habit, for whoever looks at a finished table or at one that habits see to, and after which the next one does once that one has been dealt with. */
const SOUGHT = 20;
const NEXT = 8;
const HEIR = '’s eldest';
const GOING = 3;
/** Beats a fashion lasts at least, and at most twice that. With nobody there to follow it, four times as long. */
const FASHION = 120;
/** Seconds since somebody was last here for which they are taken to be here still. */
const LOOKING = 60;
/** Seconds on another page after which there is something new at the table. */
const ELSEWHERE = 180;
/** Deals made behind your back after which the road knows a rule better than you do. */
const KNOWN = 60;
/** So many times as many deals another rule has to make before they turn to that one. */
const OUTDONE = 3;
/** What is said of a table that nobody has heard of. Whoever knows a rule talks it down to that, and no further. */
const UNHEARD = 300;
/** What it takes to forget a rule that makes no more deals: five each beat while somebody watches, two while nobody does. */
const MEMORY = 120;
/** What is good enough for somebody whose answer is known beforehand. */
const RUBBISH: readonly Kind[] = ['button', 'jar', 'boot', 'smell'];
/** Beats without anybody after which the caravan has been: three hours. */
const CARAVAN = 72;
/** Beats into an absence after which it is told what the rules have been trading: two and a half hours. */
const NIGHT = 60;
/** Beats in which nothing leaves the table after which nothing goes there any more: whoever comes sees that, and it is said again after as many. */
const STILL = 6;
/** Beats of a night that are an hour, or a little more: a multiple of those. */
const AN_HOUR = 24;
/** Beats the goat stays. */
const GOAT = 60;

export interface Thing {
  kind: Kind;
  since: number;
  /** Somebody has left it for whoever is looking, or a hand has got it there: no habit touches it for a while, nor, with somebody there, for as long as somebody is waiting for it. */
  gift?: true;
  /** A hand has been laid on it: no habit touches it until it is taken off. */
  mine?: true;
}
export interface Guest {
  id: number;
  name: string;
  road: Road;
  has: Kind | '';
  /** Whoever wants one thing and nothing else pays with two. */
  more: Kind | '';
  want: Want;
  till: number;
  /** What they were given last time. */
  because: Kind | '';
  /** What they were given to begin with, when each time they have come back with what came of it, and how often that was. */
  first?: Kind;
  turns?: number;
  /** What they bring has come of something that a hand gave them, and so it is a hand's as well. */
  hand?: true;
  /** They have come to deal with whoever is looking, and with none of the habits: what they would like to come back with, or in which other way it is up to a hand. */
  yours?: Quality | Way;
  /** They part with this or with what they have, and with one of the two only. */
  other?: Kind;
  /** What they have read over the table and go by: for what is so only because it says so there they part with both. */
  letter?: string;
}
export interface Sitter {
  id: number;
  key: string;
  name: string;
  road: Road;
  since: number;
  /** Somebody has seen them sit there: they do not get up again behind that somebody's back. */
  seen: boolean;
  wants: Want[];
  /** The beat they give up, or 0 for never. */
  till: number;
  ready: boolean;
  /** In which words they said what they came for. */
  said?: { kind: string; way: number; d: TaleData };
  /** What was last given away that they had been waiting for, to whom, and how often that has happened. */
  lost?: { kind: Kind; to: string; n: number };
}
/** What somebody has for whoever keeps the table, and holds until there is room for it. */
export interface Gift {
  kind: Kind;
  who: string;
}
type Missed = Partial<Record<Want, number>>;
interface Due {
  id: number;
  name: string;
  road: Road;
  at: number;
  /** What they were given, or '' for nothing back: they owe for `owes`, or have found `found` on the road. */
  because: Kind | '';
  owes: Kind | '';
  found: Kind | '';
  /** They have been reminded of it. */
  pressed: boolean;
  /** What they would have liked to come back with, of whoever dealt with nobody but the player. */
  sought?: Quality;
  first?: Kind;
  turns?: number;
  hand?: true;
  /** What they have got has gone round at the bend, and they are content with it. */
  round?: true;
}

/** One deal, for showing it. */
export interface Deal {
  no: number;
  habit: boolean;
  gave: Kind[];
  got: Kind[];
  who: string;
  /** The guest it was made with, or 0. */
  guest: number;
  place: number;
}

export interface Bazaar {
  n: number;
  /** Beats lived with nothing new waiting to be seen: what the road has in store goes by these. */
  seen: number;
  /** Who is coming up the road, unseen until a hand looks up. */
  waits: string;
  idle: number;
  next: number;
  table: (Thing | null)[];
  /** The place under the table: null when it is empty. */
  under: Thing | null;
  guests: Guest[];
  sitters: Sitter[];
  due: Due[];
  swaps: number;
  /** 0 … 1000: how the road speaks of you, most of it by how those fared who sat down. */
  word: number;
  roads: Road[];
  shut: Road | '';
  post: Road | '';
  cry: Quality | '';
  /** Whether those who want it are called, or those who bring it. */
  how: 'want' | 'bring';
  /** How many more will have heard it. */
  cries: number;
  /** What was last called until the voice gave out, and how often in a row. */
  spent: string;
  calls: number;
  /** What nobody comes for any more when you call it, and until which beat. */
  doubt: Quality | '';
  doubted: number;
  /** What has happened, each with what `seen` was at the time. */
  past: Record<string, number>;
  /** Kinds of things met, and those of which it is known what comes of them. */
  met: Kind[];
  known: Kind[];
  /** How often each thing has been said, over the whole life. */
  told: Record<string, number>;
  /** The last deals, newest last, and how many rules have made since somebody was last here. */
  deals: Deal[];
  traded: number;
  began: Kind | '';
  /** People the road has buried, and those who have only just left. */
  late: string[];
  went: string[];
  /** The last thing to leave the table. */
  gone: { kind: Kind; at: number };
  rage: Kind | '';
  /** How often each thing has been given away since the fashion last changed. */
  given: Partial<Record<Kind, number>>;
  dud: Kind | '';
  /** Quarters of a beat until the fashion changes. */
  change: number;
  /** When money is next invented and when the goat is next here, by the clock of the life. */
  money: number;
  goat: number;
  /** Beats that money is still good for. */
  boom: number;
  deaths: number;
  /** How many had died when it was last looked who is still alive. */
  buried: number;
  /** What the next few have all come for, because of something that happened. */
  fad: Want | '';
  fads: number;
  /** Errands whose consequences are still to come, and when. */
  after: { key: string; at: number }[];
  /** Beats lived since somebody was last here. */
  alone: number;
  /** What the caravan has left. One of these is for the taking. */
  caravan: Kind[];
  /** What lay on the table when the habits were last asked about those who stand there. */
  asked: string;
  /** When it last did anything, by which a habit is told from an old one. */
  last?: number;
  /** The beat at which somebody last came for whoever is looking, and what they had in mind. */
  sought?: number;
  wish?: Quality;
  /** How the last one had come who deals with nobody but a hand. */
  way?: Way | 'back';
  /** The beat somebody last sat down or got up. */
  sat: number;
  order: string;
  /** How often each rule has made a deal, the one that the road has worked out, and how well it still remembers it. */
  uses: Record<string, number>;
  trick: string;
  /** When it did, or forgot the last one, or 0 (in a save from before it was kept, when that was read), and for how many days they have dared more and more, as far as that has been told. */
  since: number;
  dared: number;
  memory: number;
  /** The errand that most come on while a fashion lasts. */
  season: string;
  /** The table across the road, in a later life. */
  over: Over | null;
  /** Whoever cannot sleep, or sleeps under the table. */
  nap: Nap | null;
  /** What has been said here, when a hand last did anything, and the last habit that called out, or 0. */
  voice: Voice;
  hand: number;
  by: number;
  /** Who came last for each thing that people sit down for, and whether they got it. */
  before: Record<string, { who: string; how: 'got' | 'gone' }>;
  /** What is to be had for sitting longest, what hangs over the table because of that, and what is remembered of it. */
  sale: Sale | null;
  nail: Nail | null;
  sales: Sales;
  /** Whether somebody is looking at the table, and until which beat no habit makes another deal, so that they can follow. */
  eyes: boolean;
  pause: number;
  /** What stands over the table, and what is to. */
  signs: Signs;
  /** What a story of the player's has made of something. */
  fame: Fame | null;
  /** What there was no room for on the table, and is held for the player by whoever has brought it. */
  gifts: Gift[];
  /** What somebody has left here for somebody else. */
  parcels: Parcels;
  /** When somebody last looked at the table, and who has gone since with what they had come with. */
  away: { at: Tick; left: Pick<Guest, 'name' | 'has' | 'want'>[] };
  /**
   * What those had wanted who went home with what they came with, from the moment at which somebody was last there: `early` for as long as that is no more than an hour ago, and then all of them are the last
   * time (`by`). A shorter absence leaves that as it was. `tended`: a habit gave things away here then.
   */
  missed: { here: Tick; early: Missed; on: boolean; by: Missed; tended: boolean };
  /** What a habit has last given away that a hand was after, and what is to be kept for the hand as soon as there is one. */
  snatch: Snatch | null;
  spare: Kind | '';
  /** The last things that habits have given away and a hand had got, the oldest first. */
  lost: Lost[];
}
const unspoken = (): Pick<Bazaar, 'voice' | 'hand' | 'by' | 'before'> => ({ voice: newVoice(), hand: -99, by: 0, before: {} });
/** Beats between two deals that habits make before somebody’s eyes. */
const SLOW = 2;
/** Of so many beats before somebody’s eyes one brings what whoever sits there lacks. */
const LUCKY = 18;
/** Deals of that kind after which it is said that things can be kept from them. */
const QUICK = 4;
/** From so many times on it is told of somebody that one thing has led to another. */
const CHAIN = 3;

const watched = (ctx: Ctx) => ctx.now - ctx.here < LOOKING;
const done = (s: Bazaar, key: string) => s.past[key] !== undefined;
const has = (s: Bazaar, kind: Kind) => s.table.some((t) => t?.kind === kind);
const count = (s: Bazaar, kind: Kind) => s.table.reduce((n, t) => n + (t?.kind === kind ? 1 : 0), 0);
const free = (s: Bazaar) => s.table.reduce((n, t) => n + (t ? 0 : 1), 0);

/** Whether a thing answers a want. Nobody takes what has gone out of fashion, unless they came for exactly that. */
export function fits(s: Bazaar, kind: Kind, want: Want): boolean {
  if (want === 'any' || want === kind) return true;
  if (kind === 'coin' && s.boom > 0) return true;
  return (kind !== s.dud && GOODS[kind].is.includes(want as Quality)) || (s.signs.up.length > 0 && saysSo(s.signs.up, kind, want)) || (s.fame !== null && believed(s, kind, want));
}

/** How many of these wants the table can answer at once, one thing for each. `without` leaves one place out. */
export const covered = (s: Bazaar, wants: readonly Want[], without = -1, extra: Kind | '' = ''): number => most(answersTo(s, wants, extra), without < 0 ? 0 : 1 << without);
/** For each want the places that answer it, as bits, with the `extra` thing in a place of its own after the last. Whatever is asked of a table goes through all of them again and again. */
function answersTo(s: Bazaar, wants: readonly Want[], extra: Kind | '' = ''): number[] {
  const all: number[] = [];
  for (const want of wants) {
    let mine = 0;
    for (let i = 0; i <= PLACES; i++) {
      const kind = i === PLACES ? extra : s.table[i]?.kind;
      if (kind && fits(s, kind, want)) mine |= 1 << i;
    }
    all.push(mine);
  }
  return all;
}
/** How many of these can have a place of their own at once, but for those that are `used`. */
function most(all: readonly number[], used: number, from = 0): number {
  if (from >= all.length) return 0;
  let best = most(all, used, from + 1);
  for (let left = all[from]! & ~used; left !== 0 && best < all.length - from; left &= left - 1) best = Math.max(best, 1 + most(all, used | (left & -left), from + 1));
  return best;
}
/** The places that would answer all of it, in the order of the wants. */
function answering(s: Bazaar, wants: readonly Want[], used: number[] = []): number[] | undefined {
  if (used.length === wants.length) return used;
  for (let i = 0; i < PLACES; i++) {
    const thing = s.table[i];
    if (!thing || used.includes(i) || !fits(s, thing.kind, wants[used.length]!)) continue;
    const rest = answering(s, wants, [...used, i]);
    if (rest) return rest;
  }
  return undefined;
}
export const complete = (s: Bazaar, who: Sitter): boolean => answering(s, who.wants) !== undefined;
/** The places that would answer whoever sits, with this among them if that can be: what is in a hand is what they are given. */
function handed(s: Bazaar, wants: readonly Want[], held?: string): number[] | undefined {
  const place = held ? s.table.findIndex((t) => t?.kind === held) : -1;
  for (const [i, want] of place < 0 ? [] : wants.entries()) {
    const all = fits(s, held as Kind, want) && answering(s, [want, ...wants.filter((_, j) => j !== i)], [place]);
    if (all) return all;
  }
  return answering(s, wants);
}
/** What they would be given for it by a hand, if all of it is there. */
export const handsOver = (s: Bazaar, who: Sitter, held?: Kind): Kind[] | undefined => handed(s, who.wants, held)?.map((i) => s.table[i]!.kind);
/** The table as it is without what lies in these places. */
const without = (s: Bazaar, places: readonly number[]): Bazaar => (places.length === 0 ? s : { ...s, table: s.table.map((t, i) => (places.includes(i) ? null : t)) });
/** Whether whoever sits is waiting for what lies in this place. */
export function awaited(s: Bazaar, place: number): boolean {
  const kind = s.table[place]?.kind;
  // Most of what lies there is nothing to them, and need not be weighed.
  return kind !== undefined && s.sitters.some(({ wants }) => wants.some((w) => fits(s, kind, w)) && needs(s, wants, place));
}
/** All the places at once, as bits, of what somebody who sits there is waiting for: whoever asks about the whole table would go through all that everybody wants again for each thing on it. */
function awaitedAt(s: Bazaar): number {
  let mine = 0;
  for (const { wants } of s.sitters) {
    // Whoever wants one thing needs it where there is no other that would do.
    if (wants.length === 1) {
      let only = 0;
      for (let i = 0; i < PLACES; i++) if (s.table[i] && fits(s, s.table[i]!.kind, wants[0]!)) only = only === 0 ? 1 << i : -1;
      if (only > 0) mine |= only;
      continue;
    }
    const all = answersTo(s, wants);
    const best = most(all, 0);
    for (let i = 0; i < PLACES; i++) if (all.some((x) => x & (1 << i)) && most(all, 1 << i) < best) mine |= 1 << i;
  }
  return mine;
}
/** Whether it is needed there: by whoever sits, or by what was left here to be looked after. */
export const kept = (s: Bazaar, place: number): boolean => awaited(s, place) || leansOn(s, place);
function needs(s: Bazaar, wants: readonly Want[], place: number): boolean {
  const kind = s.table[place]?.kind;
  if (kind === undefined) return false;
  const [all, here] = [answersTo(s, wants), 1 << place];
  // Most of what lies there is nothing to them, and need not be weighed.
  return all.some((x) => x & here) && most(all, here) < most(all, 0);
}
/** All that would bring somebody nearer to having it all. */
const missing = (s: Bazaar, { wants }: Sitter): Kind[] => { const now = covered(s, wants); return KINDS.filter((k) => covered(s, wants, -1, k) > now); };
export const lacking = (s: Bazaar, kind: Kind): boolean =>
  s.sitters.some((x) => covered(s, x.wants, -1, kind) > covered(s, x.wants));

/** What everyday things are worth saying: the first time, once more in other words, and from then on to somebody who is there, if there is more to say. Otherwise they are counted. */
export function say(s: Bazaar, ctx: Ctx, kind: string, weight: number, data: TaleData = {}, about?: string, more?: () => TaleData): { kind: string; d: TaleData; way?: number } | undefined {
  const n = (s.told[kind] = (s.told[kind] ?? 0) + 1);
  const asked = weight === ASKED;
  if (n > 2 && !asked && (tales[kind]!.say.length === 1 || !hears(ctx))) return void ctx.tell(kind, 1, data, about);
  const as = n === 2 && `${kind}-again` in tales ? `${kind}-again` : kind;
  return { kind: as, ...tell(s, ctx, as, n === 1 || asked ? weight : Math.min(weight, 4), { ...data }, about, more) };
}
function keepLast(list: string[], name: string) {
  if (list.includes(name)) return;
  list.push(name);
  if (list.length > 5) list.shift();
}
/** Whether somebody wants this thing at all. */
export const useful = (s: Bazaar, kind: Kind) => kind !== s.dud && GOODS[kind].is.length > 0;
/** What somebody who stands there is after, in words. */
export const sayWish = (g: Pick<Guest, 'want' | 'yours' | 'letter'>): string => (g.yours && !isWay(g.yours) ? `to come back with ${sayWant(g.yours)}` : byLetter(g, sayWant(g.want)));
export const served = (s: Bazaar, g: Pick<Guest, 'want'>): boolean => s.table.some((t) => t !== null && fits(s, t.kind, g.want));
/** For how many beats nothing has left the table, once something has. */
const stood = (s: Bazaar): number => (s.gone.at < 0 ? 0 : s.n - s.gone.at);
/** Whether it is not to be had, as nobody is there but the habits, and none of them touches it. Nobody comes all that way for such a thing. */
function outOfReach(s: Bazaar, place: number): boolean {
  // What is set `aside` for somebody who looks is none of it, and to put all of that together for each thing on the table takes long.
  if (s.eyes) return false;
  const t = s.table[place];
  return !!t?.mine || justGot(s, t) || (s.snatch !== null && pledged(s).includes(place));
}
/** Whether nothing goes there any more, and nobody looks. */
const atRest = (s: Bazaar): boolean => !s.eyes && stood(s) >= STILL;
/** Whether somebody stands before this already and is not given it. */
const inVain = (s: Bazaar, place: number): boolean => atRest(s) && s.guests.some((g) => !g.yours && fits(s, s.table[place]!.kind, g.want));
/** Whether they can be served without taking what somebody sits waiting for, or what else is kept while somebody looks. */
export const easy = (s: Bazaar, g: Pick<Guest, 'want'> & Partial<Pick<Guest, 'has' | 'more'>>): boolean => !unwelcome(s, g) && s.table.some((t, i) => t !== null && fits(s, t.kind, g.want) && !kept(s, i) && !outOfReach(s, i) && !(isAbout(s) && helps(s, i)));
/** Whether habits leave somebody to the hand because of what they bring: what was left here cannot bear it, and has peace so far. */
const unwelcome = (s: Bazaar, { has = '', more = '' }: Partial<Pick<Guest, 'has' | 'more'>>): boolean => s.eyes && [has, more].some((k) => k !== '' && disturbedBy(s, k));
function deal(s: Bazaar, ctx: Ctx, d: Omit<Deal, 'no' | 'habit'>) {
  s.deals.push({ ...d, no: (s.deals.at(-1)?.no ?? 0) + 1, habit: ctx.habit !== 0 });
  if (s.deals.length > 4) s.deals.shift();
  for (const k of d.gave) s.given[k] = (s.given[k] ?? 0) + 1;
  if (ctx.habit === 0 || watched(ctx)) return;
  s.traded += 1;
  if (s.traded === 1) s.began = d.gave[0]!;
  ctx.tell('dealt', 1);
}

function meet(s: Bazaar, ctx: Ctx, kind: Kind) {
  if (s.met.includes(kind)) return;
  s.met.push(kind);
  ctx.first('sense', `n-${kind}`);
}
/** After so many swaps somebody has noticed that things come twice, also at a table where they do not just now. */
const OFTEN = 20;
/** How many things lie there that lie there already. */
const twice = (s: Bazaar): number => s.table.filter((t, i) => t && s.table.findIndex((x) => x?.kind === t.kind) < i).length;

/** Puts a thing on the table, in a given place or in the first empty one. What a deed brings there is a hand's, unless a habit did it. */
const gets = (s: Bazaar, ctx: Ctx, kind: Kind, place = s.table.indexOf(null)): boolean => {
  const laid = lay(s, ctx, kind, place);
  if (laid && ctx.habit === 0) s.table[place]!.gift = true;
  return laid;
};
/** The same of what comes there by itself. */
function lay(s: Bazaar, ctx: Ctx, kind: Kind, place = s.table.indexOf(null)): boolean {
  if (place < 0) return false;
  s.table[place] = { kind, since: s.n };
  if (s.spare) spared(s, ctx, place);
  meet(s, ctx, kind);
  return true;
}
function take(s: Bazaar, place: number): Kind {
  const { kind } = s.table[place]!;
  s.table[place] = null;
  s.gone = { kind, at: s.n };
  return kind;
}

/** Whoever has a story is given the time to tell it before a rule sends them off. */
const settled = (s: Bazaar, x: Sitter) => !(x.key in STORY) || s.n - x.since >= 8;

/** Whoever holds something for the player puts it down as soon as there is room. */
function putDown(s: Bazaar, ctx: Ctx) {
  while (s.gifts.length > 0 && free(s) > 0) {
    const { kind, who } = s.gifts.shift()!;
    const place = s.table.indexOf(null);
    lay(s, ctx, kind, place);
    s.table[place]!.gift = true;
    tell(s, ctx, 'put-down', 6, { who, gift: GOODS[kind].say });
  }
}
/** Tells whoever sits, once, that all of it is there. */
function ready(s: Bazaar, ctx: Ctx) {
  putDown(s, ctx);
  if (s.sitters.length === 0) return;
  const loose = without(s, aside(s));
  for (const x of s.sitters) {
    // Habits are asked once, and not before they may take what lies there.
    const now = settled(s, x) && complete(loose, x);
    if (now && !x.ready) ctx.signal('ready', `s${x.id}`);
    x.ready = now;
  }
}

function named(s: Bazaar, ctx: Ctx, road: Road, salt: number): string {
  const folk = road === 'village' ? ctx.world('people', [] as readonly { name: string; trait: string }[]) : [];
  const taken = (x: string) => s.late.includes(x) || s.went.includes(x) || s.guests.some((g) => g.name === x) || s.sitters.some((g) => g.name === x) || s.due.some((g) => g.name === x) || s.nap?.name === x || s.sale?.rivals.some((r) => r.name === x) || s.nap?.soon?.name === x;
  const untaken = (all: readonly string[]) => all.filter((x) => !taken(x));
  // A village can be too small to have a name for everybody who comes: then they are from somewhere past it. Mostly it is not, and nobody goes through the others.
  let pool: readonly string[] = folk.length > 3 ? untaken(folk.map((p) => p.name)) : [];
  if (pool.length === 0) pool = untaken(NAMES[road]);
  if (pool.length === 0) pool = untaken(Object.values(NAMES).flat());
  if (pool.length === 0) pool = NAMES[road];
  return pool[ctx.roll(salt, pool.length)]!;
}

const eldest = (name: string) => (name.endsWith(HEIR) ? name : name + HEIR);
const OUTSIDERS: ReadonlySet<string> = new Set(Object.values(NAMES).flat());
const outsider = (name: string) => OUTSIDERS.has(name);
/** Whether somebody is still about, as far as is known here: of the village it is known who lives there, and of the others who has left an heir. */
export const lives = (s: Bazaar, ctx: Ctx, name: string): boolean => !s.late.includes(name) && (outsider(name) || name.endsWith(HEIR) || ctx.world('people', [] as readonly { name: string }[]).some((p) => p.name === name));
/** Nobody stands at the table who has just been buried: whoever comes after them takes their place in the queue. */
function bury(s: Bazaar, ctx: Ctx) {
  const deaths = ctx.world('deaths', 0);
  if (deaths === s.buried) return;
  s.buried = deaths;
  const folk = ctx.world('people', [] as readonly { name: string }[]);
  for (const all of [s.guests, s.sitters, s.due, s.nap?.soon ? [s.nap.soon] : []]) for (const x of all)
    if (x.road === 'village' && !x.name.endsWith(HEIR) && !outsider(x.name) && !folk.some((p) => p.name === x.name) && !('key' in x && x.key === 'ghost')) {
      keepLast(s.late, x.name);
      x.name = eldest(x.name);
      // What one thing had led to was the story of somebody else.
      if ('turns' in x) delete x.turns;
    }
}

const LIKES: Record<string, Quality> = {
  hungry: 'food', afraid: 'bright', gentle: 'soft', sings: 'loud', why: 'old', tells: 'loud', thrifty: 'holds', counts: 'old',
  restless: 'warm', stubborn: 'sharp',
};

/** What somebody new would like, and whether nothing else will do. */
function wish(s: Bazaar, ctx: Ctx, name: string, road: Road, own: Kind | ''): [Want, boolean] {
  const cast = ctx.roll(3, 100);
  const news = (kind: string, weight: number, data = {}) => { if (watched(ctx) && !ctx.folded && ctx.first('rule', kind)) ctx.tell(kind, weight, data); };
  if (s.cries > 0 && s.how === 'want') {
    s.cries -= 1;
    if (s.cries === 0) hoarse(s, ctx);
    if (cast < 80) return [s.cry as Quality, false];
  }
  const sign = comeFor(s, ctx);
  if (sign) return [sign, false];
  if (lotOf(s) === 'parrot' && s.gone.at >= 0 && s.gone.kind !== own && useful(s, s.gone.kind)) return [s.gone.kind, true];
  if (ctx.world('light', 700) < 150 && cast < 45) {
    news('dark', 10);
    return ['candle', true];
  }
  if (s.fads > 0) {
    s.fads -= 1;
    return [s.fad as Want, (s.fad as string) in GOODS];
  }
  if (s.rage !== '' && cast < 22) return [s.rage, true];
  if (s.dud !== '' && cast < 34 && has(s, s.dud)) {
    news('crank', 9, { what: GOODS[s.dud].say, who: name });
    return [s.dud, true];
  }
  if (done(s, 'bare') && s.n - s.gone.at < 9 && free(s) > 0 && cast < 40 && GOODS[s.gone.kind].is.length > 0) {
    news('missed', 10, { what: GOODS[s.gone.kind].say, who: name });
    return [s.gone.kind, true];
  }
  const all = s.table.filter((t) => t !== null);
  const shown = all.length > 0 ? all[ctx.roll(4, all.length)] : undefined;
  if (done(s, 'rumour') && shown && s.n - shown.since > 12 && cast < 50 && GOODS[shown.kind].is.length > 0) {
    news('rumour', 10, { what: GOODS[shown.kind].say, who: name });
    return [shown.kind, true];
  }
  if (cast < 60 && ctx.world('winter', false)) return ['warm', false];
  if (cast < 85) {
    const trait = road === 'village' ? ctx.world('people', [] as readonly { name: string; trait: string }[]).find((p) => p.name === name)?.trait : undefined;
    if (trait && LIKES[trait] && cast < 62) return [LIKES[trait], false];
    const is = shown ? GOODS[shown.kind].is : [];
    if (is.length > 0) return [is[ctx.roll(5, is.length)]!, false];
  }
  return [QUALITIES[ctx.roll(6, QUALITIES.length)]!, own === ''];
}

const FIRST_COMERS: readonly [Kind, Want][] = [['thread', 'bright'], ['candle', 'soft'], ['egg', 'bright'], ['needle', 'food']];

/** What lies there that somebody wants and nobody sits waiting for. */
const isSpare = (s: Bazaar, i: number): boolean => { const t = s.table[i]; return !!t && useful(s, t.kind) && !outOfReach(s, i) && !kept(s, i); };
function spare(s: Bazaar): Kind[] {
  const waited = awaitedAt(s);
  return s.table.flatMap((t, i) => (t && !(waited & (1 << i)) && useful(s, t.kind) && !outOfReach(s, i) && !leansOn(s, i) && !inVain(s, i) ? [t.kind] : []));
}

/** What the stranger who is `own`-handed has to want so that the table can answer at least one of those who stand there. */
function modest(s: Bazaar, ctx: Ctx, own: Kind | ''): Want {
  const lying = spare(s).filter((k) => k !== own);
  const wants = lying.flatMap((k) => GOODS[k].is).filter((q) => own === '' || !GOODS[own].is.includes(q));
  if (wants.length > 0) return wants[ctx.roll(39, wants.length)]!;
  return lying.length > 0 ? lying[ctx.roll(39, lying.length)]! : 'any';
}

/** A road has only so many who will come for the same thing. */
function hoarse(s: Bazaar, ctx: Ctx) {
  const what = `${s.how} ${s.cry}`;
  s.calls = s.spent === what ? s.calls + 1 : 1;
  s.spent = what;
  if (s.calls >= 3 && lotOf(s) !== 'hat') {
    [s.doubt, s.doubted, s.calls] = [s.cry, s.n + 8 * MINUTE, 0];
    ctx.first('failure', 'emptied');
    tell(s, ctx, 'emptied', 6, { what: sayWant(s.cry as Quality) }, 'hoarse', () => yes({ habit: s.by > 0 }));
  }
  ctx.signal('hoarse');
}

/** Somebody who has heard you call for what they carry. They have had the whole road to think about what it is worth. */
function called(s: Bazaar, ctx: Ctx): { road: Road; own: Kind; more: Kind | ''; want: Want } | undefined {
  if (s.cries === 0 || s.how !== 'bring') return undefined;
  s.cries -= 1;
  if (s.cries === 0) hoarse(s, ctx);
  if (ctx.roll(3, 100) >= 85) return undefined;
  const open = s.roads.filter((r) => r !== s.shut);
  // Strictly, muddy water is held by something.
  const muddy = s.cry === 'holds' && open.includes('sea') && done(s, 'mud');
  const all = [...(muddy ? [{ road: 'sea' as Road, own: 'mud' as Kind }] : []),
    ...open.flatMap((road) => CARRIED[road].filter((own) => own !== s.dud && GOODS[own].is.includes(s.cry as Quality)).map((own) => ({ road, own })))];
  if (all.length === 0) return undefined;
  const one = all[ctx.roll(40, all.length)]!;
  const lying = spare(s).filter((k) => k !== one.own);
  if (lying.length > 0) return { ...one, more: '', want: lying[ctx.roll(41, lying.length)]! };
  // With nothing there to name, they take what there is, and leave something else as well.
  const other = CARRIED[one.road].filter((k) => k !== one.own);
  return { ...one, more: other[ctx.roll(41, other.length)]!, want: 'any' };
}

function stranger(s: Bazaar, ctx: Ctx): Guest {
  const base = { id: s.next++, till: s.n + PATIENCE, because: '' as const };
  const early = base.id <= FIRST_COMERS.length ? FIRST_COMERS[base.id - 1] : undefined;
  // Those who sit long enough are in luck in the end: somebody has what they lack, and is glad to be rid of it.
  // Habits that are held up by somebody’s eyes get fewer chains to their end, so now and then what an errand lacks comes up the road by itself.
  const eased = s.eyes && s.n % LUCKY === 0 && done(s, 'hold');
  const longest = s.sitters.find((x) => !x.ready && (x.key in STORY ? since(s, `sits-${x.key}`, 7) : eased));
  const luck = longest && (eased || s.n % 5 === 0) ? missing(s, longest) : [];
  const lack = lotOf(s) === 'list' && !early && s.n % 2 === 0 ? s.sitters.find((x) => !complete(s, x)) : undefined;
  if (lack) luck.push(...missing(s, lack).filter((k) => k !== 'mud' && k !== 'goat'));
  const heard = early || luck.length > 0 ? undefined : called(s, ctx);
  const going = s.roads.filter((r) => r !== s.shut);
  const road = heard?.road ?? (s.post !== '' && s.post !== s.shut && ctx.roll(1, 10) < 7 ? s.post : going[ctx.roll(2, going.length)]!);
  const name = named(s, ctx, road, 7);
  if (early) return { ...base, name, road, has: early[0], more: '', want: early[1] };
  const pool = CARRIED[road];
  const second = (own: Kind | '', want: Want): Kind | '' => { const all = pool.filter((k) => k !== want && k !== own && !GOODS[k].is.includes(want as Quality)); return all[ctx.roll(12, Math.max(1, all.length))] ?? ''; };
  if (heard) return { ...base, name, road, has: heard.own, more: heard.more || (lotOf(s) === 'barrow' ? second(heard.own, heard.want) : ''), want: heard.want };
  const own = luck.length > 0 ? luck[ctx.roll(33, luck.length)]! : carried(s, ctx, road);
  let [want, only]: [Want, boolean] = luck.length > 0 ? [lack ? modest(s, ctx, own) : 'any', false] : wish(s, ctx, name, road, own);
  if (own !== '' && (want === own || GOODS[own].is.includes(want as Quality))) {
    // Nobody walks all this way for what they are carrying.
    const other = QUALITIES.filter((q) => !GOODS[own].is.includes(q));
    [want, only] = [other[ctx.roll(38, other.length)]!, false];
  }
  const lying = lotOf(s) === 'barrow' ? spare(s).filter((k) => k !== own) : [];
  if (lotOf(s) === 'barrow') [want, only] = [lying.length > 0 ? lying[ctx.roll(70, lying.length)]! : want, true];
  // Nor do three people stand there who all want what is not to be had.
  const g: Guest = { ...base, name, road, has: own, more: '', want };
  // Whoever comes to a table at which nothing goes any more sees what the others stand before, and asks for something else.
  if (atRest(s) ? spare(s).every((k) => !fits(s, k, g.want)) : !easy(s, g) && !s.guests.some((x) => !x.yours && easy(s, x))) [g.want, only] = [modest(s, ctx, g.has), false];
  // A bare table is seen from a long way off.
  const pity = free(s) > 1 && s.swaps > 6 && !only && ctx.roll(29, 2) === 0;
  if (!(only || pity) || own === '') return g;
  if (pity && watched(ctx) && ctx.first('rule', 'pity')) ctx.tell('pity', 8, { who: name });
  return { ...g, more: second('', g.want) };
}

function carried(s: Bazaar, ctx: Ctx, road: Road): Kind | '' {
  if (s.trick !== '' && ctx.roll(47, 10) < 3 + dares(s, ctx)) return RUBBISH[ctx.roll(48, RUBBISH.length)]!;
  if (done(s, 'poor') && s.boom === 0 && ctx.roll(11, 100) < 9) return '';
  if (s.boom > 0 && ctx.roll(9, 10) < 7) return 'coin';
  const wet = s.sitters.some((x) => x.key.startsWith('jar'));
  if (road === 'sea' && done(s, 'mud') && ctx.roll(8, 100) < (wet ? 45 : 10)) return 'mud';
  return CARRIED[road][ctx.roll(10, CARRIED[road].length)]!;
}

const TREASURES: readonly Kind[] = ['ring', 'honey', 'blanket', 'coat', 'mirror', 'goose', 'bell', 'letter'];

/** It only ever passes when nobody is there to see it. */
function caravan(s: Bazaar, ctx: Ctx) {
  const rare = [...TREASURES, 'cow', 'secret', 'drum', 'cheese', 'cat'] as Kind[];
  s.caravan = [0, 1, 2].map((i) => rare.splice(ctx.roll(35 + i, rare.length), 1)[0]!);
  ctx.first('rule', 'caravan');
  tell(s, ctx, 'caravan', 12, { what: s.caravan.slice(0, 2).map((k) => GOODS[k].say).join(', '), last: GOODS[s.caravan[2]!].say });
}

/** Not everybody who is on the road comes back. Those who owe something, and those who have something of a hand, do. */
function crowds(s: Bazaar) {
  if (s.due.length <= 8) return;
  // Nor is anybody forgotten who waits to hear whether they may keep what they have.
  const waits = isOpen(s) ? s.snatch!.id : 0;
  const plain = s.due.findIndex((d) => d.owes === '' && !d.hand && !d.sought && d.id !== waits);
  s.due.splice(plain >= 0 ? plain : Math.max(0, s.due.findIndex((d) => d.owes === '' && d.id !== waits)), 1);
}
/** What they will want when they are back. */
const wants = (s: Bazaar, d: Due): Want => (d.because === '' ? 'any' : comesOf(d.because, undefined, s.signs.up)![1]);
function comesBack(s: Bazaar, ctx: Ctx, d: Due): Guest {
  const base = { id: s.next++, name: d.name, road: d.road, till: s.n + PATIENCE + 6, more: '' as Kind | '', because: d.because, ...(d.turns !== undefined && { first: d.first!, turns: d.turns }), ...(d.hand && { hand: d.hand }) };
  if (d.found !== '') {
    ctx.first('rule', 'returned');
    const { found } = d;
    tell(s, ctx, 'returned', s.told.returned ? 5 : 9, { who: d.name, what: GOODS[found].say }, undefined, () => so.found(found));
    s.told.returned = 1;
    return { ...base, has: found, want: 'any' };
  }
  if (d.because === '') {
    // Somebody from the village is only dead when the village says so.
    const old = d.name.endsWith(HEIR) ? d.name.slice(0, -HEIR.length) : d.name;
    const child = old !== d.name || (d.road !== 'village' && ctx.roll(13, 3) === 0);
    if (child) keepLast(s.late, old);
    const kind = d.pressed ? 'pressed' : child ? 'heir' : 'paid';
    ctx.first('rule', kind);
    const more = d.pressed ? '' : CARRIED[d.road][ctx.roll(32, CARRIED[d.road].length)]!;
    const has = TREASURES[ctx.roll(14, TREASURES.length)]!;
    tell(s, ctx, kind, 5, { who: kind === 'heir' ? old : child ? eldest(old) : old, what: GOODS[d.owes as Kind].say, ...(d.pressed && { brings: GOODS[has].say }) }, undefined, () => so.pays(s, has, more, d.road));
    return { ...base, name: child ? eldest(old) : old, has, more, want: 'any', till: s.n + PATIENCE * 2 };
  }
  const lot = lotOf(s);
  const [back, want] = turns(s, d.because)!;
  const sign = s.signs.up.some((x) => x.startsWith(`becomes-${d.because}-`));
  const what: Kind = d.because === 'jar' && (d.road === 'sea' || s.post === 'sea') ? 'mud' : back;
  const tale = d.because === 'jar' && what === 'mud' ? 'came-jar-sea' : `came-${d.because}`;
  if (!s.known.includes(d.because)) s.known.push(d.because);
  ctx.first('rule', tale.slice(5) + '-comes-back');
  became(s, ctx, d.because, what);
  if (sign) tell(s, ctx, 'came-by-sign', 5, { who: d.name, gave: GOODS[d.because].say, has: GOODS[back].say });
  else if (lot && what === back && back !== GOODS[d.because].then![0]) tell(s, ctx, `came-by-${lot}`, 5, { who: d.name, gave: GOODS[d.because].say, has: GOODS[back].say });
  else say(s, ctx, tale, 7, { who: d.name });
  const g: Guest = { ...base, has: what, want };
  if ((g.turns ?? 0) >= CHAIN && hears(ctx)) tell(s, ctx, 'been', 5, { who: d.name, first: GOODS[g.first!].say, has: GOODS[what].say }, undefined, () => so.chain(s, g));
  return g;
}

/** What comes of a thing at this table, by what hangs over it and by what is written there. */
export const turns = (s: Pick<Bazaar, 'nail' | 'signs'>, kind: Kind) => comesOf(kind, lotOf(s), s.signs.up);
/** Whether somebody who is given this comes back with something like that. */
export const leads = (kind: Kind, to: Quality, lot?: Lot, signs?: readonly string[]): boolean => { const then = comesOf(kind, lot, signs); return !!then && GOODS[then[0]].is.includes(to); };
/**
 * What somebody would like to come back with: something on the table leads to it, as is written down already, and something else does not.
 * Best of all something else is like that itself, and leads elsewhere. Nobody wishes for what the last one did.
 */
function wished(s: Bazaar, ctx: Ctx): Quality | undefined {
  // What nothing comes of is no choice.
  const there = lying(s).filter((k) => GOODS[k].then);
  const to = (k: Kind, q: Quality) => leads(k, q, lotOf(s), s.signs.up);
  const ways = QUALITIES.filter((q) => q !== s.wish && there.some((k) => s.known.includes(k) && to(k, q)) && there.some((k) => !to(k, q)))
    .map((q) => ({ q, by: Number(there.some((k) => GOODS[k].is.includes(q) && !to(k, q))) * 4 - there.filter((k) => to(k, q)).length }))
    .sort((a, b) => b.by - a.by).slice(0, 3);
  return ways[ctx.roll(40, Math.max(1, ways.length))]?.q;
}
/** What whoever sits there first and has not got all of it lacks, and who that is, if anything that people bring would do for it. */
export function wanting(s: Bazaar): { sitter: Sitter; lack: Kind[] } | undefined {
  const sitter = s.sitters.find((x) => !x.ready);
  const lack = sitter ? missing(s, sitter).filter((k) => k !== 'goat' && k !== 'mud') : [];
  return sitter && lack.length > 0 ? { sitter, lack } : undefined;
}
/** Something good for whoever is looking: what somebody who sits there lacks, or a treasure. Where there is no room, it takes the place of what is of no use to anybody, or is held until there is some. What somebody waits for is of use. */
function present(s: Bazaar, ctx: Ctx, salt: number): { gift: Kind; place: number; sitter?: Sitter | undefined } {
  const some = wanting(s);
  const all = some?.lack ?? TREASURES;
  return { gift: all[ctx.roll(salt, all.length)]!, place: room(s), sitter: some?.sitter };
}
/** Where there is room for it, or would be if what is of no use to anybody were gone, or -1. */
function room(s: Bazaar): number {
  const free = s.table.indexOf(null);
  return free >= 0 ? free : s.table.findIndex((t, i) => !GOODS[t!.kind].then && !t!.mine && !pledged(s).includes(i) && !kept(s, i) && !needs(s, foreseen(s), i));
}
function puts(s: Bazaar, ctx: Ctx, kind: Kind, place: number, who: string) {
  if (lay(s, ctx, kind, place)) s.table[place]!.gift = true;
  else s.gifts.push({ kind, who });
}
/** They are back with whatever has come of it. If it is what they had in mind, they leave something for whoever sits there, or something else that is good. */
function shows(s: Bazaar, ctx: Ctx, { name: who, because, sought }: Due): unknown {
  const [back] = turns(s, because as Kind) ?? [because as Kind];
  if (!s.known.includes(because as Kind)) s.known.push(because as Kind);
  const d = { who, back: GOODS[back].say, want: sayWant(sought!) };
  if (!leads(because as Kind, sought!, lotOf(s), s.signs.up)) return tell(s, ctx, 'sought-no', ASKED, d, undefined, () => so.shown(back, undefined));
  const { gift, place, sitter } = present(s, ctx, 41);
  tell(s, ctx, place < 0 ? 'sought-waits' : 'sought-yes', ASKED, { ...d, gift: GOODS[gift].say }, undefined, () => so.shown(back, place >= 0 ? sitter : undefined));
  puts(s, ctx, gift, place, who);
}

/** Whether it is time for somebody who deals with nobody but a hand. Where habits serve everybody in the moment they come, that is who is left to decide about. */
const asksYou = (s: Bazaar, ctx: Ctx): boolean => ctx.looked && (ctx.folded || done(s, 'hold')) && !s.guests.some((g) => g.yours) && s.n - (s.sought ?? -SOUGHT) >= SOUGHT;
const tellable = (s: Bazaar, d: Due, ctx: Ctx): boolean => !isHeldUp(s, d.id, ctx.now) && ((d.because === '' && d.found === '') || (d.because !== '' && s.known.includes(d.because)) || ctx.folded || watched(ctx));
/** Says who has come, or 0. */
function arrivals(s: Bazaar, ctx: Ctx): number {
  // Whoever comes back to show something shows it to the player.
  const seeker = ctx.looked ? s.due.find((d) => d.sought && d.at <= s.n) : undefined;
  if (seeker) {
    s.due = s.due.filter((d) => d !== seeker);
    shows(s, ctx, seeker);
  }
  const room = s.swaps < 1 ? 1 : s.swaps < 3 ? 2 : STANDING;
  // Nobody is in the way of the others who waits for the player to be back.
  if ((ctx.looked ? s.guests.length : s.guests.filter((g) => !g.yours).length) >= room) {
    // They look at the table, and at each other, and the one who has stood there longest goes.
    // Whoever has come for the player is in nobody's way.
    const plain = s.guests.filter((g) => !g.yours);
    // Those whom only a hand could serve have their time.
    const idle = plain.filter((g) => !s.eyes || !served(s, g));
    const first = idle.reduce<Guest | undefined>((a, b) => (a && a.till <= b.till ? a : b), undefined);
    if (first && first.till > s.n + 2 && !plain.some((g) => easy(s, g))) first.till = s.n + 2;
    return 0;
  }
  let at = -1;
  // What nobody has heard yet is not told to an empty road.
  const told = (d: Due) => tellable(s, d, ctx);
  // Whoever has something of a hand comes first before somebody's eyes: that is who is waited for.
  const turn = (d: Due) => d.at - (s.eyes && d.hand ? 999 : 0);
  for (let i = 0; i < s.due.length; i++) if (s.due[i]!.at <= s.n && !s.due[i]!.sought && told(s.due[i]!) && (at < 0 || turn(s.due[i]!) < turn(s.due[at]!))) at = i;
  // With nobody there who can be served, somebody has to come who can: the others wait at the bend.
  const dead = s.guests.some((g) => !g.yours) && !s.guests.some((g) => !g.yours && easy(s, g));
  if (dead && at >= 0 && !(s.eyes && s.due[at]!.hand) && !easy(s, { want: wants(s, s.due[at]!) })) at = -1;
  // The last place is left for whoever is on the way back.
  if (at < 0 && !dead && s.guests.length === STANDING - 1 && s.due.some((d) => d.at < s.n + 4 && told(d))) return 0;
  // Habits can see to everybody by then, in the moment they come, and whoever goes back there has come to do something.
  /** Whoever has been talked about in somebody's sleep comes before those who have reached the bend since, also when it is somebody who asks for the player. */
  const said = dead && s.nap?.soon && !easy(s, s.nap.soon) ? undefined : s.nap?.soon;
  const ways = asksYou(s, ctx) ? (['back', 'cloth', 'either', ...(readable(s).length > 0 ? ['letter' as const] : [])] as const).filter((x) => x !== s.way) : [];
  const way = ways[ctx.roll(52, Math.max(1, ways.length))];
  const wish = way === 'back' ? wished(s, ctx) : undefined;
  const bid = way && !wish ? bids(s, ctx, way === 'back' ? (s.way === 'cloth' ? 'either' : 'cloth') : way) : undefined;
  // It is a stranger who asks. Whoever comes back has something else on their mind, and waits at the bend.
  if (wish || bid || said) at = -1;
  const g = said ? { ...said, till: s.n + PATIENCE } : at < 0 ? stranger(s, ctx) : comesBack(s, ctx, s.due.splice(at, 1)[0]!);
  if (said) s.nap!.soon = null;
  s.guests.push(g);
  if (bid && !said) {
    Object.assign(g, bid, { more: '', till: s.n + PATIENCE });
    [s.sought, s.way] = [s.n, bid.yours as Way];
    if (ctx.first('rule', `yours-${bid.yours}`)) ctx.tell(bid.yours === 'cloth' ? 'under-cloth' : String(bid.yours), 10, { who: g.name });
  } else if (wish && !said && !['goat', 'mud', 'smell'].includes(g.has)) {
    Object.assign(g, { yours: wish, want: 'any', more: '', till: s.n + PATIENCE });
    [s.sought, s.wish, s.way] = [s.n, wish, 'back'];
    if (ctx.first('rule', 'yours')) ctx.tell('for-you', 10, { who: g.name });
  }
  // What is under a cloth nobody has met.
  if (g.has !== '' && g.yours !== 'cloth') meet(s, ctx, g.has);
  if (s.swaps > 0) {
    ctx.first('sense', 'has');
    ctx.first('sense', 'want');
  }
  if (g.has === '' && ctx.first('rule', 'nothing')) ctx.tell('nothing', 10, { who: g.name, what: sayWant(g.want) });
  if (g.has === 'mud' && ctx.first('rule', 'muddy')) ctx.tell('muddy', 10, { who: g.name });
  if (g.yours) return g.id;
  ctx.signal('comes', `g${g.id}`);
  if (at >= 0) ctx.signal('back', `g${g.id}`);
  return g.id;
}

/** Whoever sleeps under the table says who comes next, or what the next to sit down will come for. By then it is settled. `fresh`: nobody new has been thought of in this moment, whose chances are the same. */
function talks(s: Bazaar, ctx: Ctx, fresh: boolean) {
  const { nap } = s;
  if (!nap || nap.over === '') return;
  if (nap.over === 'stopped') {
    if (nap.soon) {
      // The table has changed since. They want something else, and that is said before they are there.
      if (!easy(s, nap.soon) && s.guests.length > 0 && !s.guests.some((g) => !g.yours && easy(s, g))) nap.soon = { ...nap.soon, want: modest(s, ctx, nap.soon.has) };
      return;
    }
    // Those who are on their way back are nobody's to think of.
    if (!fresh || s.due.some((d) => d.at <= s.n && !d.sought && tellable(s, d, ctx))) return;
    nap.soon = stranger(s, ctx);
  } else {
    const bench = onTheWay(s, ctx);
    if (bench === nap.bench) return;
    nap.bench = bench;
    if (bench === '') return;
  }
  ctx.signal('mumbles');
}
/** Who sits down next, by the name of what they come for. */
function onTheWay(s: Bazaar, ctx: Ctx): string {
  if (s.waits.startsWith('sits-')) return s.waits.slice(5);
  const near = (e: (typeof AHEAD)[number]) => s.waits === e.key || (!done(s, e.key) && !barred(s, e.key) && (EARLY.includes(e.key) || s.seen >= (e.minute - 3) * MINUTE) && e.when?.({ ...s, sitters: [] }) !== false);
  const story = ctx.folded ? undefined : AHEAD.find((e) => (e.key === 'pair' || e.key.endsWith('-sits')) && near(e));
  if (story) return story.key.replace(/-sits$/, '');
  const [fresh, again] = [newOrders(s, ctx), oldOrders(s, ctx)];
  const { bench } = s.nap!;
  if (fresh.includes(bench) || again.includes(bench)) return bench;
  const some = fresh.length > 0 ? fresh : again.filter((k) => k !== s.order);
  return some[ctx.roll(49, Math.max(1, some.length))] ?? '';
}
/** Those who have never been here, and come as soon as errands do, and those who come again. */
const newOrders = (s: Bazaar, ctx: Ctx): string[] => (ctx.folded ? [] : SITS.filter(([k, sits]) => !done(s, sits) && (k !== 'ghost' || ghosts(s, ctx).length > 0) && (ORDERS[k]!.word ?? 0) <= s.word).slice(0, 3).map(([k]) => k));
const oldOrders = (s: Bazaar, ctx: Ctx): string[] => SITS.filter(([k, sits]) => done(s, sits) && (k !== 'ghost' || ghosts(s, ctx).length > 0)).map(([k]) => k);
/** Each errand, and what is known of whoever has come with it: asked at every beat, and to put a name together and look it up takes longer than all the rest of that. */
const SITS = Object.keys(ORDERS).map((k) => [k, `sits-${k}`] as const);

/** Asks the habits again about everybody who could now be served, whenever something else lies on the table. */
function ask(s: Bazaar, ctx: Ctx, come: number) {
  // While somebody looks on, one thing changes hands at a time, and then all of them are asked again.
  if (s.pause > s.n) {
    // Nobody’s patience runs out over that, and least of all that of whoever needs several things to change hands.
    for (const g of s.guests) g.till += 1;
    for (const x of s.sitters) if (x.till > 0) x.till += 2;
    return;
  }
  if (s.pause > 0) {
    s.pause = 0;
    s.asked = '';
  }
  const lies = s.table.map((t) => t?.kind ?? '').join();
  if (lies === s.asked) return;
  s.asked = lies;
  // Whoever has only just come has been asked about.
  for (const g of s.guests) if (g.id !== come && !g.yours && served(s, g)) ctx.signal('comes', `g${g.id}`);
}

export const noMissed = (here: Tick): Bazaar['missed'] => ({ here, early: {}, on: false, by: {}, tended: false });
/** Whether any habit gives anything away here. */
export const isTended = ({ habits }: Pick<Ctx, 'habits'>): boolean => habits.some((x) => x.on && x.dos.some((d) => d.p === 'bazaar' && d.key === 'swap'));
/** Whether somebody has been on another page for a while and is back. Then they are told who has not waited for them. */
function returns(s: Bazaar, ctx: Ctx): boolean {
  if (!s.eyes) return false;
  const { at, left } = s.away;
  s.away = { at: ctx.now, left: [] };
  const back = ctx.now - at >= ELSEWHERE;
  // Of a night the morning tells.
  if (back && left.length > 0 && ctx.now - at < HOUR) tell(s, ctx, 'meanwhile', 8, { who: left[0]!.name }, undefined, () => so.meanwhile(s, left));
  return back;
}

/** It says over the table that nobody leaves with what they came with. */
function leavesBehind(s: Bazaar, ctx: Ctx, g: Guest) {
  for (const kind of [g.has, g.more]) if (kind !== '') lay(s, ctx, kind);
  tell(s, ctx, 'left-behind', 4, { who: g.name, has: GOODS[g.has as Kind].say });
}
/** Somebody is back, for whom somebody else has waited: that one has the place, and wants something that is there now. */
function welcomes(s: Bazaar, ctx: Ctx) {
  const g = s.guests.find((x) => x.yours);
  if (!g) return;
  if (s.guests.length > STANDING) {
    // Nobody who has something of a hand goes for it, and whoever does is one of those who have not waited.
    const plain = s.guests.filter((x) => !x.yours);
    const gone = plain.find((x) => !x.hand) ?? plain[0]!;
    s.guests.splice(s.guests.indexOf(gone), 1);
    if (s.away.left.length < 4) s.away.left.push({ name: gone.name, has: gone.has, want: gone.want });
  }
  if (g.want === 'any' || s.table.some((t) => t && takes(s, g, t.kind))) return;
  const want = price(s, ctx, [g.has as Kind, ...(g.other ? [g.other] : [])]);
  if (!want) return;
  g.want = want;
  // What they had read they have forgotten over it.
  if (g.letter) [g.yours, g.letter] = ['either', undefined];
}
function leaving(s: Bazaar, ctx: Ctx) {
  // Whoever has come for the player goes without a word against anybody, and waits for as long as the player is somewhere else.
  if (s.guests.some((g) => g.yours)) s.guests = s.guests.filter((g) => {
    if (!g.yours || (ctx.looked && s.n < g.till)) return true;
    if (!ctx.looked) {
      g.till = s.n + PATIENCE;
      return true;
    }
    if (went(s, ctx, g)) leavesBehind(s, ctx, g);
    else tell(s, ctx, 'sought-left', 3, { who: g.name, ...(!isWay(g.yours) && { want: sayWant(g.yours) }) }, undefined, () => so.unheard({ ...s, guests: s.guests.filter((x) => x !== g) }, g));
    return false;
  });
  for (let i = s.guests.length - 1; i >= 0; i--) {
    const g = s.guests[i]!;
    if (s.n >= g.till) {
      s.guests.splice(i, 1);
      const unseen = ctx.now - s.away.at > 3 * BEAT && watched(ctx);
      const stays = went(s, ctx, g);
      if (unseen && s.away.left.length < 4) s.away.left.push({ name: g.name, has: stays ? '' : g.has, want: g.want });
      // Nobody has kept them waiting who has been sent off before their time.
      if (!unseen || !ctx.folded) s.word -= s.word >> (s.table.some((t) => t && fits(s, t.kind, g.want)) ? 6 : 7);
      s.past.waved ??= s.seen;
      const gone = s.missed.on ? s.missed.by : s.missed.early;
      if (!stays) gone[g.want] = (gone[g.want] ?? 0) + 1;
      if (stays) leavesBehind(s, ctx, g);
      // Whoever comes back is told of all of them at once.
      else if (unseen) ctx.tell('left', 1, { who: g.name, what: sayWant(g.want) }, 'comes', { way: 0, quiet: true });
      else tell(s, ctx, 'left', 2, { who: g.name, what: sayWant(g.want) }, 'comes', () => so.goes(s, g));
      keepLast(s.went, g.name);
      if (g.want === s.cry && s.how === 'want' && s.cries > 0 && !s.table.some((t) => t && fits(s, t.kind, g.want))) {
        [s.doubt, s.doubted, s.cries] = [s.cry, s.n + 8 * MINUTE, 0];
        ctx.first('failure', 'doubted');
        tell(s, ctx, 'doubted', 7, { who: g.name, what: sayWant(g.want) }, 'hoarse');
      }
    } else if (s.n === g.till - GOING) ctx.signal('going', `g${g.id}`);
    // Somebody is about, and on another page: whoever stands there when they come back is not whoever stood there when they went.
    else if (!g.yours && ctx.folded && !ctx.looked && watched(ctx) && g.till > s.n + 1) {
      if (g.till - GOING > s.n) ctx.signal('going', `g${g.id}`);
      g.till = s.n + 1;
    }
  }
}

const EATS: Partial<Record<Kind, readonly Kind[]>> = {
  cat: ['fish', 'milk', 'smell'], goose: ['grain', 'bread', 'flowers'], hen: ['grain'], cow: ['flowers'],
};
const LAYS: Partial<Record<Kind, readonly [Kind, number]>> = { hen: ['egg', 16], cow: ['milk', 11] };

/** What things do to each other when they are left side by side. */
function mischief(s: Bazaar, ctx: Ctx) {
  let eaten = false;
  // What somebody at the bend has given for something may have to be handed back to them.
  const still = pledged(s);
  if (lotOf(s) !== 'cover') for (let i = 0; i < PLACES; i++) {
    const t = s.table[i];
    if (!t) continue;
    const age = still.includes(i) ? 0 : s.n - t.since;
    if (t.kind === 'fish' && age === 14) ctx.signal('turns', 'fish');
    if (t.kind === 'fish' && age >= 20) {
      s.table[i] = { kind: 'smell', since: s.n };
      meet(s, ctx, 'smell');
      ctx.first('failure', 'smell');
      say(s, ctx, 'smell', 6, {}, 'turns', () => so.around(s));
    } else if (t.kind === 'milk' && age >= 20) {
      s.table[i] = { kind: 'cheese', since: s.n };
      meet(s, ctx, 'cheese');
      ctx.first('rule', 'cheese');
      say(s, ctx, 'cheese', 6);
    } else if (t.kind === 'smell' && age >= 90) {
      s.table[i] = null;
      tell(s, ctx, 'walked', 5, {}, undefined, () => so.around(s));
    } else if (t.kind === 'mud' && age >= 240) {
      s.table[i] = { kind: 'jar', since: s.n };
      ctx.first('failure', 'dried');
      tell(s, ctx, 'dried', 5);
    }
    const lays = LAYS[t.kind];
    if (lays && age > 0 && age % lays[1] === 0 && lay(s, ctx, lays[0]) && ctx.first('rule', `lays-${t.kind}`)) ctx.tell(`lays-${t.kind}`, 8);
    if (eaten || age < 3) continue;
    const eats = EATS[t.kind];
    if (!eats) continue;
    for (let j = 0; j < PLACES; j++) {
      const food = s.table[j];
      if (!food || still.includes(j) || s.n - food.since < 3 || !eats.includes(food.kind)) continue;
      s.table[j] = null;
      eaten = true;
      const { kind } = food;
      ctx.first('failure', `eaten-${t.kind}`);
      tell(s, ctx, 'eaten', 5, { who: GOODS[t.kind].say, what: GOODS[kind].say }, 'comes', () => so.eats(t.kind, kind, so.missing(s, kind)));
      ctx.signal('eaten', t.kind);
      break;
    }
  }
  if (eaten) return;
  const goat = s.table.findIndex((t) => t?.kind === 'goat');
  if (goat < 0) return;
  const stay = s.n - s.table[goat]!.since;
  if (stay >= GOAT && !still.includes(goat)) {
    s.table[goat] = null;
    ctx.tell('goatleft', 6);
    return;
  }
  if (stay % 18 !== 17 || lotOf(s) === 'cover') return;
  const others = s.table.map((t, i) => (t && t.kind !== 'goat' && t.kind !== 'cow' && !still.includes(i) ? i : -1)).filter((i) => i >= 0);
  if (others.length < 2) return;
  const place = others[ctx.roll(15, others.length)]!;
  const what = s.table[place]!.kind;
  s.table[place] = null;
  ctx.first('failure', 'goat');
  tell(s, ctx, 'goatate', 6, { what: GOODS[what].say }, 'goat', () => yes({ sitter: so.missing(s, what)?.name }));
}

function goatComes(s: Bazaar, ctx: Ctx) {
  if (has(s, 'goat')) return;
  let place = s.table.indexOf(null);
  const open = [0, 1, 2, 3, 4].filter((i) => !pledged(s).includes(i));
  const lost = place < 0 ? s.table[(place = open[ctx.roll(16, open.length)]!)]!.kind : '';
  s.table[place] = null;
  lay(s, ctx, 'goat', place);
  ctx.send('goat', 1);
  s.goat = ctx.now + 9 * HOUR + ctx.roll(31, 6 * HOUR);
  ctx.first('rule', 'goat');
  ctx.tell(lost === '' ? 'goat' : 'goatfor', 12, { what: lost === '' ? '' : GOODS[lost].say });
  ctx.signal('goat');
}

/** Those who have been buried and are nobody's neighbour again. */
function ghosts(s: Bazaar, ctx: Ctx): string[] {
  const alive = new Set(ctx.world('people', [] as readonly { name: string }[]).map((p) => p.name));
  return s.late.filter((x) => !alive.has(x));
}

function sits(s: Bazaar, ctx: Ctx, key: string) {
  const story = key in STORY;
  const { wants } = errand(key);
  const id = s.next++;
  const wet = key.startsWith('jar');
  const dead = key === 'ghost' ? ghosts(s, ctx)[0] : undefined;
  if (dead) s.late.splice(s.late.indexOf(dead), 1);
  const road = wet ? 'sea' : s.roads[ctx.roll(17, s.roads.length)]!;
  const name = wet ? 'The one with wet shoes' : dead ?? named(s, ctx, road, 18);
  s.past[`sits-${key}`] ??= s.seen;
  const x: Sitter = { id, key, name, road, since: s.n, seen: false, wants: [...wants], till: story ? 0 : s.n + Math.floor((7 * MINUTE) / 2), ready: false };
  s.sitters.push(x);
  s.sat = s.n;
  // That was the one who had been spoken of.
  if (s.nap?.bench === key || (s.nap?.bench === 'pair' && key === 'post')) s.nap.bench = '';
  ctx.first('rule', `sits-${key}`);
  ctx.first('sense', 'lacking');
  const said = say(s, ctx, `sits-${key}`, story ? 14 : 8, { who: name }, undefined, () => so.last(s, ctx, x));
  if (said?.way !== undefined) x.said = { kind: said.kind, way: said.way, d: said.d };
  ctx.signal('sits', `s${id}`);
}

function sitters(s: Bazaar, ctx: Ctx) {
  for (let i = s.sitters.length - 1; i >= 0; i--) {
    const x = s.sitters[i]!;
    if (watched(ctx)) x.seen = true;
    else if (x.seen && x.till > 0) x.till += 1;
    // Whoever has all they came for before them does not give up because a habit may not take it yet.
    if (x.till > 0 && complete(s, x) && !complete(without(s, aside(s)), x)) x.till += 1;
    // Whoever sees that something is kept for them has twice the patience.
    else if (x.till > 0 && s.eyes && s.n % 2 === 0 && s.table.some((_, i) => needs(s, x.wants, i))) x.till += 1;
    if (x.till === 0 || s.n < x.till) continue;
    s.sitters.splice(i, 1);
    s.sat = s.n;
    // What nobody has seen is told with half as much feeling.
    s.word -= s.word >> (watched(ctx) ? 2 : 3);
    ctx.first('failure', 'gaveup');
    const lack = so.lacks(s, x);
    tell(s, ctx, 'gaveup', 7, { who: x.name, what: lack ? sayWant(lack) : 'somebody to notice' }, 'sits', () => so.without(s, x));
    s.before[x.key] = { who: x.name, how: 'gone' };
  }
  // Those who have been before come back by themselves.
  if (s.sitters.length > 1 || s.sitters.some((x) => x.till > 0 && !(x.seen && !watched(ctx))) || s.n - s.sat < 2 * MINUTE || crowded(s)) return;
  const again = oldOrders(s, ctx);
  const bench = s.nap?.bench ?? '';
  // Somebody else has been spoken of, and waits only for whoever is there to look up.
  if (again.length === 0 || (bench !== '' && !again.includes(bench) && watched(ctx) && !ctx.folded)) return;
  const other = again.filter((k) => k !== s.order);
  s.order = again.includes(bench) ? bench : again.includes(s.season) && ctx.roll(45, 10) < 7 ? s.season : (other.length > 0 ? other : again)[ctx.roll(19, Math.max(1, other.length))]!;
  sits(s, ctx, s.order);
}

/** For how many days they have known a rule and it has gone on as it was: they dare a little more on each, up to the third. */
const dares = (s: Bazaar, ctx: Ctx): number => Math.min(3, Math.floor((ctx.now - s.since) / DAY));
/** A rule that is always there is found out in the end. Whether this one has been. */
function worn(s: Bazaar, ctx: Ctx, rule: string, what: string): boolean {
  if (lotOf(s) === 'hat') return false;
  if (s.trick === rule) {
    s.memory = MEMORY;
    if (!watched(ctx)) s.uses[rule]! += 1;
    if (dares(s, ctx) > s.dared) {
      s.dared = dares(s, ctx);
      // Of several nights the last is as much worth telling as the first, and more than what was traded in them.
      tell(s, ctx, 'worn-more', watched(ctx) ? 8 : 8 * (s.dared + 1), { what });
    }
    return true;
  }
  // As long as somebody is there to see it, nobody dares.
  if (watched(ctx)) return false;
  // Whoever has only just been wrong about a table does not say again so soon that they know it.
  if (s.trick === '' && s.since > 0 && ctx.now - s.since < DAY) return false;
  s.uses[rule] = (s.uses[rule] ?? 0) + 1;
  // Another one that makes far more deals than the one they know is the one to know.
  if (s.uses[rule] < KNOWN || (s.trick !== '' && s.uses[rule] <= OUTDONE * s.uses[s.trick]!)) return false;
  [s.trick, s.memory, s.since, s.dared] = [rule, MEMORY, ctx.now, 0];
  ctx.first('failure', 'worn');
  ctx.tell('worn', 10, { what });
  ctx.signal('worn');
  return true;
}
function forget(s: Bazaar, ctx: Ctx) {
  if (s.trick === '' || (s.memory -= watched(ctx) ? 5 : 2) > 0) return;
  // They start afresh with all of them, or the next one would be known in the moment that a card is rewritten.
  s.uses = {};
  [s.trick, s.since, s.dared] = ['', ctx.now, 0];
  ctx.first('rule', 'unworn');
  ctx.tell('unworn', 7);
}

/** Fashions and closed roads: what makes a good habit an old one. */
function drift(s: Bazaar, ctx: Ctx) {
  if (!done(s, 'fashion') || (s.change -= watched(ctx) ? 4 : 1) > 0) return;
  s.change = 4 * (FASHION + ctx.roll(20, FASHION));
  const usual = KINDS.filter((k) => GOODS[k].is.length > 0 && k !== 'coin' && k !== 'cow' && s.met.includes(k));
  // What everybody has is what nobody wants, and most of what they have they have from you.
  const most = usual.reduce<Kind | ''>((a, b) => (b !== s.dud && (s.given[b] ?? 0) > (a === '' ? 3 : s.given[a]!) ? b : a), '');
  const from = usual.filter((k) => k !== s.dud);
  const [out, into] = [s.dud, s.rage];
  s.dud = most !== '' ? most : from[ctx.roll(34, Math.max(1, from.length))] ?? '';
  s.given = {};
  s.rage = usual[ctx.roll(22, usual.length)]!;
  if (s.dud === '') return;
  if (s.rage === s.dud) s.rage = usual[(usual.indexOf(s.rage) + 1) % usual.length]!;
  const errands = Object.keys(ORDERS).filter((k) => k !== s.season && k !== 'ghost' && done(s, `sits-${k}`));
  s.season = errands[ctx.roll(46, Math.max(1, errands.length))] ?? '';
  ctx.first('rule', 'fashion');
  ctx.first('sense', 'dud');
  tell(s, ctx, most === '' ? 'fashion' : 'fashion-yours', 7, { in: GOODS[s.rage].say, out: GOODS[s.dud].say }, undefined, () => so.turned(s, out, into));
  ctx.signal('fashion');
  const others = s.roads.filter((r) => r !== s.shut && !(r === 'sea' && s.sitters.some((x) => x.key.startsWith('jar'))));
  if (ctx.roll(23, 2) === 0 && others.length > 2) {
    s.shut = others[ctx.roll(24, others.length)]!;
    ctx.first('rule', 'shut');
    tell(s, ctx, `shut-${s.shut}`, 7, {}, undefined, () => yes({ winter: ctx.world('winter', false) }));
    ctx.signal('shut');
  }
}

function money(s: Bazaar, ctx: Ctx) {
  if (s.boom > 0) {
    s.boom -= 1;
    if (s.boom > 0) return;
    const n = count(s, 'coin');
    ctx.first('failure', 'bust');
    ctx.tell(n > 1 ? 'bust' : 'bust-none', 13, { n: ['no', 'one', 'two', 'three', 'four', 'five'][n]! });
    ctx.signal('bust');
    return;
  }
  if (!done(s, 'money') || ctx.now < s.money) return;
  s.money = ctx.now + 10 * HOUR + ctx.roll(25, 8 * HOUR);
  s.boom = 4 * MINUTE;
  const news = ctx.first('rule', 'money');
  ctx.tell(news ? 'money' : 'moneyagain', news ? 14 : 9, { who: named(s, ctx, s.roads[ctx.roll(26, s.roads.length)]!, 27) });
  ctx.signal('money');
}

/** What the road has in store. What has a `go` waits until a hand looks up, so that nobody misses it. */
const AHEAD: readonly { key: string; minute: number; when?(s: Bazaar): boolean; go?(s: Bazaar, ctx: Ctx): void }[] = [
  { key: 'cow-sits', minute: 1, go: (s, ctx) => sits(s, ctx, 'cow') },
  { key: 'rumour', minute: 2 },
  { key: 'hills', minute: 3, when: (s) => s.swaps >= 4, go: (s, ctx) => way(s, ctx, 'hills') },
  { key: 'voice-sits', minute: 5, when: (s) => s.sitters.length < 2, go: (s, ctx) => sits(s, ctx, 'voice') },
  { key: 'sea', minute: 9, go: (s, ctx) => way(s, ctx, 'sea') },
  { key: 'home-sits', minute: 11, when: (s) => done(s, 'cow'), go: (s, ctx) => sits(s, ctx, 'home') },
  { key: 'poor', minute: 14 },
  { key: 'mud', minute: 16 },
  { key: 'bare', minute: 17 },
  { key: 'town', minute: 19, go: (s, ctx) => way(s, ctx, 'town') },
  { key: 'pair', minute: 16, when: (s) => done(s, 'home') && s.sitters.length === 0, go: (s, ctx) => {
    sits(s, ctx, 'book');
    sits(s, ctx, 'post');
    ctx.tell('pair', 9);
    for (const x of s.sitters) if (x.key === 'book' || x.key === 'post') x.till = s.n + 7 * MINUTE;
  } },
  { key: 'goat', minute: 24, go: goatComes },
  { key: 'orders', minute: 26 },
  { key: 'fashion', minute: 29, go: drift },
  { key: 'money', minute: 34, go: (s, ctx) => { s.money = 0; money(s, ctx); } },
  { key: 'post-sits', minute: 25, when: (s) => owed(s, 'post'), go: (s, ctx) => sits(s, ctx, 'post') },
  { key: 'book-sits', minute: 27, when: (s) => owed(s, 'book'), go: (s, ctx) => sits(s, ctx, 'book') },
  { key: 'jar1-sits', minute: 40, when: (s) => done(s, 'home') && s.sitters.length < 2, go: (s, ctx) => sits(s, ctx, 'jar1') },
  { key: 'jar2-sits', minute: 43, when: (s) => done(s, 'jar1') && since(s, 'jar1', 2) && s.sitters.length < 2, go: (s, ctx) => sits(s, ctx, 'jar2') },
  { key: 'jar3-sits', minute: 46, when: (s) => done(s, 'jar2') && since(s, 'jar2', 2) && s.sitters.length < 2, go: (s, ctx) => sits(s, ctx, 'jar3') },
];
/** Those with a story who come before their time if there is nobody else. The one with wet shoes does not. */
const EARLY = ['voice-sits', 'home-sits', 'pair', 'post-sits', 'book-sits'];
/** Whoever has been spoken of in somebody's sleep comes first, once there are errands: also before those with a story. */
const barred = (s: Bazaar, key: string): boolean => { const bench = s.nap?.bench ?? ''; return bench !== '' && key.endsWith('-sits') && bench in ORDERS && done(s, 'orders'); };
/** Whether somebody with a story waits only for a seat. */
function crowded(s: Bazaar): boolean {
  const empty = { ...s, sitters: [] };
  return SEATED.some((e) => s.seen >= e.minute * MINUTE && !done(s, e.key) && !barred(s, e.key) && e.when!(empty));
}
const SEATED = AHEAD.filter((e) => e.go && e.when);
/** Whether one of the two who do not get on is still owed a visit of their own. */
const owed = (s: Bazaar, key: string) => done(s, 'pair') && since(s, 'pair', 8) && !done(s, key) && s.sitters.length < 2
  && !s.sitters.some((x) => x.key === 'book' || x.key === 'post');
/** Whether something happened at least so many minutes ago, or never. */
const since = (s: Bazaar, key: string, minutes: number) => s.seen - (s.past[key] ?? -999) > minutes * MINUTE;

function way(s: Bazaar, ctx: Ctx, road: Road) {
  s.roads.push(road);
  ctx.first('place', road);
  ctx.tell(`way-${road}`, 10);
}

function ahead(s: Bazaar, ctx: Ctx) {
  if (s.waits !== '') {
    if (s.n % 20 === 0) ctx.signal('dust');
    return;
  }
  s.seen += 1;
  // The voice is there within the first quarter of an hour, whatever becomes of its owner.
  const tired = s.sitters.find((x) => x.key === 'voice');
  if (tired && s.seen >= 11 * MINUTE && watched(ctx)) {
    s.sitters.splice(s.sitters.indexOf(tired), 1);
    s.past.voice = s.seen;
    ctx.first('rule', 'voice-left');
    ctx.tell('voice-left', 14, { who: tired.name });
    return;
  }
  if (!done(s, 'drop') && s.seen >= 6 * MINUTE && watched(ctx) && s.table.some((t) => t && (!useful(s, t.kind) || (free(s) === 0 && s.n - t.since > 25)))) {
    s.past.drop = s.seen;
    ctx.first('rule', 'edge');
    ctx.tell('edge', 10);
    return;
  }
  const next = s.after[0];
  if (next && s.seen >= next.at && s.fads === 0 && watched(ctx)) {
    s.after.shift();
    [s.fad, s.fads] = [errand(next.key).after!, 4];
    ctx.first('rule', `after-${next.key}`);
    ctx.tell(`after-${next.key}`, 9);
    return;
  }
  const stuck = watched(ctx) && s.sitters.find((x) => x.key in STORY && !x.ready && !done(s, `hint-${x.key}`) && since(s, `sits-${x.key}`, 4));
  if (stuck) {
    s.past[`hint-${stuck.key}`] = s.seen;
    ctx.tell(`hint-${stuck.key}`, 8);
  }
  for (const e of AHEAD) {
    if (done(s, e.key) || barred(s, e.key) || s.seen < e.minute * MINUTE || (e.when && !e.when(s))) continue;
    if (e.go) return wait(s, ctx, e.key);
    s.past[e.key] = s.seen;
  }
  // There is always somebody to do something for: the next one comes early when nobody has sat there for a while.
  if (s.sitters.length === 0 && s.n - s.sat >= 2 * MINUTE && done(s, 'cow')) {
    const early = AHEAD.find((e) => EARLY.includes(e.key) && !done(s, e.key) && !barred(s, e.key) && (!e.when || e.when(s)));
    if (early) return wait(s, ctx, early.key);
  } else if (!done(s, 'orders')) return;
  if (s.sitters.length > 1 || !since(s, 'fresh', 2) || crowded(s)) return;
  const [fresh, bench] = [newOrders(s, ctx), s.nap?.bench ?? ''];
  // Somebody with a story has been spoken of, and is nearly there.
  if (bench !== '' && !(bench in ORDERS)) return;
  if (fresh.length > 0) wait(s, ctx, `sits-${fresh.includes(bench) ? bench : fresh[ctx.roll(28, fresh.length)]}`);
}
function wait(s: Bazaar, ctx: Ctx, what: string) {
  s.waits = what;
  ctx.signal('dust');
}
function lookUp(s: Bazaar, ctx: Ctx) {
  const what = s.waits;
  s.waits = '';
  s.past[what] = s.seen;
  const e = AHEAD.find((x) => x.key === what);
  if (e) return e.go!(s, ctx);
  s.past.fresh = s.seen;
  s.order = what.slice(5);
  sits(s, ctx, s.order);
}

/** What a habit means by a thing it has not named, and since when it can be said. */
const GIVES: Record<string, { say: string; from: string; only?: 'swap' | 'drop'; ok(s: Bazaar, place: number, ctx: Ctx): boolean }> = {
  '@fit': { say: 'whatever they will take', from: 'cow-sits', only: 'swap', ok: () => true },
  '@idle': { say: 'something nobody there wants', from: 'rumour', only: 'drop', ok: (s, i) => !s.guests.some((g) => takes(s, g, s.table[i]!.kind)) },
  '@spare': { say: 'something nobody sitting needs', from: 'home-sits', ok: (s, i) => !kept(s, i) },
  '@two': { say: 'something you have two of', from: 'rumour', ok: (s, i) => count(s, s.table[i]!.kind) > 1 },
  '@keep': { say: 'what the next one will not need', from: 'asleep', ok: (s, i) => covered(s, foreseen(s), i) === covered(s, foreseen(s)) },
  '@old': { say: 'whatever has lain there longest', from: 'voice-sits', ok: (s, i) => !s.table.some((t) => t && t.since < s.table[i]!.since) },
  '@rest': { say: 'something that no card of yours names', from: 'wedding', ok: (s, i, ctx) => !isNamed(s.table[i]!.kind, ctx) },
};
/** Those of them that can be said by now. */
const meanings = (s: Bazaar, how: 'swap' | 'drop'): Option[] => Object.entries(GIVES).filter(([, g]) => done(s, g.from) && (g.only ?? how) === how).map(([value, { say }]) => ({ value, say }));
/** Whether a card that says this means what lies there. */
const isMeant = (s: Bazaar, what: string, place: number, ctx: Ctx): boolean => (GIVES[what] ? GIVES[what].ok(s, place, ctx) : s.table[place]!.kind === what);
/** Where the first of what it means lies that may be left on the road, or -1. */
function leavable(s: Bazaar, what = '', ctx: Ctx): number {
  const no = held(s, ctx);
  // The one that has lain there longest is that of those that may go: a hand can be on the oldest for days.
  const all = what === '@old' ? { ...s, table: s.table.map((t, i) => (no.includes(i) ? null : t)) } : s;
  return all.table.findIndex((t, i) => t && isMeant(all, what, i, ctx) && !no.includes(i));
}
/** Whether a card of any habit in force says its name, whatever that card is about. */
const isNamed = (kind: string, ctx: Ctx): boolean => ctx.habits.some((h) => h.on && (h.ifs.some((c) => c.p === 'bazaar' && (c.key === `n-${kind}` || c.v === kind))
  || h.dos.some((d) => d.p === 'bazaar' && Object.values(d.args).some((x) => x === kind || x === `@has-${kind}`))));
/** What a habit can pin up without naming it. */
const PINS: Readonly<Record<string, string>> = { '@last': 'what was last swapped here', '@old': 'the card that was up longest ago' };
const said = (id: string, kind: string) => (id.startsWith(kind) ? Number(id.slice(1)) : 0);

const reaches = (who: string, g: Guest, ctx: Ctx): boolean => !(g.yours && ctx.habit !== 0) && meant(who, g, ctx);
function meant(who: string, g: Guest, ctx: Ctx): boolean {
  if (who === '@any') return true;
  if (who === '@it') return g.id === said(ctx.subject, 'g');
  if (who.startsWith('@has-')) return g.has === who.slice(5);
  return g.id === said(who, 'g');
}

/** Whether a hand has only just got it, or was only just given it. */
export const justGot = (s: Bazaar, t: Thing | null | undefined): boolean => !!t?.gift && s.n - t.since < PATIENCE;
/** Whether somebody is at the table, or has only gone to look at something else. */
const isAbout = (s: Bazaar): boolean => s.eyes || (s.last ?? 0) - s.away.at < HOUR;
/**
 * For whom something is kept that lies there, so that it goes to nobody else out of habit: at any time for whoever sits there and needs it, and as long as somebody is about for the line in pencil and for what was
 * left here, as far as it helps those. What a hand has got is kept as well for whoever is only expected.
 */
export function spokenFor(s: Bazaar, place: number): string | undefined {
  return s.sitters.find((x) => needs(s, x.wants, place))?.name ?? keptElse(s, place);
}
/** The same of what nobody who sits there waits for. */
function keptElse(s: Bazaar, place: number): string | undefined {
  const thing = s.table[place];
  if (!thing) return undefined;
  const about = isAbout(s);
  return thing.gift && needs(s, foreseen(s), place) ? 'whoever comes next' : (thing.gift || about) && leansOn(s, place) ? 'what was left here' : about && helps(s, place) ? 'what stands over the table' : undefined;
}
/** Whether it would end a row of people that a hand has only just added to. */
const breaks = (s: Bazaar, place: number): boolean => s.eyes && inRow(s, s.table[place]!.kind);
/** So many places are not kept for anybody while nobody looks. */
const OTHERS = 2;
/** What no habit gives away: what a hand is on, what is `justGot` or `spokenFor`, what `breaks` a row, and the one thing on the table that would do for whoever has come for the player. */
function held(s: Bazaar, ctx: Ctx): readonly number[] {
  if (ctx.habit === 0) return NONE;
  const all = aside(s);
  const waited = awaitedAt(s);
  let kept: number[] | undefined;
  for (let i = 0; i < PLACES; i++) if (s.table[i] && !all.includes(i) && (waited & (1 << i) || breaks(s, i) || keptElse(s, i))) (kept ??= []).push(i);
  if (!kept) return all;
  // With nobody there to do something about it the others are not all sent away for the sake of one.
  // What somebody sits there for is the last to be given up.
  if (!s.eyes) kept.sort((a, b) => ((waited >> b) & 1) - ((waited >> a) & 1));
  if (!s.eyes) while (kept.length > 0 && kept.length + all.length > PLACES - OTHERS) kept.pop();
  return [...all, ...kept];
}
const NONE: readonly number[] = [];
/** The same for whoever sits there: nothing is kept from those who are waiting for it. */
const heldBack = (s: Bazaar, ctx: Ctx): readonly number[] => (ctx.habit === 0 ? [] : aside(s));
function aside(s: Bazaar): readonly number[] {
  // Of a night there is mostly nothing of the kind, and it is asked many times for each deal.
  if (!s.eyes && s.snatch === null && !s.table.some((t) => t && (t.mine || justGot(s, t)))) return NONE;
  const who = s.eyes ? s.guests.find((g) => g.yours) : undefined;
  const gifts = [...s.table.flatMap((t, i) => (t && (t.mine || justGot(s, t)) ? [i] : [])), ...pledged(s)];
  const fit = who ? s.table.flatMap((t, i) => (t && (isWay(who.yours) ? takes(s, who, t.kind) : leads(t.kind, who.yours!, lotOf(s), s.signs.up)) ? [i] : [])) : [];
  return fit.length === 1 ? [...gifts, ...fit] : gifts;
}
/** Whether a habit has only just done something that somebody is looking at. */
const busy = (s: Bazaar, ctx: Ctx): boolean => ctx.habit !== 0 && s.pause > s.n;
const BUSY = 'something else had only just changed hands, and you were looking at that';
/** The thing that somebody brings and there would be no room for, if they were given something. */
export const spills = (s: Bazaar, g: Guest): Kind | undefined => (g.has !== '' && g.more !== '' && free(s) === 0 ? g.more : undefined);
/** Of whoever parts with one of two things a hand says as well which it is to be: “g80 ring”. */
const whom = ({ who = '' }: Args): string => (who.includes(' ') ? who.split(' ')[0]! : who);
/** Where they part with two things, and there is room for one, a hand says in the same breath what goes for that: “g80 for:ring”. As a deed of its own that would leave a moment in which something else that is held out could take the place. */
const goesFor = ({ who = '' }: Args): string | undefined => (who.includes(' ') ? / for:(\S+)$/.exec(who)?.[1] : undefined);
/** Where that lies, or -1: it is not the thing itself that they are to have. */
const madeWay = (s: Bazaar, what: string, place: number): number => (roadside(s) ? s.table.findIndex((t, i) => t?.kind === what && i !== place) : -1);
/** Somebody will bring it back in the end. */
function leftLying(s: Bazaar, ctx: Ctx, place: number) {
  const kind = take(s, place);
  const road = s.roads[ctx.roll(42, s.roads.length)]!;
  crowds(s);
  s.due.push({ id: s.next++, name: named(s, ctx, road, 43), road, at: s.n + 25 + ctx.roll(44, 20), because: '', owes: '', found: kind, pressed: false });
  if (ctx.first('rule', 'left-lying')) ctx.tell('left-lying', 8, { what: GOODS[kind].say });
}
/** Who gets what: the first of those meant who would take the first of the things meant. */
function match(s: Bazaar, args: Args, ctx: Ctx): { guest: Guest; place: number } | undefined {
  if (busy(s, ctx)) return undefined;
  const [give, who] = [args.give ?? '', whom(args)];
  const means = GIVES[give];
  let no: readonly number[] | undefined;
  for (const guest of s.guests) {
    if (!reaches(who, guest, ctx) || (ctx.habit !== 0 && unwelcome(s, guest))) continue;
    for (let place = 0; place < PLACES; place++) {
      const t = s.table[place];
      if (t && (means || t.kind === give) && takes(s, guest, t.kind) && (!means || means.ok(s, place, ctx)) && !(no ??= held(s, ctx)).includes(place)) return { guest, place };
    }
  }
  return undefined;
}
/** A name inside a sentence. A few begin with an article. */
const midway = (name: string): string => name.replace(/^The /, 'the ');
/** Why a habit does not touch what lies there. */
const UP_TO_YOU = 'it was up to you what became of that';
/** The same of the place that it lies in. */
const upTo = (s: Bazaar, place: number): string => { const who = !s.table[place]?.mine && !justGot(s, s.table[place]) && spokenFor(s, place); return who ? `that had been kept for ${midway(who)}` : s.table[place] && breaks(s, place) ? 'that would have ended a row of people that you had added to' : UP_TO_YOU; };
/** Why nobody who stands there is meant. */
const notThere = (s: Bazaar, who: string, ctx: Ctx): string => (who === '@it' && said(ctx.subject, 'g') === 0 ? 'it was not about anybody at the table' : s.guests.length === 0 ? 'nobody stood at the table'
  : s.guests.some((g) => g.yours && meant(who, g, ctx)) ? 'whoever stood there wanted to deal with you, and with nobody else' : who === '@has-' ? 'everybody who stood there had brought something' : who.startsWith('@has-') ? `nobody who stood there had brought ${GOODS[who.slice(5) as Kind]?.say ?? 'that'}` : gone(s, who === '@it' ? ctx.subject : who));
/** Whoever it was about does not stand there any more. Whether somebody has served them already or nobody has is what there is to know for another card. */
const gone = (s: Bazaar, who: string): string => { const d = s.deals.findLast((x) => x.guest === said(who, 'g')); return !d ? 'they had gone, and nobody here had given them anything' : d.habit ? 'one of your habits had served them already' : 'you had served them already'; };
const lacks = (what: string): string => `you did not have ${GOODS[what as Kind]?.say ?? 'that'} on the table`;
/** The same of a table on which one thing has taken nearly all the places, so that nothing else can come. */
function crowdedOut(s: Bazaar): string {
  const most = lying(s).find((k) => count(s, k) > PLACES / 2);
  return most && free(s) === 0 ? `, and ${['three', 'four', 'all'][count(s, most) - 3]} of its five places were taken by ${GOODS[most].many}` : '';
}
/** Why nothing on the table is what a card means by this. */
const noneSuch = (s: Bazaar, give: string): string => (lying(s).length === 0 ? 'the table was empty' : give === '@rest' ? 'a card of yours had named all that was on the table' : give === '@two' ? 'no two things on the table were alike'
  : give === '@spare' ? 'whoever sat there was waiting for all that was on the table' : give === '@keep' ? 'whoever comes next would need all that was on the table' : give === '@idle' ? 'whoever stood there wanted something of all that was on the table' : lacks(give) + crowdedOut(s));
/** Why nobody gets anything, as `match` goes about it. */
function mismatch(s: Bazaar, args: Args, ctx: Ctx): string {
  const [give, who] = [args.give ?? '', whom(args)];
  if (busy(s, ctx)) return BUSY;
  const there = s.guests.filter((g) => reaches(who, g, ctx));
  if (there.length === 0) return notThere(s, who, ctx);
  if (ctx.habit !== 0 && there.every((g) => unwelcome(s, g))) return 'what was left here could not have borne what they had brought';
  const things = s.table.flatMap((t, i) => (t && isMeant(s, give, i, ctx) ? [t.kind] : []));
  if (things.length === 0) return noneSuch(s, give);
  // Somebody would have taken it, had it not gone out of fashion.
  if (s.dud !== '' && things.includes(s.dud) && there.some((g) => GOODS[s.dud as Kind].is.includes(g.want as Quality))) return `nobody wanted ${GOODS[s.dud].say} any more`;
  const no = held(s, ctx).find((i) => isMeant(s, give, i, ctx) && there.some((g) => takes(s, g, s.table[i]!.kind)));
  if (no !== undefined) return upTo(s, no);
  const [one, more] = there;
  return `${more ? 'none of them wanted' : `${midway(one!.name)} wanted ${sayWish(one!)}, and not`} ${GIVES[give] ? 'any of that' : GOODS[give as Kind].say}`;
}
/** Whether a hand has called something out, and not all of those whom it was meant for have heard it. */
export const calling = (s: Bazaar): boolean => s.cries > 0 && s.by === 0;
export const doubted = (s: Bazaar, what: string) => s.doubt === what && s.n < s.doubted;
/** A hand can say as well what it is holding out to them: “s80 ring”. */
const inHand = (who = ''): string | undefined => (who.startsWith('s') ? who.split(' ')[1] : undefined);
const seated = (s: Bazaar, [who]: string[], ctx: Ctx) =>
  (who === '@it' ? s.sitters.filter((x) => x.id === said(ctx.subject, 's')) : who === '@any' ? s.sitters : s.sitters.filter((x) => x.id === said(who!, 's')))
    // Whoever has a story waits to tell it to somebody.
    .find((x) => complete(without(s, heldBack(s, ctx)), x) && (ctx.habit === 0 || !(x.key in STORY) || (watched(ctx) && settled(s, x))));
function lying(s: Bazaar): Kind[] {
  const all: Kind[] = [];
  for (const t of s.table) if (t && !all.includes(t.kind)) all.push(t.kind);
  return all;
}
/** Whether one of these lies there with a hand on it, or without. */
const lies = (s: Bazaar, what: string, mine: boolean): boolean => s.table.some((t) => t?.kind === what && !!t.mine === mine);
/** A hand is laid on all of a kind, or taken off. */
function lays(s: Bazaar, ctx: Ctx, what: string, on: boolean) {
  s.table = s.table.map((t) => (t?.kind !== what ? t : { kind: t.kind, since: t.since, ...(on && { mine: true as const }) }));
  // Whoever could be served with it is asked about once more.
  if (!on) [s.asked, s.pause] = ['', 0];
  ready(s, ctx);
}
/** A habit has done something before somebody’s eyes. After a few of those it occurs to them that a hand can be laid on things. */
function slowly(s: Bazaar, ctx: Ctx) {
  s.pause = s.n + SLOW;
  if (done(s, 'hold') || (s.past.quick = (s.past.quick ?? 0) + 1) < QUICK) return;
  s.past.hold = s.seen;
  ctx.first('rule', 'hold');
  ctx.tell('hold', 10);
}
const guest = (s: Bazaar, ctx: Ctx) => s.guests.find((g) => g.id === said(ctx.subject, 'g'));
const stowable = (s: Bazaar, what: string) => (what === '@up' ? (s.under && free(s) > 0 ? s.table.indexOf(null) : -1) : s.table.findIndex((t) => t?.kind === what));
/** What a card says that was written when more, or less, was known. */
const sayStored = (v: Value): string => (v === 'nothing' ? 'nothing' : sayWant(v as Want));
export const roughly = (n: number): string => (n < 12 ? 'a few' : n < 20 ? 'a dozen or so' : n < 100 ? `some ${['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'][Math.floor(n / 10) - 2]}` : `some ${['', '', 'two ', 'three ', 'four ', 'five ', 'six ', 'seven ', 'eight ', 'nine '][Math.min(9, Math.floor(n / 100))]}hundred`);
/** Whether somebody has thought of the road as a place for things, or has to: something waits for room. */
const roadside = (s: Bazaar): boolean => done(s, 'drop') || s.gifts.length > 0 || s.guests.some((g) => spills(s, g) || g.letter);
/** What a deed cannot be done without. Most of them cannot be done yet for most of a life, and each is asked about after everything that happens at the table. */
const [hasRoom, canHold, hasVoice, hasPost, hasBook, isFollowed] = (['home', 'hold', 'voice', 'post', 'book', 'jar3'] as const).map((key) => (s: Bazaar): boolean => done(s, key)) as [Needs, Needs, Needs, Needs, Needs, Needs];
type Needs = (s: Bazaar) => boolean;
const hasOver: Needs = (s) => s.over !== null && s.over.told !== 'gone';
const isAsked: Needs = (s) => !!s.over?.asks;
/** Those who owe you, and have not set out yet to do something about it. */
export const debtors = (s: Bazaar): Due[] => s.due.filter((d) => d.owes !== '' && d.at > s.n + 1);
const kinds = (s: Bazaar): Option[] => s.met.map((k) => ({ value: k, say: GOODS[k].say }));

export const bazaar: Pastime<Bazaar> = {
  id: 'bazaar',
  no: 3,
  name: 'Bazaar',
  v: 10,
  migrations: {
    1: (s) => ({ ...(s as object), over: null }),
    2: (s) => ({ ...(s as object), nap: null }),
    // What has happened there before is not told as if it were the first time.
    3: (s) => ({ ...(s as object), ...unspoken(), voice: { company: 0, told: Object.fromEntries(Object.entries((s as Bazaar).told).map(([kind, n]) => [kind, [n, -99]])) } }),
    4: (s) => ({ ...(s as object), ...noSales(), eyes: false, pause: 0 }),
    // Whatever the road knew by then it has only just found out.
    5: (s, life) => ({ ...(s as object), signs: newSigns(), gifts: [], since: life.now, dared: 0 }),
    6: (s) => ({ ...(s as object), snatch: null, spare: '' }),
    7: (s, life) => ({ ...(s as object), parcels: noParcels(), away: { at: life.now, left: [] }, missed: noMissed(life.now) }),
    8: (s) => ({ ...(s as object), fame: null }),
    9: (s) => ({ ...(s as object), lost: [] }),
  },

  begin(ctx) {
    const s: Bazaar = {
      n: 0, seen: 0, waits: '', idle: 0, next: 1, table: [null, null, null, null, null], under: null, guests: [], sitters: [], due: [],
      swaps: 0, word: UNHEARD, roads: ['village'], shut: '', post: '', cry: '', how: 'want', cries: 0, spent: '', calls: 0, doubt: '', doubted: 0, past: {}, met: [], known: [], told: {}, deals: [], traded: 0, began: '', late: [], went: [],
      gone: { kind: 'button', at: -99 }, rage: '', given: {}, dud: '', change: 0, money: 0, goat: 0, boom: 0, deaths: ctx.world('deaths', 0), buried: ctx.world('deaths', 0), fad: '', fads: 0, after: [], alone: 0, caravan: [], asked: '', sat: 0, order: '', uses: {}, trick: '', since: 0, dared: 0, memory: 0, season: '', over: null, nap: null, ...unspoken(), ...noSales(), eyes: false, pause: 0, signs: newSigns(), fame: null, gifts: [], snatch: null, spare: '', lost: [], parcels: noParcels(), away: { at: ctx.now, left: [] }, missed: noMissed(ctx.now),
    };
    lay(s, ctx, 'button', 2);
    ctx.tell(ctx.again === 0 ? 'begin' : 'begin-again', 12);
    return s;
  },

  beats: { looked: BEAT, folded: FOLDED },
  beat(s, ctx) {
    // Beats stay short while time runs long, so that the first touch after an absence is felt at once.
    const away = !ctx.folded && ctx.now - ctx.here > HOUR;
    if (!away) s.alone = 0;
    if (watched(ctx)) s.traded = 0;
    if (s.missed.here !== ctx.here) Object.assign(s.missed, { here: ctx.here, early: {}, on: false });
    if (!s.missed.on && ctx.now - ctx.here > HOUR) Object.assign(s.missed, { early: {}, on: true, by: s.missed.early, tended: isTended(ctx) });
    if (away && ++s.idle * IDLE < (ctx.now - ctx.here > DESERTED ? 4 * LONG : LONG)) return IDLE;
    s.idle = 0;
    const seconds = Math.min(FOLDED, ctx.now - (s.last ?? ctx.now));
    attend(s.voice, ctx, seconds);
    const came = ctx.looked && !s.eyes;
    s.eyes = ctx.looked;
    if (s.eyes) seesAgain(s, STANDS);
    // What is kept from habits is another matter from now on.
    if (came) {
      s.asked = '';
      welcomes(s, ctx);
    }
    s.n += 1;
    // Whoever can give away what they have two of can ask whether there is any.
    if (done(s, 'rumour') && (s.swaps > OFTEN || twice(s) > 0)) ctx.first('sense', 'twice');
    bury(s, ctx);
    forget(s, ctx);
    // Whoever has had the first wedding there has looked long enough at what nobody had asked for.
    if (!done(s, 'wedding') && ctx.now - ctx.here <= 60 && (ctx.world<Gifts['had']>('had', {})['bazaar.wedding'] ?? 0) > 0) {
      s.past.wedding = s.seen;
      tell(s, ctx, 'rest', 12);
    }
    if (!ctx.folded) ahead(s, ctx);
    if (away && s.alone === NIGHT && s.traded > 2) tell(s, ctx, 'traded', 15, { n: roughly(s.traded), first: GOODS[s.began as Kind].say, last: GOODS[s.deals.findLast((d) => d.got.length > 0)?.got[0] ?? 'button'].say });
    if (away && ++s.alone === CARAVAN && s.caravan.length === 0 && done(s, 'cow')) caravan(s, ctx);
    leaving(s, ctx);
    mischief(s, ctx);
    // A habit that has just been written hears of those who were there before it.
    const fresh = ctx.now - ctx.here < HOUR && ctx.written >= Math.max(0, s.last ?? ctx.now - FOLDED);
    s.last = ctx.now;
    if (fresh) s.asked = '';
    if (done(s, 'orders')) {
      const deaths = ctx.world('deaths', 0);
      if (deaths > s.deaths && s.n % 40 === 0 && s.fads === 0) {
        [s.fad, s.fads] = ['flowers', 2];
        ctx.first('rule', 'mourners');
        const n = deaths - s.deaths;
        tell(s, ctx, 'mourners', 6, {}, undefined, () => so.buried(s, ctx, n));
      }
      if (s.n % 40 === 0) s.deaths = deaths;
      drift(s, ctx);
      money(s, ctx);
      if (s.goat > 0 && ctx.now >= s.goat) goatComes(s, ctx);
    }
    sitters(s, ctx);
    across(s, ctx, watched(ctx));
    comes(s, ctx, watched(ctx), () => { const far = s.roads.filter((r) => r !== 'village'); const road = far[ctx.roll(50, Math.max(1, far.length))] ?? 'hills'; return { name: named(s, ctx, road, 51), road }; });
    sells(s, ctx, seconds, watched(ctx), came, (road, salt) => { const name = named(s, ctx, road, salt); return { name, trait: ctx.world('people', [] as readonly { name: string; trait: string }[]).find((p) => p.name === name)?.trait ?? '' }; });
    const come = arrivals(s, ctx);
    const back = returns(s, ctx);
    stops(s, ctx);
    paints(s, ctx, seconds);
    goesRound(s, ctx, seconds, watched(ctx));
    minds(s, ctx, seconds, back, () => { const road = s.roads[ctx.roll(98, s.roads.length)]!; return named(s, ctx, road, 99); }, (who, own) => {
      const { gift, place } = present(s, ctx, 96);
      puts(s, ctx, own ?? gift, place, who);
      return GOODS[own ?? gift].say;
    });
    ask(s, ctx, come);
    talks(s, ctx, come === 0);
    // Nobody is ever left with nothing that they could give away.
    const bare = s.n % 4 === 0 && !s.table.some((_, i) => isSpare(s, i));
    // Nor are habits left alone with what everybody stands before in vain.
    if (bare || (s.n % 4 === 0 && atRest(s) && spare(s).length === 0 && !has(s, 'button') && isTended(ctx))) {
      const was = hears(ctx) ? so.bare(s) : {};
      if (s.dud === 'button') s.dud = '';
      const junk = s.table.findLastIndex((t, i) => t !== null && !useful(s, t.kind) && !pledged(s).includes(i));
      if (free(s) > 0 || junk >= 0) {
        lay(s, ctx, 'button', free(s) > 0 ? undefined : junk);
        if (bare) tell(s, ctx, 'button', 6, {}, undefined, () => was);
      }
    }
    if (free(s) > 0 && s.n % 8 === 0 && s.swaps > 8) ctx.signal('bare');
    // Where no habit gives anything away there is nobody to say it to.
    if (stood(s) > 0 && stood(s) % STILL === 0 && s.swaps > 8 && s.guests.some((g) => !g.yours) && free(s) < PLACES && isTended(ctx)) {
      ctx.signal('still');
      // In the first hour that nobody is there beats are still short.
      if (stood(s) % AN_HOUR === 0 && ctx.now - ctx.here >= 2 * HOUR) tell(s, ctx, 'still', 3, so.still(s, s.n - AN_HOUR), 'still');
    }
    if (fresh && awake(s)) ctx.signal('wakeful');
    if (fresh) for (const x of s.sitters) {
      x.ready = false;
      ctx.signal('sits', `s${x.id}`);
    }
    ready(s, ctx);
    return ctx.folded && !ctx.looked ? FOLDED : away ? IDLE : BEAT;
  },

  memories: {
    offer: (s) => lying(s).map((k) => ({ kind: 'thing', key: k, say: GOODS[k].say.replace(/^./, (c) => c.toUpperCase()), more: 'It lies on your table.', data: k })),
    take(s, { data }, ctx) {
      if (lay(s, ctx, data as Kind)) ctx.tell('kept', 12, { what: GOODS[data as Kind].say });
    },
  },

  signals: {
    comes: { say: 'someone stands at the table', shows: ['left'] },
    back: { say: 'someone comes back' },
    going: { say: 'someone is about to give up', shows: ['left'] },
    sits: { say: 'someone sits down', once: true, shows: ['gaveup'] },
    ready: { say: 'someone can be given all they need', once: true, shows: ['gaveup'] },
    bare: { say: 'a place on the table stays empty' },
    still: { say: 'nothing goes at the table any more', shows: ['still'] },
    turns: { say: 'the fish begins to turn', shows: ['smell'] },
    eaten: { say: 'something has been eaten' },
    goat: { say: 'the goat is back' },
    hoarse: { say: 'your voice gives out' },
    worn: { say: 'the road has worked you out' },
    fashion: { say: 'the fashion changes' },
    shut: { say: 'a road is closed' },
    money: { say: 'money is invented' },
    bust: { say: 'money stops working' },
    dust: { say: 'there is dust on the road' },
    card: { say: 'another card is up across the road' },
    lured: { say: 'someone goes to the other table' },
    idle: { say: 'the other card has nothing to do' },
    wakeful: { say: 'someone cannot sleep', quiet: true },
    mumbles: { say: 'someone talks in their sleep', quiet: true },
    uneasy: { say: 'what was left here lacks something', quiet: true },
    sale: { say: 'there are three stools', once: true, quiet: true, shows: ['sale-won'] },
  },

  senses: {
    has: {
      say: 'what they bring', read: (s, ctx) => guest(s, ctx)?.has || 'nothing',
      show: (v) => sayStored(v), options: (s) => [{ value: 'nothing', say: 'nothing' }, ...kinds(s)],
    },
    want: {
      say: 'what they want', read: (s, ctx) => guest(s, ctx)?.want ?? 'nothing',
      show: (v) => sayStored(v), options: (s) => [{ value: 'any', say: 'anything at all' }, ...QUALITIES.map((q) => ({ value: q, say: QUALITY_SAY[q] })), ...kinds(s)],
    },
    lacking: {
      say: 'what they bring, for whoever sits,', means: 'Whether anybody who sits at the table would be nearer to all that they want with it.', read: (s, ctx) => { const g = guest(s, ctx); return g && g.has !== '' && lacking(s, g.has) ? 'yes' : 'no'; },
      show: (v) => (v === 'yes' ? 'just the thing' : 'of no use'), options: () => [{ value: 'yes', say: 'just the thing' }, { value: 'no', say: 'of no use' }],
    },
    dud: {
      say: 'the fashion for what they bring', means: 'What is over nobody takes, unless they have come for exactly that. From time to time it is something else.', read: (s, ctx) => { const g = guest(s, ctx); return g && g.has !== '' && g.has === s.dud ? 'yes' : 'no'; },
      show: (v) => (v === 'yes' ? 'over' : 'not over'), options: () => [{ value: 'yes', say: 'over' }, { value: 'no', say: 'not over' }],
    },
    across: {
      say: 'what they give across the road', read: (s) => (s.over && s.over.left > 0 ? s.over.card.gives : 'nothing'),
      show: (v) => sayStored(v), options: (s) => [{ value: 'nothing', say: 'nothing' }, ...kinds(s)],
    },
    'over-use': {
      say: 'the other card, for whoever sits,', means: 'Whether anybody who sits at your table would be nearer to all that they want with what is given across the road.', read: (s) => (s.over && s.over.left > 0 && lacking(s, s.over.card.gives) ? 'yes' : 'no'),
      show: (v) => (v === 'yes' ? 'just the thing' : 'of no use'), options: () => [{ value: 'yes', say: 'just the thing' }, { value: 'no', say: 'of no use' }],
    },
    soon: {
      say: 'what they bring, for the next one,', means: 'Whether it would be of use to whoever is going to sit down next, as far as anybody knows.', read: (s, ctx) => { const [g, all] = [guest(s, ctx), foreseen(s)]; return g && g.has !== '' && covered(s, all, -1, g.has) > covered(s, all) ? 'yes' : 'no'; },
      show: (v) => (v === 'yes' ? 'just the thing' : 'of no use'), options: () => [{ value: 'yes', say: 'just the thing' }, { value: 'no', say: 'of no use' }],
    },
    lot: {
      say: 'what there is for sitting', read: (s) => s.sale?.lot ?? 'nothing',
      show: (v) => LOTS[v as Lot]?.say ?? 'nothing', options: lots,
    },
    nail: {
      say: 'what hangs over the table', read: (s) => lotOf(s) ?? 'nothing',
      show: (v) => LOTS[v as Lot]?.say ?? 'nothing', options: (s) => [{ value: 'nothing', say: 'nothing' }, ...lots(s)],
    },
    wrong: {
      say: 'what was left here', read: readWrong, show: (v) => sayWrong(String(v)), options: (s) => [CONTENT, ...metNeeds(s)].map((value) => ({ value, say: sayWrong(value) })),
    },
    free: { say: 'the number of empty places', read: free, steps: [1, 2, 3, 4] },
    twice: { say: 'the number of things there twice', read: twice, steps: [1, 2, 3] },
    ...Object.fromEntries(KINDS.map((k) => [`n-${k}`, {
      say: `the number of ${GOODS[k].many}`, read: (s: Bazaar) => count(s, k), steps: [1, 2],
    }])),
  },

  deeds: noticed({
    swap: {
      say: 'give {give} to {who}', chore: 'swapping one thing for another', tires: 5, answers: 'comes', about: ['has', 'want'],
      // As long as nobody knows what comes of a thing, giving it away is not what was done before.
      dull: (s, { give = '' }) => !GOODS[give as Kind].then || s.known.includes(give as Kind),
      called: ({ give = '', who = '' }) => {
        const what = GIVES[give]?.say ?? GOODS[give as Kind]?.say ?? 'something';
        const brings = who.startsWith('@has-') && (GOODS[who.slice(5) as Kind]?.say ?? 'nothing');
        // “Something nobody sitting needs for flowers” is read as something that is needed for them.
        return !brings ? `give ${what}` : GIVES[give] ? `give ${what} to whoever brings ${brings}` : `${what} for ${brings}`;
      },
      slots: [
        {
          name: 'give',
          options: (s, forHabit) => (forHabit
            ? [...meanings(s, 'swap'), ...kinds(s)]
            : lying(s).map((k) => ({ value: k, say: GOODS[k].say }))),
        },
        {
          name: 'who',
          options: (s, forHabit) => (forHabit
            ? [{ value: '@any', say: 'whoever will take it' }, { value: '@it', say: 'the one it is about' },
              ...kinds(s).map((k) => ({ value: `@has-${k.value}`, say: `whoever brings ${k.say}` })), { value: '@has-', say: 'whoever brings nothing' }]
            : s.guests.flatMap((g) => [{ value: `g${g.id}`, say: g.name }, ...(g.other ? [{ value: `g${g.id} ${g.other}`, say: `${g.name}, and take ${GOODS[g.other].say} for it` }] : [])])),
        },
      ],
      fits(s, args, ctx) {
        const m = match(s, args, ctx);
        if (!m) return [];
        return [
          `give=${args.give}`,
          ...meanings(s, 'swap').filter(({ value }) => isMeant(s, value, m.place, ctx)).map(({ value }) => `give=${value}`),
          ...(m.guest.id === said(ctx.subject, 'g') ? ['who=@it'] : []), 'who=@any', `who=@has-${m.guest.has}`,
        ];
      },
      can: (s, args, ctx) => { const [m, room] = [match(s, args, ctx), goesFor(args)]; return !!m && (!room || madeWay(s, room, m.place) >= 0); },
      because: (s, args, ctx) => { const [m, room] = [match(s, args, ctx), goesFor(args)]; return m && room ? lacks(room) : mismatch(s, args, ctx); },
      touches(s, args, ctx) {
        const m = match(s, args, ctx);
        // What a card names is meant also while there is none of it, or nobody who would take it.
        if (!m) return args.give! in GOODS ? [{ what: args.give!, say: 'gave it away' }] : [];
        const { guest: g, place } = m;
        const { kind } = s.table[place]!;
        const name = midway(g.name);
        const room = goesFor(args);
        return [...(room ? [{ what: room, say: 'left it on the road' }] : []), { what: kind, say: `gave it to ${name}${g.has === '' ? ', for nothing yet' : `, for ${GOODS[g.has].say}`}` }, ...[g.has, g.more].flatMap((k) => (k !== '' && k !== kind ? [{ what: k, say: `took it from ${name}, for ${GOODS[kind].say}` }] : []))];
      },
      act(s, args, ctx) {
        const { guest: g, place } = match(s, args, ctx)!;
        const room = goesFor(args);
        if (room) leftLying(s, ctx, madeWay(s, room, place));
        if (g.other && args.who!.endsWith(` ${g.other}`)) [g.has, g.other] = [g.other, g.has as Kind];
        // Nobody has less than before who does not need it.
        const before = awaited(s, place) ? s.sitters.map((x) => covered(s, x.wants)) : undefined;
        const thing = s.table[place]!;
        const kind = take(s, place);
        s.swaps += 1;
        if (ctx.habit !== 0 && s.eyes) slowly(s, ctx);
        const trick = ctx.habit !== 0 && worn(s, ctx, `${args.give} ${args.who}`, GIVES[args.give ?? '']?.say ?? GOODS[kind].say);
        // What the road says of the table is not about those who only come because somebody is looking.
        if (!g.yours) s.word += trick ? 0 - (Math.max(0, s.word - UNHEARD) >> (s.dared > 0 ? 4 : 5)) : (1000 - s.word) >> 6;
        s.guests.splice(s.guests.indexOf(g), 1);
        const [asks, way] = [g.yours, isWay(g.yours)];
        const seen = way ? unveiled(s, g.has as Kind, g.other) : {};
        const { other } = g;
        const said = asks === 'letter' && pays(g, kind) !== g;
        Object.assign(g, pays(g, kind));
        // Whoever has dealt with one of those need not wait long for the next.
        if (asks) s.sought = Math.min(s.sought ?? s.n, s.n - SOUGHT + NEXT);
        if (g.has !== '' && gets(s, ctx, g.has, place) && g.hand) s.table[place]!.gift = true;
        const two = g.more !== '' && gets(s, ctx, g.more);
        if (g.more !== '' && !two) {
          ctx.first('failure', 'dropped');
          const { more } = g;
          // Whoever pays with two things says so, and in that what has become of the second.
          if (!way) tell(s, ctx, 'dropped', 4, { who: g.name, what: GOODS[more].say }, undefined, () => so.falls(s, more));
        } else if (g.more !== '' && !way && ctx.first('rule', 'two')) ctx.tell('two', 8, { who: g.name, what: GOODS[kind].say });
        if (g.has === kind && ctx.first('rule', 'same')) ctx.tell('same', 8, { who: g.name, what: GOODS[kind].say });
        if (s.swaps === 2) ctx.first('sense', 'free');
        if (asks && !isWay(asks)) s.due.push({ id: g.id, name: g.name, road: g.road, because: kind, owes: '', found: '', pressed: false, at: s.n + 3 + ctx.roll(30, 2), sought: asks });
        // A cat for a cat, and back with a cat: where that goes on for ever, nobody else gets a turn.
        else if (g.want !== 'any' && !(kind === g.has && turns(s, kind)?.[0] === kind) && (GOODS[kind].then || g.has === '')) {
          const owes = g.has === '';
          crowds(s);
          s.due.push({
            id: g.id, name: g.name, road: g.road, because: owes ? '' : kind, owes: owes ? kind : '', found: '', pressed: false,
            ...(ctx.habit === 0 && !owes && { hand: true as const }),
            ...(!owes && { first: g.turns === undefined ? kind : g.first!, turns: (g.turns ?? 0) + 1 }),
            at: s.n + (owes ? 50 + ctx.roll(30, 50) : kind === 'goat' ? 60 : 3 + ctx.roll(30, 4)),
          });
        } else keepLast(s.went, g.name);
        deal(s, ctx, { gave: [kind], got: [g.has, g.more].filter((k) => k !== ''), who: g.name, guest: g.id, place });
        if (way) tell(s, ctx, asks === 'cloth' ? 'cloth-off' : asks === 'letter' ? (said ? (two ? 'letter-said' : 'letter-fell') : 'letter-true') : 'either-one', ASKED, { who: g.name, what: GOODS[g.has as Kind].say, gave: GOODS[kind].say, ...(other && { other: GOODS[other].say }) }, undefined, () => seen);
        if (g.want === 'any' && kind === 'goat') ctx.tell('goatgone', 9, { who: g.name });
        const loser = before && s.sitters.find((x, i) => covered(s, x.wants) < before[i]!);
        if (loser && ctx.habit !== 0) {
          ctx.first('failure', 'wasted');
          const { lost } = loser;
          loser.lost = { kind, to: g.name, n: (lost?.n ?? 0) + 1 };
          tell(s, ctx, 'wasted', 6, { who: g.name, what: GOODS[kind].say, for: g.has === '' ? 'nothing' : GOODS[g.has].say, sitter: loser.name }, undefined, () => so.loses(loser, kind, lost, errand(loser.key).pays.length > 0));
        }
        if (ctx.habit !== 0) {
          const by = { who: g.name, id: g.id, paid: [g.has, two ? g.more : ''].filter((k) => k !== '') };
          if (s.eyes) snatched(s, ctx, thing, by);
          gives(s, ctx, thing, by);
        }
        ready(s, ctx);
        gave(s, ctx, kind);
        return !loser && !trick;
      },
    },
    hand: {
      say: 'give {who} all they came for', chore: 'handing everything over', answers: 'ready', called: ({ who }) => `give ${who === '@it' ? 'the one it is about' : 'whoever sits'} all they came for`,
      slots: [{
        name: 'who',
        options: (s, forHabit) => (forHabit ? [{ value: '@any', say: 'whoever sits' }, { value: '@it', say: 'the one it is about' }] : s.sitters.map((x) => ({ value: `s${x.id}`, say: x.name }))),
      }],
      fits: (_, args, ctx) => ['who=@any', ...(args.who?.split(' ')[0] === ctx.subject ? ['who=@it'] : [])],
      can: (s, args, ctx) => seated(s, (args.who ?? '').split(' '), ctx) !== undefined,
      because(s, { who }, ctx) {
        const all = who === '@it' ? s.sitters.filter((x) => x.id === said(ctx.subject, 's')) : s.sitters;
        const full = all.find((x) => complete(without(s, heldBack(s, ctx)), x));
        if (!full && all.some((x) => complete(s, x))) return UP_TO_YOU;
        if (full) return watched(ctx) ? `${midway(full.name)} had only just sat down` : `${midway(full.name)} had something to tell, and was waiting until you were there`;
        if (who === '@it' && said(ctx.subject, 's') === 0) return 'it was not about anybody who sat there';
        return all.length > 1 ? 'nobody there could have been given all they came for' : all.length > 0 ? `not all that ${midway(all[0]!.name)} had come for was on the table` : who === '@it' && s.sitters.length > 0 ? 'they had got up and gone' : 'nobody sat there';
      },
      touches(s, args, ctx) {
        const x = seated(s, (args.who ?? '').split(' '), ctx);
        if (!x) return [];
        const gives = handed(without(s, heldBack(s, ctx)), x.wants, inHand(args.who))!.map((i) => s.table[i]!.kind);
        return [...gives.map((what) => ({ what, say: `gave it to ${midway(x.name)}, with all the rest` })), ...errand(x.key).pays.filter((k) => !gives.includes(k)).map((what) => ({ what, say: `took it from ${midway(x.name)}, for all they came for` }))];
      },
      act(s, args, ctx) {
        const x = seated(s, (args.who ?? '').split(' '), ctx)!;
        const { pays } = errand(x.key);
        const places = handed(without(s, heldBack(s, ctx)), x.wants, inHand(args.who))!;
        deal(s, ctx, { gave: places.map((i) => s.table[i]!.kind), got: [...pays], who: x.name, guest: 0, place: places[0]! });
        for (const place of places) take(s, place);
        s.sitters.splice(s.sitters.indexOf(x), 1);
        s.sat = s.n;
        s.word += (1000 - s.word) >> 2;
        keepLast(s.went, x.name);
        if (!done(s, x.key) && errand(x.key).after) s.after.push({ key: x.key, at: s.seen + 4 * MINUTE });
        s.past[x.key] ??= s.seen;
        for (const kind of pays) if (!gets(s, ctx, kind)) {
          // Whoever has worked for it does not lose it for want of room.
          if (ctx.habit === 0) {
            s.gifts.push({ kind, who: x.name });
            continue;
          }
          ctx.first('failure', 'dropped');
          tell(s, ctx, 'dropped', 4, { who: x.name, what: GOODS[kind].say }, undefined, () => so.falls(s, kind));
        }
        ctx.first('rule', `gets-${x.key}`);
        // Of the two who cannot stand each other the second is no such news any more.
        const second = (x.key === 'book' && done(s, 'post')) || (x.key === 'post' && done(s, 'book'));
        // What became of somebody who was still sitting there last night is the first thing to be told in the morning.
        say(s, ctx, `gets-${x.key}`, x.key in STORY ? (second ? 14 : 16) : ctx.habit === 0 ? ASKED : x.seen && !watched(ctx) ? 15 : 8, { who: x.name, ...(ctx.habit === 0 && pays.length > 0 && !(x.key in STORY) && { pays: sayBoth(pays) }) }, undefined, () => ({ ...so.last(s, ctx, x), ...(x.said && { sat: x.said.way }) }));
        s.before[x.key] = { who: x.name, how: 'got' };
        if (x.key === 'home') ctx.first('place', 'under');
        if (x.key === 'book' || x.key === 'post') {
          const other = s.sitters.find((y) => y.key === (x.key === 'book' ? 'post' : 'book'));
          if (other) {
            s.sitters.splice(s.sitters.indexOf(other), 1);
            ctx.first('failure', 'offended');
            ctx.tell('offended', 8, { who: other.name });
          }
        }
        ready(s, ctx);
        return true;
      },
    },
    wave: {
      say: 'wave {who} on', light: true,
      called: ({ who = '' }) => `wave ${who === '@it' ? 'the one it is about' : who.startsWith('@has-') ? `whoever brings ${GOODS[who.slice(5) as Kind]?.say ?? 'nothing'}` : 'somebody'} on`,
      slots: [{
        name: 'who',
        options: (s, forHabit) => (forHabit
          ? [{ value: '@it', say: 'the one it is about' }, { value: '@has-', say: 'whoever brings nothing' }, ...kinds(s).map((k) => ({ value: `@has-${k.value}`, say: `whoever brings ${k.say}` }))]
          : s.guests.map((g) => ({ value: `g${g.id}`, say: g.name }))),
      }],
      can: (s, args, ctx) => (done(s, 'waved') || s.guests.length === STANDING) && s.guests.some((g) => reaches(args.who ?? '', g, ctx)),
      because: (s, args, ctx) => (s.guests.some((g) => reaches(args.who ?? '', g, ctx)) ? 'there was still room for more of them at the table' : notThere(s, args.who ?? '', ctx)),
      act(s, args, ctx) {
        const g = s.guests.find((x) => reaches(args.who ?? '', x, ctx))!;
        s.past.waved ??= s.seen;
        s.guests.splice(s.guests.indexOf(g), 1);
        const stays = went(s, ctx, g);
        // Whoever is sent away without what they came with has something to tell.
        if (!g.yours) s.word -= s.word >> (stays || (g.want === 'any' && g.because === '') ? 5 : 7);
        keepLast(s.went, g.name);
        if (stays) leavesBehind(s, ctx, g);
        else ctx.tell('waved', 1, { who: g.name });
        if (stays) ready(s, ctx);
        return true;
      },
    },
    stow: {
      say: 'put {what} under the table', light: true, needs: hasRoom,
      called: ({ what = '' }) => (what === '@up' ? 'bring up whatever is under the table' : `put ${GOODS[what as Kind]?.say ?? 'something'} under the table`),
      slots: [{
        name: 'what',
        options: (s, forHabit) => (done(s, 'home') ? [
          ...(forHabit ? kinds(s) : lying(s).map((k) => ({ value: k, say: GOODS[k].say }))),
          { value: '@up', say: 'nothing, and bring up whatever is' },
        ] : []),
      }],
      can: (s, args, ctx) => done(s, 'home') && stowable(s, args.what ?? '') >= 0 && !(ctx.habit !== 0 && (s.under?.mine || justGot(s, s.under))) && !held(s, ctx).includes(stowable(s, args.what ?? '')),
      because: (s, { what = '' }, ctx) => (!done(s, 'home') ? 'somebody lived under the table' : held(s, ctx).includes(stowable(s, what)) ? upTo(s, stowable(s, what)) : s.under?.mine || justGot(s, s.under) ? UP_TO_YOU : what !== '@up' ? lacks(what) : s.under ? 'no place on the table was empty' : 'there was nothing under the table'),
      touches: (s, { what = '' }) => [...(what !== '@up' ? [{ what, say: 'put it under the table' }] : []), ...(s.under && s.under.kind !== what ? [{ what: s.under.kind, say: 'brought it up from under the table' }] : [])],
      act(s, args, ctx) {
        const place = stowable(s, args.what ?? '');
        const [down, up] = [s.table[place] ?? null, s.under];
        // What a hand is on it stays on, wherever it lies.
        const moved = (t: Thing | null): Thing | null => t && { kind: t.kind, since: s.n, ...(t.mine && { mine: true as const }), ...(ctx.habit === 0 && { gift: true as const }) };
        [s.table[place], s.under] = [moved(up), moved(down)];
        if (down?.kind === 'goat' && ctx.first('rule', 'goatunder')) ctx.tell('goatunder', 9);
        ready(s, ctx);
        return true;
      },
    },
    hold: {
      say: 'keep {what} from your habits', light: true, needs: canHold, called: ({ what = '' }) => `keep ${GOODS[what as Kind]?.say ?? 'something'}`,
      slots: [{ name: 'what', options: (s, forHabit) => (!done(s, 'hold') ? [] : (forHabit ? kinds(s) : lying(s).filter((k) => lies(s, k, false)).map((k) => ({ value: k, say: GOODS[k].say })))) }],
      can: (s, { what = '' }) => done(s, 'hold') && lies(s, what, false),
      because: (s, { what = '' }) => (!done(s, 'hold') ? 'nothing had ever been taken from under your hand yet' : has(s, what as Kind) ? 'your hand was on it already' : lacks(what)),
      touches: (_, { what = '' }) => [{ what, say: 'kept it for you' }],
      act: (s, { what = '' }, ctx) => (lays(s, ctx, what, true), true),
    },
    loose: {
      say: 'let your habits have {what}', light: true, needs: canHold, called: ({ what = '' }) => `let go of ${GOODS[what as Kind]?.say ?? 'something'}`,
      slots: [{ name: 'what', options: (s, forHabit) => (!done(s, 'hold') ? [] : (forHabit ? kinds(s) : lying(s).filter((k) => lies(s, k, true)).map((k) => ({ value: k, say: GOODS[k].say })))) }],
      can: (s, { what = '' }) => lies(s, what, true),
      because: (s, { what = '' }) => (has(s, what as Kind) ? 'nobody’s hand was on it' : lacks(what)),
      touches: (_, { what = '' }) => [{ what, say: 'let go of it' }],
      act: (s, { what = '' }, ctx) => (lays(s, ctx, what, false), true),
    },
    cry: {
      say: 'call out for those who {how} {what}', chore: 'shouting', answers: 'hoarse', needs: hasVoice,
      called: ({ how, what }) => `${how === 'bring' ? 'call for' : 'offer'} ${QUALITY_SAY[what as Quality] ?? 'something'}`,
      slots: [{ name: 'how', options: (s) => (done(s, 'voice') ? [{ value: 'want', say: 'want' }, { value: 'bring', say: 'bring' }] : []) }, { name: 'what', options: (s) => (done(s, 'voice') ? QUALITIES.map((q) => ({ value: q, say: QUALITY_SAY[q] })) : []) }],
      can: (s, args, ctx) => done(s, 'voice') && QUALITIES.includes(args.what as Quality) && (args.how === 'bring' || args.how === 'want') && !doubted(s, args.what ?? '') && !(ctx.habit !== 0 && calling(s))
        && !(s.cries > 0 && s.cry === args.what && s.how === args.how),
      because: (s, args) => (!done(s, 'voice') ? 'you had no voice for it' : calling(s) ? 'you were calling out something yourself' : doubted(s, args.what ?? '') ? 'nobody believed that call any more' : 'you were calling that already'),
      touches: (_, { how, what }) => [{ what: 'cry', say: `called out for those who ${how === 'bring' ? 'bring' : 'want'} ${QUALITY_SAY[what as Quality] ?? 'something'}` }],
      act(s, args, ctx) {
        if (ctx.habit !== 0 && s.by === 0 && s.cry !== '' && watched(ctx)) tell(s, ctx, 'cried-over', 12, { what: sayWant(s.cry), ...yes({ brings: s.how === 'bring' }) });
        s.cry = args.what as Quality;
        s.how = args.how as Bazaar['how'];
        s.cries = 6;
        s.by = ctx.habit;
        if (s.how === 'bring' && ctx.first('rule', 'called')) ctx.tell('called', 9, { what: QUALITY_SAY[s.cry] });
        else ctx.tell('cried', 1);
        return s.table.some((t) => t && (s.how === 'bring' ? useful(s, t.kind) : fits(s, t.kind, s.cry as Quality)));
      },
    },
    turn: {
      say: 'turn the post towards {road}', chore: 'turning the post', answers: 'shut', needs: hasPost,
      called: ({ road }) => `the post to ${ROAD_SAY[road as Road] ?? 'nowhere'}`,
      slots: [{ name: 'road', options: (s) => (done(s, 'post') ? s.roads.map((r) => ({ value: r, say: ROAD_SAY[r] })) : []) }],
      can: (s, args) => done(s, 'post') && s.roads.includes(args.road as Road) && s.post !== args.road,
      because: (s, args) => (!done(s, 'post') ? 'there was no post' : s.post === args.road ? 'the post pointed there already' : 'nobody knew of such a road yet'),
      touches: (_, { road }) => [{ what: 'post', say: `turned it to ${ROAD_SAY[road as Road] ?? 'nowhere'}` }],
      act(s, args, ctx) {
        s.post = args.road as Road;
        if (s.post === s.shut) ctx.tell('nowhere', 5);
        return s.post !== s.shut;
      },
    },
    drop: {
      say: 'leave {what} on the road', light: true, called: ({ what = '' }) => `leave ${GIVES[what]?.say ?? GOODS[what as Kind]?.say ?? 'something'} on the road`,
      slots: [{ name: 'what', options: (s, forHabit) => (roadside(s) ? forHabit ? [...meanings(s, 'drop'), ...kinds(s)] : lying(s).map((k) => ({ value: k, say: GOODS[k].say })) : []) }],
      can: (s, args, ctx) => roadside(s) && leavable(s, args.what, ctx) >= 0,
      because(s, { what = '' }, ctx) {
        if (!roadside(s)) return 'you had not thought of the road yet';
        const place = s.table.findIndex((t, i) => t && isMeant(s, what, i, ctx));
        return place >= 0 ? upTo(s, place) : noneSuch(s, what);
      },
      touches(s, { what = '' }, ctx) {
        const place = leavable(s, what, ctx);
        return what in GOODS || place >= 0 ? [{ what: what in GOODS ? what : s.table[place]!.kind, say: 'left it on the road' }] : [];
      },
      act(s, args, ctx) {
        leftLying(s, ctx, leavable(s, args.what, ctx));
        ready(s, ctx);
        return true;
      },
    },
    remind: {
      say: 'remind {who} of what they owe', light: true, needs: hasBook, called: ({ who }) => `remind ${who === '@any' ? 'whoever has owed you longest' : 'somebody'} of what they owe`,
      slots: [{ name: 'who', options: (s, forHabit) => (!done(s, 'book') ? [] : forHabit ? [{ value: '@any', say: 'whoever has owed you longest' }] : debtors(s).map((d) => ({ value: `d${d.id}`, say: d.name }))) }],
      can: (s, args) => done(s, 'book') && debtors(s).some((d) => args.who === '@any' || args.who === `d${d.id}`),
      because: (s) => (!done(s, 'book') ? 'nobody had written down who owed you' : s.due.some((d) => d.owes !== '') ? 'whoever owed you had set out already' : 'nobody owed you anything'),
      act(s, args) {
        const d = debtors(s).find((x) => args.who === '@any' || args.who === `d${x.id}`)!;
        [d.at, d.pressed] = [s.n + 1, true];
        return true;
      },
    },
    pick: {
      say: 'take {what} from what the caravan left', handOnly: true, light: true, needs: (s) => s.caravan.length > 0,
      slots: [{ name: 'what', options: (s) => s.caravan.map((k) => ({ value: k, say: GOODS[k].say })) }],
      can: (s, args) => free(s) > 0 && s.caravan.includes(args.what as Kind),
      act(s, args, ctx) {
        const left = s.caravan.filter((k) => k !== args.what);
        s.caravan = [];
        gets(s, ctx, args.what as Kind);
        ctx.tell('picked', 5, { what: GOODS[args.what as Kind].say, left: left.map((k) => GOODS[k].say).join(' and ') });
        ready(s, ctx);
        return true;
      },
    },
    across: {
      say: 'carry {what} across the road', needs: hasOver, chore: 'going across the road', answers: 'card', about: ['across', 'over-use'],
      called: ({ what = '' }) => `carry ${GOODS[what as Kind]?.say ?? 'whatever they ask for'} across the road`,
      slots: [{
        name: 'what',
        options: (s, forHabit) => (forHabit ? [{ value: '@card', say: 'whatever their card asks for' }, ...kinds(s)]
          : !s.over || s.over.asks || s.over.told === 'gone' ? [] : lying(s).map((k) => ({ value: k, say: GOODS[k].say }))),
      }],
      fits: (s, args) => (s.over?.card.takes === 'any' || s.over?.card.takes === args.what ? ['what=@card'] : []),
      can: (s, args, ctx) => carries(s, args.what ?? '', (i) => kept(s, i)) >= 0 && !held(s, ctx).includes(carries(s, args.what ?? '', (i) => kept(s, i))),
      because(s, { what = '' }, ctx) {
        if (held(s, ctx).includes(carries(s, what, (i) => kept(s, i)))) return upTo(s, carries(s, what, (i) => kept(s, i)));
        if (!s.over || s.over.told === 'gone' || s.over.step === 0) return 'there was no table across the road';
        if (s.over.asks) return 'they were waiting over there to hear what was to become of the table';
        const { takes } = s.over.card;
        return what !== '@card' ? lacks(what) : takes === 'any' ? 'there was nothing on the table to spare for it' : `their card asked for ${GOODS[takes].say}, and there was none on the table`;
      },
      act(s, args, ctx) {
        const place = carries(s, args.what ?? '', (i) => kept(s, i));
        const thing = s.table[place]!;
        const good = carry(s, ctx, place, lacking(s, s.over!.card.gives));
        if (ctx.habit !== 0 && good) gives(s, ctx, thing, { who: 'whoever keeps the other table', id: -1, paid: [s.over!.card.gives] });
        ready(s, ctx);
        return good;
      },
    },
    pin: {
      say: 'pin up {card} across the road', needs: hasOver, chore: 'changing the card across the road', answers: 'idle', starts: () => ({ card: '@last' }),
      called: ({ card = '' }) => `pin up ${PINS[card] ?? 'another card'}`,
      slots: [{
        name: 'card',
        options: (s, forHabit) => [
          ...(forHabit ? Object.entries(PINS).map(([value, say]) => ({ value, say })) : []), ...choice(s).map((c) => ({ value: cardKey(c), say: `“${sayCard(c)}”` })),
        ],
      }],
      fits: (s, args, ctx) => Object.keys(PINS).filter((k) => { const c = pins(s, ctx, k); return c && cardKey(c) === args.card; }).map((k) => `card=${k}`),
      can: (s, args, ctx) => pins(s, ctx, args.card ?? '') !== undefined,
      because: (s, { card = '' }) => (!s.over || s.over.told === 'gone' ? 'there was no card across the road' : s.over.told !== 'stays' ? 'the card across the road was not yours to change' : s.n <= s.over.put ? 'the card there had only just gone up'
        : card === '@old' && choice(s).length === 0 ? 'there was no other card' : card === '@last' && !s.deals.some((d) => d.got.length > 0) ? 'nothing had been swapped that could go on a card' : 'that card was up already'),
      touches: (s, { card = '' }, ctx) => { const c = pins(s, ctx, card); return c ? [{ what: 'card', say: `pinned up “${sayCard(c)}”` }] : []; },
      act: (s, args, ctx) => (settles(s, ctx, 'pin', pins(s, ctx, args.card ?? '')), true),
    },
    ...Object.fromEntries(([['fold', 'old', 'fold up the other table'], ['reach', 'mirror', 'put out your hand'], ['curtain', 'mirror', 'hang a cloth in between']] as const)
      .map(([key, cast, say]): [string, DeedSpec<Bazaar>] => [key, {
        say, handOnly: true, light: true, needs: isAsked, can: (s) => !!s.over?.asks && s.over.cast === cast, act: (s, _, ctx) => (settles(s, ctx, key), true),
      }])),
    look: {
      say: 'look up the road', answers: 'dust', handOnly: true, light: true, needs: (s) => s.waits !== '',
      can: (s) => s.waits !== '',
      act(s, _, ctx) {
        lookUp(s, ctx);
        return true;
      },
    },
    follow: {
      say: 'follow the wet footprints', handOnly: true, light: true, needs: isFollowed,
      can: (s, _, ctx) => done(s, 'jar3') && !ctx.folded,
      act(_, __, ctx) {
        ctx.tell('followed', 20);
        ctx.crack();
        return true;
      },
    },
    ...napDeeds,
    ...saleDeeds,
    ...signDeeds,
    ...snatchDeeds(ready),
    ...storyDeeds(ready),
    ...bendDeeds((s, ctx, kind, who) => { puts(s, ctx, kind, room(s), who); ready(s, ctx); }, (s, ctx) => present(s, ctx, 97)),
  }),

  waits(s, ctx) {
    const beat = ctx.folded && !ctx.looked ? FOLDED : BEAT;
    const all: Waiting[] = s.sitters.filter((x) => x.till > 0 && complete(s, x)).map((x) => {
      const within = Math.max(1, x.till - s.n) * beat;
      return { key: `s${x.id}`, say: 'Somebody has all they came for', left: minutes(within), within };
    });
    const free = s.sale && closes(s.sale, ctx.now - (s.last ?? ctx.now));
    if (free) all.push({ key: `sale${s.sales.held}`, say: 'Three stools', ...free, want: 'stool' });
    const back = returnable(s, ctx.now);
    if (back !== undefined) all.push({ key: `lost${s.snatch!.when}`, say: `Somebody has ${GOODS[s.snatch!.kind].say} of yours`, left: minutes(back), within: back });
    if (s.signs.aim === '' && s.signs.offer.length > 0) all.push({ key: `sign${s.signs.held}`, say: 'The painter waits for a word', at: 'signs' });
    return all;
  },

  gives: {
    saving,
    wakeful: (s) => awake(s)?.put === false,
    wanted: (s) => (s.cries > 0 && s.how === 'want' && s.cry !== '' ? s.cry : s.rage !== '' ? GOODS[s.rage].is[0]! : 'food'),
    word: (s) => s.word,
    goat: (s) => has(s, 'goat') || s.under?.kind === 'goat' || s.guests.some((g) => g.has === 'goat'),
  },

  // What lies on the table is there to be given away, and habits have done so within minutes.
  stands: {
    by: ['turn', 'pin'],
    read: (s) => ({ ...(s.post !== '' && { post: s.post }), ...(s.over && s.over.told !== 'gone' && { card: JSON.stringify(s.over.card) }) }),
    back(s, { post, card }) {
      if (post !== undefined) s.post = post as Bazaar['post'];
      if (card && s.over) s.over.card = JSON.parse(card) as Card;
    },
    say: (s, { post, card }) => [post !== undefined && `turned the post to ${s.post === '' ? 'nowhere' : ROAD_SAY[s.post]}`, card !== undefined && s.over && `pinned up “${sayCard(s.over.card)}” across the road`].filter(Boolean).join(' and '),
  },

  chosen: (s) => [...hung(s), ...painted(s), ...famous(s)],

  // What is painted over the table is there for good.
  settled: (then, now) => (then.signs.up.join() === now.signs.up.join() ? undefined : { ...then, signs: { ...then.signs, up: now.signs.up } }),

  tasks,

  fares: {
    by: 'what was said of the table',
    parts: (s) => [{ key: 'word', n: s.word }],
    words: { word: ['more good said of the table', 'less good said of the table'] },
    say: (mean) => (mean < 200 ? 'The road went past, mostly.' : mean < 450 ? 'Some of them got what they came for.'
      : mean < 700 ? 'People spoke well of the table, on the whole.' : 'They came a long way round to stop at the table.'),
  },

  tales: paying(told({ ...tales, ...napTales, ...saleTales, ...signTales, ...snatchTales, ...lostTales, ...parcelTales, ...storyTales, ...yoursTales, ...bendTales })),
};
