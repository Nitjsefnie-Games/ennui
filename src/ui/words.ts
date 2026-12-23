import type { Game } from '../core/game.ts';
import type { Habit, Life } from '../core/types.ts';
import { titles } from '../core/vary.ts';

export { sayChoice, sayDo, sayIf, saySeen, sayValue, sayWhen, sayWord } from '../core/say.ts';

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** “Ember, Hamlet and Tide”. */
export const listed = (all: readonly string[]): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);

const called = new WeakMap<Life, ReadonlyMap<number, string>>();
/** What a habit is called where others are named beside it. A life never changes, so its names are looked for once. */
export function nameIn(game: Game, life: Life, h: Pick<Habit, 'id' | 'name'>): string {
  let names = called.get(life);
  if (!names) called.set(life, (names = titles(game.pastimes, life)));
  return names.get(h.id) ?? h.name;
}

export function sayTime(seconds: number): string {
  const units: [number, string][] = [[86_400, 'day'], [3600, 'hour'], [60, 'minute']];
  for (const [size, name] of units) {
    // Eight hours less a moment are eight hours.
    const n = Math.floor(seconds / size + 0.1);
    if (n >= 1) return `${n} ${name}${n === 1 ? '' : 's'}`;
  }
  return 'a moment';
}

/** How a hand feels about doing this once more. */
export function sayTired(n: number): string {
  if (n > 11) return 'you no longer notice';
  return ['', '', 'again', 'yes, again', 'and again', 'still this', 'every time', 'must you', 'less and less'][Math.min(n, 8)]!;
}
