import type { Habit, Life, Story } from '../core/types.ts';
import { hasSlept } from './odds.ts';

/** How often each of these is said, and never again after that. */
const TWICE = 2;
/** From so many habits on that did something in one absence it is worth leaving out several of them at once. */
const SEVERAL = 5;

export type Ready = { what: 'again'; habit: Habit } | { what: 'several' };

/** Whether it was there, and can be changed. */
const there = (h: Habit, night: Story): boolean => h.on && !h.nature && h.made <= night.from;
const didIn = (h: Habit, night: Story): boolean => there(h, night) && h.calls.some((c) => c.card === 0 && c.at > night.from && c.at <= night.to);

/**
 * What somebody who comes back could find out about their absence, and does not know yet. They are ready for living it again when it is
 * not the first one of a new player and a habit that they could change did something in it, and for leaving out several once they have done that and enough habits did.
 * `said` is how often either was said, and whoever has found it by themselves is not told.
 */
export function readyFor(life: Life, night: Story, said: Readonly<Record<string, number>>): Ready | undefined {
  // Before the first absence there is one visit. Whoever has lived before is not new.
  if ((life.no === 1 && life.past.indexOf(night) <= 1) || !hasSlept(life)) return undefined;
  const did = life.habits.filter((h) => didIn(h, night));
  const again = 'rule:mind.again';
  if (!(again in life.firsts || again in life.known)) {
    // What a story blames on somebody is what they would do otherwise.
    const habit = life.habits.find((h) => h.id === night.fault?.tale.h && there(h, night)) ?? did.reduce<Habit | undefined>((a, b) => (a && a.done >= b.done ? a : b), undefined);
    return habit && (said.again ?? 0) < TWICE ? { what: 'again', habit } : undefined;
  }
  return did.length >= SEVERAL && (said.several ?? 0) < TWICE ? { what: 'several' } : undefined;
}
