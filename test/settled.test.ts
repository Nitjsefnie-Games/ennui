import { afterEach, expect, test, vi } from 'vitest';
import { again, onAverage, type Night } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import type { Pastime } from '../src/core/types.ts';
import { Session } from '../src/ui/session.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

interface Lamp { oil: boolean; used: number }
const lamp: Pastime<Lamp> = {
  id: 'lamp', no: 1, name: 'Lamp', v: 1, begin: () => ({ oil: false, used: 0 }),
  beat: (s) => { s.used += 1; return 60; },
  signals: {}, senses: {}, tales: {},
  deeds: {
    oil: { say: 'fill it with oil', handOnly: true, can: (s) => !s.oil, act: (s) => (s.oil = true) },
    wipe: { say: 'wipe it', can: () => true, act: () => true },
  },
  fares: { parts: (s) => [{ key: 'light', n: s.oil ? 900 : 300 }], words: { light: ['more light', 'less light'] }, say: () => 'It burns.', by: 'the light' },
  settled: (then, now) => (then.oil === now.oil ? undefined : { ...then, oil: now.oil }),
};
const game = createGame([lamp] as unknown as Pastime[]);

test('a night that is lived again has in it what a hand has settled for good since then, and its story stays as it was told', () => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const session = new Session(game);
  vi.advanceTimersByTime(8 * 3600_000);
  session.catchUp();
  session.keepNight();
  const lived = () => {
    let night: Night | undefined;
    for (night of again(game, session.left!, session.life.habits, session.night()!.to));
    return onAverage(night!.fared.lamp!);
  };
  const [{ left }, told] = [session, session.night()];
  expect(lived()).toBe(300);
  session.send({ do: 'deed', p: 'lamp', key: 'wipe' });
  expect(session.left).toBe(left);
  session.send({ do: 'deed', p: 'lamp', key: 'oil' });
  expect(lived()).toBe(900);
  // Nothing else about it is different, and it is the night that was kept still.
  expect(session.left!.pastimes.lamp!.s).toEqual({ oil: true, used: (left!.pastimes.lamp!.s as Lamp).used });
  expect(session.kept!.life).toBe(session.left);
  expect(session.night()).toEqual(told);
});
