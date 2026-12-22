import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import type { Pastime } from '../src/core/types.ts';
import { excess, gaps, LIMITS } from './bored.ts';
import { MANNERS, play } from './player.ts';

/** Something to answer every ten seconds, something new every so often, and a crack after an hour and a half. */
const chore = (often: number): Pastime<{ n: number }> => ({
  id: 'chore', no: 1, name: 'Chore', v: 1,
  begin: () => ({ n: 0 }),
  beat(s, ctx) {
    s.n += 1;
    ctx.signal('due');
    if (s.n % often === 0) ctx.first('rule', `r${s.n}`);
    return 10;
  },
  signals: { due: { say: 'it is due' } },
  senses: {},
  deeds: {
    do: { say: 'do it', answers: 'due', can: () => true, act: () => true },
    leave: {
      say: 'leave', handOnly: true, light: true, can: (s) => s.n >= 540,
      act: (_, __, ctx) => (ctx.crack(), true),
    },
  },
  tales: {},
});
const lived = (often: number) => play(createGame([chore(often)] as unknown as Pastime[]), MANNERS[0]!, 1, { gap: LIMITS.late * 1.5 });

test('a pastime with nothing new in it is boring, and its crack is not reached', () => {
  const run = lived(10_000);
  expect(gaps(run).some((g) => excess(g) > 0)).toBe(true);
  expect(run.life.pastimes.chore!.folded).toBe(false);
});

test('a pastime with something new every three minutes is not, and its crack is found', () => {
  const run = lived(18);
  expect(gaps(run).filter((g) => excess(g) > 0)).toEqual([]);
  expect(run.life.pastimes.chore!.folded).toBe(true);
});

test('something new every ten minutes is enough only after the first hour', () => {
  const boring = gaps(lived(60)).filter((g) => excess(g) > 0);
  expect(boring.length).toBeGreaterThan(0);
  for (const g of boring) expect(g.from).toBeLessThan(3600);
});

test('time away is no attention, and every return is looked at', () => {
  const { attention, life, returns } = play(createGame([chore(18)] as unknown as Pastime[]), MANNERS.find((m) => m.visit)!, 1);
  expect(life.now).toBeGreaterThan(attention + 40_000);
  expect(returns.length).toBeGreaterThan(0);
});
