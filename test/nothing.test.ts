import { expect, test } from 'vitest';
import { Nothing } from '../src/ui/nothing.ts';

test('what was in the way is said once, and after that the place answers, never twice in the same words in a row', () => {
  const nothing = new Nothing();
  const place = ['One.', 'Two.', 'Three.'];
  expect(nothing.say(place, 'everybody stood like that already')).toBe('Everybody stood like that already.');
  const said = [1, 2, 3, 4, 5, 6].map(() => nothing.say(place, 'everybody stood like that already'));
  expect(said[0]).toBe('One.');
  said.forEach((x, i) => expect(x).not.toBe(said[i - 1]));
  // Something else in the way is news.
  expect(nothing.say(place, 'nobody was there')).toBe('Nobody was there.');
  expect([nothing.say(undefined), nothing.say(undefined)].sort()).toEqual(['Nothing comes of it.', 'Nothing comes of that either.']);
});
test('a thing that is tapped twice was pressed once', () => {
  const nothing = new Nothing();
  expect([1000, 1200, 1700].map((ms) => nothing.press(ms))).toEqual([true, false, true]);
});
