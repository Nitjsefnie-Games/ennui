import type { Ctx, Habit } from '../../core/types.ts';
import { GOODS, type Kind } from './goods.ts';
import { say, type Bazaar } from './rules.ts';
import { tell } from './tongue.ts';

/**
 * The table across the road, for whoever has kept this one before. It goes by a card and by nothing else. In a second life
 * the cards are the player's own, from the life before. In a third it does what they have just done, the other way round.
 */
export interface Over {
  cast: 'old' | 'mirror';
  /** Which part of the story it is in, from 1, and for how many beats somebody has been there to see it. */
  step: number;
  age: number;
  card: Card;
  /** How many it has left of what it gives. */
  left: number;
  /** What it has taken, newest last. */
  pile: Kind[];
  /** Cards that have been up, or are to be, the one that was up last at the end. */
  cards: Card[];
  /** When somebody last went there and not to the table, when the card was last of use, and when it was put up. */
  lured: number;
  used: number;
  put: number;
  asks: boolean;
  /** How it was settled. */
  told: '' | 'stays' | 'gone';
}
export interface Card {
  takes: Kind | 'any';
  gives: Kind;
  /** How often it was kept to, in the life it is from. */
  n: number;
}

/** Beats after which it is there, that a part of the story lasts, and after which it has one more of what it gives. */
const COMES = 8;
const PART = 38;
const MORE = 14;
const PARTS = 3;
const MOST = 3;
/** Beats between two who go over, and after which a card that nobody has had a use for says so. */
const LURES = 9;
const IDLE = 30;
/** Cards to choose from at the end of the story, and how many are kept in all. */
const ROW = 3;
const DRAWER = 4;

const plain = (k: string): k is Kind => k in GOODS && GOODS[k as Kind].is.length > 0 && k !== 'coin';
/** What the rules of another life come to, when each has to go on one card. */
export function oldCards(before: readonly Habit[]): Card[] {
  const cards: Card[] = [];
  const add = (takes: Card['takes'], gives: string, n: number) => {
    if (plain(gives) && takes !== gives && !cards.some((c) => c.gives === gives || c.takes === takes)) cards.push({ takes, gives, n });
  };
  for (const h of [...before].sort((a, b) => b.done - a.done)) for (const d of h.dos) {
    if (d.p !== 'bazaar' || d.key !== 'swap') continue;
    const [give = '', who = ''] = [d.args.give, d.args.who];
    const brings = who.startsWith('@has-') ? who.slice(5) : String(h.ifs.find((c) => c.p === 'bazaar' && c.key === 'has' && c.op === 'is')?.v ?? '');
    add(plain(brings) ? brings : 'any', give, h.done);
  }
  for (const [takes, gives] of [['wool', 'grain'], ['egg', 'button'], ['fish', 'bell']] as const) add(takes, gives, 0);
  return cards.slice(0, PARTS - 1);
}

const same = (a: Card, b: Card) => a.takes === b.takes && a.gives === b.gives;
/** The last swap that could go on a card. */
const latest = (s: Bazaar) => s.deals.findLast((d) => d.guest > 0 && plain(d.gave[0]!) && d.got[0] !== undefined && plain(d.got[0]) && d.got[0] !== d.gave[0]);
/** The same as a card: what was given, for what it was given for. */
const swapped = (s: Bazaar): Card | undefined => {
  const last = latest(s);
  return last && { takes: last.got[0]!, gives: last.gave[0]!, n: 0 };
};
/** What the card says just now: some of them go by the last thing that was done at the table. */
function writes(s: Bazaar, o: Over): Card {
  if (o.cast === 'old' && o.step < PARTS) return o.cards[o.step - 1]!;
  const last = latest(s);
  if (!last) return o.card;
  if (o.cast === 'old') return swapped(s)!;
  const [gave, got] = [last.gave[0]!, last.got[0]!];
  if (o.step === 1) return { takes: gave, gives: got, n: 0 };
  if (o.step < PARTS) return { takes: got, gives: gave, n: 0 };
  // One step further than what was done: what comes of what was given, or of that, or of what it was given for.
  const then = (k: Kind): Kind => GOODS[k].then?.[0] ?? k;
  return { takes: got, gives: [then(gave), then(then(gave)), then(got), then(then(got))].find((k) => plain(k) && k !== gave && k !== got) ?? gave, n: 0 };
}

export const sayCard = (c: Card): string => `${GOODS[c.gives].say}, for ${c.takes === 'any' ? 'anything at all' : GOODS[c.takes].say}`;
export const cardKey = (c: Card): string => `${c.takes}>${c.gives}`;

function puts(s: Bazaar, ctx: Ctx, o: Over, card: Card) {
  o.card = card;
  o.left = o.cast === 'old' ? MOST : 1;
  o.put = s.n;
  o.used = s.n;
  // Until it has been settled they lie in the order in which they go up.
  if (o.told === 'stays' || !o.cards.some((c) => same(c, card))) o.cards = [...o.cards.filter((c) => !same(c, card)), card].slice(-DRAWER);
  for (const k of [card.takes, card.gives]) if (k !== 'any' && !s.met.includes(k)) {
    s.met.push(k);
    ctx.first('sense', `n-${k}`);
  }
  ctx.signal('card');
}
function next(s: Bazaar, ctx: Ctx, o: Over) {
  [o.step, o.age] = [o.step + 1, 0];
  if (o.step > PARTS) {
    o.asks = true;
    ctx.first('rule', `over-asks-${o.cast}`);
    return ctx.tell(`over-asks-${o.cast}`, 14);
  }
  const card = writes(s, o);
  if (o.step === 1 || !same(card, o.card)) puts(s, ctx, o, card);
  ctx.first('rule', `over-${o.cast}-${o.step}`);
  ctx.tell(`over-${o.cast}-${o.step}`, 13, { card: sayCard(o.card), n: o.card.n });
}

/** A beat of the table across the road. `here` says whether somebody is there to see what is new. */
export function across(s: Bazaar, ctx: Ctx, here: boolean) {
  if (ctx.again === 0 || s.over?.told === 'gone') return;
  if (!s.over) {
    // Nobody can do what has been done here before anything has.
    if (s.n < COMES || !here || (ctx.again % 2 === 0 && !latest(s))) return;
    const cards = oldCards(ctx.before);
    s.over = { cast: ctx.again % 2 === 1 ? 'old' : 'mirror', step: 0, age: 0, card: { takes: 'candle', gives: 'button', n: 0 }, left: 0, pile: [], cards: ctx.again % 2 === 1 ? cards : [], lured: 0, used: 0, put: 0, asks: false, told: '' };
    for (const key of ['across', 'over-use']) ctx.first('sense', key);
    ctx.first('place', 'across');
    return next(s, ctx, s.over);
  }
  const o = s.over;
  if (o.asks) return;
  if (o.told === '' && here && ++o.age >= PART && (o.step !== PARTS - 1 || latest(s))) return next(s, ctx, o);
  if (o.told === '' || o.cast === 'mirror') {
    const card = writes(s, o);
    if (!same(card, o.card)) puts(s, ctx, o, card);
  }
  if (s.n % MORE === 0 && o.left < (o.cast === 'old' ? MOST : 1)) o.left += 1;
  lures(s, ctx, o);
  const idle = s.n - o.used;
  if (o.told !== 'stays' || o.cast !== 'old' || idle === 0 || idle % IDLE !== 0) return;
  if (here && ctx.first('rule', 'over-idle')) ctx.tell('over-idle', 9, { what: o.card.takes === 'any' ? 'anything' : GOODS[o.card.takes].say });
  ctx.signal('idle');
}

/** Whoever carries what the card asks for may go there instead, and comes back as if they had been given it here. */
function lures(s: Bazaar, ctx: Ctx, o: Over) {
  if (o.left === 0 || o.card.takes === 'any' || s.n - o.lured < LURES || s.due.length > 7) return;
  const at = s.guests.findIndex((g) => g.has === o.card.takes && g.because === '' && g.more === '' && g.want !== 'any' && !g.yours && g.till - s.n < 12);
  if (at < 0) return;
  const [g] = s.guests.splice(at, 1);
  o.lured = s.n;
  o.used = s.n;
  o.left -= 1;
  keeps(o, g!.has as Kind);
  if (GOODS[o.card.gives].then) s.due.push({ id: g!.id, name: g!.name, road: g!.road, because: o.card.gives, owes: '', found: '', pressed: false, at: s.n + 4 + ctx.roll(80, 4) });
  ctx.first('rule', 'lured');
  say(s, ctx, 'lured', 9, { who: g!.name, what: GOODS[g!.has as Kind].say, for: GOODS[o.card.gives].say });
  ctx.signal('lured');
}
const keeps = (o: Over, kind: Kind) => { o.pile = [...o.pile, kind].slice(-4); };

/** The place on the table that somebody means by what they would carry across. */
export function carries(s: Bazaar, what: string, kept: (place: number) => boolean): number {
  const o = s.over;
  if (!o || o.asks || o.told === 'gone' || o.step === 0) return -1;
  const is = (kind: string) => s.table.findIndex((t) => t?.kind === kind);
  if (what !== '@card') return is(what);
  return o.card.takes === 'any' ? s.table.findIndex((t, i) => t !== null && t.kind !== o.card.gives && !kept(i)) : is(o.card.takes);
}
/** Carries what lies there across. True when something came back for it. `needed` says whether somebody sits waiting for that. */
export function carry(s: Bazaar, ctx: Ctx, place: number, needed: boolean): boolean {
  const o = s.over!;
  const { kind } = s.table[place]!;
  const what = GOODS[kind].say;
  if (o.card.takes !== 'any' && o.card.takes !== kind) {
    ctx.first('failure', 'over-none');
    tell(s, ctx, 'over-none', 6, { what });
    return false;
  }
  s.table[place] = null;
  s.gone = { kind, at: s.n };
  keeps(o, kind);
  if (o.left === 0) {
    ctx.first('failure', 'over-empty');
    tell(s, ctx, 'over-empty', 6, { what }, 'card');
    return false;
  }
  o.left -= 1;
  o.used = s.n;
  s.table[place] = { kind: o.card.gives, since: s.n };
  ctx.first('rule', 'across');
  say(s, ctx, 'across', 10, { what, for: GOODS[o.card.gives].say });
  if (needed && ctx.first('rule', 'over-just')) ctx.tell('over-just', 9, { for: GOODS[o.card.gives].say });
  return true;
}

/** Ends its story: with a card that stays up for good, or by clearing it all away. */
export function settles(s: Bazaar, ctx: Ctx, how: 'pin' | 'fold' | 'reach' | 'curtain', card?: Card) {
  const o = s.over!;
  if (o.told === 'stays') {
    puts(s, ctx, o, card!);
    // There is none yet of what it now says, so whoever changes it all the time has a table with nothing on it.
    o.left = 0;
    return say(s, ctx, 'repinned', 7, { card: sayCard(o.card) });
  }
  o.asks = false;
  o.told = how === 'pin' || how === 'reach' ? 'stays' : 'gone';
  if (how === 'reach') o.step = 1;
  if (card) puts(s, ctx, o, card);
  if (o.told === 'gone') for (const kind of ['button' as Kind, ...o.pile].reverse()) {
    const place = s.table.indexOf(null);
    if (place >= 0) s.table[place] = { kind, since: s.n };
  }
  ctx.tell(`did-${how}`, 14, { card: sayCard(o.card) });
}
/** The cards there are to choose from: a row of them at the end of the story, and later every one that is not up, and what was last done here. */
export function choice(s: Bazaar): readonly Card[] {
  const o = s.over;
  if (!o || o.cast !== 'old') return [];
  if (o.asks) return o.cards.slice(-ROW);
  if (o.told !== 'stays') return [];
  const last = swapped(s);
  return [...o.cards, ...(last && !o.cards.some((c) => same(c, last)) ? [last] : [])].filter((c) => !same(c, o.card));
}
/** The card that somebody means. A habit keeps the one that is written on it, also when that has got lost since. */
export function pins(s: Bazaar, ctx: Ctx, key: string): Card | undefined {
  const o = s.over;
  if (!o || (ctx.habit !== 0 && o.told !== 'stays')) return undefined;
  const all = choice(s);
  const last = swapped(s);
  const [takes = '', gives = ''] = key.split('>');
  const card = key === '@last' ? last : key === '@old' ? all[0]
    : all.find((c) => cardKey(c) === key) ?? (ctx.habit !== 0 && plain(gives) && (plain(takes) || takes === 'any') ? { takes, gives, n: 0 } : undefined);
  // A card is not taken down again in the moment it goes up.
  return card && (o.asks || (!same(card, o.card) && s.n > o.put)) ? card : undefined;
}
