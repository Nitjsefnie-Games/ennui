import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { Session } from '../src/ui/session.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test('time stands still while somebody reads, but a page left like that lives on, and an absence still counts', () => {
  vi.useFakeTimers({ now: 1e12 });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  const session = new Session(createGame(pastimes));
  const lived = (seconds: number, step = 1) => {
    const from = session.life.now;
    for (let left = seconds; left > 0; left -= step) {
      vi.advanceTimersByTime(step * 1000);
      session.catchUp();
    }
    return session.life.now - from;
  };
  expect(lived(5)).toBe(5);
  session.held = true;
  expect(lived(120)).toBe(0);
  session.held = false;
  expect(lived(5)).toBe(5);
  session.held = true;
  expect(lived(3600, 3600)).toBe(3600);
  expect(session.away).toBe(3600);
  session.stir();
  expect(lived(900)).toBeGreaterThan(250);
});

test('a pastime written since the last visit opens when the player comes back, not when they went', () => {
  vi.useFakeTimers({ now: 1e12 });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  const [first, second] = pastimes;
  const session = new Session(createGame([first!]));
  session.life.pastimes[first!.id]!.folded = true;
  const later = new Session(createGame([first!, second!]));
  later.life = session.life;
  vi.advanceTimersByTime(8 * 3600 * 1000);
  later.catchUp();
  expect(later.life.pastimes[second!.id]!.opened).toBe(8 * 3600);
});
