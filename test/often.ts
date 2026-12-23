import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { alone, MANNERS, play } from './players.ts';

/**
 * Whoever has finished a pastime so often in other lives can play it. Each number of times has a file of its own, since only files run side by side, and to play all of it one
 * after the other takes longer than all other tests together.
 */
export function often(times: number): void {
  test.each(pastimes.slice(2).flatMap((p) => ['greedy', 'tinkerer'].map((name) => [p.no, times, name, p] as const)))('pastime %i can be played by whoever has finished it so often: %i, %s', (_, __, name, spec) => {
    const by = createGame(alone(spec));
    // Whoever wears the hat was kept, and reads out every card there is.
    const start = { ...by.begin(times, [spec.id]), finished: { [spec.id]: times }, no: 1 + times };
    if (spec.id === 'skirmish') (start.pastimes.skirmish!.s as { reader: boolean }).reader = true;
    const { life } = play(by, MANNERS.find((m) => m.name === name)!, times, { from: start, now: 1500 });
    expect(life.now).toBeGreaterThanOrEqual(1500);
    expect(Object.keys(life.firsts).length).toBeGreaterThan(20);
  });
}
