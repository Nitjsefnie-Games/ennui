import { expect, test } from 'vitest';
import { unquoted } from '../src/core/vary.ts';

test('what is quoted loses its marks in a name, and a name keeps its apostrophe', () => {
  expect(unquoted('when it is the evening before Vesna’s day')).toBe('when it is the evening before Vesna’s day');
  expect(unquoted('“Say ‘Una’s hat’”, and Kit’s')).toBe('Say Una’s hat, and Kit’s');
  expect(unquoted('on the others’ day, or ‘not’')).toBe('on the others’ day, or not');
});
