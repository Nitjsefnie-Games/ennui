import { expect, test } from 'vitest';
import { MOST_CARDS } from '../src/core/habits.ts';
import { sayRoom } from '../src/ui/habits.ts';

/** What the page says of the same thing in two places at once. */

test('that there is hardly room for another habit is said of no mind that is half empty', () => {
  // Six cards of twelve, which is what somebody had who was told so.
  expect(sayRoom(6, 12)).toBe('');
  expect([9, 10, 11, 12].map((held) => sayRoom(held, 12))).toEqual(['', ', nearly full', ', full', ', full']);
  // Of a large mind a sixth is more than the largest habit.
  expect([82, 94, 98, 99].map((held) => sayRoom(held, 100))).toEqual(['', ', nearly full', ', nearly full', ', full']);
  for (let mind = 6; mind <= 120; mind++) for (let held = 0; held <= mind; held++) if (sayRoom(held, mind)) expect(mind - held < 2 || (held >= mind * 0.8 && mind - held < MOST_CARDS)).toBe(true);
});
