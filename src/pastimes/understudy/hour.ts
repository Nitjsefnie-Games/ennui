import type { Beside, Habit, HabitDraft, Lived, Plan, Tick, Value } from '../../core/types.ts';

/** How long one visit is told for, and how far apart two moments of it are: as far as two beats next door. */
export const SPAN = 1200;
export const STEP = 10;
/** The last moment at which something can be sent, so that there is time for it to have a consequence. */
export const LATEST = 900;

/** Which hour it is, and what is on the wall. */
export interface Hour {
  seed: number;
  age: Tick;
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

export const planOf = ({ seed, age }: Hour, habits: readonly Card[], sent: readonly Sent[] = []): Plan => ({
  house: { seed, deal: ['ember'], age }, habits, seconds: SPAN, closely: true,
  // They see to it that it burns before they go.
  doings: [{ p: 'ember', key: 'light', args: {}, after: 0 }, ...sent.map(({ what, at }) => ({ p: 'ember', visit: what, after: at }))],
});

const at = (night: Lived, key: string): readonly Value[] => night.seen![`ember.${key}`]!;
/** The look at which something could be seen that happened at this moment. */
export const lookAt = (night: Lived, t: Tick): number => Math.max(0, Math.min(SPAN / STEP - 1, Math.floor((t - night.from) / STEP)));

const isDark = (night: Lived): boolean[] => at(night, 'lit').map((x) => x === 'out');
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
  why: 'refused' | 'early' | 'full' | 'air' | 'empty' | 'late' | 'nobody';
  /** Seconds into the hour. */
  at: Tick;
  /** What the card that refused saw. */
  saw?: Value;
  /** What nobody minded. */
  key?: string;
}

/** Which cards gave way after something was sent, the first to fail first. None when the house took it well. */
export function blame(without: Lived, night: Lived, sent: Tick, habits: readonly Card[]): Blame[] {
  if (holds(without, night)) return [];
  const found: Blame[] = [];
  const add = (b: Blame) => { if (!found.some((x) => x.finger === b.finger)) found.push(b); };
  const refused = (h: number, card: number, t: Tick): Blame => {
    const c = habits.find((x) => x.id === h)!.ifs[card - 1]!;
    return { finger: finger(h, card), why: 'refused', at: t - night.from, saw: at(night, c.key)[lookAt(night, t)]! };
  };
  const last = (key: string, t: Tick) => night.calls.findLast((c) => c.at <= t && habits.find((x) => x.id === c.h)?.when.key === key);
  const isIf = (h: number, card: number) => card > 0 && card <= habits.find((x) => x.id === h)!.ifs.length;

  const fault = faults(night).find((t) => t.at - night.from >= sent && !without.wrongs.some((x) => x.at === t.at && x.kind === t.kind));
  if (fault) {
    const { h, card, kind } = fault;
    const key = kind === 'starved' ? 'low' : 'draught';
    const call = night.calls.findLast((c) => c.h === h && c.at <= fault.at);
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
      else if (c.card > 0) {
        add({ finger: finger(c.h, 0), why: 'empty', at: c.at - night.from });
        const low = last('low', c.at);
        if (low && isIf(low.h, low.card)) add(refused(low.h, low.card, low.at));
        else if (!low) add({ finger: NAIL, why: 'nobody', at: c.at - night.from, key: 'low' });
      }
    }
  }
  return found;
}

/** Whether what a card asks was sometimes so in this hour and sometimes not, which is all that makes it worth a finger. */
function divides(night: Lived, { ifs }: HabitDraft): boolean {
  const c = ifs.at(-1)!;
  const yes = at(night, c.key).filter((v) => (c.op === 'atLeast' ? (v as number) >= (c.v as number) : (v as number) < (c.v as number))).length;
  return yes >= 25 && yes <= 100;
}

/** Cards that somebody who is pleased with themselves might add, in an hour in which they did no harm. */
export function ideas(beside: Beside, hour: Hour, habits: readonly Card[], roll: (salt: number, n: number) => number, tries = 40): Card[] | undefined {
  const plan = planOf(hour, habits);
  const without = beside.live(plan)!;
  // Whoever has few cards yet gets the next.
  const [h] = habits.filter((x) => x.ifs.length < 2 && !x.when.key.startsWith('brim')).toSorted((a, b) => a.ifs.length * 10 + roll(100 + a.id, 9) - b.ifs.length * 10 - roll(100 + b.id, 9));
  if (!h) return undefined;
  const ways = beside.variants(plan, h).filter((v) => v.card === -1 && !['lit', 'flame'].includes(v.draft.ifs.at(-1)!.key) && divides(without, v.draft));
  for (let i = 0; i < Math.min(tries, ways.length); i++) {
    const [way] = ways.splice(roll(200 + i, ways.length), 1);
    const next = habits.map((x) => (x === h ? { ...way!.draft, id: h.id } : x));
    if (holds(without, beside.live(planOf(hour, next))!)) return next;
  }
  return undefined;
}

export const plainly = (habits: readonly (Habit | HabitDraft)[]): Card[] =>
  habits.map(({ name, when, ifs, dos }, i) => ({ id: i + 1, name, when, ifs, dos }));
