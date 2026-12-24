import { isLeave, passes } from '../../core/habits.ts';
import type { Beside, Habit, HabitDraft, Lived, Plan, Tale, Tick, Value } from '../../core/types.ts';

/** How long one visit is told for, and how far apart two moments of it are: as far as two beats next door. */
export const SPAN = 1200;
export const STEP = 10;

/**
 * What is wanted of an evening. `dark`: darkness, whenever. `seen`: it goes out while somebody passes, from `at` until `to`. `stay`: it is
 * dark for as long as somebody sits there. `two`: it is dark for whoever passes at `at`, and burns for whoever passes at `to`. `burn`: it would
 * be out while somebody passes, and is to burn. The others want darkness, whenever, as well: `both` takes a card more, `reach` has only one card within reach, for `page` there
 * is an evening in their book that the player has not seen, and on a `whose` it is dark already, and somebody else has been at one of their cards.
 */
export interface Goal {
  kind: 'dark' | 'seen' | 'stay' | 'two' | 'burn' | 'both' | 'reach' | 'page' | 'whose';
  at: Tick;
  to: Tick;
  /** The one card within reach. */
  only?: number;
}
export const ANY_TIME: Goal = { kind: 'dark', at: 0, to: 0 };
/** How long it takes somebody to go by. */
export const PASSING = 60;

/** An evening: which one it is, how long they have looked after the candle until then, who came, and what was wanted of it. */
export interface Evening {
  /** Counted from the first. */
  n: number;
  seed: number;
  age: Tick;
  sent: Sent[];
  goal: Goal;
}

/** A finger on the wall: a habit, and one of its ifs from 1 on, or 0 for what is left of it without them. `-1.0` is the empty nail. */
export type Finger = string;
export const NAIL = '-1.0';
export const finger = (id: number, card: number): Finger => `${id}.${card}`;

/** What comes next door, and when. */
export interface Sent {
  what: string;
  at: Tick;
}

export type Card = HabitDraft & { id: number };

/** What a card can ask that is to be read off a strip. */
export const READ = ['wick', 'wax', 'stale', 'force'] as const;

/** `wall` is what was on it until that evening, and `habits` what is on it then. */
export const planOf = ({ seed, age, sent }: Evening, wall: readonly Card[], habits = wall): Plan => ({
  house: { seed, deal: ['ember'], age, until: wall }, habits, seconds: SPAN, closely: true,
  // They see to it that it burns before they go.
  doings: [{ p: 'ember', key: 'light', args: {}, after: 0 }, ...sent.map(({ what, at }) => ({ p: 'ember', visit: what, after: at }))],
});

/** What a search has to know of an evening. That is less than there is: whose doing it was that it went out is another matter, see `glance`. */
export interface Glance extends Pick<Lived, 'from' | 'fared'> {
  wrongs: readonly Pick<Tale, 'at' | 'kind'>[];
  calls: readonly Pick<Lived['calls'][number], 'at' | 'h' | 'card'>[];
}

/** A flame that burns is never quite nothing. */
const isDark = (night: Pick<Glance, 'fared'>): boolean[] => night.fared.ember!.map((x) => x === 0);
const darkness = (night: Glance): number => isDark(night).filter(Boolean).length;
/** What went out through no fault of a card: whatever was sent put it out, and that is what it came for. */
const BLAMELESS = ['visited', 'drowned'];
const OUT = [...BLAMELESS, 'blown', 'snipped', 'smothered', 'starved'];
const goesOut = <T extends Glance>(night: T): T['wrongs'][number][] => night.wrongs.filter((t) => OUT.includes(t.kind));
/** When it went out, for however short a time. */
export const outs = (night: Glance): Tick[] => goesOut(night).map((t) => t.at - night.from);

/** So many looks of darkness more than there would have been are a card's doing: half a minute. */
export const LONG = 3;

/** Whether nobody would complain about the second of two evenings: it goes out no more often than the first, and is not dark for half a minute longer. */
export const holds = (without: Glance, night: Glance): boolean =>
  goesOut(night).length <= goesOut(without).length && darkness(night) - darkness(without) < LONG;

export interface Blame {
  finger: Finger;
  /** Which sentence says it. */
  why: 'refused' | 'early' | 'full' | 'air' | 'empty' | 'lent' | 'late' | 'nobody' | 'out' | 'drown';
  /** Seconds into the hour. */
  at: Tick;
  /** What the card that refused saw. */
  saw?: Value;
  /** What nobody minded, or what the card asked about. */
  key?: string;
}

/** Which cards gave way, whatever came first of it first: those behind the longest darkness, or behind its going out at all. */
export function blame(without: Lived, night: Lived, habits: readonly Card[], goal = ANY_TIME): Blame[] {
  if (goal.kind !== 'seen' && holds(without, night)) return [];
  const found: Blame[] = [];
  const add = (b: Blame) => { if (!found.some((x) => x.finger === b.finger)) found.push(b); };
  const habit = (id: number) => habits.find((x) => x.id === id);
  const isIf = (h: number, card: number) => card > 0 && card <= habit(h)!.ifs.length;
  /** Several things can be so within one moment, and what counts is the one that the card said no to. */
  const refused = (h: number, card: number, t: Tick): Blame => {
    const c = habit(h)!.ifs[card - 1]!;
    const saw = night.heard!.filter((x) => x.at === t && x.key === habit(h)!.when.key).map((x) => x.saw[c.key]!);
    return { finger: finger(h, card), why: 'refused', at: t - night.from, key: c.key, saw: saw.find((v) => !passes(c, v)) ?? saw[0]! };
  };
  /** What let it go out. */
  const out = ({ at, kind, h, card }: Lived['wrongs'][number]) => {
    if (BLAMELESS.includes(kind)) return;
    const call = h > 0 && night.calls.findLast((c) => c.h === h && c.at <= at && (!isIf(h, card) || c.card === card));
    if (!call) add({ finger: NAIL, why: 'nobody', at: at - night.from, key: kind === 'starved' ? 'low' : 'draught' });
    else if (isIf(h, card)) add(refused(h, card, call.at));
    else add({ finger: finger(h, 0), why: kind === 'smothered' ? 'air' : kind === 'starved' ? 'late' : card > 0 ? 'full' : 'early', at: call.at - night.from });
  };

  const [dark, before] = [isDark(night), isDark(without)];
  let run = { from: 0, n: 0 };
  for (let i = 0; i < dark.length; i++) {
    if (!dark[i] || before[i]) continue;
    let n = 0;
    while (dark[i + n]) n++;
    if (n > run.n) run = { from: i, n };
    i += n;
  }
  const more = goesOut(night).filter((t) => !without.wrongs.some((x) => x.at === t.at && OUT.includes(x.kind)));
  const passed = goal.kind === 'seen' ? more.find((t) => t.at - night.from >= goal.at && t.at - night.from < goal.to) : undefined;
  if (passed || run.n < LONG) {
    const fault = passed ?? more[0];
    if (fault) {
      out(fault);
      if (fault.kind === 'drowned') add({ finger: finger(fault.h, -2), why: 'drown', at: fault.at - night.from });
      add({ finger: finger(fault.h, -1), why: 'out', at: fault.at - night.from });
    }
    return found;
  }
  const [from, to] = [night.from + run.from * STEP, night.from + (run.from + run.n) * STEP];
  /** Others may wait for the same, and it is not their match. */
  const sees = (h: number, key: string, does: string) => habit(h)?.when.key === key && !!habit(h)?.dos.some((d) => d.key === does);
  const asked = night.calls.filter((c) => c.at >= from && c.at <= to && sees(c.h, 'dark', 'light'));
  if (asked.length === 0) add({ finger: NAIL, why: 'nobody', at: from - night.from, key: 'dark' });
  for (const c of asked) {
    if (isIf(c.h, c.card)) add(refused(c.h, c.card, c.at));
    else if (c.card > 0 && night.heard!.find((x) => x.key === 'dark' && x.at === c.at)?.saw.lent === 'lent') {
      const why = night.wrongs.findLast((t) => t.at <= c.at);
      if (why?.kind === 'drowned') add({ finger: finger(why.h, -2), why: 'drown', at: why.at - night.from });
      else if (why) out(why);
      add({ finger: finger(c.h, 0), why: 'lent', at: c.at - night.from });
    } else if (c.card > 0 && (night.heard!.find((x) => x.key === 'dark' && x.at === c.at)?.saw.wax as number) < 60) {
      const low = night.calls.findLast((x) => x.at <= c.at && sees(x.h, 'low', 'feed'));
      if (!low) add({ finger: NAIL, why: 'nobody', at: c.at - night.from, key: 'low' });
      else if (isIf(low.h, low.card)) add(refused(low.h, low.card, low.at));
      add({ finger: finger(c.h, 0), why: 'empty', at: c.at - night.from });
    }
  }
  return found;
}

/** How many looks it is dark for at a stretch. */
export function darkest(night: Glance): number {
  let [best, n] = [0, 0];
  for (const dark of isDark(night)) best = Math.max(best, (n = dark ? n + 1 : 0));
  return best;
}
/** How much darker the second of two hours is, in seconds. */
export const darker = (without: Lived, night: Lived): number => Math.max(0, darkness(night) - darkness(without)) * STEP;
/** So many looks of darkness at a stretch, and it was worth slipping a card in for. */
export const DARK = 12;

/** What a card changes about an evening: every stretch that is dark only with it, and every time it goes out only with it. */
export interface Effect {
  spans: [Tick, Tick][];
  outs: Tick[];
  /** Every stretch that was dark, and burns with it. */
  lit: [Tick, Tick][];
}
export function effect(without: Glance, night: Glance): Effect {
  const [before, after] = [isDark(without), isDark(night)];
  const stretches = (is: (i: number) => boolean) => after.reduce<Effect['spans']>((all, _, i) => {
    if (!is(i)) return all;
    const last = all.at(-1);
    if (last?.[1] === i * STEP) last[1] += STEP;
    else all.push([i * STEP, (i + 1) * STEP]);
    return all;
  }, []);
  const [known, gone] = [outs(without), outs(night)];
  return {
    spans: stretches((i) => after[i]! && !before[i]), outs: gone.filter((t) => !known.includes(t)),
    lit: stretches((i) => before[i]! && !after[i] && !gone.some((t) => t >= i * STEP && t < (i + 1) * STEP)),
  };
}
export const longest = ({ spans }: Pick<Effect, 'spans'>): number => Math.max(0, ...spans.map(([a, b]) => (b - a) / STEP));

/** Whether nothing goes out in a stretch of an evening, and nothing is dark. */
export const burns = (night: Lived, from: Tick, to: Tick): boolean =>
  !outs(night).some((t) => t >= from && t < to) && !isDark(night).some((dark, i) => dark && i * STEP >= from - STEP && i * STEP < to);
/** Whether a card does what is wanted. Without it the evening burns wherever somebody passes: it is dealt like that. */
export function does({ kind, at, to }: Goal, { spans, outs: gone, lit }: Effect): boolean {
  const meets = (from: Tick, until: Tick) => gone.some((t) => t >= from && t < until) || spans.some(([a, b]) => a < until && b > from);
  const covers = (from: Tick, until: Tick) => spans.some(([a, b]) => a <= from && b >= until);
  switch (kind) {
    case 'seen': return meets(at, to);
    case 'stay': return covers(at, to);
    case 'two': return covers(at, at + PASSING) && !meets(to, to + PASSING);
    case 'burn': return lit.some(([a, b]) => a <= at && b >= to);
    default: return spans.some(([a, b]) => b - a >= DARK * STEP);
  }
}

/** When draughts arrive, and which. A slow one is heard at the door. */
export function draughts(night: Lived): { at: Tick; force: number }[] {
  const heard = night.heard!.map((x) => ({ key: x.key, at: x.at - night.from, force: x.saw.force as number }));
  return heard.filter((x) => x.key === 'draught').map(({ at, force }) => {
    const slow = heard.some((x) => x.key === 'door' && x.at > at && x.at <= at + 70);
    return { at: at + (slow ? 70 : 30), force };
  });
}

/** A time at which a card did not do what it did before, or did what it did not, and what kept that from coming to anything. */
export interface Idle {
  at: Tick;
  how: 'no' | 'left' | 'more';
  /** Undefined where it cannot be told in a word. */
  why?: 'flame' | 'hand' | 'dark' | 'same' | 'over' | 'lent' | 'fed' | 'unfed' | 'smoke' | 'air' | 'room' | 'wick';
  /** What the flame stood up to, when it was fed after all, or how long it smoked, unless that was to the end. */
  n?: number;
}

/** What was different about a changed card, on an evening on which nothing came of it. */
export function idle(was: Lived, night: Lived, h: Card, next: Card): Idle[] {
  const acts = (n: Lived) => n.calls.filter((c) => c.h === h.id && c.did.length > 0).map((c) => c.at - n.from);
  const [before, after] = [acts(was), acts(night)];
  const swaps = h.when.key !== next.when.key;
  const less = swaps ? before.filter((t) => !after.includes(t)) : asked(night, next).filter((saw) => !next.ifs.every((c) => passes(c, saw[c.key as 'wick']))).map((x) => x.at);
  // What the senses said at the look after that moment, and so a beat later than whatever came just before it.
  const at = (t: Tick, key: string) => night.seen![`ember.${key}`]![Math.floor(t / STEP)];
  const gone = outs(night);
  const does = h.dos[0]?.key;
  const spared = (t: Tick): Pick<Idle, 'why' | 'n'> => {
    if (does === 'shield') {
      const d = draughts(night).find((x) => x.at > t && x.at <= t + 70);
      if (!d) return {};
      if (d.at >= SPAN) return { why: 'over' };
      // Nothing came of the card, so it went out without it as well.
      if (gone.some((x) => x > t && x <= d.at)) return { why: 'same' };
      if (at(d.at - STEP, 'lit') === 'out') return { why: 'dark' };
      if (at(d.at - STEP, 'hand') === 'up') return { why: 'hand' };
      // Nothing stands up to a gale: then it came at another time.
      return d.force < 3 ? { why: 'flame', n: d.force } : {};
    }
    if (does === 'light') return at(t, 'lent') === 'lent' ? { why: 'lent' } : {};
    if (does === 'feed') {
      const fed = after.find((x) => x > t);
      return fed === undefined ? { why: 'unfed' } : { why: 'fed', n: fed };
    }
    const smokes = (x: Tick) => at(x, 'lit') === 'lit' && (at(x, 'wick') as number) >= 700;
    if (does !== 'trim' || !smokes(t)) return {};
    let end = t;
    while (end < SPAN && smokes(end)) end += STEP;
    return { why: 'smoke', ...(end < SPAN && { n: end }) };
  };
  if (less.length > 0) return less.map((t) => ({ at: t, how: swaps ? 'left' : 'no', ...spared(t) }));
  const good = ({ shield: 'air', feed: 'room', trim: 'wick' } as const)[does as 'feed'];
  return after.filter((t) => !before.includes(t)).map((t) => ({ at: t, how: 'more', ...(good && { why: good }) }));
}

export const live = (beside: Beside, e: Evening, wall: readonly Card[], habits = wall): Lived => beside.live(planOf(e, wall, habits))!;
/** The card with which a habit says no to what it sees, or 0. */
const noOf = (h: Card, saw: Readonly<Record<string, Value>>): number => h.ifs.findIndex((c) => !passes(c, saw[c.key]!)) + 1;

/** An evening that has been lived with this habit on the wall, or without it where there was none. */
interface Known extends Omit<Glance, 'calls'>, Pick<Lived, 'calls'> {
  by: Card | undefined;
  heard: NonNullable<Lived['heard']>;
}
/** By the evening as it is with the wall as it hangs: what has become of it with one card changed. */
const known = new WeakMap<Lived, Map<string, Known[]>>();

/** That evening as it is with this habit in the place of the other. Nothing where they do not say yes to the same, since from there on it is another evening. */
function likewise({ by, from, fared, wrongs, calls, heard }: Known, h: Card): Glance | undefined {
  const yes = (x: Known['heard'][number], to: Card | undefined) => x.key === to?.when.key && noOf(to, x.saw) === 0;
  if (heard.some((x) => yes(x, by) !== yes(x, h))) return undefined;
  const own = calls.filter((c) => c.h === h.id);
  // Where habits chase each other, not everybody is asked in the end.
  if (own.length !== heard.filter((x) => x.key === by?.when.key).length) return undefined;
  /** Which of its deeds came to nothing: they come after its ifs. */
  const vain = (card = 0) => (card > by!.ifs.length ? card - by!.ifs.length + h.ifs.length : 0);
  return { from, fared, wrongs, calls: heard.filter((x) => x.key === h.when.key).map(({ at, saw }, i) => ({ at, h: h.id, card: noOf(h, saw) || vain(own[i]?.card) })) };
}

/** The one habit that is not as on the wall, where what others saw says what it would do. Whoever is asked after somebody else sees what that one has done, and that is not written down. */
function changed(wall: readonly Card[], habits: readonly Card[]): Card | undefined {
  const [h, more] = habits.filter((x, i) => x !== wall[i]);
  return h && !more && !habits.some((x) => x.dos.some(isLeave)) && habits.find((x) => x.when.key === h.when.key) === h ? h : undefined;
}
/**
 * The same for a search, which draws nothing. Of a hundred ways to change a card most come to the same few evenings, so one that says yes and no just when another
 * did is not lived again. `without` is the evening with the wall as it hangs, for whoever has it at hand, or with `base`, where another card has been changed already.
 */
export function glance(beside: Beside, e: Evening, wall: readonly Card[], habits = wall, without?: Lived, base = wall): Glance {
  const h = changed(base, habits);
  if (!h) {
    const { closely: _, ...plan } = planOf(e, wall, habits);
    return beside.live(plan)!;
  }
  without ??= live(beside, e, wall, base);
  const all = known.get(without) ?? known.set(without, new Map()).get(without)!;
  const does = JSON.stringify([h.id, h.dos]);
  const like = all.get(does) ?? all.set(does, asItHangs(without, base, h)).get(does)!;
  for (const x of like) {
    const night = likewise(x, h);
    if (night) return night;
  }
  const night = live(beside, e, wall, habits);
  like.push(keep(night, h));
  return night;
}
/** The same where they have hung like that since the house was new. It has grown old already, unless the changed one would have done something else in all that time. */
export function grown(beside: Beside, e: Evening, wall: readonly Card[], habits: readonly Card[]): Glance {
  const h = changed(wall, habits);
  const before = () => beside.live({ house: { seed: e.seed, deal: ['ember'] }, habits: wall, seconds: e.age, closely: true })!;
  return h && asItHangs(before(), wall, h).some((x) => likewise(x, h)) ? glance(beside, e, wall, habits) : glance(beside, e, habits);
}
/** What is known of the changed one from the wall as it hangs: nothing where that one did something else, or was asked after somebody else. */
function asItHangs(night: Lived, wall: readonly Card[], h: Card): Known[] {
  const own = wall.find((x) => x.id === h.id);
  return own && (JSON.stringify(own.dos) !== JSON.stringify(h.dos) || wall.find((x) => x.when.key === own.when.key) !== own) ? [] : [keep(night, own)];
}
const keep = ({ from, fared, wrongs, calls, heard }: Lived, by: Card | undefined): Known => ({ by, from, fared, wrongs, calls, heard: heard! });

export const withWay = (wall: readonly Card[], id: number, draft: HabitDraft): Card[] => wall.map((x) => (x.id === id ? { ...draft, id } : x));

/** What there was to see each time a habit was asked. */
export function asked(night: Lived, h: Card): { at: Tick; wick: number; wax: number; stale: number; force: number }[] {
  return night.heard!.filter((x) => x.key === h.when.key).map(({ at: t, saw }) => {
    const { wick, wax, stale, force } = saw as Record<string, number>;
    return { at: t - night.from, wick: wick!, wax: wax!, stale: stale!, force: force! };
  });
}

export const plainly = (habits: readonly (Habit | HabitDraft)[]): Card[] =>
  habits.map(({ name, when, ifs, dos }, i) => ({ id: i + 1, name, when, ifs, dos }));
