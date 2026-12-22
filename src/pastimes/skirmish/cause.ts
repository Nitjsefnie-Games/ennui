import { DEEP, OURS, type Figure, type Turn } from './fight.ts';
import { ACT_SAY, BENT_SAY, DID, SIDES } from './words.ts';

export interface Cause {
  /** Whose card it was: a seat, and which half of the card was followed. None where nobody stood in the way. */
  seat?: number;
  part?: Turn['part'];
  /** The stranger who did it, by place in their line. */
  foe: number;
  say: string;
}

/** Why the candle went out, from what everybody did last. `seats` are those of ours who were in the fight, in its order. */
export function causeOf(frames: readonly Figure[][], turns: readonly Turn[], seats: readonly number[], name: (i: number) => string, by: number, end: string): Cause {
  const n = seats.length;
  const last = turns.at(-1)!;
  /** The one to ask, and what their card said before they were on the floor or gone. */
  const card = (i: number): Pick<Cause, 'seat' | 'part'> => {
    const t = turns.findLast((x) => x.who === i && x.act !== 'fallen' && x.act !== 'rise');
    return { seat: seats[i]!, ...(t && { part: t.part }) };
  };
  if (by < n) {
    const mine = turns.findLast((t) => t.who === by);
    const was = !mine ? 'was not ready' : mine.act === 'bored' ? 'was looking at the ceiling' : mine.act === 'fallen' || mine.act === 'rise' ? 'was on the floor'
      : mine.bent ? `${BENT_SAY[mine.bent]}, ${DID[mine.act]} instead` : `had been told to ${ACT_SAY[mine.act]}`;
    // The one who put them on the floor may have been standing behind them.
    const fall = turns.findLast((t) => t.to === by && t.fate === 'hit');
    const floor = fall && (mine?.act === 'fallen' || mine?.act === 'rise') ? `had been hit by ${fall.who < n ? `${name(fall.who)}’s shoe, from behind` : 'a shoe of theirs'}` : was;
    // What cannot be shoved back has to be met in some other way.
    const [who, victim] = [frames.at(-2)![last.who]!, frames.at(-2)![by]!];
    const behind = frames.at(-2)!.some((f, i) => i >= n && i !== last.who && !f.gone && f.x === who.x && f.y === who.y - Math.sign(victim.y - who.y));
    return { ...card(by), foe: last.who - n,
      say: `${name(by)} ${floor}, and was ${end === 'rolled' ? 'rolled' : 'pushed'} into it${behind ? ' by two of them, one behind the other' : ''}.` };
  }
  const foe = by - n;
  if (end === 'shot') return { foe, say: 'Nobody stood between the shoe and the candle.' };
  const way = new Set(frames.filter((f) => f[by]!.y >= OURS).map((f) => f[by]!.x));
  const side = (i: number) => frames.at(-1)![i]!.x;
  // Whoever stood where it came through, and does not any more: it may have been another one who saw to that.
  const past = turns.findLast((t) => t.to >= 0 && t.to < n
    && (t.fate === 'gone' ? way.has(side(t.to)) : t.who === by && (t.fate === 'over' || (t.act === 'swap' && t.fate === 'moved'))));
  if (past?.fate === 'gone') return { ...card(past.to), foe, say: `It came down ${SIDES[side(past.to)]}, where ${name(past.to)} had been shoved out of the light.` };
  if (past) return { ...card(past.to), foe, say: `It ${past.fate === 'over' ? 'stepped over' : 'changed places with'} ${name(past.to)}, and nobody was behind.` };
  const from = frames[0]![by]!;
  if (from.y === DEEP - 1) return { foe, say: 'It came in where the door was.' };
  const at = frames.find((f) => f[by]!.y >= OURS)?.[by] ?? from;
  return { foe, say: `It came down ${SIDES[at.x]}, and nobody was in its way.` };
}
