import type { TaleData } from '../../core/types.ts';
import { byHand, tongue } from '../tongue.ts';
import type { Hamlet } from './rules.ts';

export { ALONE, attend, either, from, has, HOUR, is, once, when, type Telling } from '../tongue.ts';

/** Everybody whom a line names, by their numbers, since names are given again: those who are alive as it is told, and with a minus those who have only just died. A line about somebody of old (`whom: ''`) is so whatever becomes of them. */
function whom(s: Hamlet, d: TaleData): string {
  const all = new Set<number>();
  for (const x of Object.values(d)) {
    if (typeof x !== 'string') continue;
    const p = s.people.find((y) => y.name === x);
    const id = p ? p.id : -(s.dead.find((y) => y.name === x && y.told === undefined && s.day - (y.day ?? -99) <= 1)?.id ?? 0);
    if (id !== 0) all.add(id);
  }
  return [...all].join(' ');
}
/** Nothing is said of somebody as if they were alive once they are dead, nor that they have died when somebody has been told about them since. What went with them has a question of its own. */
const there = (s: Hamlet, whom: string, asks: boolean): boolean => whom.split(' ').map(Number).every((id) => (id > 0 ? s.people.some((p) => p.id === id) : asks || s.dead.some((x) => x.id === -id && x.told === undefined)));

/** The village keeps what it has said in its own state. */
export const { told, tell } = tongue<Hamlet>({ of: (s) => s, day: (s) => s.day, answers: byHand, dear: ['word-kept', 'word-kept-plain', 'told-life', 'coat-mend', 'coat-teach', 'coat-stay', 'coat-hand', 'coat-look'], aside: ['told-own', 'told-love', 'told-hate', 'told-life', 'bucket-put', 'bucket-later'], names: { whom, there } });
