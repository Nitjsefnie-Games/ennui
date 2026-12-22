import type { Game } from '../core/game.ts';
import type { DoCard, IfCard, Op, WhenCard } from '../core/types.ts';

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const OPS: Record<Op, string> = { atLeast: 'is at least', under: 'is under', is: 'is', isNot: 'is not' };

export const sayWhen = (game: Game, c: WhenCard): string =>
  `When ${game.pastimes.get(c.p)?.signals[c.key]?.say ?? 'something forgotten happens'}`;

export function sayValue(game: Game, c: IfCard): string {
  const sense = game.pastimes.get(c.p)?.senses[c.key];
  return sense?.show?.(c.v) ?? String(c.v);
}

export const sayIf = (game: Game, c: IfCard): string =>
  `if ${game.pastimes.get(c.p)?.senses[c.key]?.say ?? 'something forgotten'} ${OPS[c.op]} ${sayValue(game, c)}`;

export function sayDo(game: Game, c: DoCard, state: unknown): string {
  const deed = game.pastimes.get(c.p)?.deeds[c.key];
  if (!deed) return 'do something forgotten';
  return deed.say.replace(/\{(\w+)\}/g, (_, name: string) => {
    const slot = deed.slots?.find((s) => s.name === name);
    return slot?.options(state, true).find((o) => o.value === c.args[name])?.say ?? '…';
  });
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
