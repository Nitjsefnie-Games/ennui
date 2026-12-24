import { isLeave } from '../core/habits.ts';
import type { Habit, HabitDraft, Need } from '../core/types.ts';
import type { Slate, Try } from '../twists/tasks.ts';
import { between, farOf } from './tries.ts';
import type { Past } from './watched.ts';

/** What is said of how trouble got past a habit is a hint: somebody writes a card for it. Whoever has done that, and has had worse nights for it each time, is not told the same again. */

export interface Hint {
  /** The place in which the trouble was. */
  p: string;
  of: Past;
}
/** The card that is said to have held a habit back, and that habit, where another word on it could change that. */
function heldBy({ of }: Hint, habits: readonly Habit[]): { x: Habit; card: string } | undefined {
  const x = of.how === 'held' ? habits.find((y) => y.id === of.h) : undefined;
  const card = x && of.how === 'held' && x.ifs[of.card - 1];
  return card ? { x, card: JSON.stringify(card) } : undefined;
}
const sameCall = (a: Pick<HabitDraft, 'when' | 'dos'>, b: Pick<HabitDraft, 'when' | 'dos'>): boolean => JSON.stringify([a.when, a.dos]) === JSON.stringify([b.when, b.dos]);
/** What tells it from other hints, whatever number a habit has just then. Nothing where it says nothing that could be done. */
export function keyOf(hint: Hint, habits: readonly Habit[]): string | undefined {
  const { p, of } = hint;
  if (of.how === 'other' || of.how === 'nobody') return `${p} ${of.when}`;
  const held = heldBy(hint, habits);
  return held && `${p} ${JSON.stringify([held.x.when, held.x.dos])} ${held.card}`;
}
/** Whether this habit is what somebody writes who has been told that. */
export function follows(hint: Hint, habits: readonly Habit[], x: HabitDraft): boolean {
  const { p, of } = hint;
  if (of.how === 'other' || of.how === 'nobody') return `${x.when.p}.${x.when.key}` === of.when && x.dos.some((d) => d.p === p && !isLeave(d));
  const held = heldBy(hint, habits);
  return !!held && sameCall(held.x, x) && !x.ifs.some((c) => JSON.stringify(c) === held.card);
}
/** By so much of what is asked for, each night, more has to be missing, or less: anything under that is the luck of four nights. */
const MATTERS = 0.25;
/** Whether it has been followed, and no slate with that on it was better than the one most like it without, and one of them worse. */
export function didHarm(hint: Hint, habits: readonly Habit[], tries: readonly Pick<Try, 'drafts' | 'struck' | 'came'>[], needs: readonly Need[]): boolean {
  const known = tries.filter((x) => x.came.length > 0);
  const has = (x: Pick<Slate, 'drafts'>) => x.drafts.some((y) => follows(hint, habits, y));
  const [those, others] = [known.filter(has), known.filter((x) => !has(x))];
  if (those.length === 0 || others.length === 0) return false;
  const by = those.map((x) => {
    const like = others.reduce((a, b) => (between(b, x).n <= between(a, x).n ? b : a));
    return farOf(x.came, needs) - farOf(like.came, needs);
  });
  return by.every((n) => n > -MATTERS) && by.some((n) => n >= MATTERS);
}
