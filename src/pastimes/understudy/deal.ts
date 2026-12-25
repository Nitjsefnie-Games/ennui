import { passes } from '../../core/habits.ts';
import type { Beside, IfCard, Lived, Tick } from '../../core/types.ts';
import type { Variant } from '../../core/vary.ts';
import { ANY_TIME, asked, blame, burns, DARK, does, effect, glance, holds, live, longest, outs, PASSING, planOf, READ, SPAN, STEP, withWay, type Card, type Effect, type Evening, type Glance, type Goal, type Sent } from './hour.ts';

/** One changed card, by a name that means the same on every evening. */
export interface Way extends Variant {
  key: string;
  /** What they know it by once it has fooled them: whose card it is, what it asks about, and which way round. */
  kind: string;
}
/** What they know of a card. It is forgotten with the card. */
export interface Known {
  id: number;
  kind: string;
}

/** Whether what a card asks can be read off a strip. */
export const isRead = (c: IfCard) => c.p === 'ember' && READ.some((k) => k === c.key);

/** Every way to change one card of a habit that can be read off the page. */
export function waysOf(beside: Beside, e: Evening, wall: readonly Card[], h: Card): Way[] {
  return beside.variants(planOf(e, wall), h).flatMap((v): Way[] => {
    const own = h.when.key;
    if (v.card === 0) return [{ ...v, key: `>${v.draft.when.key}`, kind: `${own}>${v.draft.when.key}` }];
    if (v.card > 0 && v.draft.ifs.length < h.ifs.length) return [{ ...v, key: `-${v.card}`, kind: `${own}-${h.ifs[v.card - 1]!.key}` }];
    const c = v.draft.ifs.at(v.card > 0 ? v.card - 1 : -1);
    if (!c || !isRead(c)) return [];
    return [{ ...v, key: `${Math.max(0, v.card)}${c.key}.${c.op}.${c.v}`, kind: `${own}.${c.key}.${c.op}` }];
  });
}
export const wayOf = (beside: Beside, e: Evening, wall: readonly Card[], id: number, key: string): Way | undefined => {
  const h = wall.find((x) => x.id === id);
  return h && waysOf(beside, e, wall, h).find((w) => w.key === key);
};
/** A card with several of these changes on it at once, each of them to another part of it. */
export const together = (h: Card, ways: readonly Way[]): Card => ({
  ...h, when: ways.find((w) => w.card === 0)?.draft.when ?? h.when,
  ifs: [...h.ifs.flatMap((c, i) => { const w = ways.find((x) => x.card === i + 1); return !w ? [c] : w.draft.ifs.length < h.ifs.length ? [] : [w.draft.ifs[i]!]; }), ...ways.flatMap((w) => (w.card < 0 ? [w.draft.ifs.at(-1)!] : []))],
});
/** The same by their keys, with spaces between. Nothing where one of them is no way to change it. */
export function cardBy(beside: Beside, e: Evening, wall: readonly Card[], id: number, keys: string): Card | undefined {
  const h = wall.find((x) => x.id === id);
  if (!h) return undefined;
  const all = waysOf(beside, e, wall, h);
  const ways = keys.split(' ').map((key) => all.find((w) => w.key === key));
  return ways.every((w) => w !== undefined) ? together(h, ways) : undefined;
}
/** What is changed on a wall: a way for one card, or for two, written `way+card:way`. */
export const changesOf = (id: number, key: string): { id: number; key: string }[] => key.split('+').map((k, i) => { const at = k.indexOf(':'); return i === 0 ? { id, key: k } : { id: Number(k.slice(0, at)), key: k.slice(at + 1) }; });
/** The wall with that on it. Nothing where there is no such way. */
export function wallWith(beside: Beside, e: Evening, wall: readonly Card[], id: number, key: string): Card[] | undefined {
  return changesOf(id, key).reduce<Card[] | undefined>((on, c) => { const w = on && wayOf(beside, e, wall, c.id, c.key); return w && withWay(on, c.id, w.draft); }, [...wall]);
}
/** Which of its ifs a changed habit says no with. */
const cardOf = (w: Way) => (w.card < 0 ? w.draft.ifs.length : w.card);

/** So often a card can say no in the book, and somebody can still think it through. */
export const FEW = 3;
const MANY = 99;

/** What comes of one way that does something to an evening. */
export interface Found extends Effect {
  id: number;
  key: string;
  kind: string;
  /** The evenings of the book that show it up. */
  no: number[];
  /**
   * How often it says no in the book, and does no harm by it. At 0 a number stands out and leads straight to it. A few can be
   * thought through, and nobody can say what comes of many: each of them changes what is so at the next.
   */
  nays: number;
}

/** What it costs to take up an evening, in hours: to let the house grow old, and to see what there is to change. And to go on with it in the next beat. */
const BEGIN = 8;
const AGAIN = 3;

/** What is looked for in an evening: a number that stands out, a thought that has not been had too often, that there is no answer, or anything. */
export type Want = 'look' | 'thought' | 'nothing' | 'any';

/** How far the ways to change something about an evening have been gone through. */
export interface Sifting {
  want: Want;
  kind: Goal['kind'];
  e: Evening;
  book: Evening[];
  at: number;
  found: Found[];
  /** What is to be read on whose card that does something for tonight, whatever their book says to it. */
  inks: string[];
}
/** Darkness is wanted, whenever it is. */
export const anyTime = (kind: Goal['kind']): boolean => !['seen', 'stay', 'two', 'burn'].includes(kind);
/** What is to be read for a way: a sense, or `when`. */
export const readingOf = (key: string, h: Card): string => (key.startsWith('>') ? 'when' : key.startsWith('-') ? h.ifs[Number(key.slice(1)) - 1]!.key : /^\d+(\w+)/.exec(key)![1]!);

/** How many hours next door can still be lived in this beat. */
export interface Time {
  left: number;
}
/** Goes through the ways for as long as there is time. `over`: that were all. `no`: this evening will not do. */
export function sift(beside: Beside, l: Sifting, wall: readonly Card[], known: readonly Known[], time: Time): 'more' | 'over' | 'no' {
  const nights = [l.e, ...l.book].map((e) => live(beside, e, wall));
  time.left -= l.at === 0 ? BEGIN : AGAIN;
  const all = wall.flatMap((h) => {
    const rings = nights.map((n) => asked(n, h) as unknown as Record<string, number>[]);
    return waysOf(beside, l.e, wall, h).filter((w) => !known.some((k) => k.id === h.id && k.kind === w.kind)).map((w) => {
      // One more *if* changes nothing on an evening on which it never says no.
      const more = w.card === -1 ? w.draft.ifs.at(-1)! : undefined;
      const says = rings.map((r) => (more ? r.filter((saw) => !passes(more, saw[more.key]!)).length : 1));
      return { h, w, says, inBook: says.slice(1).reduce((a, b) => a + b, 0) };
    });
  }).filter((x) => x.says[0]! > 0).sort((a, b) => Math.sign(a.inBook) - Math.sign(b.inBook));
  // What says no tonight alone comes first: whether there is such a card decides about most evenings.
  const plainly = all.findLastIndex((x) => x.inBook === 0);
  for (; l.at < all.length; l.at++) {
    if (l.want === 'look' && l.at > plainly && l.found.length === 0) return 'no';
    if (time.left <= 0) return 'more';
    const { h, w, says, inBook } = all[l.at]!;
    // What nobody can think through is no answer to a thought, and where nothing is wanted one more no is as good as none.
    if (l.want !== 'nothing' && l.kind !== 'whose' && w.card === -1 && inBook > FEW + 1) continue;
    const next = withWay(wall, h.id, w.draft);
    time.left--;
    const does = effect(nights[0]!, glance(beside, l.e, wall, next, nights[0]));
    const long = longest(does);
    // A card that only puts it out for a moment may do more with a second one.
    if (l.kind === 'both' ? long === 0 && does.outs.length === 0 : l.kind === 'burn' ? !does.lit.some(([a, b]) => b - a >= PASSING) : anyTime(l.kind) || l.kind === 'stay' ? long < DARK : l.kind === 'two' ? long < PASSING / STEP : long === 0 && does.outs.length === 0) continue;
    const ink = `${h.id} ${readingOf(w.key, h)}`;
    if (!l.inks.includes(ink)) l.inks.push(ink);
    const no: number[] = [];
    let nays = w.card === -1 ? 0 : 1;
    // Somebody else has been at that card, and it was tried on nothing.
    if (l.kind !== 'whose') for (const [i, e] of l.book.entries()) {
      // Whoever is asked after another card finds what that one has just done, a dish that has been filled for example: what they would say is known only once it is lived.
      if (says[i + 1] === 0 && wall.find((x) => x.when.key === h.when.key) === h) continue;
      time.left--;
      const night = glance(beside, e, wall, next, nights[i + 1]);
      if (w.card !== 0) nays += night.calls.filter((c) => c.h === h.id && c.card === cardOf(w)).length;
      if (holds(nights[i + 1]!, night)) continue;
      no.push(i);
      if (l.want !== 'nothing') break;
    }
    // What only the page shows up that nobody has read is what leads astray there.
    const unread = l.kind === 'page' && no[0] === l.book.length - 1;
    if (l.want === 'nothing' ? no.length === 0 && l.kind === 'dark' : no.length > 0 && !unread) {
      if (l.want === 'nothing') return 'no';
      continue;
    }
    // A number that stands out does for a long darkness, whenever it is, and where it takes two cards none does it alone.
    if ((l.want === 'thought' && (l.kind === 'dark' || l.kind === 'reach') && nays === 0) || (l.kind === 'both' && long >= DARK)) return 'no';
    l.found.push({ id: h.id, key: w.key, kind: w.kind, no, nays: Math.min(nays, MANY), ...does });
  }
  return l.kind === 'both' ? pairs(beside, l, wall, known, time, all.length) : 'over';
}

/** So many ways to put it out for a moment are tried with a second card, and so many pairs are enough. */
const FIRSTS = 6;
const PAIRS = 3;
/**
 * Goes on with a second card beside each of those that did a little. Of all the ways in which one of them says no to the same tonight, only that is tried which says no least often
 * in their book: anybody who thinks about it would come to that one.
 */
function pairs(beside: Beside, l: Sifting, wall: readonly Card[], known: readonly Known[], time: Time, from: number): 'more' | 'over' {
  const enough = () => l.found.filter((x) => x.key.includes('+')).length >= PAIRS;
  if (enough()) return 'over';
  const nights = [l.e, ...l.book].map((e) => live(beside, e, wall));
  const firsts = l.found.filter((f, i, all) => !f.key.includes('+') && all.findIndex((x) => x.id === f.id && x.outs.join() === f.outs.join()) === i).toSorted((a, b) => a.nays - b.nays).slice(0, FIRSTS);
  let at = from;
  for (const f of firsts) {
    const on = wallWith(beside, l.e, wall, f.id, f.key)!;
    const [night, ...book] = [l.e, ...l.book].map((e) => live(beside, e, wall, on));
    for (const h of wall) {
      if (h.id === f.id) continue;
      const rings = [night!, ...book].map((n) => asked(n, h));
      const best = new Map<string, { w: Way; nays: number }>();
      for (const w of waysOf(beside, l.e, wall, h)) {
        if (known.some((k) => k.id === h.id && k.kind === w.kind)) continue;
        const [mine, ...others] = rings.map((r) => r.map((saw) => (w.card === 0 || w.draft.ifs.every((c) => passes(c, saw[c.key as 'wick'])) ? 0 : 1) as number));
        if (w.card !== 0 && !mine!.includes(1)) continue;
        const says = w.card === 0 ? w.key : mine!.join('');
        const nays = others.flat().reduce((a, b) => a + b, 0);
        if (nays < (best.get(says)?.nays ?? Infinity)) best.set(says, { w, nays });
      }
      for (const { w, nays } of best.values()) {
        // What has been tried in a beat before this one need not be tried again.
        if (at++ < l.at) continue;
        if (time.left <= 0) return 'more';
        l.at = at;
        time.left--;
        const both = withWay(on, h.id, w.draft);
        const does = effect(nights[0]!, glance(beside, l.e, wall, both, night, on));
        if (longest(does) < DARK) continue;
        if (!l.book.every((e, i) => { time.left--; return holds(nights[i + 1]!, glance(beside, e, wall, both, book[i], on)); })) continue;
        // In the order in which they hang, as whoever changes them names them.
        const [a, b] = wall.indexOf(h) < wall.findIndex((x) => x.id === f.id) ? [{ id: h.id, key: w.key }, f] : [f, { id: h.id, key: w.key }];
        l.found.push({ id: a.id, key: `${a.key}+${b.id}:${b.key}`, kind: '', no: [], nays: f.nays + nays, ...does });
        if (enough()) return 'over';
      }
    }
  }
  return 'over';
}

/** Whose thoughts these are: a word for each thing there is to see before one can be sure of a card. */
export type Thought =
  /** Tonight: a number, or a kind of draught, that there is nowhere else. */
  | 'number' | 'word'
  /** The match cannot be struck; it is asked twice and refused twice; a wick that is left long; a hand that is missing for a moment. */
  | 'lent' | 'twice' | 'wick' | 'blink'
  /** No air, too much tallow, another when, something they have added themselves. */
  | 'air' | 'drown' | 'when' | 'theirs'
  /** In the book: it would have gone out all the same; a sigh does nothing to a good flame, nor a gust to a tall one; the next yes comes in time; the evening is over before it matters; it goes out then instead of a little later. */
  | 'free' | 'sigh' | 'gust' | 'yes' | 'late' | 'swap'
  /** An evening of the book once more. What stands out makes it dark at another time. It is asked again, and lit. */
  | 'twin' | 'elsewhere' | 'again'
  /** Nothing can be done: that evening has been, or it has not. */
  | 'nothing' | 'still'
  /** It takes two cards. It would have been out, and burns. Somebody else has been at a card. */
  | 'both' | 'mend' | 'whose';

const sameHour = (a: Evening, b: Evening) => a.seed === b.seed && a.age === b.age;

/** What there is to see before one can be sure of this card. */
export function thoughts(beside: Beside, tonight: Evening, book: readonly Evening[], wall: readonly Card[], wrote: readonly number[], f: Pick<Found, 'id' | 'key' | 'nays'>): Thought[] {
  const h = wall.find((x) => x.id === f.id)!;
  const w = wayOf(beside, tonight, wall, f.id, f.key)!;
  const next = withWay(wall, h.id, w.draft);
  const all = new Set<Thought>();
  const does = h.dos[0]?.key;
  const [was, night] = [live(beside, tonight, wall), live(beside, tonight, wall, next)];
  const mine = (n: Lived) => n.calls.filter((c) => c.h === h.id);
  if (book.some((e) => sameHour(e, tonight))) all.add('twin');
  if (w.card > 0 && wrote.includes(h.id)) all.add('theirs');
  const why = blame(was, night, next, tonight.goal);
  if (why.some((b) => b.why === 'lent')) all.add('lent');
  if (why.some((b) => b.why === 'air')) all.add('air');
  if (night.wrongs.filter((t) => t.kind === 'drowned').length > was.wrongs.filter((t) => t.kind === 'drowned').length) all.add('drown');
  if (w.card === 0) return [...all.add('when')];
  if (does === 'trim') all.add('wick');
  if (does === 'shield' && !all.has('lent')) all.add('blink');
  if (does === 'feed' && mine(night).some((c, i, calls) => c.card === cardOf(w) && calls[i + 1]?.card === cardOf(w))) all.add('twice');
  if (f.nays === 0) all.add(w.draft.ifs[cardOf(w) - 1]!.key === 'force' ? 'word' : 'number');
  for (const e of book) {
    const [b, n] = [live(beside, e, wall), live(beside, e, wall, next)];
    const calls = mine(n);
    calls.forEach((c, i) => {
      if (c.card !== cardOf(w)) return;
      const at = c.at - n.from;
      const then = calls[i + 1];
      if (does === 'feed') all.add(then ? 'yes' : 'late');
      else if (does === 'shield') {
        const within = (x: Lived) => outs(x).some((t) => t >= at && t <= at + 80);
        const force = n.heard!.find((x) => x.at === c.at && x.key === h.when.key)?.saw.force;
        all.add(within(b) ? 'free' : within(n) ? 'swap' : force === 1 ? 'sigh' : force === 2 ? 'gust' : 'late');
      } else all.add(then ? 'yes' : 'late');
    });
  }
  return [...all];
}

/** How long after a card has said no something can come of it, and somebody still sees what it was. */
const SOON = 240;
/**
 * Whether it can be seen coming: a time at which this card is asked on the evening as it is, at which it says no and still does once it
 * hangs there, and soon after that one of these comes. Otherwise one thing has led to another, and nobody could have said so.
 */
export function foreseen(was: Lived, night: Glance, h: Card, w: Way, comes: readonly Tick[]): boolean {
  if (w.card === 0) return true;
  const no = asked(was, h).filter((saw) => !w.draft.ifs.every((c) => passes(c, saw[c.key as 'wick']))).map((x) => x.at);
  const said = night.calls.filter((c) => c.h === h.id && c.card === cardOf(w)).map((c) => c.at - night.from).filter((t) => no.includes(t));
  return comes.some((t) => said.some((r) => r <= t + STEP && t - r <= SOON));
}
/** The same of what is wanted tonight. */
export function plain(beside: Beside, tonight: Evening, wall: readonly Card[], f: Pick<Found, 'id' | 'key' | 'spans' | 'outs'>): boolean {
  const w = wayOf(beside, tonight, wall, f.id, f.key)!;
  const { kind, at, to } = tonight.goal;
  if (kind === 'burn') return true;
  const comes = anyTime(kind) ? f.spans.filter(([a, b]) => b - a >= DARK * STEP).map(([a]) => a)
    : kind === 'seen' ? [...f.outs, ...f.spans.map(([a]) => a)].filter((t) => t >= at - STEP && t < to) : f.spans.filter(([a, b]) => a <= at && b > at).map(([a]) => a);
  return foreseen(live(beside, tonight, wall), live(beside, tonight, wall, withWay(wall, f.id, w.draft)), wall.find((h) => h.id === f.id)!, w, comes);
}
/** How many things have to be seen at once: that a match is away, or that somebody passes, is said on the page, and that a no is asked again is seen on every strip. */
export const steps = (all: readonly Thought[]): number => all.filter((t) => !['lent', 'blink', 'twin', 'yes', 'late'].includes(t)).length;

/** The thought by which an answer is found, where several go into it: the first of these. */
const CHIEF: readonly Thought[] = ['number', 'word', 'theirs', 'when', 'air', 'drown', 'twice', 'free', 'swap', 'gust', 'sigh', 'wick', 'late', 'yes'];
/** Its name, and its name together with what is new about it this time. */
export function chief(all: readonly Thought[], does: string, goal: Goal): [string, string] {
  const first = CHIEF.find((t) => all.includes(t)) ?? 'plain';
  const name = first === 'when' ? `when ${does}` : first;
  return [name, `${name} ${all.includes('lent') ? 'lent' : goal.kind}`];
}
/** What a thought is still worth: the second time it has to come in other company, and the third time it is none, as is the one that has just been had. A number is looked up, however often. */
export const worth = ([name, now]: readonly [string, string], met: Readonly<Record<string, number>>, last = ''): number => (name === last ? 0 : name === 'number' || name === 'word' ? 1 : !met[name] ? 2 : met[name] === 1 && !met[now] ? 1 : 0);

/** When somebody could pass, so that one of these cards does it. */
export function times(kind: Goal['kind'], was: Lived, found: readonly Found[], roll: (i: number, n: number) => number): Goal[] {
  if (kind === 'reach') return [...new Set(found.filter((f) => f.no.length === 0).map((f) => f.id))].map((only) => ({ ...ANY_TIME, kind, only }));
  if (anyTime(kind)) return [{ ...ANY_TIME, kind }];
  const all: Goal[] = [];
  if (kind === 'burn') {
    // Whoever passes is there as late in the darkness as can be: by then it is plain that it was out.
    for (const f of found) for (const [a, b] of f.lit) {
      const at = Math.floor((b - PASSING) / 20) * 20;
      if (at >= a && at >= 60 && at <= SPAN - 120 && !all.some((g) => g.at === at)) all.push({ kind, at, to: at + PASSING });
    }
    return all;
  }
  const add = (at: number, to: number) => {
    if (at < 60 || to > SPAN - 60 || all.some((g) => g.at === at && g.to === to)) return;
    if (kind === 'two' ? burns(was, at, at + PASSING) && burns(was, to, to + PASSING) : burns(was, at, to)) all.push({ kind, at, to });
  };
  found.forEach((f, i) => {
    // Nobody passes to the second.
    const from = (t: number) => Math.floor((t - STEP * roll(i, 4)) / 20) * 20;
    if (kind === 'seen') for (const t of [...f.outs, ...f.spans.map(([a]) => a)]) add(from(t), from(t) + PASSING);
    else for (const [a, b] of f.spans) {
      const at = Math.ceil((a + 10) / 20) * 20;
      if (kind === 'stay' && at + 2 * PASSING <= b) add(at, at + 2 * PASSING);
      if (kind === 'two' && at + PASSING <= b) add(at, Math.ceil((b + 20) / 20) * 20);
    }
  });
  return all;
}
export const answers = (goal: Goal, found: readonly Found[]): Found[] => found.filter((f) => f.no.length === 0 && (goal.only === undefined || f.id === goal.only) && does(goal, f));

/** Whether each of those who come has something to do with it: without them none of these would do. */
export function needs(beside: Beside, tonight: Evening, wall: readonly Card[], found: readonly Pick<Found, 'id' | 'key'>[]): boolean[] {
  const next = found.map((f) => wallWith(beside, tonight, wall, f.id, f.key)!);
  return tonight.sent.map((_, i) => {
    const e = { ...tonight, sent: tonight.sent.filter((_x, j) => j !== i) };
    const was = glance(beside, e, wall);
    return next.some((on) => !does(tonight.goal, effect(was, glance(beside, e, wall, on))));
  });
}

/** Has somebody come just when it matters: a little before or after something is asked for next door. */
export function place(beside: Beside, e: Evening, wall: readonly Card[], what: string, roll: (i: number, n: number) => number): Evening {
  const near: Record<string, [string, number][]> = {
    blow: [['low', -10], ['low', -20], ['smoke', 10], ['smoke', -10], ['draught', -10], ['low', 60]],
    tallow: [['low', 10], ['low', 60], ['low', -10], ['low', -40]],
    gale: [['low', -20], ['low', -40], ['smoke', -20], ['dark', 20]],
    matches: [['draught', -20], ['low', -20], ['draught', -100], ['dark', -20]],
  };
  const night = live(beside, e, wall);
  const [key, off] = near[what]![roll(0, near[what]!.length)]!;
  const rings = night.heard!.filter((x) => x.key === key).map((x) => x.at - night.from + off).filter((t) => t >= 60 && t <= SPAN - 240);
  const at = rings.length > 0 ? rings[roll(1, rings.length)]! : 60 + STEP * roll(2, 80);
  const sent: Sent[] = [...e.sent, { what, at }];
  return { ...e, sent: sent.sort((a, b) => a.at - b.at) };
}

/** The same evening once more, with one thing about it that is not as it was. */
export function change(beside: Beside, e: Evening, wall: readonly Card[], roll: (i: number, n: number) => number): Evening {
  const sent = e.sent.map((x) => ({ ...x }));
  const which = sent[roll(0, sent.length)];
  const how = roll(1, 4);
  const other = ['blow', 'tallow', 'gale', 'matches'][roll(2, 4)]!;
  if (how === 0 && sent.length < 2 || !which) return place(beside, { ...e, sent }, wall, other, (i, n) => roll(10 + i, n));
  if (how === 1 && sent.length > 1) sent.splice(sent.indexOf(which), 1);
  else if (how === 2) which.what = other;
  else which.at = Math.max(60, Math.min(960, which.at + [-60, -40, -20, -10, 10, 20, 40, 60][roll(3, 8)]!));
  return { ...e, sent: sent.sort((a, b) => a.at - b.at) };
}
