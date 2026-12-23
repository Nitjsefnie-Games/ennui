import { expect, test } from 'vitest';
import { steady } from './speed.ts';

test('what is over its limit once is measured twice more, and is over it only when it is so again', () => {
  const measured = (...all: number[]) => { const left = [...all]; return [steady(500, () => left.shift()!), left.length]; };
  expect(measured(499, 900, 900)).toEqual([499, 2]);
  expect(measured(529, 420, 440)).toEqual([440, 0]);
  expect(measured(500, 430, 520)).toEqual([500, 0]);
  expect(measured(529, 510, 440)).toEqual([510, 0]);
});
