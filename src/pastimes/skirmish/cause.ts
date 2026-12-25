import { DEEP, MIDDLE, OURS, type Figure, type Turn } from './fight.ts';
import { ACT_SAY, BENT_SAY, DID, SIDES } from './words.ts';

export interface Cause {
  /** Whose card it was: a seat, and which half of the card was followed. None where nobody stood in the way. */
  seat?: number;
  part?: Turn['part'];
  /** The stranger who did it, by place in their line. */
  foe: number;
  say: string;
  /** The frame in which it is seen for the first time. */
  at: number;
  /** Where somebody was missing, if it was nobody’s card. */
  gap?: { x: number; y: number };
}

/** Why the candle went out, from what everybody did last. `seats` are those of ours who were in the fight, in its order. */
export function causeOf(frames: readonly Figure[][], turns: readonly Turn[], seats: readonly number[], name: (i: number) => string, by: number, end: string): Cause {
  const n = seats.length;
  const last = turns.at(-1)!;
  /** The frame after somebody has had a turn, with ours first in each beat. */
  const after = (t: Turn) => 2 * t.beat + (t.who < n ? 1 : 2);
  const over = after(last);
  /** The one to ask, and what their card said before they were on the floor or gone. */
  const card = (i: number): Pick<Cause, 'seat' | 'part'> => {
    const t = turns.findLast((x) => x.who === i && x.act !== 'fallen' && x.act !== 'rise');
    return { seat: seats[i]!, ...(t && { part: t.part }) };
  };
  if (by < n) {
    const mine = turns.findLast((t) => t.who === by);
    const was = !mine ? 'was not ready' : mine.act === 'bored' ? 'was looking at the ceiling' : mine.act === 'fallen' || mine.act === 'rise' ? 'was on the floor' : mine.act === 'eats' ? 'was having soup' : mine.act === 'rides' ? 'was on the roundabout' : mine.act === 'wipes' ? 'was wiping both feet'
      : mine.bent ? `${BENT_SAY[mine.bent]}, ${DID[mine.act]} instead` : `had been told to ${ACT_SAY[mine.act]}`;
    // The one who put them on the floor may have been standing behind them.
    const fall = turns.findLast((t) => t.to === by && t.fate === 'hit');
    const floor = fall && (mine?.act === 'fallen' || mine?.act === 'rise') ? `had been hit by ${fall.who < n ? `${name(fall.who)}’s shoe, from behind` : 'a shoe of theirs'}` : was;
    // What cannot be shoved back has to be met in some other way.
    const [who, victim] = [frames.at(-2)![last.who]!, frames.at(-2)![by]!];
    const behind = frames.at(-2)!.some((f, i) => i >= n && i !== last.who && !f.gone && f.x === who.x && f.y === who.y - Math.sign(victim.y - who.y));
    return { ...card(by), foe: last.who - n, at: fall && floor !== was ? after(fall) : over,
      say: `${name(by)} ${floor}, and was ${end === 'rolled' ? 'rolled' : 'pushed'} into it${behind ? ' by two of them, one behind the other' : ''}.` };
  }
  const foe = by - n;
  if (end === 'shot') {
    // Candle and shoe are in one line, so it is about who was in it, and who nearly was.
    const now = frames.at(-1)!;
    const from = now[by]!.y;
    const ours = seats.map((_, i) => i).filter((i) => !now[i]!.gone);
    const under = ours.find((i) => now[i]!.x === MIDDLE && now[i]!.y > from && (now[i]!.down > 0 || now[i]!.low));
    if (under !== undefined) {
      const hit = !now[under]!.low && turns.findLast((t) => t.to === under && t.who !== under && t.fate === 'hit');
      return { ...card(under), foe, at: hit ? after(hit) : over, say: hit ? `One shoe hit ${name(under)}. The next one went over ${name(under)}, and hit the candle.` : `The shoe went over ${name(under)}, who was ${now[under]!.low ? 'lying down' : 'on the floor'}.` };
    }
    const past = ours.find((i) => now[i]!.x === MIDDLE && now[i]!.y < from);
    if (past !== undefined) return { ...card(past), foe, at: over, say: `It had got past ${name(past)} before it threw the shoe.` };
    const left = seats.findIndex((_, i) => frames[0]![i]!.x === MIDDLE && frames[0]![i]!.y > from);
    if (left >= 0) return { ...card(left), foe, at: Math.max(0, frames.findIndex((f) => f[left]!.gone || f[left]!.x !== MIDDLE)), say: `${name(left)} had stood in the way of the shoe, and did not any more when it came.` };
    const next = ours.toSorted((a, b) => Math.abs(now[a]!.x - MIDDLE) - Math.abs(now[b]!.x - MIDDLE))[0];
    if (next === undefined) return { foe, at: over, gap: { x: MIDDLE, y: DEEP - 2 }, say: 'The shoe came straight down the middle, and nobody was left to mind.' };
    const off = now[next]!.x - MIDDLE;
    return { foe, at: over, gap: { x: MIDDLE, y: now[next]!.y }, say: `The shoe came straight down the middle. ${name(next)} was ${Math.abs(off) === 1 ? 'one step' : 'two steps'} too far to the ${off < 0 ? 'left' : 'right'}.` };
  }
  const way = new Set(frames.filter((f) => f[by]!.y >= OURS).map((f) => f[by]!.x));
  const side = (i: number) => frames.at(-1)![i]!.x;
  // Whoever stood where it came through, and does not any more: it may have been another one who saw to that.
  const past = turns.findLast((t) => t.to >= 0 && t.to < n
    && (t.fate === 'gone' ? way.has(side(t.to)) : t.who === by && (t.fate === 'over' || (t.act === 'swap' && t.fate === 'moved'))));
  if (past?.fate === 'gone') return { ...card(past.to), foe, at: after(past), say: `It came down ${SIDES[side(past.to)]}, where ${name(past.to)} had been shoved out of the light.` };
  if (past) return { ...card(past.to), foe, at: after(past), say: `It ${past.fate === 'over' ? 'stepped over' : 'changed places with'} ${name(past.to)}, and nobody was behind.` };
  const from = frames[0]![by]!;
  if (from.y === DEEP - 1) return { foe, at: 0, gap: { x: from.x, y: from.y }, say: 'It came in where the door was.' };
  const at = Math.max(0, frames.findIndex((f) => f[by]!.y >= OURS));
  return { foe, at, gap: { x: frames[at]![by]!.x, y: frames[at]![by]!.y }, say: `It came down ${SIDES[frames[at]![by]!.x]}, and nobody was in its way.` };
}
