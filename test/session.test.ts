import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { attended, knowsNames, wondersAt } from '../src/ui/left.ts';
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

/** A page that is opened with this save, so many seconds after it was left. */
function opened(text: string, after: number): Session {
  const kept = new Map([['ennui', text]]);
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall + after * 1000 });
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  return new Session(createGame(pastimes));
}

test('that nobody is bored by being away is said once in a first life, after a long absence that made no ennui', () => {
  // A save from before anybody was told so, with a short absence behind it.
  const old = readFileSync(new URL('./saves/v3-last-called.json', import.meta.url), 'utf8');
  const session = opened(old, 8 * 3600);
  // Hearing of what nobody answered has just made some.
  const rich = JSON.stringify({ ...JSON.parse(old), life: { ...JSON.parse(old).life, ennui: 50 } });
  expect(session.unbored).toBe(false);
  const first = opened(rich, 120);
  expect(first.unbored).toBe(false);
  vi.advanceTimersByTime(8 * 3600 * 1000);
  first.catchUp();
  expect(first.unbored).toBe(true);
  first.told();
  first.keep();
  vi.advanceTimersByTime(8 * 3600 * 1000);
  first.catchUp();
  expect(first.unbored).toBe(false);
  expect(opened(first.text(), 8 * 3600).unbored).toBe(false);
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

test('that the name of a place answers is told to whoever comes back to one that is not finished, and never in the first hour of a first life', () => {
  // A save from before names answered.
  const old = readFileSync(new URL('./saves/v3-last-called.json', import.meta.url), 'utf8');
  const session = opened(old, 8 * 3600);
  expect(session.said).toEqual({});
  const { life } = session;
  const p = life.deal.findLast((id) => life.pastimes[id])!;
  const at = (hours: number, more: object = {}) => {
    const opened = life.now - 9 * 3600;
    const story = (from: number, to: number) => ({ ...life.story, from, to });
    const past = [story(life.now - (8 + hours) * 3600, life.now - 8 * 3600), story(life.now - 8 * 3600, life.now)];
    return { ...life, story: story(life.now, life.now), past, pastimes: { ...life.pastimes, [p]: { ...life.pastimes[p]!, opened, folded: false } }, ...more };
  };
  expect(attended(at(2))).toBe(2 * 3600);
  expect(wondersAt(at(0.5), p)).toBe(false);
  expect(wondersAt(at(2), p)).toBe(true);
  // Nobody has been away from it yet.
  expect(wondersAt(at(2, { past: at(2).past.slice(0, 1) }), p)).toBe(false);
  expect(wondersAt(at(0.5, { no: 2, past: [], finished: { [p]: 1 } }), p)).toBe(true);
  expect(wondersAt(at(2, { pastimes: { ...life.pastimes, [p]: { ...life.pastimes[p]!, folded: true } } }), p)).toBe(false);
  expect(knowsNames(session.said)).toBe(false);
  session.saying('names');
  expect(knowsNames(session.said)).toBe(true);
  expect(opened(session.text(), 60).said).toEqual({ names: 1 });
});

test('how the places went is held against the night before, whatever short breaks came between', () => {
  const session = opened(readFileSync(new URL('./saves/v3-last-called.json', import.meta.url), 'utf8'), 60);
  expect(session.went(100, { ember: 'Dark.' })).toEqual({});
  // The sheet is drawn again each time somebody comes back to it.
  expect(session.went(100, { ember: 'Dark.' }, 50)).toEqual({});
  session.went(200, { ember: 'Light.' }, 100);
  const later = opened(session.text(), 60);
  expect(later.went(300, { ember: 'Light.' }, 100)).toEqual({ ember: 'Dark.' });
  expect(later.went(300, { ember: 'Light.' }, 200)).toEqual({ ember: 'Light.' });
});

test('a save that is written a moment later never takes the place of a newer one', () => {
  const kept: string[] = [];
  vi.useFakeTimers({ now: 1e12 });
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => setTimeout(f, 16));
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: (_: string, v: string) => kept.push(v) });
  const session = new Session(createGame(pastimes));
  session.keepSoon();
  expect(kept).toHaveLength(0);
  vi.advanceTimersByTime(100);
  expect(kept).toEqual([session.text()]);
  session.keepSoon();
  session.knows('several');
  session.keep();
  vi.advanceTimersByTime(100);
  expect(kept).toHaveLength(2);
  expect(kept[1]).toContain('several');
});
