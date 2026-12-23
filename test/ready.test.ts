import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { fresh } from '../src/core/habits.ts';
import type { Habit, Life, Story } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { readyFor } from '../src/ui/ready.ts';

const story = (from: number, to: number): Story => ({ from, to, counts: {}, unanswered: {}, best: [] });
/** A life with so many habits that did something in the last of its absences. */
function back(habits: number, absences: number, more: Partial<Life> = {}): [Life, Story] {
  const past = Array.from({ length: absences }, (_, i) => [story(i * 1000, i * 1000 + 100), story(i * 1000 + 100, (i + 1) * 1000)]).flat();
  const night = past.at(-1)!;
  const does = (id: number): Habit => ({
    ...fresh({ name: `h${id}`, when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'strike', args: {} }] }, id, 0), done: id, calls: [{ at: night.to - 1, card: 0 }],
  });
  const life = createGame(pastimes).begin(1);
  return [{ ...life, now: night.to, past, habits: Array.from({ length: habits }, (_, i) => does(i + 1)), ...more }, night];
}

test('nobody is told of living a night again after their first absence, or without a habit to try it on', () => {
  expect(readyFor(...back(1, 1), {})).toBeUndefined();
  expect(readyFor(...back(0, 2), {})).toBeUndefined();
  expect(readyFor(...back(1, 1, { no: 2 }), {})).toBeDefined();
  const [life, night] = back(1, 2);
  // It rested, or was written only this morning, or let everything pass.
  for (const h of [{ on: false }, { made: night.to }, { calls: [{ at: night.to - 1, card: 1 }] }]) expect(readyFor({ ...life, habits: [{ ...life.habits[0]!, ...h }] }, night, {})).toBeUndefined();
});

test('whoever comes back to a habit that did something is told so twice at most, and never once they know', () => {
  const [life, night] = back(3, 2);
  expect(readyFor(life, night, {})).toMatchObject({ what: 'again', habit: { id: 3 } });
  const blamed = { ...night, fault: { sum: 4, tale: { at: 0, p: 'ember', kind: 'blown', d: {}, w: 4, h: 2, card: 1 } } };
  expect(readyFor({ ...life, past: life.past.with(-1, blamed) }, blamed, {})).toMatchObject({ habit: { id: 2 } });
  expect(readyFor(life, night, { again: 1 })).toBeDefined();
  expect(readyFor(life, night, { again: 2 })).toBeUndefined();
  expect(readyFor({ ...life, known: { 'rule:mind.again': true } }, night, {})).toBeUndefined();
});

test('leaving out several is said after that, once enough of them were at work', () => {
  const known = { firsts: { 'rule:mind.again': 5 } };
  expect(readyFor(...back(4, 2, known), {})).toBeUndefined();
  expect(readyFor(...back(5, 2, known), {})).toEqual({ what: 'several' });
  expect(readyFor(...back(5, 2, known), { several: 99 })).toBeUndefined();
});
