import type { Habit, Tale } from '../core/types.ts';
import type { Session } from './session.ts';

/** What a place has said against a habit is read once where somebody looks first. After that it stands with the others that want something, and with the habit, and leaves its place there to something else. */

type Told = Pick<Session, 'life' | 'said'>;
const MARK = 'heard ';
/** It is about the habit as it is written now: written anew it may be told the same once more. */
const keyOf = ({ no }: Told['life'], { id, made }: Pick<Habit, 'id' | 'made'>, { p, kind }: Pick<Tale, 'p' | 'kind'>): string => `${MARK}${no}.${id}.${made} ${p}.${kind}`;

/** Whether somebody has read that of it, by what had been `said` at some moment. */
export const isHeard = ({ life, said }: Told, x: Pick<Habit, 'id' | 'made'>, tale: Pick<Tale, 'p' | 'kind'>): boolean => keyOf(life, x, tale) in said;
/** For how many milliseconds each has been in sight, on however many openings of the page. */
const seen = new Map<string, number>();
/** It has been in sight for that much longer, and takes `long` to read. */
export function sees(session: Told, x: Pick<Habit, 'id' | 'made'>, tale: Pick<Tale, 'p' | 'kind'>, ms: number, long: number): void {
  const key = keyOf(session.life, x, tale);
  seen.set(key, (seen.get(key) ?? 0) + ms);
  if (seen.get(key)! >= long && !(key in session.said)) hears(session, x, tale);
}
/** Somebody has read that. Of a habit that is gone or another one by now nobody need know it. */
export function hears(session: Told, x: Pick<Habit, 'id' | 'made'>, tale: Pick<Tale, 'p' | 'kind'>): void {
  const { life, said } = session;
  const there = new Set(life.habits.map((y) => keyOf(life, y, { p: '', kind: '' }).split(' ')[1]));
  session.said = { ...Object.fromEntries(Object.entries(said).filter(([key]) => !key.startsWith(MARK) || there.has(key.split(' ')[1]))), [keyOf(life, x, tale)]: 1 };
}
