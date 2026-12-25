import type { Chosen, Ctx, DeedSpec, Option, TaleSpec, Waiting } from '../../core/types.ts';
import { keptElsewhere } from '../gifts.ts';
import { has, is, serial } from '../tongue.ts';
import type { Road } from './goods.ts';
import { awake, saving } from './nap.ts';
import type { Bazaar } from './rules.ts';
import { ASKED, tell } from './tongue.ts';

/**
 * Three stools beside the table, and one odd thing that goes to whoever gets up last. Each round takes more ennui than the one before, and what has been sat through is gone,
 * whoever gets it. When the others will get up can be told from how they sit, by whoever has learnt how people of their kind go about it.
 */
export interface Rival {
  id: number;
  name: string;
  road: Road;
  /** Their temper, where they are from the village. */
  trait: string;
  /** The round at the end of which they get up. */
  last: number;
  /** What can be seen of them, and in which words. */
  sign: Sign;
  line: number;
}
export interface Sale {
  lot: Lot;
  rivals: Rival[];
  round: number;
  paid: number;
  /** The cheap rounds that nobody bothers with any more: the first costs as much as the one after so many. */
  skips: number;
  /** Seconds of company since it began, for as long as the player has not sat down. */
  at: number;
  /** The habits have heard of it. */
  asked: boolean;
}
/** For how long the third stool stays free yet, so many seconds after that was last counted. Nothing once that time is up: whoever comes all the same finds it for a while. */
export function closes({ at, round }: Sale, since: number): Required<Pick<Waiting, 'left' | 'within'>> | undefined {
  const within = WAITS - at - since;
  return round > 0 || within <= 0 ? undefined : { left: minutes(within), within };
}
export const minutes = (seconds: number): string => (seconds < 45 ? 'half a minute' : seconds < 90 ? 'a minute' : `${Math.round(seconds / 60)} minutes`);
/** What is remembered from one sale to the next. */
export interface Sales {
  /** Seconds of company since the last one. */
  rest: number;
  /** How much more patient the others have become: by one for each that the player has won, and less for each that they have not. */
  heat: number;
  held: number;
  /** The one who got up last but the player. They want to know. */
  rival?: { name: string; road: Road };
  /** What there has been to sit for, the last of it last. */
  met: Lot[];
  /** How often each sign has been put into words. */
  said: Partial<Record<Sign, number>>;
}
/** What hangs over the table, and until what hour of company. */
export interface Nail { lot: Lot; till: number }

export const LOTS = {
  ladder: { say: 'a ladder with every second rung', then: 'Whoever you give something comes back one step further on. Give away an egg, and it is no cake that comes back, but the ring that comes of a cake.' },
  clock: { say: 'a clock that goes backwards', then: 'Whoever you give something comes back with what it had come of. Give away a cake, and an egg comes back.' },
  cover: { say: 'a glass cover', then: 'Nothing that lies on the table does anything. A fish stays a fish, nobody eats anybody, and no hen lays an egg.' },
  barrow: { say: 'a wheelbarrow', then: 'Everybody who comes for the first time brings two things, and wants something that you have, by its name, if you have anything to spare.' },
  parrot: { say: 'a parrot', then: 'It calls out whatever was given away last. Most of those who hear it have come for just that, and pay with two things.' },
  list: { say: 'a list of what is missing', then: 'Every second stranger has read it, and brings what whoever sits at the table is waiting for.' },
  hat: { say: 'a hat that looks like somebody else', then: 'Nobody can say afterwards who it was. No rule of yours is worked out by the road, and nobody gets tired of your calls.' },
} as const;
export type Lot = keyof typeof LOTS;
const ALL = Object.keys(LOTS) as Lot[];
/** What only whoever has kept a table before gets to see, and those first of all. */
const LATER: readonly Lot[] = ['barrow', 'list', 'hat'];

/** Seconds of company between two of them, for which one waits for the player, before the habits hear of it while somebody looks, and for which it hangs there. */
const GAP = 480;
const WAITS = 300;
/** Whoever comes to look has so many seconds in any case. */
const COMES = 60;
const HEAR = 45;
const HANGS = 2700;
/** Minutes of the road before the first. */
const FROM = 15;
const HOTTEST = 8;
const COSTS = [1, 2, 3, 4, 6, 8, 11, 15, 20, 27, 36, 48, 64, 85];
/** What the next round takes. */
export const costs = (sale: Sale): number => COSTS[Math.min(sale.round + sale.skips, COSTS.length - 1)]!;

const SIGNS = {
  calm: ['has made themselves comfortable.', 'has taken out some bread, and is in no hurry about it.', 'is telling the stool about their mother.', 'hums. It has a good many verses.', 'says that it is nice and quiet here.', 'is watching a beetle, and wishes it well.', 'has taken their boots off and put them side by side.', 'has asked the stool its name, and seems to have got an answer.', 'peels an apple, all in one piece.', 'has turned the stool round, for the view.', 'says that they could get used to this.', 'has begun to knit something. It is going to be long.', 'is counting clouds, and has given one of them back.'],
  fidget: ['has crossed their legs the other way.', 'has counted the places on the table. There are five.', 'looks up the road, and then at their boots.', 'has begun to tap on something, and has noticed.', 'asks what time it is. Nobody has any.', 'has folded the paper from the bread, very small.', 'has moved the stool a little, and back.', 'has got up to pull their coat straight, and has sat down again.', 'has read what is painted on the underside of the table.', 'whistles, and only the beginning.', 'has asked whether it is always like this here.', 'has tied one boot, and then the other, and then the first one.', 'drums on the stool. It is the end of something.'],
  end: ['is sitting on the edge of the stool.', 'has remembered something that they had to see to.', 'has one foot in the road already.', 'says “Well”, and nothing after it.', 'has put their hat straight, for the road.', 'has sighed, and it came from a long way down.', 'is holding their bag on their knees.', 'has asked how far it is to the next village, and has nodded at the answer.', 'has given the others a look round, the kind that one keeps.', 'has buttoned up their coat to the top.'],
  loud: ['says that this is an outrage, and stays.', 'would like it to be noted how long this has taken.', 'says that in town it would all have been over by now.', 'has asked for whoever is responsible. That would be you.', 'has complained about the stool, and then about yours.', 'is writing a letter about it, and asks how you are spelt.', 'says that they have never been so bored, and that they have been to the opera.', 'has a cousin who will hear of this.', 'has asked for a cushion, and what it is stuffed with.', 'would like to have it in writing that they were here first. They were not.', 'explains to the table how this is done elsewhere.', 'says that it is a matter of principle by now, and which one.', 'has clapped twice, for somebody to come. Nobody has.'],
  hush: ['has not said anything for some time.', 'has put the pencil away.', 'opens their mouth, and shuts it again.', 'is quiet. One notices it.', 'looks at the road, without a word.', 'has begun a sentence, and has let it go.', 'has folded the letter, and has put it away.', 'has no complaints. It is not like them.'],
  still: ['sits there like something that has been washed up.', 'may be asleep. With the sea it is hard to tell.', 'has not moved. A gull has looked them over.', 'breathes in and out about as often as the tide does.', 'has their eyes shut, or has never had them open.', 'has begun to grow something green, on the side away from the sun.', 'has let a crab go by, across both feet.', 'smells of low tide, and minds nothing.', 'has sat like that on a rock for a whole war, they say, and has not heard of the war.', 'has been taken for a post. A boat is tied to them.', 'is waiting as one waits for fish: there is no hurry on either side.', 'has blinked. It may have been the day before yesterday.', 'has salt on their eyelashes, and none of it has come off.'],
  eye: ['has opened one eye, and shut it again.', 'has smelt the wind, just once.', 'has turned their head towards the sea, and back.', 'has moved one finger. It was the one that counts.', 'has breathed in, and has kept it for a while.', 'has let go of something in their pocket. It was a stone.', 'has listened to something out there, with their mouth open.'],
  stare: ['looks at you.', 'is still looking at you.', 'has not looked away yet.', 'does not see why it should be them.', 'has been told that one can get up. They had not asked.', 'has said “No”. Nobody had said anything.', 'has not moved the eyebrow either.', 'has looked at your stool now, for a change.'],
  count: [],
} as const satisfies Record<string, readonly string[]>;
export type Sign = keyof typeof SIGNS;
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'];

/** How somebody sits who will do so for so many rounds more. */
function shows({ road, trait }: Pick<Rival, 'road' | 'trait'>, left: number): Sign {
  if (road === 'town') return left > 2 ? 'loud' : 'hush';
  if (road === 'sea') return left === 2 ? 'eye' : 'still';
  if (trait === 'counts') return 'count';
  if (trait === 'stubborn') return 'stare';
  if (trait === 'restless') return 'fidget';
  return left > 4 ? 'calm' : left > 2 ? 'fidget' : 'end';
}
export const sayRival = (sale: Sale, r: Rival): string => (r.sign === 'count' ? `says that it will be ${NUMBER[r.last - sale.round]} more for them, and that they have worked it out.` : SIGNS[r.sign][r.line]!);
/** Everybody who sits there is looked at once more. */
function look(s: Bazaar, sale: Sale) {
  for (const r of sale.rivals) {
    r.sign = shows(r, r.last - sale.round);
    const n = (s.sales.said[r.sign] = (s.sales.said[r.sign] ?? 0) + 1);
    r.line = n % Math.max(1, SIGNS[r.sign].length);
  }
}
const YOURS = ['You sit. You are good at it.', 'You look at the road. It looks like the road.', 'You go through the wicks that you have trimmed, in order.', 'You have sat through longer Tuesdays.', 'There is a crack in the table. You get to know it.', 'You think of a number, and then of the one after it.', 'You remember a chair. You remember the rest of that afternoon as well.', 'Your foot has gone to sleep. You envy it.',
  'You try to remember when you last waited for something. It has not come yet.', 'The road is exactly as long as it was.', 'You were a mountain once, for a bet. It was like this.', 'Somewhere a century is over.', 'You no longer notice that you are sitting. This is the dangerous part.', 'You and the table have come to an understanding.', 'You wonder whether you have got up already, and look. You have not.'];
export const sayYou = (s: Bazaar, sale: Sale): string => YOURS[(s.sales.held * 4 + sale.round) % YOURS.length]!;

/** “the wheelbarrow over your table” */
const theLot = (lot: Lot): string => `${LOTS[lot].say.replace(/^an? /, 'the ')} over your table`;
/** What hangs there, for whoever wants to know what is behind something. */
export const hung = ({ nail }: Pick<Bazaar, 'nail'>): Chosen<Bazaar>[] => (nail ? [{ key: nail.lot, say: theLot(nail.lot), does: LOTS[nail.lot].then, at: 'nail', without(s) { s.nail = null; } }] : []);
export const lotOf = (s: Pick<Bazaar, 'nail'>): Lot | undefined => s.nail?.lot;
export const noSales = (): Pick<Bazaar, 'sale' | 'nail' | 'sales'> => ({ sale: null, nail: null, sales: { rest: 0, heat: 0, held: 0, met: [], said: {} } });

/** Whoever has heard how bored somebody is sits down properly. */
function reputation(ennui: number): number {
  let n = 0;
  for (let x = 120; x <= ennui; x *= 2) n += 1;
  return n;
}
const PATIENCE: Readonly<Record<string, number>> = { stubborn: 2, restless: -1, hungry: -1 };

function begins(s: Bazaar, ctx: Ctx, somebody: (road: Road, salt: number) => { name: string; trait: string }) {
  const { sales } = s;
  const lots = [...(ctx.again > 0 ? LATER : []), ...ALL.filter((x) => !LATER.includes(x))].filter((x) => x !== s.nail?.lot && x !== sales.met.at(-1));
  const lot = lots[(sales.held + ctx.roll(60, 2)) % lots.length]!;
  sales.met = [...sales.met.filter((x) => x !== lot), lot];
  const roads = s.roads.filter((r) => r !== s.shut);
  const more = sales.heat + reputation(ctx.ennui);
  const sale: Sale = { lot, rivals: [], round: 0, paid: 0, skips: Math.floor((more * 2) / 3), at: 0, asked: false };
  s.sale = sale;
  const known = sales.rival;
  for (const i of [0, 1]) {
    const again = i === 0 && !!known && known.road !== 'village' && ctx.roll(61, 2) === 0;
    const road = again ? known.road : roads[(ctx.roll(62, roads.length) + i) % roads.length]!;
    const { name, trait } = again ? { name: known.name, trait: '' } : somebody(road, 63 + i);
    const last = 2 + ctx.roll(65 + i, 4) + more - sale.skips + (PATIENCE[trait] ?? 0) + Number(again);
    sale.rivals.push({ id: s.next++, name, road, trait, last: Math.max(1, last), sign: 'calm', line: 0 });
  }
  look(s, sale);
  ctx.first('sense', 'lot');
  const back = known && sale.rivals.some((r) => r.name === known.name) ? known.name : '';
  if (ctx.first('rule', 'sale')) ctx.tell('sale-first', 14, { lot: LOTS[lot].say });
  else tell(s, ctx, 'sale', 8, { lot: LOTS[lot].say, ...(back && { back }) });
}

/** So many seconds have gone by, with somebody there or not. `came` says that they have only just turned to the page. */
export function sells(s: Bazaar, ctx: Ctx, seconds: number, there: boolean, came: boolean, somebody: (road: Road, salt: number) => { name: string; trait: string }) {
  if (s.nail && s.voice.company >= s.nail.till) {
    tell(s, ctx, 'nail-bare', 7, { lot: LOTS[s.nail.lot].say, is: s.nail.lot });
    s.nail = null;
  }
  if (!there) return;
  const { sale, sales } = s;
  if (!sale) {
    sales.rest += seconds;
    // Whoever is about to send somebody to sleep is not asked to sit up with somebody else.
    if (sales.rest >= GAP && (ctx.folded || s.seen >= FROM * 15) && !awake(s)?.put) begins(s, ctx, somebody);
    return;
  }
  // Whoever has sat down has a place there until they get up.
  if (sale.round > 0) return;
  sale.at += seconds;
  if (came) sale.at = Math.min(sale.at, WAITS - COMES);
  if (!sale.asked && (!ctx.looked || sale.at >= HEAR)) {
    sale.asked = true;
    ctx.signal('sale');
  }
  if (s.sale && sale.round === 0 && sale.at >= WAITS) ends(s, ctx, false);
}
function ends(s: Bazaar, ctx: Ctx, won: boolean) {
  const { sale, sales } = s;
  const { lot, rivals, paid, round } = sale!;
  s.sale = null;
  sales.held += 1;
  sales.rest = 0;
  sales.heat = Math.max(0, Math.min(HOTTEST, sales.heat + (won ? 1 : -1)));
  const last = rivals.reduce((a, b) => (b.last > a.last ? b : a));
  const d = { who: last.name, lot: LOTS[lot].say, is: lot, paid };
  if (round > 0) sales.rival = { name: last.name, road: last.road };
  if (won) {
    const old = s.nail && LOTS[s.nail.lot].say;
    s.nail = { lot, till: s.voice.company + HANGS };
    ctx.first('rule', `nail-${lot}`);
    ctx.first('sense', 'nail');
    // Everybody who stands there has a look at it.
    s.asked = '';
    tell(s, ctx, 'sale-won', ASKED, { ...d, ...(old && { old }) });
  } else if (round > 0) {
    ctx.first('failure', 'sale-lost');
    // One round more would have done.
    tell(s, ctx, 'sale-lost', ASKED, { ...d, ...(last.last === round + 1 && { near: 1 }) });
  } else tell(s, ctx, 'sale-over', 2, d);
}
/** One round. Says whether that was the end of it. */
function sits(s: Bazaar, ctx: Ctx): boolean {
  const sale = s.sale!;
  const n = costs(sale);
  ctx.spend(n, `to go on sitting beside the table, for ${LOTS[sale.lot].say}`);
  sale.paid += n;
  sale.round += 1;
  if (sale.rivals.every((r) => r.last <= sale.round)) return ends(s, ctx, true), true;
  look(s, sale);
  return false;
}

/** What a card can ask about: whatever there has been. */
export const lots = (s: Bazaar): Option[] => s.sales.met.map((value) => ({ value, say: LOTS[value].say }));

const UP_TO = [10, 25, 50, 100, 200];
const limit = (x = '') => (x.startsWith('up') ? Number(x.slice(2)) : 0);
export const saleDeeds: Readonly<Record<string, DeedSpec<Bazaar>>> = {
  stay: {
    say: 'sit beside the table {long}', answers: 'sale', light: true, needs: (s) => s.sale !== null,
    comes: () => ['sale-won', 'sale-lost'],
    called: ({ long = '' }) => (long === 'round' ? 'sit on' : `sit on for ${limit(long)} ennui at most`),
    costs: (s, { long }) => (long === 'round' ? s.sale && `${costs(s.sale)} ennui` : `up to ${limit(long)} ennui`) || undefined,
    slots: [{ name: 'long', options: (s, forHabit) => (forHabit ? (s.sales.held > 0 ? UP_TO.map((n) => ({ value: `up${n}`, say: `until it has cost ${n} ennui` })) : []) : s.sale ? [{ value: 'round', say: 'one round more' }, ...(s.sale.round > 0 ? [{ value: 'up', say: 'no longer' }] : [])] : []) }],
    can: (s, { long = '' }, ctx) => !!s.sale && (ctx.habit === 0 ? (long === 'up' ? s.sale.round > 0 : long === 'round' && ctx.ennui >= costs(s.sale)) : limit(long) > 0 && s.sale.round === 0 && ctx.ennui >= limit(long) + saving(s) + keptElsewhere(ctx, 'saving')),
    because: (s, { long = '' }, ctx) => (!s.sale ? 'nobody was sitting beside the table for anything' : s.sale.round > 0 ? 'you were sitting there yourself' : ctx.ennui < limit(long) ? `it takes ${limit(long)} ennui to sit there for that long, and there was less than that` : 'what there was had been put by for something else'),
    act(s, { long = '' }, ctx) {
      const sale = s.sale!;
      if (long === 'round') return sits(s, ctx), true;
      if (long === 'up') return ends(s, ctx, false), true;
      while (sale.paid + costs(sale) <= limit(long)) if (sits(s, ctx)) return true;
      ends(s, ctx, false);
      return false;
    },
  },
  unhang: {
    say: 'take down {lot}', light: true, needs: (s) => s.nail !== null,
    slots: [{ name: 'lot', options: (s, forHabit) => (forHabit ? lots(s) : s.nail ? [{ value: s.nail.lot, say: LOTS[s.nail.lot].say }] : []) }],
    can: (s, { lot = '' }) => s.nail?.lot === lot,
    because: (s, { lot = '' }) => (s.nail ? `${LOTS[s.nail.lot].say} hung over the table, and not ${LOTS[lot as Lot]?.say ?? 'that'}` : 'nothing hung over the table'),
    touches: () => [{ what: 'nail', say: 'took down what hung there' }],
    act(s, _, ctx) {
      tell(s, ctx, 'nail-down', ASKED, { lot: LOTS[s.nail!.lot].say, is: s.nail!.lot });
      s.nail = null;
      s.asked = '';
      return true;
    },
  },
};
export const saleTales: Readonly<Record<string, TaleSpec<Bazaar>>> = {
  'sale-first': { so: (s) => s.sale?.round === 0, say: [(d) => `Three stools stand beside your table, and before them ${d.lot}. It goes to whoever gets up last. Two of them are taken. Everybody has looked at you, and then at the third.`] },
  sale: { many: 'times there were three stools beside the table', say: [
    (d) => `The three stools are there again. This time it is ${d.lot}, for whoever gets up last.`,
    (d) => `${String(d.lot).replace(/^./, (c) => c.toUpperCase())} stands beside the table, with two people sitting before it, and a stool on which nobody is.`,
    (d) => `Somebody has set the stools up, and has dusted yours. It is about ${d.lot}.`,
    (d) => `Two people are sitting beside the table and not looking at each other. Whoever gets up last is to have ${d.lot}.`,
    (d) => `They have kept a stool free. Nobody says for whom. There is ${d.lot} to be had, for sitting.`,
    (d) => `It has got quiet beside the table, in the way in which it does when people have sat down on purpose. It is ${d.lot} this time.`,
    (d) => `“It is only sitting,” somebody has said, and has been sitting there since, before ${d.lot}. So has somebody else.`,
    has('back', (d) => `The stools are out again, before ${d.lot}. ${d.back} is there as well, and has brought a cushion.`),
    has('back', (d) => `${d.back} was there before the stools were. It is about ${d.lot}, they say. It does not look as if it were about ${d.lot}.`),
  ] },
  'sale-won': { better: 'more', many: 'things that you had for sitting longest', say: [
    (d) => `${d.who} has got up. For a moment you are not sure how that is done. It hangs over the table now: ${d.lot}.`,
    (d) => `You were the last, and it cost you ${d.paid} ennui, and ${d.who} says that it is not worth that. ${d.who} would know. You hang up ${d.lot}, where everybody can see it.`,
    (d) => `${d.who} has gone, and did not look round. There is a nail over your table, and by now there is something on it: ${d.lot}.`,
    (d) => `“Keep it, then,” said ${d.who}, a good way down the road already. You have ${d.lot}. The stool will be warm until tomorrow.`,
    (d) => `Nobody is sitting there but you. You go on for a little, for the pleasure of it. Then you hang it over the table: ${d.lot}.`,
    has('old', (d) => `${d.who} has got up. There is one nail over the table, so you take down ${d.old}, and hang up ${d.lot}. Somebody has carried off the other before you had made up your mind about it.`),
    has('old', (d) => `You have ${d.lot}, for ${d.paid} ennui and ${d.old}. The nail holds one thing at a time. It is a principle of nails.`),
    is('is', 'parrot', (d) => `${d.who} has got up, and has told the parrot what they think of it. The parrot has told everybody.`),
    is('is', 'clock', (d) => `${d.who} got up last, or first. Since the clock hangs there it is hard to say.`),
  ] },
  'sale-lost': { bad: true, many: 'times you got up first', say: [
    (d) => `You have got up. ${d.who} has ${d.lot} now, and has begun to wonder where to put it.`,
    (d) => `You have sat there for ${d.paid} ennui, and have a stiff knee to show for it. ${d.who} has the rest.`,
    (d) => `You got up. “Ah,” said ${d.who}, and that was all, and it was enough.`,
    (d) => `${d.who} has carried off ${d.lot}. They did not want it. They had wanted you not to have it.`,
    () => `You have got up, as if there were something that you had to see to. Nobody has asked what.`,
    has('near', (d) => `You have got up. ${d.who} had one hand on the hat already, and has put it down again, and is looking at you with something like love.`),
    has('near', (d) => `You got up, and ${d.who} got up a breath later, and sat down again when they saw. It would have been one round more.`),
  ] },
  'sale-over': { many: 'things that somebody else sat for', say: [
    (d) => `${d.who} has got ${d.lot}, by sitting. The third stool was not needed.`,
    (d) => `They have put the stools away. ${d.who} was the last to get up, and has ${d.lot}, and nobody to tell.`,
    (d) => `Beside the table somebody has got up last. It was ${d.who}. There was a little applause, from ${d.who}.`,
  ] },
  'nail-down': { many: 'things that were taken off the nail', say: [
    (d) => `You have taken down ${d.lot}, and put it on the road. It was gone before you had sat down again. The nail looks relieved.`,
    (d) => `${String(d.lot).replace(/^./, (c) => c.toUpperCase())} is not over your table any more. You had sat for it longer than anybody. That is a pity, says the nail, or would.`,
    is('is', 'barrow', () => 'You have taken down the wheelbarrow. It went down the road by itself, downhill, with one thing in it. From now on they carry what they bring, and so they bring one.'),
    is('is', 'parrot', () => 'You have taken down the parrot. It has said “Never again”, in your voice.'),
    is('is', 'clock', () => 'You have taken down the clock. For a moment you had not put it up yet.'),
  ] },
  'nail-bare': { many: 'things that fell off the nail', say: [
    (d) => `The nail over the table has given way. It held ${d.lot} for longer than anybody had said it would.`,
    (d) => `Somebody has come for ${d.lot}. It turns out that it had only been lent. The nail is still there.`,
    is('is', 'parrot', () => 'The parrot has gone. It has said your name from the hill, and then what you get for a boot.'),
    is('is', 'clock', () => 'The clock over the table has got back to where it began, and has stopped. Things go forward again.'),
    is('is', 'ladder', () => 'Somebody has climbed the ladder over the table, and it had been one of the other rungs.'),
    is('is', 'cover', () => 'The glass cover has a crack. Under the table something has laid an egg, out of relief.'),
    ...serial(
      () => 'There is a pale place in the air over the table, where something used to hang.',
    ),
  ] },
};
