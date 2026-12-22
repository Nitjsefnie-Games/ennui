import type { Game } from '../core/game.ts';
import { OPS } from '../core/habits.ts';
import type { DoCard, Habit, IfCard, Life, WhenCard } from '../core/types.ts';
import { titles } from '../core/vary.ts';

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const called = new WeakMap<Life, ReadonlyMap<number, string>>();
/** What a habit is called where others are named beside it. A life never changes, so its names are looked for once. */
export function nameIn(game: Game, life: Life, h: Pick<Habit, 'id' | 'name'>): string {
  let names = called.get(life);
  if (!names) called.set(life, (names = titles(game.pastimes, life)));
  return names.get(h.id) ?? h.name;
}

export const sayWhen = (game: Game, c: WhenCard): string =>
  `When ${game.pastimes.get(c.p)?.signals[c.key]?.say ?? 'something forgotten happens'}`;

export function sayValue(game: Game, c: IfCard): string {
  const sense = game.pastimes.get(c.p)?.senses[c.key];
  return sense?.show?.(c.v) ?? String(c.v);
}

export const sayIf = (game: Game, c: IfCard): string =>
  `if ${game.pastimes.get(c.p)?.senses[c.key]?.say ?? 'something forgotten'} ${OPS[c.op]} ${sayValue(game, c)}`;

/** What a deed is called by itself, which it knows also for a choice that is not among those there are. */
function sayCalled(game: Game, c: DoCard): string | undefined {
  const called = game.pastimes.get(c.p)?.deeds[c.key]?.called?.(c.args);
  // It was not made for what no card has ever said.
  return called && !/undefined|@/.test(called) ? called.charAt(0).toLowerCase() + called.slice(1) : undefined;
}

/** One choice on a card, in words, also when it is not among those there are. `state` is undefined where the pastime has not opened. */
export function sayChoice(game: Game, c: DoCard, name: string, state: unknown): string {
  const slot = state === undefined ? undefined : game.pastimes.get(c.p)?.deeds[c.key]?.slots?.find((s) => s.name === name);
  return slot?.options(state, true).find((o) => o.value === c.args[name])?.say ?? sayCalled(game, c) ?? (name.startsWith('who') ? 'somebody who is not here' : 'something that is not here');
}

export function sayDo(game: Game, c: DoCard, state: unknown): string {
  const deed = game.pastimes.get(c.p)?.deeds[c.key];
  if (!deed) return 'do something forgotten';
  const known = (name: string) => state !== undefined && deed.slots?.find((s) => s.name === name)?.options(state, true).some((o) => o.value === c.args[name]);
  if (deed.slots?.some((s) => !known(s.name))) {
    const called = sayCalled(game, c);
    if (called) return called;
  }
  return deed.say.replace(/\{(\w+)\}/g, (_, name: string) => sayChoice(game, c, name, state));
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
  return ['', '', 'again', 'yes, again', 'and again', 'still this', 'every time', 'must you'][Math.min(n, 7)]!;
}
