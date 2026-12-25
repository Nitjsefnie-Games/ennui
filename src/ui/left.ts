import { isDone } from '../core/lives.ts';
import type { Life, Pastime, Tick } from '../core/types.ts';
import { wantsOf } from '../pastimes/wants.ts';

const HOUR = 3600;

/** For how long somebody has been there in this life. What is past lies in turns: a visit, and the absence after it. */
export const attended = (life: Life): Tick =>
  life.past.reduce((sum, s, i) => sum + (i % 2 === 0 ? s.to - s.from : 0), life.now - life.story.from);

/** Whether they have been told that the name of a place answers, or have pressed one by themselves. Until then nothing about it looks as if it did. */
export const knowsNames = (said: Readonly<Record<string, number>>): boolean => (said.names ?? 0) > 0;

/**
 * Whether somebody on this page would want to know that its name answers: it is not finished, and they know it from an earlier life or have
 * come back to it. In the first hour of a first life there is enough to find out.
 */
export function wondersAt(life: Life, p: string): boolean {
  const place = life.pastimes[p];
  if (!place || isDone(life, p) || (life.no === 1 && attended(life) < HOUR)) return false;
  return (life.finished[p] ?? 0) > 0 || life.past.some((s, i) => i % 2 === 1 && s.from >= place.opened);
}

/** Whether something can be told there that has never been told to them, in this life or in any before it. */
const hasUntold = ({ id, tales }: Pick<Pastime, 'id' | 'tales'>, { firsts, known }: Pick<Life, 'firsts' | 'known'>): boolean =>
  Object.keys(tales).some((kind) => { const name = `tale:${id}.${kind}`; return !(name in firsts || name in known); });

/**
 * What a place answers whose story has been told. That is no reason to go: it names what is there for its own sake, or is still to come and for what it waits, or else says that there is more. Only somebody who has seen all that it has hears
 * that it is over (`over`), and of no other place is that ever said here.
 */
export function sayMore(spec: Pick<Pastime, 'id' | 'name' | 'tales'>, life: Life, over: string): string {
  const { soon, free } = wantsOf(spec.id, life.pastimes[spec.id]!.s);
  if (soon) return `There is still to come here: ${soon.say}. It comes ${soon.when}.`;
  if (free) return `There is always something to do here: ${free.say}. ${free.more}`;
  return hasUntold(spec, life) ? `Not everything that can happen in the ${spec.name} has happened yet.` : over;
}
