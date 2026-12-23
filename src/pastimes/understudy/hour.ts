import type { Beside, Habit, HabitDraft, Lived, Plan, Tick, Value } from '../../core/types.ts';

/** How long one visit is told for, and how far apart two moments of it are: as far as two beats next door. */
export const SPAN = 1200;
export const STEP = 10;

/** An evening: which one it is, how long they have looked after the candle until then, and who came. */
export interface Evening {
  /** Counted from the first. */
  n: number;
  seed: number;
  age: Tick;
  sent: Sent[];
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

/** The look at which something could be seen that happened at this moment. */
export const lookAt = (night: Lived, t: Tick): number => Math.max(0, Math.min(SPAN / STEP - 1, Math.ceil((t - night.from) / STEP) - 1));

/** A flame that burns is never quite nothing. */
const isDark = (night: Lived): boolean[] => night.fared.ember!.map((x) => x === 0);
const darkness = (night: Lived): number => isDark(night).filter(Boolean).length;
/** What went out through no fault of a card: whatever was sent put it out, and that is what it came for. */
const BLAMELESS = ['visited', 'drowned'];
const faults = (night: Lived) => night.wrongs.filter((t) => !BLAMELESS.includes(t.kind));

/** So many looks of darkness more than there would have been are a card's doing. */
const LONG = 4;

/** Whether the second of two hours is no worse than the first, as far as a card can help it. */
export const holds = (without: Lived, night: Lived): boolean =>
  darkness(night) - darkness(without) < LONG && faults(night).length <= faults(without).length;

export interface Blame {
  finger: Finger;
  /** Which sentence says it. */
  why: 'refused' | 'early' | 'full' | 'air' | 'empty' | 'lent' | 'late' | 'nobody';
  /** Seconds into the hour. */
  at: Tick;
  /** What the card that refused saw. */
  saw?: Value;
  /** What nobody minded, or what the card asked about. */
  key?: string;
}

/** Which cards gave way after something was sent, the first to fail first. None when the house took it well. */
export function blame(without: Lived, night: Lived, sent: Tick, habits: readonly Card[]): Blame[] {
  if (holds(without, night)) return [];
  const found: Blame[] = [];
  const add = (b: Blame) => { if (!found.some((x) => x.finger === b.finger)) found.push(b); };
  const refused = (h: number, card: number, t: Tick): Blame => {
    const c = habits.find((x) => x.id === h)!.ifs[card - 1]!;
    return { finger: finger(h, card), why: 'refused', at: t - night.from, key: c.key, saw: night.heard!.find((x) => x.at === t && x.key === habits.find((y) => y.id === h)!.when.key)!.saw[c.key]! };
  };
  const last = (key: string, t: Tick) => night.calls.findLast((c) => c.at <= t && habits.find((x) => x.id === c.h)?.when.key === key);
  const isIf = (h: number, card: number) => card > 0 && card <= habits.find((x) => x.id === h)!.ifs.length;

  const fault = faults(night).find((t) => t.at - night.from >= sent && !without.wrongs.some((x) => x.at === t.at && x.kind === t.kind));
  if (fault) {
    const { h, card, kind } = fault;
    const key = kind === 'starved' ? 'low' : 'draught';
    const call = night.calls.findLast((c) => c.h === h && c.at <= fault.at && (!isIf(h, card) || c.card === card));
    if (h === 0 || !call) add({ finger: NAIL, why: 'nobody', at: fault.at - night.from, key });
    else if (isIf(h, card)) add(refused(h, card, call.at));
    else add({ finger: finger(h, 0), why: kind === 'smothered' ? 'air' : kind === 'starved' ? 'late' : card > 0 ? 'full' : 'early', at: call.at - night.from });
  }
  // The longest time that it was dark, and who let it be.
  const [dark, before] = [isDark(night), isDark(without)];
  let run = { from: 0, n: 0 };
  for (let i = lookAt(night, night.from + sent); i < dark.length; i++) {
    if (!dark[i] || before[i]) continue;
    let n = 0;
    while (dark[i + n]) n++;
    if (n > run.n) run = { from: i, n };
    i += n;
  }
  if (run.n >= LONG) {
    const [from, to] = [night.from + run.from * STEP, night.from + (run.from + run.n) * STEP];
    const asked = night.calls.filter((c) => c.at >= from && c.at <= to && habits.find((x) => x.id === c.h)?.when.key === 'dark');
    if (asked.length === 0) add({ finger: NAIL, why: 'nobody', at: from - night.from, key: 'dark' });
    for (const c of asked) {
      if (isIf(c.h, c.card)) add(refused(c.h, c.card, c.at));
      else if (c.card > 0 && night.heard!.find((x) => x.key === 'dark' && x.at === c.at)?.saw.lent === 'lent') {
        // Whatever put it out is what did it: a hand that was not there, or a wick cut to nothing.
        const cause = night.calls.findLast((x) => x.at <= c.at && isIf(x.h, x.card));
        if (cause) add(refused(cause.h, cause.card, cause.at));
        add({ finger: finger(c.h, 0), why: 'lent', at: c.at - night.from });
      } else if (c.card > 0) {
        add({ finger: finger(c.h, 0), why: 'empty', at: c.at - night.from });
        const low = last('low', c.at);
        if (low && isIf(low.h, low.card)) add(refused(low.h, low.card, low.at));
        else if (!low) add({ finger: NAIL, why: 'nobody', at: c.at - night.from, key: 'low' });
      }
    }
  }
  return found;
}

/** How many looks longer than otherwise it stayed dark at a stretch. */
export function darkFor(without: Lived, night: Lived): number {
  const before = isDark(without);
  let [best, n] = [0, 0];
  isDark(night).forEach((dark, i) => { best = Math.max(best, (n = dark && !before[i] ? n + 1 : 0)); });
  return best;
}
/** How much darker the second of two hours is, in seconds. */
export const darker = (without: Lived, night: Lived): number => Math.max(0, darkness(night) - darkness(without)) * STEP;
/** So many looks of darkness, and it was worth slipping a card in for. */
export const DARK = 12;

export const live = (beside: Beside, e: Evening, wall: readonly Card[], habits = wall): Lived => beside.live(planOf(e, wall, habits))!;
/** The same for a search, which draws nothing. */
export const glance = (beside: Beside, e: Evening, wall: readonly Card[], habits = wall): Lived => {
  const { closely: _, ...plan } = planOf(e, wall, habits);
  return beside.live(plan)!;
};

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
