import type { Hamlet, Person, Place } from './rules.ts';

/** What a finger has done by mistake can be taken back while it can still be seen: whoever a hand has put somewhere is as they were before, and has lost nothing by it. */
export interface Undo {
  who: number;
  day: number;
  to: Place;
  was: Partial<Person>;
}
/** All that is another one when somebody is put somewhere. */
const KEYS = ['at', 'since', 'lesson', 'asked', 'sulks', 'moved', 'kept', 'fresh', 'held', 'by', 'dugTill', 'leftBy', 'left', 'sent', 'stone', 'meant', 'beside'] as const satisfies readonly (keyof Person)[];
/** Until the end of the day after that. Whoever has gone to the Edge is out of sight then. */
const DAYS = 1;

export const takesNote = (s: Hamlet, p: Person, to: Place): Undo => ({ who: p.id, day: s.day, to, was: Object.fromEntries(KEYS.filter((key) => p[key] !== undefined).map((key) => [key, p[key]])) });
/** Who can still be put back: somebody whom nothing has moved since. */
export function undoing({ day, undo, people }: Hamlet): Person | undefined {
  if (!undo || day - undo.day > DAYS) return undefined;
  return people.find((p) => p.id === undo.who && p.at === undo.to && p.since === undo.day && p.by === 0);
}
export function takesBack(s: Hamlet): void {
  const p = undoing(s)!;
  for (const key of KEYS) if (!(key in s.undo!.was)) delete p[key];
  Object.assign(p, s.undo!.was);
  s.undo = null;
}
