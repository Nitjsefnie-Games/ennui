import type { Args, Ctx, Option, Part, Pastime, TaleData, Touch } from '../../core/types.ts';
import {
  CHECKS, DEEP, fight, MIDDLE, OURS, WIDE,
  type Act, type Check, type Kept, type Order, type Post, type Result, type Told, type Turn,
} from './fight.ts';
import { attend, newVoice, type Voice } from '../tongue.ts';
import { backAgain, boreDeeds, type Listener, occurs } from './bore.ts';
import { counted, taking, visit } from './occasion.ts';
import { asks, foes, invites, laid, lateSupper, noSupper, own, ponders, served, settledAs, supperDeeds, type Supper } from './supper.ts';
import { causeOf } from './cause.ts';
import { folkIn, isKeep, isSeen, has, KEEP_NAME, keepOf, keptOn, makeRoom, pairKey, strength, twoIn } from './keeps.ts';
import { askable, paired, pairDue } from './pair.ts';
import { studied, studyDue } from './study.ts';
import { MEND, tales } from './tales.ts';
import { tasks } from './tasks.ts';
import { ASKED, tell, told } from './tongue.ts';
import { content, granted, reconsider, wishDeeds, type Kept as Keeping, type Wishes } from './wishes.ts';
import { comes, due, endings, flipped, turned, went, type Twin } from './twin.ts';
import { ACT_SAY, BANNER_SAY, BANNERS, BENT_SAY, CHECK_SAY, CHECK_SHORT, isBand, isMade, NAMES, SIDES, THEY_ASK, THING_SAY, THINGS, type Banner, type Thing } from './words.ts';

/** Seconds without anybody there after which nothing new is shown: it waits for somebody to show it to. */
const ALONE = 30;
/** Seconds of company after which the story may go on, and raids there have to be in between. */
const GAP = 160;
/** And before the second band, which is what shows that there is more to this than one. */
const SOON = 60;
/** By then it comes whatever has become of the first. */
const EARLY = 150;
const BETWEEN = 2;
/** Somebody else comes up to help once the first band has been sent home, or has got in so often, and for so long, that one cannot look on any more. */
const PITY = 10;
const LONGEST = 900;
/** Seconds between two raids with somebody there, with nobody there, and once it has folded and nobody looks. */
const LULL = 20;
const LONG = 2400;
const RARE = 14_400;
/** How many of a hundred line-ups thrown together should be enough for the other light. */
const EVEN = 6;
/** Seconds without anybody there after which it is hardly worth their while. */
const FORGOTTEN = 8 * 86_400;
/** Seconds of quiet that are noticed. */
const QUIET = 8;
/** Seconds they stand at the edge of the light before they come by themselves. */
const PATIENCE = 50;
/** What they ask of whoever is looking is there to be read, and waits that long for a hand, whatever the habits say. */
const READING = 600;
/** Whoever has thought about it for some evenings gives others time to think as well. */
const patience = (s: Skirmish, ctx: Ctx) => (s.asks && ctx.looked ? READING : s.banner === 'spectacles' ? PLAN : PATIENCE);
/** And once a habit has seen to it. */
const READY = 3;
/** Times one card has stood people somewhere before a band knows which night it is going to call, and raids after which that is forgotten. */
const WISE = 50;
const FORGET = 40;
/** Wins running after which a band stops trying, and one more where it has met the very same line-up so many times by now: it could walk through that asleep, and does. Where nearly everybody gets in anyway, or one of them only stands about by now, nobody makes that effort, or a line-up that is left alone would be ruined and not worn. */
const PROUD = 2;
const OFTEN = 4;
const SOME = 2;
const proud = (s: Skirmish, clan: Clan): number => {
  const easily = s.recent.filter(Boolean).length < SOME;
  const idle = idling(clan);
  // With nobody there, whoever does not try any more and walks past a night that a card has called does not come twice for that.
  if (s.alone > 0 && easily && idle >= 0 && clan.card !== '') return 1;
  return PROUD + Number(!easily && idle < 1 && Object.values(clan.met).some(({ n, at }) => n >= OFTEN && at === clan.past?.id));
};
/** Fights they try out before they come back, with somebody there and with nobody: a line-up that they have hardly seen is a riddle to them. */
const TRIES = 16;
const FEW = 1;
/** One more for so many times that they have met it, and one for so many times that a card has answered them, up to so many: what nobody ever changes has to go on getting worse. */
const MET = 2;
const WORN = 7;
const KNOWING = 24;
/** Raids with nobody there after which somebody of theirs goes home, and somebody else stands there. */
const SHIFT = 36;
/** Less light than this shows nobody at the edge of it. */
const DIM = 200;
/** Raids that count for how things are going. */
const LATELY = 4;
/** Seconds after a change by hand in which no habit touches anything. The world gives it a lull longer. */
export const BUSY = 30;
/** Seconds an old visit that somebody has opened holds everybody off, unless a hand moves again. */
const PLAN = 180;
/** Nights that come to mind, and nights that a habit can still call. */
const KNOWN = 8;
/** Nights that are remembered. */
const KEEP = 24;

export interface Person {
  name: string;
  /** A temper, or what it is if it is nobody at all. */
  trait: string;
  /** Has slept in, and does what the card says. */
  rested: boolean;
}
/** Where somebody stands, and what they have been told. Whoever is not `on` sits by the wall. */
export interface Spot {
  on: boolean;
  x: number;
  y: number;
  order: Order;
}
export interface Foe {
  x: number;
  y: number;
  order: Order;
  /** Somebody has stood next to this one and got up again, and knows the card. */
  read: boolean;
  /** Counts for two when it comes to shoving. */
  large?: boolean;
  /** Whose it is, where people of several bands have come as one. */
  of?: Banner;
}
export interface Night {
  id: number;
  /** Completes “as on …”. */
  name: string;
  line: Spot[];
  /** The raid it was last of use in. */
  used: number;
  /** Whom it sent home, or was thought of for. */
  banner: Banner | '';
}
/** How often something has happened without a long break, and in which raid it last did. */
export interface Use {
  n: number;
  at: number;
}
export interface Clan {
  banner: Banner;
  line: Foe[];
  /** How they stood the last time they came. */
  was: string;
  /** The line-up that sent them home last, and the one before that, by night. */
  beaten: number[];
  /** How often they have met each night, and in which raid they last did. */
  met: Record<string, Use>;
  /** How often they have won running, and how they stood when they last did not. */
  wins: number;
  easy: Foe[];
  /** The night that a habit called on their last visit, as its card says it, if one did. */
  card: string;
  /** How often they have put the candle out, and how often they went home without, since anybody has counted, and which of the two it was the last time. */
  out: number;
  home: number;
  last: 'in' | 'home' | '';
  /** Their last visit, to be gone through again. */
  past: Past | null;
}
/** A fight that can be gone through again. */
export interface Past {
  id: number;
  banner: Banner;
  ours: Spot[];
  people: Person[];
  theirs: Foe[];
  taken: Partial<Record<Thing, Banner>>;
  far: boolean;
  /** They stood as ours did, in this part of their story, and would have stood otherwise if ours had. */
  now?: number;
  /** They got in because they had thought of something: as they came the time before, they would have been kept out. */
  anew?: true;
  result: Result;
}
export interface Skirmish {
  people: Person[];
  line: Spot[];
  nights: Night[];
  clans: Clan[];
  phase: 'quiet' | 'edge' | 'fight';
  /** Whose banner is at the edge of the light, or was there last. */
  banner: Banner;
  /** When the present phase is over. */
  until: number;
  /** Whose visit was the last to end, or is going on. */
  latest: Banner | '';
  acts: Act[];
  checks: Check[];
  taken: Partial<Record<Thing, Banner>>;
  /** How the last few raids ended, newest first. */
  recent: boolean[];
  raids: number;
  /** Seconds somebody has been there, and what the count was when the story last went on. */
  time: number;
  news: number;
  /** How far the story has gone, and in which raid it last went on. */
  step: number;
  since: number;
  /** Raids since somebody was last here, and in how many of them they got in. */
  alone: number;
  lost: number;
  /** They have only come because somebody was looking, and leave the candle as it was. */
  idle: boolean;
  /** Somebody who would like to stand here too. */
  offer: Person | null;
  /** The one of theirs who has not gone home wears a hat of yours, and reads their cards out. */
  reader: boolean;
  /** They have only come to look. */
  look: boolean;
  /** An order may have a second if. */
  also: boolean;
  /** The bands still to come in the one night they were all asked for, and how many of them were kept out. */
  rush: Banner[];
  kept: number;
  /** How often they were asked. Below 0 it has occurred to nobody yet. */
  asked: number;
  /** Somebody has noticed how quiet it is. */
  noticed: boolean;
  /** The candle was too low to see whose banner it is. */
  dark: boolean;
  nextNight: number;
  /** When a hand last changed how they stand. It lies ahead while somebody goes through an old visit. */
  hand: number;
  /** Whose old visit that is. */
  plan: Banner | null;
  /** How everybody stood when a hand last changed it, so that no habit can lose what was being worked out. */
  draft: Spot[] | null;
  /** The last of those that was enough for whom it was worked out. */
  held: Spot[] | null;
  /** How a hand last had everybody stand for each band that has not come since, a night that it called included. Where that keeps them out it stands for their next visit, whatever a habit says. */
  mine: Partial<Record<Banner, Spot[]>> | null;
  /** How often each card of a habit has stood everybody somewhere, by the night it calls, or has changed something about how they stood, by `+` and what it does. */
  uses: Record<string, Use>;
  /** A habit has seen to it, and they are about to come. Or they have come, and how it ends was known before. */
  ready: boolean;
  /** Whoever is at the edge of the light has a question for the player, and no hand has done anything about it yet. */
  asks: boolean;
  /** When the habits were last told of whoever is at the edge of the light. */
  rang: number;
  /** Their candle has gone out, and been lit again. */
  relit: boolean;
  /** Those who come in a later life and stand as ours do. */
  twin: Twin | null;
  voice: Voice;
  /** Who took each thing the last time, who was the last to end up in the candle, and how many were kept out the last time that all of them were asked, or -1. */
  took: Partial<Record<Thing, Banner>>;
  sat: string;
  withstood: number;
  /** The evening on which all of them are asked in. */
  supper: Supper;
  /** Whoever sits by the wall and hears about the player's life, and how many have, or -1 while nobody has thought of it. */
  listens: Listener | null;
  bores: number;
  /** What yours would like, and on how many evenings all of them have had it. Nothing until it has occurred to somebody that they could be asked. */
  wishes: Wishes | null;
  wished: number | null;
  /** Yours have been asked at least once what they would like, whatever they said to it. */
  heeded?: true;
}

const order = (check: Check, then: Act, otherwise: Act): Order => ({ if: check, do: then, else: otherwise });
const foe = (x: number, y: number, o: Order): Foe => ({ x, y, order: o, read: false });

/** The first who come wear their card where everybody can read it. */
const plain = (x: number, y: number): Foe => ({ ...foe(x, y, order('before', 'shove', 'step')), read: true });

/** Who comes when, and how they stand the first time. */
const COMING: readonly { banner: Banner; line: readonly Foe[]; knows: readonly Act[]; asks: readonly Check[] }[] = [
  { banner: 'onion', line: [plain(2, 0)], knows: ['shove', 'step'], asks: ['before'] },
  {
    banner: 'boot', knows: ['throw', 'step'], asks: ['first', 'before'],
    line: [foe(2, 0, order('first', 'throw', 'step')), foe(3, 1, order('before', 'throw', 'step'))],
  },
  {
    banner: 'ladle', knows: ['hold', 'shove', 'step'], asks: ['near', 'before'],
    line: [foe(0, 0, order('before', 'hold', 'step')), foe(2, 1, order('before', 'shove', 'step')), foe(2, 0, order('before', 'shove', 'step'))],
  },
  {
    banner: 'goose', knows: ['swap', 'left', 'right', 'step', 'shove'], asks: ['pushed', 'beside', 'before'],
    line: [
      foe(4, 1, order('beside', 'right', 'step')), foe(0, 1, order('before', 'swap', 'step')), foe(2, 1, order('pushed', 'shove', 'step')),
      foe(2, 0, order('before', 'right', 'step')),
    ],
  },
  {
    banner: 'pillow', knows: ['lie', 'help', 'step', 'shove', 'hold'], asks: ['down', 'friend', 'near', 'before'],
    line: [
      foe(3, 1, order('near', 'lie', 'step')), foe(2, 1, order('before', 'shove', 'step')), foe(4, 0, order('down', 'help', 'step')),
      foe(0, 1, order('before', 'hold', 'step')), foe(2, 0, order('before', 'step', 'step')),
    ],
  },
];
/** What they take, and how far the story has to be before they think of it. */
const NOT_YET: Record<Thing, number> = { shoes: 0, soup: 2, door: 4, goat: 0 };
/** What the story brings, in this order. */
const STORY = ['pair', 'boot', 'third', 'ladle', 'fourth', 'goose', 'also', 'fifth', 'pillow', 'large', 'goat', 'look', 'rush', 'offer', 'stays', 'light'] as const;
/** The tempers that suit each newcomer best. */
const JOINING: Partial<Record<(typeof STORY)[number], readonly string[]>> = {
  pair: ['sings', 'counts', 'tells', 'looks'], third: ['afraid'], fourth: ['stubborn', 'gentle'], fifth: ['restless', 'why', 'thrifty', 'hungry'],
};

/** The seats of those who stand, in the order in which they act. */
export const seatsOf = (people: readonly Person[], line: readonly Spot[], taken: Past['taken']): number[] =>
  line.flatMap((x, i) => (x.on && fights(people[i]!, taken) ? [i] : []));
const fights = ({ trait }: Person, taken: Past['taken']): boolean => !(trait === 'goat' && taken.goat) && !isKeep(trait);
export const crew = (people: readonly Person[], line: readonly Spot[], taken: Past['taken']): Post[] =>
  line.flatMap(({ on, x, y, order: o }, i) => {
    const it = people[i]!;
    const { trait, rested } = it;
    // Fed, the hungry are like anybody else.
    return on && fights(it, taken) ? [{ x, y, order: o, bent: rested || (trait === 'hungry' && !taken.soup) ? '' : trait === 'aunt' ? 'large' : trait === 'guest' ? '' : trait, shoes: taken.shoes ? 1 : 2 }] : [];
  });
/** Theirs, and the goat, if they have it. Without a door, the last of them comes in where it was, unless somebody stands there. */
function band(line: readonly Foe[], banner: Banner, taken: Past['taken'], ours: readonly Post[], kept?: Kept): Post[] {
  const all = line.map(({ x, y, order: o, large }) => ({ x, y, order: o, bent: large ? 'large' : '', shoes: 2 }));
  const last = all.at(-1)!;
  if (taken.door && banner !== 'light' && all.length > 1 && ![...ours, ...(kept ? [kept] : [])].some((p) => p.x === WIDE - 1 && p.y === DEEP - 1)) [last.x, last.y] = [WIDE - 1, DEEP - 1];
  if (taken.goat !== banner) return all;
  const c = [2, 7, 1, 3, 6, 8, 0, 4, 5, 9].find((k) => !all.some((f) => f.y * WIDE + f.x === k))!;
  return [...all, { x: c % WIDE, y: Math.floor(c / WIDE), order: order('always', 'wait', 'wait'), bent: 'goat', shoes: 0 }];
}
/** Goes through a fight, as it is or as it might be. */
function meet(people: readonly Person[], line: readonly Spot[], theirs: readonly Foe[], banner: Banner, taken: Past['taken'], told?: Told): Result {
  const ours = crew(people, line, taken);
  // Nobody takes any of it along to the other light.
  const kept = banner === 'light' ? undefined : keptOn(people, line);
  return fight(ours, band(theirs, banner, taken, ours, kept), banner === 'light', told, kept);
}

/** Goes through a fight again, as it was or with somebody standing otherwise. */
export function tellAgain(p: Past, line: readonly Spot[] = p.ours, people: readonly Person[] = p.people): { result: Result; told: Told; seats: number[]; band: Post[]; foes: readonly Foe[] } {
  const told: Told = { turns: [], frames: [] };
  const foes = opposite(p, line, people);
  const result = meet(people, line, foes, p.banner, p.taken, told);
  return { result, told, seats: seatsOf(people, line, p.taken), band: band(foes, p.banner, p.taken, crew(people, line, p.taken), keptOn(people, line)), foes };
}
/** How they would have stood on that visit if ours had stood like this. */
const opposite = (p: Past, line: readonly Spot[], people: readonly Person[] = p.people): readonly Foe[] => (p.now === undefined ? p.theirs : turned(folkIn(people, line), p.now));

export const clanOf = (s: Skirmish, banner: Banner) => s.clans.find((c) => c.banner === banner);
export const lastOf = (s: Skirmish): Past | null => (s.latest === '' ? null : clanOf(s, s.latest)!.past);
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const times = (n: number) => ['never', 'once', 'twice'][n] ?? `${n} times`;
const isFar = (s: Skirmish) => s.banner === 'light';
const here = (ctx: Ctx) => ctx.now - ctx.here <= ALONE;
/** Whether they come only now and then: for a working part of something else, or for nobody. */
const seldom = (ctx: Ctx) => asleep(ctx) || ctx.now - ctx.here > FORGOTTEN;
const asleep = (ctx: Ctx) => ctx.folded && !ctx.looked;
const sameOrder = (a: Order, b: Order): boolean => a.if === b.if && a.do === b.do && a.else === b.else && a.if2 === b.if2 && a.do2 === b.do2;
/** Whether two bands stand the same, each with the same on their card. */
const sameStance = (a: readonly Foe[], b: readonly Foe[]): boolean => a.length === b.length
  && a.every((f, i) => { const g = b[i]!; return f.x === g.x && f.y === g.y && !f.large === !g.large && sameOrder(f.order, g.order); });
const WAITS: Order = { if: 'always', do: 'wait', else: 'wait' };
/** How many of a band that makes its old mistake again only stand there by now, or -1 where it stands in some other way. */
const idling = ({ line, easy }: Clan): number => {
  const n = line.findIndex((f) => sameOrder(f.order, WAITS));
  const idle = n < 0 ? 0 : line.length - n;
  return sameStance(line, idle === 0 ? easy : easy.map((f, i) => (i < easy.length - idle ? f : { ...f, order: WAITS }))) ? idle : -1;
};
export const shape = (line: readonly Foe[]) => line.map((f) => `${f.x}${f.y}`).sort().join();
export const same = (a: readonly Spot[], b: readonly Spot[]) =>
  a.every((p, i) => {
    const q = b[i];
    return q ? p.on === q.on && (!p.on || (p.x === q.x && p.y === q.y && sameOrder(p.order, q.order))) : !p.on;
  });
/** Whether a night says nothing of this one, who has been asked in or has come up to stand here since. */
const newer = (s: Skirmish, line: readonly Spot[], i: number): boolean => own(s.people[i]!.trait) || !line[i];
/** How everybody would stand if this night were called. Whoever was not there then stays where they are, or makes room. */
export function arranged(s: Skirmish, line: readonly Spot[]): Spot[] {
  const all = s.people.map((_, i) => { const spot = newer(s, line, i) ? s.line[i]! : line[i]!; return { ...spot, order: { ...spot.order } }; });
  s.people.forEach((_, i) => {
    const it = all[i]!;
    if (!newer(s, line, i) || !it.on || !all.some((q, k) => k !== i && q.on && q.x === it.x && q.y === it.y)) return;
    it.on = false;
    [it.x, it.y] = free(all);
    it.on = true;
  });
  return all;
}
/** Whether everybody who can be told something stands the same. Where the others are is no part of a night. */
function alike(s: Skirmish, a: readonly Spot[], b: readonly Spot[]): boolean {
  const [x, y] = [a, b].map((line) => line.filter((_, i) => !own(s.people[i]?.trait ?? ''))) as [Spot[], Spot[]];
  return same(x, y) && same(y, x);
}
/** The same of everybody who was there on that night, whoever has joined since. */
const within = (s: Skirmish, { line }: Night, ours: readonly Spot[]): boolean => alike(s, line, ours.slice(0, line.length));
/** Once more, or for the first time in a long while. */
const oftener = (old: Use | undefined, at: number): Use => ({ n: old && at - old.at < FORGET ? old.n + 1 : 1, at });
/** A card of a habit has had its say about how they stand. */
function wear(s: Skirmish, card: string) {
  s.uses[card] = oftener(s.uses[card], s.raids);
  for (const [key, use] of Object.entries(s.uses)) if (s.raids - use.at >= FORGET) delete s.uses[key];
}
const clone = (line: readonly Spot[]): Spot[] => line.map((p) => ({ ...p, order: { ...p.order } }));

/** Whether whoever is at the edge of the light does whatever ours do. */
const copies = (s: Skirmish) => s.banner === 'match' && s.twin?.cast === 'now';
const theirs = (s: Skirmish, ours: readonly Spot[] = s.line): Foe[] => {
  if (copies(s)) return turned(folkIn(s.people, ours), s.twin!.part);
  const { line } = clanOf(s, s.banner)!;
  return s.look ? line.map((f) => ({ ...f, order: order('always', 'wait', 'wait') })) : line;
};
/** The cards of whoever is at the edge of the light, as they are pinned on. */
export const cards = (s: Skirmish): readonly Foe[] => (copies(s) ? theirs(s) : clanOf(s, s.banner)!.line);
/** Everybody at the edge of the light, where they are going to start from. */
export const waiting = (s: Skirmish): Post[] => band(theirs(s), s.banner, s.taken, crew(s.people, s.line, s.taken), keptOn(s.people, s.line));
/** A visit as it would be if they came once more just so. What has been taken or has come back since makes a difference to that. */
export const onceMore = (s: Skirmish, p: Past): Past => ({ ...p, taken: s.taken });
/** How it would end if a band came once more as it did the last time. */
export const against = (s: Skirmish, p: Past, line: readonly Spot[] = s.line): boolean =>
  meet(s.people, line, opposite(p, line, s.people), p.banner, s.taken).held !== p.far;
/** Whether it is certain that a band comes the same way the next time: whoever has just got in does, until they stop trying or a card has mended it so often that they look for another way. */
export const certain = (s: Skirmish, clan: Clan): boolean => {
  const { banner, last, wins, line, past } = clan;
  // Somebody may have joined them since, or sat down here, or they may only have come to look.
  return last === 'in' && banner !== 'match' && !!past && !past.result.held && sameStance(line, past.theirs) && (isMade(banner) || (s.latest === banner && wins < proud(s, clan) && mended(s, s.raids - 1) < WORN));
};

/** How a hand has worked out that everybody is to stand when this band comes, unless that is no answer to it. */
export function worked(s: Skirmish, banner: Banner): readonly Spot[] | undefined {
  const line = s.mine?.[banner];
  if (line?.length !== s.line.length) return undefined;
  // Those who are there already may stand otherwise than the last time.
  if (s.phase === 'edge' && banner === s.banner) return trial(s, line).held !== isFar(s) ? line : undefined;
  const past = clanOf(s, banner)?.past;
  return !past || against(s, past, line) ? line : undefined;
}
/** How it would end if they came now. */
function trial(s: Skirmish, line = s.line): Result {
  return meet(s.people, line, theirs(s, line), s.banner, s.taken);
}

/** This place if nobody stands there, or else another. */
export function clothFor(line: readonly Spot[], x: number, y: number): [number, number] {
  return line.some((p) => p.on && p.x === x && p.y === y) ? free(line) : [x, y];
}
function free(line: readonly Spot[]): [number, number] {
  return open(line)[0] ?? [0, OURS];
}
/** Wherever nobody stands yet, what is in front first. */
export const open = (line: readonly Spot[]): [number, number][] => [3, 4, 5].flatMap((y) => [2, 1, 3, 0, 4].map((x): [number, number] => [x, y]))
  .filter(([x, y]) => !(x === MIDDLE && y === DEEP - 1) && !line.some((p) => p.on && p.x === x && p.y === y));

const tempers = (): string[] => Object.keys(BENT_SAY).filter((t) => t !== 'goat' && t !== 'stranger' && !own(t));
/** Somebody of the hamlet who is not here yet, of the best temper there is. */
function choose(s: Skirmish, ctx: Ctx, best: readonly string[]): Person {
  const taken = (name: string) => s.people.some((q) => q.name === name) || s.offer?.name === name;
  let folk = ctx.world<readonly Person[]>('people', []).filter((p) => p.trait in BENT_SAY && !taken(p.name));
  // Two of a temper are less to think about than one of each.
  const fresh = folk.filter((p) => !s.people.some((q) => q.trait === p.trait));
  if (fresh.length > 0) folk = fresh;
  const wanted = best.map((t) => folk.find((p) => p.trait === t)).find(Boolean) ?? folk[ctx.roll(1, Math.max(1, folk.length))];
  const spare = NAMES.filter((n) => !taken(n));
  return { ...(wanted ? { name: wanted.name, trait: wanted.trait } : { name: spare[ctx.roll(2, spare.length)]!, trait: best[0] ?? tempers()[ctx.roll(6, tempers().length)]! }), rested: false };
}
function join(s: Skirmish, who: Person) {
  s.people.push(who);
  // They come up to stand with the others, also where a hand has worked that out for the next visit.
  for (const line of [s.line, ...Object.values(s.mine ?? {})]) {
    const [x, y] = free(line);
    line.push({ on: true, x, y, order: order('before', 'wait', 'wait') });
  }
  return who;
}
/** Somebody else stands there from now on, with the same orders. */
function relieve(s: Skirmish, seat: number, who: Person): Person {
  const old = s.people[seat]!;
  s.people[seat] = who;
  return old;
}

/** Changes one thing about how they stand, out of what they know. */
function vary(s: Skirmish, ctx: Ctx, line: readonly Foe[], banner: Banner, salt: number): Foe[] {
  const { knows, asks } = COMING.find((c) => c.banner === banner) ?? { knows: [], asks: [] };
  const next = line.map((f) => ({ ...f }));
  const f = next[ctx.roll(salt, next.length)]!;
  const what = ctx.roll(salt + 1, s.also ? 6 : 5);
  const acts = [...new Set([...knows, ...s.acts])];
  const checks = [...new Set([...asks, ...s.checks])].filter((c) => c !== 'always');
  if (what === 0) f.order = { ...f.order, if: checks[ctx.roll(salt + 2, checks.length)]! };
  else if (what === 1) f.order = { ...f.order, do: acts[ctx.roll(salt + 2, acts.length)]! };
  else if (what === 2) f.order = { ...f.order, else: acts[ctx.roll(salt + 2, acts.length)]! };
  else if (what === 5) f.order = { ...f.order, if2: checks[ctx.roll(salt + 2, checks.length)]!, do2: acts[ctx.roll(salt + 3, acts.length)]! };
  else {
    const c = ctx.roll(salt + 2, WIDE * 2);
    const [x, y] = [c % WIDE, Math.floor(c / WIDE)];
    if (!next.some((g) => g.x === x && g.y === y)) [f.x, f.y] = [x, y];
  }
  if (f.order !== line[next.indexOf(f)]!.order) f.read = false;
  return next;
}

/** They try so many changes against how ours stand, and take the first that wins. Otherwise it returns the one that came closest. */
function practise(s: Skirmish, ctx: Ctx, clan: Clan, stood: readonly Spot[], tries: number): { won: boolean; best?: Foe[] } {
  let best: Foe[] | undefined;
  let close = 99;
  for (let i = 0; i < tries; i++) {
    let line = vary(s, ctx, clan.line, clan.banner, 100 + i * 8);
    if (i > tries / 2) line = vary(s, ctx, line, clan.banner, 104 + i * 8);
    const r = meet(s.people, stood, line, clan.banner, s.taken);
    if (!r.held) {
      clan.line = line;
      return { won: true };
    }
    if (r.close < close) [best, close] = [line, r.close];
  }
  return { won: false, ...(best && { best }) };
}

/** How often the card has had its say that changes something about how ours stand, if there is one. */
const mended = (s: Skirmish, since = 0): number => Math.max(0, ...Object.entries(s.uses).map(([card, { n, at }]) => (card.startsWith('+') && at >= since ? n : 0)));

/** Before they come back they try what they know against what beat them last, and bring what wins. */
function learn(s: Skirmish, ctx: Ctx, clan: Clan) {
  // A card that has always answered them the same way gives away what it will call next.
  const worn = s.uses[clan.card]?.n ?? 0;
  const foreseen = worn >= WISE ? nightOf(s, clan.card, clan) : undefined;
  const night = foreseen ?? s.nights.find((n) => n.id === clan.beaten[0]);
  if (!night) return;
  // Where a card keeps changing something they look at how that has left ours, and not at how those stood once.
  const mends = clan.card === '' ? mended(s) : 0;
  const stood = mends < WORN ? arranged(s, night.line) : s.line;
  if (foreseen) {
    ctx.first('failure', 'wise');
    tell(s, ctx, 'wise', 6, { banner: BANNER_SAY[clan.banner] }, 'edge');
  }
  // Whoever has joined since makes another night of it, which they may have met as well.
  const met = clan.met[(s.nights.find((n) => alike(s, n.line, stood)) ?? night).id]?.n ?? 0;
  const tries = Math.min(KNOWING, (here(ctx) ? TRIES : FEW) + Math.floor(met / MET) + Math.floor(Math.max(worn, mends) / WORN));
  const { won, best } = practise(s, ctx, clan, stood, tries);
  // The place of whoever sits by the wall is kept.
  if (!won && clan.line.length < strength(s) && s.listens?.banner !== clan.banner) {
    // Nothing they know is enough, so they bring a cousin.
    const open = [...Array(WIDE * 2).keys()].filter((c) => !clan.line.some((f) => f.y * WIDE + f.x === c));
    const c = open[ctx.roll(3, open.length)]!;
    clan.line = [...clan.line, foe(c % WIDE, Math.floor(c / WIDE), order('before', 'shove', 'step'))];
    tell(s, ctx, 'cousin', 5, { banner: BANNER_SAY[clan.banner] });
  } else if (best) clan.line = best;
}

/** Whoever has got in comes the same way again, unless a card has mended that so often that they count on it: then they look at what it has done, and come another way. */
function dodge(s: Skirmish, ctx: Ctx, clan: Clan) {
  const mends = mended(s, s.raids - 1);
  if (mends < WORN || !meet(s.people, s.line, clan.line, clan.banner, s.taken).held) return;
  if (practise(s, ctx, clan, s.line, Math.min(KNOWING, Math.floor(mends / WORN))).won) {
    ctx.first('failure', 'dodge');
    tell(s, ctx, 'dodge', 6, { banner: BANNER_SAY[clan.banner] }, 'edge');
  }
}

/** The last visit of everybody who has been here, but for the light over there. */
const visits = (s: Skirmish): Past[] => foes(s).flatMap((c) => (c.past && !c.past.far ? [c.past] : []));
const keeping = (s: Skirmish): Keeping => {
  const all = visits(s);
  return {
    all: all.length,
    of(line, least = 0) {
      let n = all.length;
      for (const p of all) if (!against(s, p, line) && --n < least) break;
      return n;
    },
  };
};

function add(s: Skirmish, ctx: Ctx, banner: Banner, quietly = false): Clan {
  const line = COMING.find((c) => c.banner === banner)?.line ?? [];
  const clan: Clan = { banner, line: line.map((f) => ({ ...f })), was: '', beaten: [], met: {}, wins: 0, easy: [], card: '', out: 0, home: 0, last: '', past: null };
  s.clans.push(clan);
  ctx.first('place', `banner-${banner}`);
  if (!quietly) ctx.tell(`new-${banner}`, 9);
  return clan;
}

/** How many of a hundred line-ups would be enough for two bands that come as one, or 0 where the one that is going to stand there is. */
function riddle(s: Skirmish, ctx: Ctx, line: readonly Foe[]): number {
  const ours = s.mine?.both?.length === s.line.length ? s.mine.both : s.line;
  return meet(s.people, ours, line, 'both', s.taken).held ? 0 : odds(s, ctx, line, 'both');
}
/** Two of these bands come as one, and as something that has to be thought about: whatever keeps them out at once they have heard of, and come a little otherwise. */
const pairUp = (s: Skirmish, ctx: Ctx, bands: readonly Clan[]): Clan | undefined => paired(s, ctx, bands, () => add(s, ctx, 'both', true), (line) => riddle(s, ctx, line), (line, k) => vary(s, ctx, line, 'both', 3000 + k * 8), EVEN);
/** Somebody has looked at how ours stand, and at how they stood when it was sent home, in case a habit goes back to that. */
function looksOn(s: Skirmish, ctx: Ctx, bands: readonly Clan[]): ReturnType<typeof studied> {
  const past = clanOf(s, 'spectacles')?.past;
  const stands = [s.line, s.mine?.spectacles, past?.ours].filter((line) => line?.length === s.line.length) as Spot[][];
  return studied(s, ctx, bands, stands.filter((line, i) => stands.findIndex((x) => same(x, line)) === i), (i) => !willful(s.people[i]!), (line, foes) => meet(s.people, line, foes, 'spectacles', s.taken).held, () => add(s, ctx, 'spectacles', true));
}
/** It has come, and what it has drawn can be seen from here: whom it has put a cross beside. */
function drew(s: Skirmish, ctx: Ctx) {
  const ahead = coming(s);
  const { told, seats, result } = tellAgain(ahead);
  const seat = result.held ? undefined : causeOf(told.frames, told.turns, seats, () => '', result.by, result.end).seat;
  const who: TaleData = seat === undefined ? {} : { who: midway(s.people[seat]!.name) };
  if (ctx.first('rule', 'studied')) ctx.tell('studied', 13, who);
  else tell(s, ctx, 'studied-again', 9, { ...who, page: clanOf(s, 'spectacles')!.home + 1 });
}
/** Everybody anywhere, told anything. */
function anyhow(s: Skirmish, ctx: Ctx, salt: number): Spot[] {
  const line: Spot[] = [];
  const kept = keptOn(s.people, s.line);
  s.people.forEach((p, i) => {
    // What stands there is not told anything, and stays where it is.
    if (isKeep(p.trait)) return void line.push(s.line[i]!);
    let c = ctx.roll(salt + i * 4, WIDE * 3 - 1);
    const at = () => (c >= WIDE * 2 + MIDDLE ? c + 1 : c);
    while ([...line, ...(kept ? [kept] : [])].some((q) => (q.y - OURS) * WIDE + q.x === at())) c = (c + 1) % (WIDE * 3 - 1);
    const word = <T>(all: readonly T[], k: number) => all[ctx.roll(salt + i * 4 + k, all.length)]!;
    line.push({ on: true, x: at() % WIDE, y: OURS + Math.floor(at() / WIDE), order: own(s.people[i]!.trait) ? s.line[i]!.order : order(word(s.checks, 1), word(s.acts, 2), word(s.acts, 3)) });
  });
  return line;
}
/** How many of a hundred line-ups thrown together would be enough for these. */
function odds(s: Skirmish, ctx: Ctx, line: readonly Foe[], banner: Banner): number {
  let won = 0;
  for (let i = 0; i < 100; i++) won += Number(meet(s.people, anyhow(s, ctx, 1000 + i * 30), line, banner, s.taken).held !== (banner === 'light'));
  return won;
}

/** Their light, and round it the night of ours that is most worth thinking about, stood the other way up. */
function mirror(s: Skirmish, ctx: Ctx): Clan {
  const clan = add(s, ctx, 'light');
  // Whoever has never sent anybody home stands there as they always have.
  if (s.nights.length === 0) store(s, ['the night nothing helped'], s.line, '');
  const turned = (n: Night): Foe[] => folkIn(s.people, n.line).filter((p) => p.on).map((p) => ({ x: p.x, y: DEEP - 1 - p.y, order: { ...p.order }, read: true }));
  // Hard enough to be thought about, and never hopeless.
  const [night] = s.nights.filter((n) => n.line.filter((p) => p.on).length >= 3).concat(s.nights[0]!)
    .map((n) => ({ n, far: Math.abs(odds(s, ctx, turned(n), 'light') - EVEN) })).sort((a, b) => a.far - b.far).map((x) => x.n) as [Night];
  clan.line = turned(night);
  clan.beaten = [night.id];
  ctx.tell('yours', 12, { night: night.name });
  return clan;
}

/** Whether there is any more of the story, for whoever comes back to it. */
const goesOn = (s: Skirmish): boolean => s.step < STORY.indexOf('light');
/** Goes on with the story, if there is somebody to tell it to. Returns who comes because of it. */
function goOn(s: Skirmish, ctx: Ctx): Clan | undefined {
  const step = STORY[s.step];
  // Whoever has followed the light over there has seen the end of it.
  if (!step || (step === 'light' && ctx.folded)) return undefined;
  const [raids, time] = [s.raids - s.since, s.time - s.news];
  const due = step === 'pair' ? s.recent[0] || (s.raids >= PITY && s.time >= LONGEST) : step === 'boot' ? (raids >= BETWEEN && time >= SOON) || (raids > 0 && s.time >= EARLY) : raids >= BETWEEN && time >= GAP;
  if (!due) return undefined;
  s.step += 1;
  [s.news, s.since] = [s.time, s.raids];
  if (JOINING[step]) {
    const { name, trait } = join(s, choose(s, ctx, JOINING[step]));
    ctx.first('place', `seat-${s.people.length}`);
    ctx.tell(`join-${s.people.length}`, 9, { who: name, trait: BENT_SAY[trait]! });
    if (step !== 'pair') return undefined;
    const onion = clanOf(s, 'onion')!;
    onion.line = [...onion.line, plain(3, 1)];
    // However careless they get, it is two from now on.
    onion.easy = onion.line.map((f) => ({ ...f }));
    return foes(s).includes(onion) ? onion : undefined;
  }
  switch (step) {
    case 'large': {
      // Those with a ladle may have stayed here by now. Then it is somebody else who brings one.
      const clan = foes(s).find((c) => c.banner === 'ladle') ?? foes(s).find((c) => c.past && isBand(c.banner))!;
      clan.line = [{ ...foe(2, 0, order('before', 'shove', 'step')), large: true }, ...clan.line.filter((f) => f.x !== 2 || f.y !== 0).slice(0, 4)];
      ctx.first('place', 'large');
      s.checks.push('large');
      ctx.first('rule', 'check-large');
      ctx.tell('large', 10);
      return clan;
    }
    case 'goat':
      join(s, { name: 'The goat', trait: 'goat', rested: false });
      ctx.first('place', 'seat-goat');
      ctx.tell('goat', 10);
      return undefined;
    case 'also':
      s.also = true;
      ctx.first('rule', 'also');
      ctx.tell('also', 10);
      return undefined;
    case 'rush':
      s.asked = 0;
      ctx.first('rule', 'rush');
      ctx.tell('rush', 12);
      return undefined;
    case 'look':
      s.look = true;
      return foes(s).find((c) => c.banner !== s.banner && isBand(c.banner));
    case 'offer':
      s.offer = choose(s, ctx, ['gentle', 'stubborn', 'thrifty', 'why']);
      ctx.tell('offer', 9, { who: s.offer.name, trait: BENT_SAY[s.offer.trait]! });
      return undefined;
    case 'stays':
      s.offer = { name: 'Somebody', trait: 'stranger', rested: false };
      ctx.tell('stays', 10);
      return undefined;
    case 'light':
      return mirror(s, ctx);
    default:
      return add(s, ctx, step as Banner);
  }
}

/** Those who stand as ours have stood, or as they stand. */
function double(s: Skirmish, ctx: Ctx): Clan {
  const clan = clanOf(s, 'match') ?? add(s, ctx, 'match', true);
  const night = s.nights.reduce((a, b) => (b.used >= a.used ? b : a));
  clan.line = comes(s, ctx, s.twin!.cast === 'now' ? s.line : night.line);
  return clan;
}

/** What a band has taken is ours again. Returns what that was, in words, and which if it was only one. */
function giveBack(s: Skirmish, banner: Banner): { things: string; thing?: Thing } {
  const back = THINGS.filter((t) => s.taken[t] === banner);
  for (const t of back) delete s.taken[t];
  return { things: back.map((t) => THING_SAY[t]).join(' and '), ...(back.length === 1 && { thing: back[0]! }) };
}

/** Whether the next to come do so for nobody but whoever is looking. */
function idles(s: Skirmish, idle: boolean) {
  s.idle = idle;
}

/** `two`: whom a hand has asked for. */
function arrive(s: Skirmish, ctx: Ctx, two?: readonly [Banner, Banner]) {
  const company = here(ctx);
  const watched = company && !ctx.folded;
  // What there is to see goes on for whoever looks, also where it has folded.
  const shown = watched || (company && ctx.looked);
  s.look = false;
  const last = lastOf(s);
  const winner = last && last.result.held === last.far ? clanOf(s, last.banner) : undefined;
  const rushed = s.rush.length > 0;
  // The story comes first: a habit may ask for all of them every night.
  let clan = s.clans.length === 0 ? add(s, ctx, 'onion') : two ? pairUp(s, ctx, foes(s).filter((c) => two.includes(c.banner))) : shown ? goOn(s, ctx) : undefined;
  // Those who came have stayed. Then there is somebody else who has seen the light.
  if (!clan && !foes(s).some((c) => isBand(c.banner))) {
    s.step = Math.max(s.step, STORY.indexOf('boot') + 1);
    [s.news, s.since] = [s.time, s.raids];
    clan = add(s, ctx, 'boot');
  }
  if (clan?.banner === 'light') {
    // Whoever asked them all hears what became of that, also when it came to nothing.
    if (rushed) ctx.tell('rush-left', ASKED, { kept: COUNT[s.kept]!, came: COUNT[s.asked - s.rush.length]! });
    [s.rush, s.kept] = [[], -1];
  }
  if (!clan && rushed) clan = clanOf(s, s.rush.shift()!);
  // Once there is another light, nobody who is there can look at anything else.
  if (!clan && watched) clan = clanOf(s, 'light');
  if (!clan && shown && due(s, ctx)) clan = double(s, ctx);
  if (!clan && winner && winner.banner !== 'light' && winner.banner !== s.supper.friend && winner.wins < proud(s, winner) && (shown || !isMade(winner.banner))) {
    clan = winner;
    // What somebody with spectacles asks stays the same until it has its answer.
    if (clan.banner !== 'spectacles') dodge(s, ctx, clan);
  }
  const been = shown ? foes(s).filter((c) => c.past && isBand(c.banner)) : [];
  // Whoever keeps everybody out is worth a look.
  const study = !clan && studyDue(s, foes(s), been, (c) => against(s, c.past!, worked(s, c.banner) ?? s.line)) ? looksOn(s, ctx, been) : undefined;
  clan ??= study?.clan;
  const bands = ctx.folded && !goesOn(s) ? been : [];
  if (!clan && pairDue(s, bands)) clan = pairUp(s, ctx, bands);
  if (!clan) {
    // Those with a match have a time of their own, and so have two at once, and whoever has spectacles.
    const known = foes(s).filter((c) => isBand(c.banner));
    const others = known.length > 1 ? known.filter((c) => c.banner !== s.banner) : known;
    clan = others[ctx.roll(4, others.length)]!;
    if (clan.wins >= proud(s, clan)) {
      // Whoever wins every time stops trying, makes the old mistake again, and leaves somebody at home.
      const were = clan.line.length;
      const idle = idling(clan);
      // With nobody there, whoever has never been sent home and knows no old mistake gets careless as they are, or they would all get in for good.
      if (s.alone > 0 && clan.easy.length === 0) clan.easy = clan.line.map((f) => ({ ...f }));
      if (clan.easy.length > 2) clan.easy.pop();
      if (clan.easy.length > 0) clan.line = clan.easy.map((f) => ({ ...f }));
      // Where nobody else can stay at home and they win like that as well, they do not lift a finger any more, one after the other: or the same two would get in for days.
      const still = idle >= 0 && clan.line.length === were ? clan.line.slice(-1 - idle) : [];
      for (const f of still) [f.order, f.read] = [{ ...WAITS }, false];
      clan.wins = 0;
      // They have no use for what they took, either.
      const left = giveBack(s, clan.banner);
      if (left.things === '') tell(s, ctx, 'careless', 5, { banner: BANNER_SAY[clan.banner], ...(clan.line.length === were - 1 && { fewer: 1 }), ...(still.length > 0 && { still: 1 }) });
      else {
        tell(s, ctx, 'leave', 7, { banner: BANNER_SAY[clan.banner], ...left });
        // With that back it is another question who would get in, and what yours would like has to have an answer all the same.
        if (company) stillThere(s, ctx);
      }
    } else learn(s, ctx, clan);
  }
  backAgain(s, ctx, clan.banner, strength(s));
  s.banner = clan.banner;
  if (s.reader) for (const f of clan.line) f.read = true;
  s.dark = ctx.world('light', 1000) < DIM;
  if (s.dark && ctx.first('failure', 'dim')) ctx.tell('dim', 7);
  s.phase = 'edge';
  s.asks = false;
  // On that night nobody waits to be asked.
  s.until = ctx.now + (here(ctx) ? (rushed ? READY : patience(s, ctx)) : 1);
  if (s.clans.length > 1) ctx.first('sense', 'banner');
  s.ready = false;
  // They were asked to come once, and nobody has told them that they are dead, or have moved away.
  const folk = watched ? ctx.world<readonly Person[]>('people', []) : [];
  const gone = folk.length > 0 && s.people.find((p) => p.trait in BENT_SAY && p.trait !== 'goat' && p.trait !== 'stranger' && !own(p.trait) && !folk.some((q) => q.name === p.name));
  if (gone && ctx.first('rule', 'stays')) ctx.tell('absent', 8, { who: gone.name });
  // What a hand has worked out is for whoever watches. Of a night without anybody it is the habits that tell.
  if (!company) s.mine = null;
  const line = worked(s, s.banner);
  if (line) s.line = clone(line);
  if (study?.fresh) drew(s, ctx);
  // What is enough for them already is no question, whoever has seen to it.
  s.asks = shown && !rushed && (s.look || (isMade(s.banner) && !trial(s).held));
  if (s.asks) s.until = ctx.now + READING;
  ring(s, ctx);
}

/** Tells the habits who has come. */
function ring(s: Skirmish, ctx: Ctx) {
  s.rang = ctx.now;
  // They prepare for a card only for as long as it has its say.
  clanOf(s, s.banner)!.card = '';
  // How it ends is known, and there is nothing left to wait for. Whoever stands in a new way is there to be looked at.
  if (ctx.now >= s.hand + BUSY && foretold(s, clanOf(s, s.banner)!) && worked(s, s.banner)) [s.until, s.ready] = [Math.min(s.until, ctx.now + READY), true];
  if (s.banner === 'match') ctx.signal('like', s.banner);
  // What keeps people out is of no use at the other light, so no habit is asked for it.
  ctx.signal(isFar(s) ? 'other' : 'edge', s.banner);
}

/** Whether a band stands as on its last visit, so that the page has said already how this one ends. */
const foretold = (s: Skirmish, { past, line }: Clan): boolean =>
  // The first band is there to be watched.
  s.clans.length > 1 && !!past && !s.look && sameStance(past.theirs, line) && JSON.stringify(past.taken) === JSON.stringify(s.taken);

/** The visit of whoever is at the edge of the light, as it is going to be if nobody does anything else. */
const coming = (s: Skirmish): Past => ({
  id: s.raids + 1, banner: s.banner, ours: clone(s.line), people: s.people.map((p) => ({ ...p })), theirs: theirs(s).map((f) => ({ ...f })),
  taken: { ...s.taken }, far: isFar(s), ...(copies(s) && { now: s.twin!.part }), result: trial(s),
});
/** The same for whoever looks: only what all of their cards say can be known beforehand. The first band is there to be watched, and at the other light nobody has been yet. */
export const ahead = (s: Skirmish): Past | undefined => (s.phase === 'edge' && s.clans.length > 1 && !s.dark && !s.look && !isFar(s) && unread(s) === 0 ? coming(s) : undefined);
/** How many cards of those at the edge of the light nobody has read. */
export const unread = (s: Skirmish): number => cards(s).filter((f) => !f.read).length;

function come(s: Skirmish, ctx: Ctx) {
  const clan = clanOf(s, s.banner)!;
  // Of several cards that have had their say it is the last one that they get to see. One that is overruled on every evening gives nothing away.
  if (clan.card !== '') wear(s, clan.card);
  s.asks = false;
  // From here on nobody moves over there because somebody moves here.
  if (copies(s)) clan.line = theirs(s);
  s.ready ||= foretold(s, clan);
  const past = coming(s);
  const old = clan.past;
  if (old && !old.far && !past.result.held && !sameStance(old.theirs, past.theirs) && against(s, old)) past.anew = true;
  clan.past = past;
  delete s.mine?.[s.banner];
  s.latest = s.banner;
  // What is happening comes before what has been.
  close(s, ctx);
  s.raids += 1;
  s.phase = 'fight';
  // What is known already is gone through at more than twice the pace.
  s.until = ctx.now + (here(ctx) ? Math.ceil(past.result.beats * (s.ready ? 0.4 : 1)) + 2 : 1);
}

/** A visit is over, and all that has come of it is so. */
function after(s: Skirmish, ctx: Ctx) {
  ends(s, ctx);
  if (!here(ctx)) return;
  stillThere(s, ctx);
  // Whoever shows them a light at once leaves no time for it later.
  if (s.wished === null) wonders(s, ctx);
}
/** It is noticed that nobody gets in any more. Somebody has to be looking, or it is said to nobody. */
function wonders(s: Skirmish, ctx: Ctx) {
  if (!ctx.looked || s.phase !== 'quiet' || s.offer || s.relit || s.rush.length > 0 || laid(s) || !content(s, keeping(s))) return;
  s.wished = 0;
  ctx.first('rule', 'wishes');
  ctx.tell('wishes-first', 12);
}
/** Whether what yours would like can still be had, as the others come by now. */
function stillThere(s: Skirmish, ctx: Ctx) {
  const gone = reconsider(s, ctx, keeping(s));
  if (gone !== '') tell(s, ctx, 'wishes-gone', 6, { who: midway(gone) });
  grants(s, ctx);
}
function ends(s: Skirmish, ctx: Ctx) {
  const past = lastOf(s)!;
  const clan = clanOf(s, past.banner)!;
  const { result } = past;
  const seen = here(ctx);
  if (seen) occurs(s, ctx);
  const rushed = s.kept >= 0 && s.asked > 0;
  if (!seen) {
    s.alone += 1;
    if (!past.far && !result.held) s.lost += 1;
  }
  s.phase = 'quiet';
  s.noticed = false;
  s.until = ctx.now + (seldom(ctx) ? RARE : seen ? LULL : LONG);
  if (rushed) {
    s.kept += Number(result.held);
    if (s.rush.length === 0) {
      const got = foes(s).filter((c) => c.past && !c.past.far && !c.past.result.held).map((c) => BANNER_SAY[c.banner]);
      tell(s, ctx, s.kept < s.asked ? (s.kept > 1 ? 'rush-some' : 'rush-none') : ctx.first('rule', 'rush-all') ? 'rush-all' : 'rush-again', ASKED,
        { kept: COUNT[s.kept]!, of: COUNT[s.asked]!, who: got.join(' and with '), ...counted(s.kept, s.withstood, got.length) });
      s.withstood = s.kept;
      s.kept = -1;
    }
  }
  if (s.rush.length > 0) s.until = ctx.now + READY;
  if (seen || s.raids < 3) study(s, ctx, past, clan);
  clan.was = shape(clan.line);
  const seats = seatsOf(past.people, past.ours, past.taken);
  const whose = (i: number) => past.people[seats[i] ?? -1]?.name ?? 'somebody';
  const night = s.nights.find((n) => alike(s, n.line, past.ours));
  for (const n of s.nights) {
    if (alike(s, n.line, past.ours)) clan.met[n.id] = oftener(clan.met[n.id], s.raids);
    // Called now, that night would come to what they have just seen. It is another line-up all the same, and they know it no better for that.
    else if (within(s, n, past.ours)) clan.met[n.id] = { n: 1, at: s.raids };
  }
  /** The night that a card has just called by its name, whoever has joined since. */
  const named = s.nights.find((n) => n.id === Number.parseInt(clan.card.slice(1), 10) && within(s, n, past.ours));
  if (!seen && s.raids % SHIFT === 0 && s.people.length > 2) {
    const seat = ctx.roll(5, s.people.length);
    if (s.people[seat]!.trait !== 'goat' && !own(s.people[seat]!.trait)) {
      const next = choose(s, ctx, []);
      const old = relieve(s, seat, next);
      tell(s, ctx, 'home', 8, { who: next.name, old: old.name, trait: BENT_SAY[next.trait]! });
      ctx.signal('home', `s${seat}`);
    }
  }
  if (past.far) {
    over(s, ctx, past);
    return;
  }
  if (s.look) {
    s.look = false;
    ctx.tell(result.end === 'gone' ? 'rude' : 'looked', 8);
    ctx.signal('held', clan.banner);
    return;
  }
  if (past.banner === 'match') went(s, ctx, result.held);
  s.recent.unshift(result.held);
  if (s.recent.length > LATELY) s.recent.pop();
  if (result.held) {
    clan.wins = 0;
    clan.home += 1;
    // Whoever has only stood there and is sent home like that pulls themselves together again.
    if (idling(clan) > 0) clan.line = clan.easy.map((f) => ({ ...f }));
    else clan.easy = clan.line.map((f) => ({ ...f }));
    const won = THINGS.find((t) => s.taken[t] === clan.banner);
    const back = giveBack(s, clan.banner);
    const kept = keep(s, ctx, past, won);
    const again = clan.beaten[0] === kept.id;
    clan.beaten = [kept.id, ...clan.beaten.filter((id) => id !== kept.id)].slice(0, 2);
    clan.met[kept.id] ??= { n: 1, at: s.raids };
    tell(s, ctx, result.end === 'gone' ? 'gone' : 'bored', 3, { night: kept.name, banner: BANNER_SAY[clan.banner] }, 'edge', () => ({ ...visit(s, clan, past), ...(again && { again: 1 }) }));
    clan.last = 'home';
    if (back.things !== '') tell(s, ctx, 'back', 7, back);
    if (clan.banner === 'spectacles' && seen) tell(s, ctx, 'studied-home', 6);
    if (clan.banner === 'both' && seen) leaves(s, ctx, past);
    ctx.signal('held', clan.banner);
    return;
  }
  clan.wins += 1;
  clan.out += 1;
  ctx.first('failure', result.end);
  tell(s, ctx, result.end, 9, { who: whose(result.by), banner: BANNER_SAY[clan.banner] }, 'edge', () => visit(s, clan, past));
  clan.last = 'in';
  if (seats[result.by] !== undefined) s.sat = whose(result.by);
  // A card that names one night is good for one visit. The first time that shows, there is a way out of it to be told.
  const known = [named, night].find((n) => n && clan.beaten.includes(n.id));
  if (known) {
    const about = { night: (named ?? known).name, banner: BANNER_SAY[clan.banner] };
    if (named && ctx.first('rule', 'named')) ctx.tell('named', 13, about, 'edge');
    else tell(s, ctx, 'seen', 10, about, 'edge');
  }
  const thing = THINGS.find((t) => !(t in s.taken) && s.step >= NOT_YET[t] && (t !== 'goat' || past.people.some((p) => p.trait === 'goat')));
  if (thing) {
    s.taken[thing] = clan.banner;
    ctx.first('failure', `lost-${thing}`);
    tell(s, ctx, `take-${thing}`, 6, {}, 'edge', () => taking(s, clan, thing));
    s.took[thing] = clan.banner;
  }
  // They came for a candle, and a candle is what they put out.
  if (!s.idle) ctx.send('blow', 1);
  // Each time it is said that the candle is out, and it is not.
  else if (ctx.world('light', 0) > 0) tell(s, ctx, 'lit-again', 9, { as: clan.banner });
  // Whoever stands there with a card of their own has seen it as well. What somebody with spectacles asks is left to the player.
  if (clan.banner !== 'spectacles') ponders(s, ctx, seen, (line) => against(s, past, line));
  ctx.first('sense', 'last');
  if (s.raids > 2) ctx.first('sense', 'how');
  ctx.signal('lost', clan.banner);
}

/** Two bands have gone home that came as one, and something of theirs has stayed. It is by the wall until somebody puts it somewhere. */
function leaves(s: Skirmish, ctx: Ctx, past: Past) {
  const [a, b] = twoIn(past.theirs);
  if (!a || !b || has(s, keepOf(a, b))) return;
  const [one, other] = pairKey(a, b).split('+') as [Banner, Banner];
  const what = keepOf(a, b);
  s.people.push({ name: KEEP_NAME[what], trait: what, rested: false });
  for (const line of [s.line, ...Object.values(s.mine ?? {})]) line.push({ on: false, x: MIDDLE, y: OURS, order: { ...WAITS } });
  ctx.first('place', `keep-${what}`);
  if (what === 'bell' && !s.checks.includes('rung')) {
    s.checks.push('rung');
    ctx.first('rule', 'check-rung');
  }
  ctx.tell(`left-${what}`, 14, { one: BANNER_SAY[one], other: BANNER_SAY[other] });
}

/** The way it goes at the other light. */
function over(s: Skirmish, ctx: Ctx, past: Past) {
  const { end } = past.result;
  if (past.result.held) {
    const clan = clanOf(s, 'light')!;
    clan.wins += 1;
    tell(s, ctx, end === 'gone' ? 'nobody' : 'stare', 8);
    if (clan.wins === 1) ctx.tell('across', 12);
    if (clan.wins % 3 === 0 && clan.line.length > 2) {
      clan.line = clan.line.slice(0, -1);
      tell(s, ctx, 'fewer', 8);
    }
    ctx.signal('stare');
    return;
  }
  s.relit = true;
  ctx.first('rule', 'relit');
  const { seats } = tellAgain(past);
  const ours = seats[past.result.by];
  ctx.tell(end === 'taken' ? 'dark' : end === 'shot' ? 'dark-shoe' : ours === undefined ? 'dark-push' : 'dark-own', 14, ours === undefined ? {} : { who: past.people[ours]!.name });
  ctx.tell('relit', 20);
}

/** What can be found out about how things work, in the order of its worth. */
const FOUND: readonly (readonly [string, (t: Turn, ours: boolean) => boolean])[] = [
  ['ceiling', (t) => t.act === 'bored'],
  ['air', (t, ours) => ours && t.act === 'shove' && t.fate === 'nothing'],
  ['many', (t, ours) => ours && t.fate === 'many'],
  ['scrum', (t, ours) => !ours && t.fate === 'many'],
  ['over', (t, ours) => !ours && t.fate === 'over'],
  ['trap', (t, ours) => !ours && t.fate === 'tripped'],
  ['out', (t, ours) => ours && t.fate === 'gone'],
  ['wall', (t, ours) => !ours && t.fate === 'gone'],
  ['friend', (t, ours) => ours && t.act === 'throw' && t.fate === 'hit' && t.to >= 0],
];
/** What is learnt from a fight: a word that was done to somebody, and a card somebody stood next to. */
function study(s: Skirmish, ctx: Ctx, past: Past, clan: Clan) {
  const { told } = tellAgain(past);
  const first = seatsOf(past.people, past.ours, past.taken).length;
  const learnt = told.turns.find((t) => t.act !== 'rise' && t.act !== 'fallen' && t.act in ACT_SAY && !s.acts.includes(t.act as Act)
    && (t.who >= first ? (t.to >= 0 && t.to < first) || t.fate === 'candle' || clan.was === '' || !['shove', 'throw', 'swap'].includes(t.act) : t.bent !== undefined));
  // What is merely seen is learnt only once there is something to do with it.
  if (learnt && (s.raids > 1 || learnt.act === 'shove')) {
    const act = learnt.act as Act;
    s.acts.push(act);
    ctx.first('rule', `act-${act}`);
    ctx.tell(`word-${act}`, 8, { word: ACT_SAY[act] });
  } else if (s.raids === 1 && !s.acts.includes('shove')) s.acts.push('shove');
  const end = told.frames.at(-1)!;
  let asked = false;
  clan.line.forEach((f, k) => {
    // Read out is not yet stood next to: that is how a question is learnt.
    if (f.read && !s.reader) return;
    if ( past.people.some((p, i) => p.trait === 'stranger' && past.ours[i]?.on)) f.read = true;
    const met = told.frames.some((fr) => {
      const it = fr[first + k]!;
      return !it.gone && fr.some((o, i) => i < first && !o.gone && Math.abs(o.x - it.x) + Math.abs(o.y - it.y) === 1 && end[i]!.down === 0 && !end[i]!.gone);
    });
    if (!met) return;
    f.read = true;
    if (asked || s.raids < 2 || s.checks.includes(f.order.if)) return;
    asked = true;
    s.checks.push(f.order.if);
    ctx.first('rule', `check-${f.order.if}`);
    tell(s, ctx, 'card', 7, { word: THEY_ASK[f.order.if], where: SIDES[past.theirs[k]!.x]! });
  });
  // What was read stays read when the fight is gone through again.
  clan.line.forEach((f, k) => { if (f.read && past.theirs[k]) past.theirs[k].read = true; });
  const kept = keptOn(past.people, past.ours);
  if (kept && told.turns.some((t) => t.kept && isSeen(kept.what, t, t.who >= first)) && ctx.first('rule', `found-keep-${kept.what}`)) ctx.tell(`found-keep-${kept.what}`, 9);
  // How things work is found out one thing at a time, by its happening.
  for (const [what, find] of FOUND) {
    const t = told.turns.find((x) => !x.kept && find(x, x.who < first));
    if (!t || !ctx.first('rule', `found-${what}`)) continue;
    const name = (i: number) => (i >= 0 && i < first ? past.people[seatsOf(past.people, past.ours, past.taken)[i]!]!.name : 'one of them');
    ctx.tell(`found-${what}`, 8, { who: name(t.who), to: name(t.to) });
    break;
  }
  for (const t of told.turns) if (t.bent && t.who < first && ctx.first('rule', `bent-${t.bent}`)) {
    ctx.tell(`bent-${t.bent}`, 8, { who: past.people[seatsOf(past.people, past.ours, past.taken)[t.who]!]!.name });
    break;
  }
}

/** The nights that come to mind: what sent somebody home last, and what was of use lately. Newest last. */
export function recalled(s: Skirmish): Night[] {
  const last = (n: Night) => s.clans.some((c) => c.beaten[0] === n.id);
  const known = [...s.nights].sort((a, b) => Number(last(b)) - Number(last(a)) || b.used - a.used).slice(0, KNOWN).sort((a, b) => a.id - b.id);
  // Where somebody has joined since, several of them can come to the same now. Then it is the one that knows of the most of yours.
  const now = known.map((n) => arranged(s, n.line));
  return known.filter((n, i) => !known.some((m, k) => m.line.length > n.line.length && alike(s, now[i]!, now[k]!)));
}
/** What a night is called in a line, and by a habit. */
export const sayNight = (n: Pick<Night, 'name'>): string => (n.name === '' ? 'as you last worked it out' : n.name.startsWith('the night of') || !n.name.startsWith('the night ') ? `as on ${n.name}` : `as when ${n.name.slice('the night '.length)}`);
/** A night as an argument. It carries its name, so that a habit can be named after it. */
export const nightArg = (n: Night): string => `n${n.id}:${sayNight(n)}`;

/** Remembers how everybody stood, under a name for what they did. */
function keep(s: Skirmish, ctx: Ctx, past: Past, won?: Thing): Night {
  const old = s.nights.find((n) => alike(s, n.line, past.ours));
  if (old) {
    old.used = s.raids;
    return old;
  }
  ctx.first('sense', 'known');
  return store(s, namesOf(past, won), past.ours, past.banner);
}

/** Under the first of these names that no other night has. */
function store(s: Skirmish, names: readonly string[], line: readonly Spot[], banner: Banner | ''): Night {
  if (s.nights.length >= KEEP) {
    const known = recalled(s);
    s.nights.splice(s.nights.indexOf(s.nights.filter((n) => !known.includes(n)).reduce((a, b) => (b.used < a.used ? b : a))), 1);
  }
  const name = names.find((x) => !s.nights.some((n) => n.name === x))!;
  const night: Night = { id: s.nextNight++, name, line: clone(line), used: s.raids, banner };
  s.nights.push(night);
  return night;
}
/** The visit that went badly and would not have, as they stand now: the one that is open, or else the last. */
const awake = (s: Skirmish): Past | undefined =>
  foes(s).map((c) => c.past).filter((p): p is Past => !!p && !p.far && !p.result.held && against(s, p)).sort((a, b) => Number(b.banner === s.plan) - Number(a.banner === s.plan) || b.id - a.id)[0];

/** What a night is called when nobody did anything to speak of. */
const NIGHTS: Record<Banner, { of: string; say: readonly string[] }> = {
  onion: { of: 'onion', say: ['the night it smelt of onions', 'the night everybody cried a little'] },
  boot: { of: 'boot', say: ['the night with one boot over', 'the night they hopped home'] },
  ladle: { of: 'ladle', say: ['the night of the dent', 'the night something was served'] },
  goose: { of: 'goose', say: ['the night of the feathers', 'the night something hissed'] },
  pillow: { of: 'pillow', say: ['the night everybody slept well', 'the night of the yawning'] },
  match: { of: 'match', say: ['the night with two of everybody', 'the night everybody looked familiar'] },
  both: { of: 'two banners', say: ['the night they had all come at once', 'the night nobody knew whose shoe it was'] },
  spectacles: { of: 'spectacles', say: ['the night somebody took notes', 'the night it was all written down'] },
  light: { of: 'other light', say: [] },
};

const LENGTHS = ['long', 'short', 'other'];
const AIRS = ['cold', 'loud', 'wet', 'windy', 'still', 'dark', 'warm'];
/** More names for one kind of night than nights are remembered. They differ at the front, as a phone cuts off the end. */
const kinds = (of: string): string[] => [...LENGTHS, ...AIRS, ...LENGTHS.flatMap((a) => AIRS.map((b) => `${a} ${b}`))].map((x) => `the ${x} night ${of}`);

/** A name inside a sentence. Only the goat has one that begins with an article. */
export const midway = (name: string) => name.replace(/^The /, 'the ');
/** What tells a line-up that was worked out too late from how they stood that night. */
const changes = (s: Skirmish, past: Past): string[] => s.line.flatMap((p, i) => {
  if (isKeep(s.people[i]!.trait)) return [];
  const [was, who] = [past.ours[i], midway(s.people[i]!.name)];
  if (!p.on) return was?.on ? [`the night ${who} sat down`] : [];
  if (!was?.on) return [`the night ${who} stood up`];
  const part = (['do', 'else', 'do2'] as const).find((k) => p.order[k] && p.order[k] !== was.order[k]);
  return [
    ...(p.x !== was.x || p.y !== was.y ? [`the night ${who} stood ${p.y === DEEP - 1 ? 'by the candle' : p.x === was.x ? p.y < was.y ? 'further out' : 'further in' : SIDES[p.x]!}`] : []),
    ...(part ? [`the night ${who} was told to ${ACT_SAY[p.order[part]!]}`] : p.order.if !== was.order.if || p.order.if2 !== was.order.if2 ? [`the night ${who} was asked something else`] : []),
  ];
});

/** What a night can be called, best first. */
function namesOf(past: Past, won?: Thing): string[] {
  const { told, seats } = tellAgain(past);
  const first = seats.length;
  const who = (i: number) => midway(past.people[seats[i]!]!.name);
  const names: string[] = won ? [`the night of ${THING_SAY[won]}`] : [];
  const add = (rank: number, name: string) => ranked.push([rank, name]);
  const ranked: [number, string][] = [];
  for (const t of told.turns) {
    const mine = t.who < first;
    if (mine && t.bent) add(0, `the night ${who(t.who)} ${{ afraid: 'thought again', stubborn: 'would not', restless: 'went for a walk', gentle: 'said excuse me', thrifty: 'kept the shoe', why: 'asked why', hungry: 'was hungry', goat: 'was a goat' }[t.bent] ?? 'was no help'}`);
    if (!mine && t.fate === 'tripped' && t.to < first) add(1, `the night ${who(t.to)} lay down`);
    if (!mine && t.fate === 'tripped' && t.to >= first) add(2, 'the night they fell over each other');
    if (mine && t.fate === 'both') add(2, `the night ${who(t.who)} got two at once`);
    if (mine && t.fate === 'hit') add(t.to < first ? 0 : 4, t.to < first ? `the night ${who(t.who)} hit ${who(t.to)}` : `the night of ${who(t.who)}’s shoe`);
    if (mine && t.act === 'swap' && t.fate === 'moved') add(3, `the night ${who(t.who)} changed places`);
    if (mine && t.act === 'help' && t.fate === 'up') add(3, `the night ${who(t.who)} picked ${who(t.to)} up`);
    if (mine && t.fate === 'gone') add(5, `the night ${who(t.who)} showed one of them out`);
    if (!mine && t.fate === 'braced' && t.to < first) add(6, `the night ${who(t.to)} held on`);
    if (mine && t.fate === 'moved' && t.act === 'shove') add(8, `the night ${who(t.who)} shoved`);
  }
  const events = [...new Set(ranked.sort((a, b) => a[0] - b[0]).map((x) => x[1]))];
  names.push(...events, 'the night nothing happened');
  // Two things that happened tell it from other nights as well as one that never did.
  for (const a of events) for (const b of events)
    if (a < b && !b.startsWith('the night of') && !a.startsWith('the night of') && a.length + b.length < 50) names.push(`${a} and ${b.slice('the night '.length)}`);
  const { say } = NIGHTS[past.banner];
  return [...names, ...say, ...kinds(`of the ${NIGHTS[past.banner].of}`)];
}

const sketch = (line: Spot[] | null): Night | undefined => (line ? { id: 0, name: '', line, used: 0, banner: '' } : undefined);
const HELD = 'as you last worked it out so that it held';
/** Which night a habit means. */
const WHICH: Record<string, { say: string; pick(s: Skirmish, clan: Clan | undefined): Night | undefined }> = {
  '@last': { say: 'as when these last went home', pick: (s, clan) => s.nights.find((n) => n.id === clan?.beaten[0]) },
  '@before': { say: 'as the time before that', pick: (s, clan) => s.nights.find((n) => n.id === clan?.beaten[1]) },
  // An older save only knows what was drawn last. That is good for whoever it would have kept out.
  '@draft': { say: `${HELD}, whoever it was for`, pick: (s, clan) => sketch(s.held ?? (s.draft && clan?.past && against(s, clan.past, s.draft) ? s.draft : null)) },
  '@long': {
    say: 'as these have not seen for longest',
    pick: (s, clan) => {
      const met = clan?.met ?? {};
      // What has only ever sent others home is hardly better than chance.
      const theirs = s.nights.filter((n) => n.banner === clan?.banner || clan?.beaten.includes(n.id)).sort((a, b) => b.used - a.used).slice(0, KNOWN);
      return (theirs.length > 1 ? theirs : recalled(s)).reduce<Night | undefined>((a, b) => (!a || (met[b.id]?.at ?? 0) < (met[a.id]?.at ?? 0) ? b : a), undefined);
    },
  },
};
/** What a hand was working out, whether it is enough or not. Only a hand goes back to that. */
export const SKETCH = '@sketch';
const nightOf = (s: Skirmish, as: string, clan = clanOf(s, s.banner)): Night | undefined => (as.startsWith('n') ? s.nights.find((n) => n.id === Number.parseInt(as.slice(1), 10)) : as === SKETCH ? sketch(s.draft) : WHICH[as]?.pick(s, clan));

/**
 * What they got in so often for: that nobody has told yours anything for as long as nobody was there, or the only card that has stood everybody somewhere since then, for every band that came, if they know by now what it says. With it, what a
 * second card could say, and to whom.
 */
function foundOut(s: Skirmish): TaleData {
  const since = s.raids - s.alone;
  const lately = Object.entries(s.uses).filter(([, { at }]) => at >= since);
  if (lately.length === 0) return s.people.length > 1 && s.alone >= WORN ? { still: 1 } : {};
  const [one, other] = lately.filter(([card]) => !card.startsWith('+'));
  // Before they know it they come out about even, and no other card would do any better.
  if (!one || other || one[1].n < WISE || one[1].n * 2 <= s.alone) return {};
  const [card] = one;
  if (foes(s).some((c) => c.past && c.past.id > since && c.card !== card)) return {};
  const night = card.startsWith('n') ? nightOf(s, card) : undefined;
  const say = night ? sayNight(night) : (WHICH[card]?.say ?? card.slice(card.indexOf(':') + 1));
  // Whoever comes back as they were has just got in like that.
  if (card === '@last') return lately.length > 1 ? {} : { card: say, whoever: 'stands as they did the last time', other: MEND };
  return { card: say, whoever: 'stands in a new way', other: WHICH['@last']!.say };
}

const again = (s: Skirmish) => {
  const p = lastOf(s);
  return p && { p, ...tellAgain(p) };
};
/** Whether a hand has just been at it. What it did is not undone behind its back. */
const busy = (s: Skirmish, ctx: Ctx) => ctx.habit !== 0 && ctx.now < s.hand + BUSY;
/** The same for whatever has them stand otherwise, and also for as long as those are there for whom a hand has just worked it out, or who have asked the player something. */
const fixed = (s: Skirmish, ctx: Ctx) => busy(s, ctx) || (ctx.habit !== 0 && s.phase === 'edge' && (s.asks || !!worked(s, s.banner)));
/** Nobody goes through an old visit any more. What was changed on the way is still not undone at once. */
function close(s: Skirmish, ctx: Ctx) {
  if (s.plan) s.hand = Math.min(s.hand, ctx.now - BUSY / 2);
  s.plan = null;
}
/** `was` is how they stood, for a hand that called a night: those are not lost anyway. */
function think(s: Skirmish, ctx: Ctx, was?: readonly Spot[]) {
  if (ctx.habit !== 0) return;
  [s.hand, s.ready, s.asks] = [Math.max(s.hand, ctx.now), false, false];
  const old = was ?? s.draft;
  const turned = old && s.clans.length > 1 && foes(s).find(({ past: p }) => p && !p.far && against(s, p, old) !== against(s, p));
  if (turned && ctx.first('rule', 'hem')) ctx.tell(against(s, turned.past!) ? 'hem-green' : 'hem-red', 9, { banner: BANNER_SAY[turned.banner] });
  if (!was) s.draft = clone(s.line);
  // It is for whoever is being gone through, or is there, or got in the last time. With none of those it is for whoever comes.
  const last = lastOf(s);
  const [one] = [s.plan ?? undefined, s.phase === 'edge' ? s.banner : undefined, last && !last.result.held ? last.banner : undefined].filter((b) => b !== undefined);
  const whom = foes(s).filter(({ banner, past }) => (one ? banner === one && !past?.far : past && !past.far));
  for (const { banner } of whom) (s.mine ??= {})[banner] = clone(s.line);
  if (!was && whom.length > 0 && whom.every(({ banner }) => banner !== 'light' && worked(s, banner))) s.held = clone(s.line);
}
/** All that yours have wished for has come true, and nobody gets in, whoever has seen to that. It waits for somebody to be there. */
function grants(s: Skirmish, ctx: Ctx) {
  if (!here(ctx) || !s.wishes || granted(s) < s.wishes.all.length || visits(s).some((p) => !against(s, p))) return;
  const { all } = s.wishes;
  s.wishes = null;
  s.wished = (s.wished ?? 0) + 1;
  // It stands for whoever comes next, whoever that is, and can be called again.
  s.held = clone(s.line);
  for (const { banner } of visits(s)) (s.mine ??= {})[banner] = clone(s.line);
  if (!s.nights.some((n) => alike(s, n.line, s.line))) store(s, ['the night everybody had their way', 'the night nobody had asked for too much', ...kinds('everybody had their way')], s.line, '');
  close(s, ctx);
  ctx.first('rule', `wishes-${Math.min(s.wished, 4)}`);
  tell(s, ctx, 'wishes-granted', 13, { n: all.length, who: all[0]!.who.replace(/^The /, 'the ') });
  if (ctx.first('rule', 'may-rest')) ctx.tell('may-rest', 12);
}
/** Every band that has been here would have gone home, as they stand now. */
function sound(s: Skirmish, ctx: Ctx) {
  grants(s, ctx);
  const all = visits(s);
  if (all.length < 2 || !all.every((p) => against(s, p))) return;
  ctx.first('sense', 'holds');
  if (ctx.first('rule', `sound-${all.length}`)) ctx.tell('sound', 9);
}
/** Whom a habit means by it. */
const WHOM: Record<string, { say: string; pick(s: Skirmish): number }> = {
  '@fell': {
    say: 'whoever fell first',
    pick(s) {
      const a = again(s);
      for (const f of a?.told.frames ?? []) for (let i = 0; i < a!.seats.length; i++) if (f[i]!.down > 0 || f[i]!.gone) return a!.seats[i]!;
      return -1;
    },
  },
  '@idle': {
    say: 'whoever had least to do',
    pick(s) {
      const a = again(s);
      if (!a) return -1;
      const busy = a.seats.map((_, i) => a.told.turns.filter((t) => (t.who === i || t.to === i) && t.to >= 0).length);
      return a.seats[busy.indexOf(Math.min(...busy))] ?? -1;
    },
  },
  '@middle': { say: 'whoever stands before the candle', pick: (s) => s.line.reduce((a, p, i) => (p.on && !isKeep(s.people[i]!.trait) && p.x === MIDDLE && (a < 0 || p.y > s.line[a]!.y) ? i : a), -1) },
};
/** Whoever has never been told anything, and will not be. */
export const willful = (p: Person): boolean => p.trait === 'goat' || own(p.trait);
const BUSY_SAY = 'your own hand was still at it';
const ASKS_SAY = 'these had a question for you, and not for a habit';
/** Whether there is more than one of them: with nobody else there, there is nothing to choose about who stands where. */
const several = (s: Skirmish): boolean => s.people.length > 1;
const fixedSay = (s: Skirmish, ctx: Ctx) => (busy(s, ctx) ? BUSY_SAY : s.asks ? ASKS_SAY : 'they stood as you had just worked it out for these');
/** Why nobody can be told, or put anywhere. */
const noOne = (s: Skirmish, who = ''): string => (who === '@fell' ? (again(s) ? 'nobody had fallen the last time' : 'there had been no fight yet') : who === '@idle' ? 'there had been no fight yet' : who === '@middle' ? 'nobody stood before the candle' : 'nobody had that place any more');
const nameOf = (s: Skirmish, who = ''): string => midway(s.people[seatOf(s, who)]!.name);
const seatOf = (s: Skirmish, who: string) => (who.startsWith('s') ? Number(who.slice(1)) : (WHOM[who]?.pick(s) ?? -1));
/** Something that is done to one of ours, where there is somebody. */
const one = (s: Skirmish, who = '', say: string): Touch[] => (s.people[seatOf(s, who)] ? [{ what: `s${seatOf(s, who)}`, say }] : []);
const SEATS = ['first', 'second', 'third', 'fourth', 'fifth', 'last'];
/** Whom a card means: by name where somebody has that seat, and by the seat where nobody does or nobody has been asked. */
const sayWho = (who = '', s?: Skirmish): string => WHOM[who]?.say ?? s?.people[Number(who.slice(1))]?.name ?? `the ${SEATS[Number(who.slice(1))] ?? 'last'} of yours`;
/** Where a habit means. */
const WHERE: Record<string, { say: string; pick(s: Skirmish): [number, number] }> = {
  '@candle': { say: 'right before the candle', pick: () => [MIDDLE, DEEP - 2] },
  '@through': {
    say: 'where they got through',
    pick(s) {
      const a = again(s);
      const by = a?.p.result.end === 'blown' ? a.told.frames.at(-2)?.[a.p.result.by] : undefined;
      return by && by.y >= OURS ? [by.x, by.y] : [MIDDLE, DEEP - 2];
    },
  },
};
const ROWS = ['in front', 'in the second row', 'beside the candle'] as const;
const PLACES = ['far left', 'left', 'in the middle', 'right', 'far right'] as const;
const CELLS: readonly Option[] = [3, 4, 5].flatMap((y) => [0, 1, 2, 3, 4].map((x) => ({ value: `c${x}${y}`, say: `${ROWS[y - 3]}, ${PLACES[x]}` })))
  .filter((o) => o.value !== `c${MIDDLE}${DEEP - 1}`);
const whoOptions = (s: Skirmish, forHabit: boolean): readonly Option[] => [
  ...(forHabit ? Object.entries(WHOM).map(([value, { say }]) => ({ value, say })) : []), ...s.people.map((p, i) => ({ value: `s${i}`, say: p.name })),
];
/** The same without those who have a card of their own, and can be told nothing. */
const whoTold = (s: Skirmish, forHabit: boolean): readonly Option[] => whoOptions(s, forHabit).filter(({ value }) => !(value.startsWith('s') && own(s.people[Number(value.slice(1))]!.trait)));
/** Another word on a card, as an order to change it. */
const sayWord = (word: string): string => {
  const [part, to] = word.split(':') as [keyof Order, string];
  if (to === 'none') return 'to forget the second half';
  const say = part === 'if' || part === 'if2' ? CHECK_SHORT[to as Check] : ACT_SAY[to as Act];
  return { do: `to ${say}`, else: `to ${say} otherwise`, if: `to ask if ${say}`, if2: `or else if ${say}`, do2: `or else to ${say}` }[part];
};
const wordOptions = (part: keyof Order, all: readonly string[]): Option[] => all.map((x) => ({ value: `${part}:${x}`, say: sayWord(`${part}:${x}`) }));
const change = (o: Order, word: string): Order | undefined => {
  const [part, to] = word.split(':') as [keyof Order, never];
  if (o[part] === to) return undefined;
  if (part !== 'if2' && part !== 'do2') return { ...o, [part]: to };
  // A second if is never without a second then.
  if (to === 'none') {
    const { if2, do2: _, ...rest } = o;
    return if2 ? rest : undefined;
  }
  return { if2: 'always', do2: 'wait', ...o, [part]: to };
};
const cellOf = (s: Skirmish, to: string): [number, number] => WHERE[to]?.pick(s) ?? [Number(to[1]), Number(to[2])];

/** How well they are kept out. */
const parts = (s: Skirmish): Part[] => {
  const held = s.recent.length === 0 ? 850 : Math.floor((s.recent.filter(Boolean).length * 850) / s.recent.length);
  const theirs = s.recent.length === 0 ? 150 : 150 - Object.keys(s.taken).length * 30;
  return [{ key: 'held', n: held }, { key: 'theirs', n: theirs }, { n: Math.max(0, -held - theirs) }];
};
const HOW: Record<string, string> = { blown: 'somebody walking in', knocked: 'one of your own, pushed', rolled: 'one of your own, lying down', shot: 'a shoe' };
const yesNo = (yes: string, no: string): (() => readonly Option[]) => () => [{ value: 'yes', say: yes }, { value: 'no', say: no }];

const lineUp = (line: readonly Spot[]): string => JSON.stringify(line);
/** Somebody is put where they stood, with what they had been told then. Whoever is there now takes the place that is left. */
function putBack(s: Skirmish, i: number, was: Spot) {
  const spot = s.line[i];
  if (!spot) return;
  const other = was.on && s.line.find((p) => p !== spot && p.on && p.x === was.x && p.y === was.y);
  if (other) spot.on ? ([other.x, other.y] = [spot.x, spot.y]) : (other.on = false);
  s.line[i] = was;
}

/** Nobody has said anything yet, and nobody remembers anything. */
const unspoken = (): Pick<Skirmish, 'voice' | 'took' | 'sat' | 'withstood'> => ({ voice: newVoice(), took: {}, sat: '', withstood: -1 });

export const skirmish: Pastime<Skirmish> = {
  id: 'skirmish',
  no: 5,
  name: 'Skirmish',
  v: 7,
  migrations: {
    1: (s) => ({ ...(s as object), twin: null }),
    2: (s) => ({ ...(s as object), ...unspoken(), clans: (s as Skirmish).clans.map((c) => ({ ...c, out: 0, home: 0, last: c.past && !c.past.far ? (c.past.result.held ? 'home' : 'in') : '' })) }),
    3: (s) => ({ ...(s as object), supper: lateSupper((s as Skirmish).time) }),
    4: (s) => ({ ...(s as object), listens: null, bores: -1 }),
    5: (s) => ({
      ...(s as object),
      // Nobody had counted. A card that they knew by heart is one that they know from here on.
      uses: Object.fromEntries(Object.entries((s as Skirmish).uses).map(([card, { n, at }]) => [card, { n: Math.min(n, WISE), at }])),
      clans: (s as Skirmish).clans.map((c) => ({ ...c, met: Object.fromEntries(Object.entries(c.met as unknown as Record<string, number>).map(([id, at]) => [id, { n: 1, at }])) })),
    }),
    6: (s) => {
      const old = s as Skirmish;
      const wakes = (p: Person): Person => ({ ...p, rested: !!p.rested });
      return {
        ...old, clans: old.clans.map((c) => ({ ...c, past: c.past && { ...c.past, people: c.past.people.map(wakes) } })), people: old.people.map(wakes), offer: old.offer && wakes(old.offer), lost: old.lost ?? 0, idle: !!old.idle, plan: old.plan ?? null, held: old.held ?? null, mine: old.mine ?? null, asks: false,
        wishes: old.wishes ?? null, wished: old.wished ?? null,
        // A card was counted also where another one had overruled it. Of those that are known by heart it is certain only of the ones that a band has met last that they ever stood.
        uses: Object.fromEntries(Object.entries(old.uses).filter(([card, { n }]) => card.startsWith('+') || n < WISE || old.clans.some((c) => c.card === card))),
      };
    },
  },

  begin(ctx) {
    const s: Skirmish = {
      people: [], line: [], nights: [], clans: [], phase: 'quiet', banner: 'onion', until: 0, latest: '', acts: ['wait'], checks: ['before', 'always'],
      taken: {}, recent: [], raids: 0, time: 0, news: 0, step: 0, since: 0, alone: 0, lost: 0, idle: false, offer: null, reader: false, look: false, also: false, rush: [], kept: -1, asked: -1, noticed: false, dark: false, nextNight: 1, hand: -99, plan: null, draft: null, held: null, mine: null, uses: {}, ready: false, asks: false, rang: 0, relit: false, twin: null, ...unspoken(), supper: noSupper(), listens: null, bores: -1, wishes: null, wished: null,
    };
    join(s, choose(s, ctx, ['looks', 'sings', 'counts', 'tells']));
    s.line[0] = { on: true, x: MIDDLE, y: OURS, order: order('before', 'wait', 'wait') };
    ctx.tell(ctx.again === 0 ? 'begin' : 'begin-again', 9, { who: s.people[0]!.name });
    arrive(s, ctx);
    return s;
  },

  // Whoever is there is seen everywhere, whichever page they look at.
  beats: { looked: 1, folded: 1 },
  beat(s, ctx) {
    const company = here(ctx);
    // It beats every second while somebody is there, and the count goes by twos. A night is counted once.
    if ((company ? ctx.now : s.voice.company) % 2 === 0) attend(s.voice, ctx, 2);
    if (company) {
      s.time += 1;
      if (s.alone > 1) {
        // Whoever comes back finds something new at the edge of the light.
        s.news = s.time - GAP;
        // Whatever was going on without them is over first.
        if (s.phase === 'fight') after(s, ctx);
        const { lost } = s;
        const why = lost * 2 > s.alone ? foundOut(s) : {};
        // With a reason to tell it is not to be lost among all that is told to whoever comes back.
        tell(s, ctx, 'morning', why.card || why.still ? 12 : 9, { all: times(s.alone), held: times(s.alone - lost), lost: times(lost), goat: s.taken.goat ? BANNER_SAY[s.taken.goat] : '', ...why }, 'edge');
        [s.phase, s.until] = ['quiet', ctx.now];
      }
      if (s.alone > 0) stillThere(s, ctx);
      s.alone = 0;
      s.lost = 0;
      if (laid(s) && ctx.looked) {
        // Nobody comes for a candle that they are sitting round. Whoever has done so while nobody was looking has sat down again.
        s.rush = [];
        if (s.phase === 'fight') after(s, ctx);
        s.phase = 'quiet';
        s.until = Math.max(s.until, ctx.now + LULL);
        s.supper.at = ctx.now;
      } else invites(s, ctx, s.phase !== 'fight' && !s.offer && !s.look && !s.relit && s.rush.length === 0 && s.raids > 2 && (ctx.folded || !clanOf(s, 'light')));
      if (s.wished === null) wonders(s, ctx);
      const free = s.hand + BUSY;
      // While a hand is busy nobody comes, but for the night on which nobody was to be given the time.
      if (s.phase !== 'fight' && ctx.now < free && s.kept < 0) s.until = Math.max(s.until, free + LULL);
      // Whoever turns out to be there after all does not wait as long as nobody would.
      if (s.phase === 'edge' || (s.phase === 'quiet' && !asleep(ctx))) s.until = Math.min(s.until, Math.max(ctx.now, free) + (s.phase === 'edge' ? patience(s, ctx) : LULL));
      // Once more for a habit that a hand was in the way of, and for one that has only been written since.
      if (s.phase === 'edge' && !s.ready && ((ctx.now >= free && s.rang < free) || s.rang <= ctx.written)) ring(s, ctx);
      if (s.phase === 'quiet' && !s.noticed && !s.relit && s.until - ctx.now <= LULL - QUIET) {
        s.noticed = true;
        ctx.signal('quiet');
      }
    }
    if (ctx.now >= s.until) {
      // Until somebody has looked who struck the match, there is nothing else to look at.
      if (s.phase === 'quiet' && s.relit && company) return 1;
      if (s.phase === 'quiet') {
        // Of several who have been asked, the others come with the first.
        if (s.rush.length === 0) idles(s, !ctx.counts(RARE));
        arrive(s, ctx);
      } else if (s.phase === 'edge' && s.asks) {
        // Nobody has had an answer to it, so it is left to the habits.
        [s.asks, s.until] = [false, ctx.now + READY];
        ring(s, ctx);
      } else if (s.phase === 'edge') come(s, ctx);
      else after(s, ctx);
    }
    return company ? 1 : seldom(ctx) ? 60 : 10;
  },

  signals: {
    edge: { say: 'they are at the edge of the light', once: true },
    held: { say: 'they have gone home' },
    lost: { say: 'they have got through' },
    quiet: { say: 'nobody comes' },
    other: { say: 'there is a light where they come from', once: true },
    stare: { say: 'nobody has moved' },
    home: { say: 'one of yours has gone home' },
    ponders: { say: 'somebody on your side has thought again' },
    like: { say: 'they stand the way you stood' },
  },

  senses: {
    banner: {
      say: 'their banner', read: (s) => (s.dark ? 'dark' : s.banner), show: (v) => BANNER_SAY[v as Banner] ?? 'too far in the dark to see',
      options: (s) => BANNERS.filter((b) => clanOf(s, b) && b !== s.supper.friend).map((value) => ({ value, say: BANNER_SAY[value] })),
    },
    last: { say: 'the candle, the last time,', read: (s) => (s.recent[0] === false ? 'no' : 'yes'), show: (v) => (v === 'yes' ? 'still burning' : 'put out'), options: yesNo('still burning', 'put out') },
    how: {
      say: 'what put it out', read: (s) => lastOf(s)?.result.end ?? '', show: (v) => HOW[String(v)] ?? 'nothing', options: () => Object.entries(HOW).map(([value, say]) => ({ value, say })),
    },
    holds: {
      say: 'what you would keep out', means: 'How many of the bands that have been here your people would keep from the candle, as they stand now, if each came as it did the last time.', show: (v) => `${['no', ...COUNT.slice(1)][Number(v)]} ${v === 1 ? 'band' : 'bands'}`, read: (s) => foes(s).filter((c) => c.past && !c.past.far && against(s, c.past)).length, steps: [1, 2, 3, 4, 5],
    },
    like: {
      say: 'whom they stand like', means: 'Whether they have stood up where your people stand now, or where those stood before.', read: (s) => (s.banner !== 'match' ? 'none' : copies(s) ? 'now' : 'late'),
      show: (v) => ({ now: 'you, now', late: 'you, before' })[String(v)] ?? 'themselves',
      options: () => [{ value: 'late', say: 'you, before' }, { value: 'now', say: 'you, now' }, { value: 'none', say: 'themselves' }],
    },
    known: {
      say: 'the way they stand', means: 'Whether that band stands as it did the last time that it was here.', read: (s) => { const c = clanOf(s, s.banner); return c && c.was === shape(c.line) ? 'yes' : 'no'; },
      show: (v) => (v === 'yes' ? 'the same as last time' : 'new'), options: yesNo('the same as last time', 'new'),
    },
  },

  deeds: {
    tell: {
      say: 'tell {who} {what}', called: ({ who, what }, s) => (what ? `tell ${sayWho(who, s)} ${sayWord(what)}` : ''), chore: 'telling people what to do', light: true,
      slots: [
        { name: 'who', options: whoTold },
        {
          name: 'what',
          // What was learnt last is what somebody would think of first.
          options: (s, forHabit) => [
            ...wordOptions('do', forHabit ? [...s.acts].reverse() : s.acts),
            ...(s.checks.length > 1 ? [...wordOptions('else', s.acts), ...wordOptions('if', s.checks)] : []),
            ...(s.also ? [...wordOptions('if2', s.checks), ...wordOptions('do2', s.acts), ...wordOptions('if2', ['none'])] : []),
          ],
        },
      ],
      can(s, args: Args, ctx) {
        if (fixed(s, ctx)) return false;
        const spot = s.line[seatOf(s, args.who ?? '')];
        return s.acts.length > 1 && !!spot && !willful(s.people[seatOf(s, args.who ?? '')]!) && !!change(spot.order, args.what ?? '');
      },
      because(s, { who, what }, ctx) {
        const p = s.people[seatOf(s, who ?? '')];
        return fixed(s, ctx) ? fixedSay(s, ctx) : s.acts.length < 2 ? 'nobody there knew how to do anything but wait' : !p ? noOne(s, who) : willful(p) ? `${nameOf(s, who)} did as it liked` : `${nameOf(s, who)} had been told ${what === 'if2:none' ? 'no second half' : 'that already'}`;
      },
      touches: (s, { who, what = '' }) => one(s, who, `told them ${sayWord(what)}`),
      act(s, args, ctx) {
        const spot = s.line[seatOf(s, args.who ?? '')]!;
        spot.order = change(spot.order, args.what ?? '')!;
        if (ctx.habit !== 0) wear(s, `+tell ${args.who} ${args.what}`);
        think(s, ctx);
        sound(s, ctx);
        return true;
      },
    },
    same: {
      say: 'tell {who} the same as {as}', called: ({ who, as }, s) => `tell ${sayWho(who, s)} the same as ${sayWho(as, s)}`, chore: 'telling people the same thing', light: true, needs: several,
      slots: [{ name: 'who', options: whoTold }, { name: 'as', options: whoTold }],
      can(s, args, ctx) {
        if (fixed(s, ctx)) return false;
        const [to, from] = [seatOf(s, args.who ?? ''), seatOf(s, args.as ?? '')];
        return s.people.length > 1 && to !== from && [to, from].every((i) => s.people[i] && !willful(s.people[i]!))
          && JSON.stringify(s.line[to]!.order) !== JSON.stringify(s.line[from]!.order);
      },
      because(s, { who, as }, ctx) {
        const none = [who, as].find((x) => !s.people[seatOf(s, x ?? '')]);
        return fixed(s, ctx) ? fixedSay(s, ctx) : none !== undefined ? noOne(s, none) : seatOf(s, who!) === seatOf(s, as!) ? `both of them were ${nameOf(s, who)}`
          : [who, as].some((x) => willful(s.people[seatOf(s, x!)]!)) ? `${nameOf(s, [who, as].find((x) => willful(s.people[seatOf(s, x!)]!)))} did as it liked` : `${nameOf(s, who)} had been told the same already`;
      },
      touches: (s, { who, as }) => (s.people[seatOf(s, as ?? '')] ? one(s, who, `told them the same as ${nameOf(s, as)}`) : []),
      act(s, args, ctx) {
        s.line[seatOf(s, args.who ?? '')]!.order = { ...s.line[seatOf(s, args.as ?? '')]!.order };
        if (ctx.habit !== 0) wear(s, `+same ${args.who} ${args.as}`);
        think(s, ctx);
        sound(s, ctx);
        return true;
      },
    },
    rest: {
      say: 'let {who} sleep in', called: ({ who }, s) => `let ${who === 'nobody' ? 'nobody' : sayWho(who, s)} sleep in`, chore: 'letting people sleep in', light: true, needs: (s) => (s.wished ?? 0) > 0,
      slots: [{ name: 'who', options: (s, forHabit) => ((s.wished ?? 0) > 0 ? [...whoTold(s, forHabit).filter(({ value }) => !(value.startsWith('s') && s.people[seatOf(s, value)]?.trait === 'goat')), { value: 'nobody', say: 'nobody' }] : []) }],
      can(s, { who = '' }, ctx) {
        if ((s.wished ?? 0) === 0 || s.phase === 'fight' || fixed(s, ctx)) return false;
        const it = s.people[seatOf(s, who)];
        return who === 'nobody' ? s.people.some((p) => p.rested) : !!it && !willful(it) && !it.rested;
      },
      because(s, { who = '' }, ctx) {
        const it = s.people[seatOf(s, who)];
        return fixed(s, ctx) ? fixedSay(s, ctx) : (s.wished ?? 0) === 0 ? 'there was no blanket yet' : s.phase === 'fight' ? 'they were in the middle of a fight' : who === 'nobody' ? 'nobody had slept in'
          : !it ? noOne(s, who) : willful(it) ? `${nameOf(s, who)} slept whenever it liked` : `${nameOf(s, who)} had slept in already`;
      },
      touches: (s, { who = '' }) => (who === 'nobody' ? [] : one(s, who, 'let them sleep in')),
      act(s, { who = '' }, ctx) {
        const it = who === 'nobody' ? undefined : s.people[seatOf(s, who)]!;
        for (const p of s.people) p.rested = false;
        if (it) it.rested = true;
        // Nobody stands otherwise for it, so there is nothing that a hand has worked out.
        if (ctx.habit !== 0) wear(s, `+rest ${who}`);
        else [s.hand, s.ready, s.asks] = [Math.max(s.hand, ctx.now), false, false];
        if (it && ctx.first('rule', 'rested')) ctx.tell('rested', 8, { who: it.name });
        // It is another question now, for better or worse.
        if (here(ctx)) stillThere(s, ctx);
        sound(s, ctx);
        return true;
      },
    },
    place: {
      say: 'put {who} {to}', called: ({ who, to = '' }, s) => `put ${sayWho(who, s)} ${WHERE[to]?.say ?? CELLS.find((o) => o.value === to)?.say ?? 'by the wall'}`, chore: 'telling people where to stand', answers: 'lost', light: true, needs: several,
      // As in `MEND`.
      starts: () => ({ who: '@idle', to: '@through' }),
      slots: [
        { name: 'who', options: whoOptions },
        {
          name: 'to',
          options: (_, forHabit) => [
            ...(forHabit ? Object.entries(WHERE).map(([value, { say }]) => ({ value, say })) : []), ...CELLS, { value: 'wall', say: 'by the wall' },
          ],
        },
      ],
      can(s, args, ctx) {
        const spot = s.line[seatOf(s, args.who ?? '')];
        if (fixed(s, ctx) || !spot || s.people.length < 2) return false;
        if (args.to === 'wall') return spot.on && (isKeep(s.people[seatOf(s, args.who ?? '')]!.trait) || folkIn(s.people, s.line).filter((p) => p.on).length > 1);
        const [x, y] = cellOf(s, args.to ?? '');
        return !(spot.on && spot.x === x && spot.y === y);
      },
      because(s, { who, to }, ctx) {
        const spot = s.line[seatOf(s, who ?? '')];
        return fixed(s, ctx) ? fixedSay(s, ctx) : !spot ? noOne(s, who) : s.people.length < 2 ? 'there was nobody else to stand there'
          : to !== 'wall' ? `${nameOf(s, who)} stood there already` : spot.on ? `nobody but ${nameOf(s, who)} was standing` : `${nameOf(s, who)} was by the wall already`;
      },
      touches(s, { who, to = '' }) {
        const [x, y] = to === 'wall' ? [-1, -1] : cellOf(s, to);
        const seat = seatOf(s, who ?? '');
        // Whoever stood there has to make room.
        const other = s.line.findIndex((p, i) => i !== seat && p.on && p.x === x && p.y === y);
        const moved = one(s, who, `put them ${WHERE[to]?.say ?? CELLS.find((o) => o.value === to)?.say ?? 'by the wall'}`);
        return moved.length > 0 && other >= 0 ? [...moved, ...one(s, `s${other}`, `gave their place to ${nameOf(s, who)}`)] : moved;
      },
      act(s, args, ctx) {
        // Whoever is meant by what they did or where they stand is somebody else once they have been put elsewhere.
        const seat = seatOf(s, args.who ?? '');
        const spot = s.line[seat]!;
        if (ctx.habit !== 0) wear(s, `+place ${args.who} ${args.to}`);
        if (args.to === 'wall') {
          spot.on = false;
          think(s, ctx);
          sound(s, ctx);
          return true;
        }
        const [x, y] = cellOf(s, args.to ?? '');
        const other = s.line.find((p) => p.on && p.x === x && p.y === y);
        // Whoever stood there takes the place that is left. Nobody has to sit down for a doormat.
        if (other) spot.on ? ([other.x, other.y] = [spot.x, spot.y]) : isKeep(s.people[seat]!.trait) ? ([other.x, other.y] = free(s.line)) : (other.on = false);
        [spot.x, spot.y, spot.on] = [x, y, true];
        makeRoom(s.people, s.line, seat);
        think(s, ctx);
        sound(s, ctx);
        return true;
      },
    },
    stand: {
      say: 'stand {as}', chore: 'standing as they did', answers: 'edge', tires: 4, needs: (s) => s.nights.length > 1 || s.held !== null || s.draft !== null,
      called: (args) => `stand ${WHICH[args.as ?? '']?.say ?? args.as?.split(':')[1] ?? ''}`.trim(),
      starts: () => ({ as: '@last' }),
      slots: [{
        name: 'as',
        options: (s, forHabit) => [
          ...(forHabit ? Object.entries(WHICH).map(([value, { say }]) => ({ value, say })) : []),
          ...(forHabit ? s.nights : recalled(s)).map((n) => ({ value: nightArg(n), say: sayNight(n) + (forHabit && n.banner !== '' ? ` (${n.banner})` : '') })).reverse(),
        ],
      }],
      fits: (s, args) => [
        ...['@last', '@long', '@before'].filter((k) => WHICH[k]!.pick(s, clanOf(s, s.banner)) === nightOf(s, args.as ?? '')).map((k) => `as=${k}`), `as=${args.as === SKETCH ? '@draft' : args.as}`,
      ],
      can(s, args, ctx) {
        const night = nightOf(s, args.as ?? '');
        // A habit that finds everybody standing as they should has seen to it all the same.
        return (s.nights.length > 1 || args.as === '@draft' || args.as === SKETCH) && !!night && !fixed(s, ctx) && (!same(arranged(s, night.line), s.line) || (ctx.habit !== 0 && s.phase === 'edge'));
      },
      because(s, { as = '' }, ctx) {
        if (fixed(s, ctx)) return fixedSay(s, ctx);
        if (!nightOf(s, as)) return { '@last': 'you had never sent these home', '@before': 'you remembered no other way of sending these home', '@draft': 'nothing that you had worked out had held yet', '@long': 'there was no night to remember yet' }[as] ?? 'that night had been forgotten';
        return s.nights.length < 2 && as !== '@draft' ? 'there was only the one night to remember' : 'everybody stood like that already';
      },
      touches(s, { as = '' }) {
        const night = nightOf(s, as);
        if (!night) return [];
        const line = arranged(s, night.line);
        // Whoever has joined since stays where they are, and only makes room.
        return s.people.flatMap((_, i) => (newer(s, night.line, i) && line[i]!.x === s.line[i]!.x && line[i]!.y === s.line[i]!.y ? [] : one(s, `s${i}`, `had everybody stand ${as === '@draft' ? HELD : sayNight(night)}`)));
      },
      act(s, args, ctx) {
        const night = nightOf(s, args.as ?? '')!;
        const was = s.line;
        s.line = arranged(s, night.line);
        think(s, ctx, was);
        grants(s, ctx);
        if (s.phase !== 'edge') return true;
        // They can see that somebody has got ready, and do not wait to be asked.
        if (ctx.habit !== 0) {
          [s.until, s.ready] = [Math.min(s.until, ctx.now + READY), true];
          clanOf(s, s.banner)!.card = args.as ?? '';
        }
        night.used = Math.max(night.used, s.raids);
        return trial(s).held !== isFar(s);
      },
    },
    flip: {
      say: 'stand the other way round', chore: 'turning everybody round', answers: 'like', light: true,
      can: (s, _, ctx) => !!s.twin && s.twin.part > 0 && s.phase !== 'fight' && !fixed(s, ctx) && !same(flipped(s.line), s.line),
      because: (s, _, ctx) => (fixed(s, ctx) ? fixedSay(s, ctx) : s.phase === 'fight' ? 'they were in the middle of a fight' : same(flipped(s.line), s.line) ? 'it came to the same the other way round' : 'nobody had thought of that yet'),
      touches: (s) => s.people.flatMap((_, i) => one(s, `s${i}`, 'had everybody stand the other way round')),
      act(s, _, ctx) {
        s.line = flipped(s.line);
        if (ctx.habit !== 0) wear(s, '+flip');
        think(s, ctx);
        sound(s, ctx);
        if (ctx.first('rule', 'flip')) ctx.tell('flip', 8);
        if (s.phase !== 'edge') return true;
        if (ctx.habit !== 0) [s.until, s.ready] = [Math.min(s.until, ctx.now + READY), true];
        return trial(s).held !== isFar(s);
      },
    },
    ...endings,
    ...supperDeeds,
    ...boreDeeds,
    ...wishDeeds(keeping),
    come: {
      say: 'let them come', answers: 'edge', light: true,
      can: (s, _, ctx) => s.phase === 'edge' && !busy(s, ctx) && !(s.asks && ctx.habit !== 0),
      because: (s, _, ctx) => (busy(s, ctx) ? BUSY_SAY : s.asks ? ASKS_SAY : s.phase === 'fight' ? 'they had come already' : 'nobody stood at the edge of the light'),
      act(s, _, ctx) {
        // Whoever else waits for them has a say first, or no habit after this one would ever be asked.
        if (ctx.habit !== 0) {
          [s.until, s.ready] = [ctx.now, true];
          return trial(s).held !== isFar(s);
        }
        come(s, ctx);
        return lastOf(s)!.result.held !== isFar(s);
      },
    },
    call: {
      say: 'show them a light', answers: 'quiet', tires: 8,
      // A hand that reaches for it is there, whatever the clock thinks.
      can: (s, _, ctx) => s.phase === 'quiet' && !s.relit && !laid(s) && !busy(s, ctx) && (ctx.habit === 0 || here(ctx)),
      because: (s, _, ctx) => (busy(s, ctx) ? BUSY_SAY : laid(s) ? 'they were sitting at the table' : s.phase !== 'quiet' ? 'they were there already' : s.relit ? 'there was a light over there that somebody should look at first' : 'you were not there to see them'),
      act(s, _, ctx) {
        // A habit that does it because nobody comes, and so about no band, hears of that all the more often while somebody looks.
        idles(s, ctx.habit !== 0 && ctx.subject === '' && !ctx.counts(RARE));
        arrive(s, ctx);
        return true;
      },
    },
    end: {
      say: 'see how it ends', light: true,
      can: (s) => s.phase === 'fight' && s.raids > 2,
      because: (s) => (s.phase === 'fight' ? 'it was too early to know how these things end' : 'nobody was fighting'),
      act(s, _, ctx) {
        after(s, ctx);
        return true;
      },
    },
    soup: {
      say: 'offer them soup', handOnly: true, light: true,
      can: (s) => s.look && s.phase === 'edge',
      act(s, _, ctx) {
        s.look = false;
        s.phase = 'quiet';
        s.noticed = false;
        s.until = ctx.now + LULL;
        const check = CHECKS.find((c) => !s.checks.includes(c));
        if (check) {
          s.checks.push(check);
          ctx.first('rule', `check-${check}`);
        }
        ctx.tell(check ? 'soup' : 'soup-only', 9, check ? { word: CHECK_SAY[check] } : {});
        return true;
      },
    },
    two: {
      say: 'ask {pair} for the same evening', handOnly: true, light: true, needs: (s) => s.phase === 'quiet' && !s.relit && s.rush.length === 0,
      slots: [{ name: 'pair', options: (s) => askable(s).map(([a, b]) => ({ value: pairKey(a, b), say: `${BANNER_SAY[a]} and ${BANNER_SAY[b]}` })) }],
      can: (s, { pair }) => s.phase === 'quiet' && !s.relit && !laid(s) && s.rush.length === 0 && askable(s).some(([a, b]) => pairKey(a, b) === pair),
      act(s, { pair = '' }, ctx) {
        idles(s, false);
        arrive(s, ctx, pair.split('+') as [Banner, Banner]);
        return true;
      },
    },
    all: {
      say: 'ask them all at once', chore: 'the invitations',
      can: (s, _, ctx) => s.asked >= 0 && !laid(s) && s.phase !== 'fight' && s.rush.length === 0 && !clanOf(s, 'light') && !busy(s, ctx) && (ctx.habit === 0 || here(ctx)),
      because: (s, _, ctx) => (busy(s, ctx) ? BUSY_SAY : laid(s) ? 'they were sitting at the table' : s.phase === 'fight' || s.rush.length > 0 ? 'they were there already' : clanOf(s, 'light') ? 'they had all been there, and would not come like that again' : s.asked < 0 ? 'there were not enough of them to ask yet' : 'you were not there to see them'),
      act(s, _, ctx) {
        s.rush = foes(s).filter((c) => c.banner !== 'light' && !isMade(c.banner)).map((c) => c.banner);
        s.asked = s.rush.length;
        s.kept = 0;
        arrive(s, ctx);
        return true;
      },
    },
    keep: {
      say: 'remember this', light: true,
      can: (s) => s.clans.length > 1 && !s.nights.some((n) => alike(s, n.line, s.line)) && awake(s) !== undefined,
      because: (s) => (s.nights.some((n) => alike(s, n.line, s.line)) ? 'you remembered that already' : 'it would not have helped on any night that went badly'),
      act(s) {
        const past = awake(s)!;
        const kept = `${BANNER_SAY[past.banner]} kept you awake`;
        store(s, [`the night ${kept}`, ...changes(s, past), ...kinds(kept)], s.line, past.banner);
        return true;
      },
    },
    plan: {
      // Only the page knows when an old visit is open, so it is never offered. Without a banner it is closed again.
      say: 'go through it again{of}', handOnly: true, light: true, slots: [{ name: 'of', options: () => [] }],
      can: (s, args) => (args.of ? !!clanOf(s, args.of as Banner)?.past : s.plan !== null),
      act(s, args, ctx) {
        if (args.of) {
          [s.plan, s.hand, s.ready, s.asks] = [args.of as Banner, ctx.now + PLAN, false, false];
          if (ctx.first('rule', 'plan')) ctx.tell('plan', 6);
        }
        else close(s, ctx);
        return true;
      },
    },
    relieve: {
      say: 'let {new} stand for {who}', handOnly: true, light: true,
      slots: [
        { name: 'new', options: (s) => (s.offer ? [{ value: s.offer.name, say: s.offer.name }] : []) },
        { name: 'who', options: (s) => whoOptions(s, false) },
      ],
      can: (s, args) => s.offer !== null && args.new === s.offer.name && !!s.people[seatOf(s, args.who ?? '')] && !willful(s.people[seatOf(s, args.who ?? '')]!),
      act(s, args, ctx) {
        const who = s.offer!;
        const old = relieve(s, seatOf(s, args.who ?? ''), who);
        s.offer = null;
        ctx.tell('relieved', 6, { who: who.name, old: old.name });
        return true;
      },
    },
    hat: {
      say: 'give it a hat', handOnly: true, light: true,
      can: (s) => s.offer?.trait === 'stranger',
      act(s, _, ctx) {
        s.offer = null;
        s.reader = true;
        for (const c of s.clans) for (const f of [...c.line, ...(c.past?.theirs ?? [])]) f.read = true;
        ctx.first('rule', 'reader');
        ctx.tell('hat', 9);
        return true;
      },
    },
    thank: {
      say: 'say you are enough', handOnly: true, light: true,
      can: (s) => s.offer !== null,
      act(s, _, ctx) {
        ctx.tell('thanked', 5, { who: s.offer!.name });
        s.offer = null;
        return true;
      },
    },
    look: {
      say: 'look who struck the match', handOnly: true, light: true,
      can: (s, _, ctx) => s.relit && !ctx.folded,
      act(s, _, ctx) {
        ctx.tell('them', 24);
        s.relit = false;
        // After that nobody has much heart for it.
        s.until = ctx.now + RARE;
        ctx.crack();
        return true;
      },
    },
  },

  memories: {
    offer: (s) => [
      ...recalled(s).map((n) => ({
        kind: 'thing' as const, key: `n${n.id}`, say: sayNight(n).replace(/^./, (c) => c.toUpperCase()), more: 'How everybody stood, and what each of them had been told.',
        // What had been left there stays in this life.
        parting: 'Everybody has gone back to the wall.', data: { ...n, line: folkIn(s.people, n.line) },
      })),
      ...(s.reader ? [{ kind: 'thing' as const, key: 'hat', say: 'Whoever wears the hat', more: 'Sits by the wall, and reads their cards out.', parting: 'Gives the hat back.' }] : []),
    ],
    take(s, { data }, ctx) {
      if (!data) {
        s.reader = true;
        return ctx.tell('kept-hat', 12);
      }
      const night = data as Night;
      // It goes by its old number, which is on the cards that call it.
      s.nights.push({ ...night, used: 0, banner: '' });
      s.nextNight = Math.max(s.nextNight, night.id + 1);
      for (const { order: o } of night.line) {
        for (const act of [o.do, o.do2, o.else]) if (act && !s.acts.includes(act)) s.acts.push(act);
        for (const check of [o.if, o.if2]) if (check && !s.checks.includes(check)) s.checks.push(check);
        if (o.if2) s.also = true;
      }
      ctx.first('sense', 'known');
      ctx.tell('kept-night', 12, { as: sayNight(night) });
    },
  },

  stands: {
    by: ['tell', 'place', 'stand', 'flip'],
    read: (s) => ({ ...Object.fromEntries(s.line.map((p, i) => [`s${i}`, p.on ? JSON.stringify(p) : 'wall'])), ...(s.draft && { draft: lineUp(s.draft) }), ...(s.held && { held: lineUp(s.held) }) }),
    back(s, { draft, held, ...was }) {
      s.mine = null;
      if (held) s.held = JSON.parse(held) as Spot[];
      else if (held !== undefined) s.held = null;
      const mine = s.draft;
      if (draft !== undefined && mine) {
        // A night on which they stood like that is known only because of it. shortcut: also one known for longer, if a hand has worked out the same once more; tell them apart once a night says when it was.
        const gone = s.nights.filter((n) => alike(s, n.line, mine)).map((n) => n.id);
        s.nights = s.nights.filter((n) => !gone.includes(n.id));
        for (const c of s.clans) c.beaten = c.beaten.filter((id) => !gone.includes(id));
        s.draft = draft === '' ? null : (JSON.parse(draft) as Spot[]);
      }
      for (const [key, as] of Object.entries(was)) {
        const i = Number(key.slice(1));
        if (as === 'wall' && s.line[i]) s.line[i]!.on = false;
        else if (as !== '' && as !== 'wall') putBack(s, i, JSON.parse(as) as Spot);
      }
    },
    say(s, { draft: _, held: __, ...was }) {
      const seats = Object.keys(was).map((key) => Number(key.slice(1))).filter((i) => s.people[i]);
      const names = seats.map((i) => midway(s.people[i]!.name));
      const [i] = seats;
      if (i === undefined) return 'worked out how everybody was to stand';
      if (seats.length > 3) return `had ${COUNT[seats.length] ?? 'all'} of them stand otherwise`;
      if (seats.length > 1) return `had ${names.slice(0, -1).join(', ')} and ${names.at(-1)} stand otherwise`;
      const [spot, as] = [s.line[i]!, was[`s${i}`]!];
      if (!spot.on) return isKeep(s.people[i]!.trait) ? `put ${names[0]} by the wall` : `had ${names[0]} sit down`;
      const old = as === '' || as === 'wall' ? undefined : (JSON.parse(as) as Spot);
      return old && old.x === spot.x && old.y === spot.y ? `told ${names[0]} something else` : `put ${names[0]} ${CELLS.find((c) => c.value === `c${spot.x}${spot.y}`)?.say.replace(/(far )?(left|right)$/, 'on the $&') ?? 'elsewhere'}`;
    },
  },

  settled: (then, now) => settledAs(then, now),

  gives: { laying: asks, served, pressure: (s) => 1000 - parts(s).reduce((sum, { n }) => sum + n, 0) },

  tasks,

  fares: {
    parts,
    words: { held: ['the candle lit more often', 'the candle put out more often'], theirs: ['less of yours taken', 'more of yours taken'] },
    by: 'how often the candle stayed lit, and what they took',
    say: (mean) => (mean < 250 ? 'They came and went as they pleased.' : mean < 500 ? 'More often than not, they got through.'
      : mean < 750 ? 'They were kept out, mostly.' : 'They might as well have stayed at home.'),
  },

  tales: told(tales),
};
