import { newcomer, type Hamlet, type Person, type Place } from './rules.ts';

/** What a finger has done by mistake can be taken back while it can still be seen: whoever a hand has put somewhere is as they were before, and has lost nothing by it. */
export interface Undo {
  who: number;
  day: number;
  to: Place;
  was: Partial<Person>;
}
/** All that is another one when somebody is put somewhere. */
const KEYS = ['at', 'since', 'lesson', 'asked', 'sulks', 'moved', 'kept', 'fresh', 'held', 'by', 'went', 'dugTill', 'leftBy', 'left', 'sent', 'stone', 'meant', 'beside', 'stay'] as const satisfies readonly (keyof Person)[];
/** Until the end of the day after that. Whoever has gone to the Edge is out of sight then. */
const DAYS = 1;

export const takesNote = (s: Hamlet, p: Person, to: Place): Undo => ({ who: p.id, day: s.day, to, was: Object.fromEntries(KEYS.map((key) => [key, p[key]])) });
/** Who can still be put back: somebody whom nothing has moved since. */
export function undoing({ day, undo, people }: Hamlet): Person | undefined {
  if (!undo || day - undo.day > DAYS) return undefined;
  return people.find((p) => p.id === undo.who && p.at === undo.to && p.since === undo.day && p.by === 0);
}
export function takesBack(s: Hamlet): void {
  const p = undoing(s)!;
  // One from an older save has only what there was of them.
  const [plain, { was }] = [newcomer(), s.undo!];
  Object.assign(p, Object.fromEntries(KEYS.map((key) => [key, key in was ? was[key] : plain[key]])));
  // The button may have been asked for since.
  if (p.button === null) p.stay = null;
  s.undo = null;
}
