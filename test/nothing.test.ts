import { expect, test } from 'vitest';
import { called, Nothing, sayPressed } from '../src/ui/nothing.ts';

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
test('an answer to a press says what was pressed, and no more of it than its name', () => {
  expect(['Osk, sings, where you have put them', 'your button, still blank', '‹ Their wall', 'More about this line: Nobody takes a goose', 'The wall 7 of 7', '“Fire” is awake.'].map(called))
    .toEqual(['Osk', 'Your button', 'Their wall', 'More about this line', 'The wall 7 of 7', '“Fire” is awake']);
  expect(called('put the one it is about at the emptiest place')).toBe('Put the one it is about…');
  // A name in quotes is one name, whatever stands in it, and what is cut short in it ends there.
  expect(['Rub out “Feast, on a Monday”: 3 ennui', 'Have “Call a feast: there is room for all of them” back'].map(called)).toEqual(['Rub out “Feast, on a Monday”', 'Have “Call a feast: there is…”']);
});
test('no button is named before a colon as if it were somebody who speaks', () => {
  expect(sayPressed('Dov', 'Chosen already.')).toBe('You pressed “Dov”.');
  expect(sayPressed('Have “Fire” back', 'There is room for six.')).toBe('You pressed “Have ‘Fire’ back”.');
  expect(sayPressed('Wick', 'Wick is still a child.')).toBe('');
});
test('what is chosen already says so, in the words of the place if it has any, and a sentence stays one sentence', () => {
  const nothing = new Nothing();
  expect(nothing.again(['One.'], 'already in hand')).toBe('Already in hand.');
  expect(nothing.again(['One.'], 'already in hand')).toBe('One.');
  expect(nothing.again(['One.'])).toBe('You have that before you already.');
  // The same is news of somebody else.
  expect(['Osk', 'Bram', 'Bram'].map((name) => nothing.say(['One.'], 'too small', name))).toEqual(['Too small.', 'Too small.', 'One.']);
  expect(nothing.say(['One.'], 'Wick is still a child.')).toBe('Wick is still a child.');
});
