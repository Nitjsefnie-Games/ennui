import { isDone } from '../core/lives.ts';
import type { Life, Tick } from '../core/types.ts';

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

/** What a place answers where nothing waits any more. The first one says so in its own words (`over`), and how many `others` are like it. Once that is `known` each other place says it in a few words, or not at all if it has something else to tell (`more`). */
export const sayOver = (over: string, others: number, known: boolean, more: boolean): string =>
  (known ? (more ? '' : 'Nobody waits here, either.') : others > 0 ? `${over} Nothing waits to be found here, nor on ${others === 1 ? 'another page' : `${others} other pages`}.` : over);
