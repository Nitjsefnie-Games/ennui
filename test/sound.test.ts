import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import type { Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { sounds } from '../src/pastimes/sounds.ts';
import { Ear, type Sounds } from '../src/ui/hearing.ts';
import { own } from '../src/ui/sound.ts';

const game = createGame(pastimes);
const { wrong } = sounds.ember!;
const { light, trim } = sounds.ember!.done!;

/** A life in which so much time has passed, and this has been told or signalled at the end of it. */
function later(life: Life, seconds: number, { tales = [], heard = [] }: { tales?: string[]; heard?: string[] } = {}): Life {
  const at = life.now + seconds;
  return {
    ...life, now: at,
    lately: [...life.lately, ...tales.map((kind) => ({ at, p: 'ember', kind, d: {}, w: 9, h: 0, card: 0 }))],
    heard: [...heard.map((key) => ({ at, key, subject: '' })), ...life.heard],
  };
}

function listening(all: Readonly<Record<string, Sounds>> = sounds) {
  const life = game.begin(1);
  const ear = new Ear(game.pastimes, all);
  ear.listen(life, 'ember');
  return { ear, life };
}

test('what goes wrong is heard, and what a hand does', () => {
  const { ear, life } = listening();
  const bad = later(life, 1, { tales: ['blown'] });
  expect(ear.listen(bad, 'ember').map((x) => x.sound)).toEqual([wrong]);
  ear.did('ember', 'light');
  expect(ear.listen(later(bad, 1), 'ember').map((x) => x.sound)).toEqual([light]);
});

test('what a habit does sounds as it does by hand', () => {
  const { ear, life } = listening();
  const habit = { id: 1, name: '', on: true, made: 0, when: { p: 'ember', key: 'smoke' }, ifs: [], dos: [{ p: 'ember', key: 'trim', args: {} }], wear: [], heard: 0, done: 0, calls: [] };
  const idle = { ...later(life, 1), habits: [habit] };
  expect(ear.listen(idle, 'ember')).toEqual([]);
  expect(ear.listen({ ...later(idle, 1), habits: [{ ...habit, done: 1 }] }, 'ember').map((x) => x.sound)).toEqual([trim]);
});

test('a match that is struck because the candle went out is heard after it', () => {
  const { ear, life } = listening();
  const habit = { id: 1, name: '', on: true, made: 0, when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }], wear: [], heard: 0, done: 0, calls: [] };
  const lit = { ...later(life, 1), habits: [habit] };
  ear.listen(lit, 'ember');
  expect(ear.listen({ ...later(lit, 1, { tales: ['visited'] }), habits: [{ ...habit, done: 1 }] }, 'ember').map((x) => x.sound)).toEqual([wrong, light]);
});

test('an absence makes no sound, nor does what happens behind an open sheet, then or afterwards', () => {
  const { ear, life } = listening();
  const back = later(life, 28_800, { tales: ['blown'], heard: ['ember.draught'] });
  expect(ear.listen(back, 'ember')).toEqual([]);
  const read = later(back, 1, { tales: ['blown'] });
  expect(ear.listen(read, 'ember', true)).toEqual([]);
  expect(ear.listen(later(read, 1), 'ember')).toEqual([]);
});

test('another life does not begin with the sounds of the last', () => {
  const { ear } = listening();
  expect(ear.listen(later(game.begin(2), 1, { tales: ['blown'] }), 'ember')).toEqual([]);
});

test('the same sound over and over gets quieter, stays away, and is itself again after a rest', () => {
  const { ear, life } = listening();
  let now = life;
  const again = (seconds: number) => ear.listen((now = later(now, seconds, { tales: ['blown'] })), 'ember')[0]?.loud ?? 0;
  // The page looks every second, whether or not anything happens.
  const quiet = (seconds: number) => { for (let i = 0; i < seconds; i++) ear.listen((now = later(now, 1)), 'ember'); };
  const loud = Array.from({ length: 12 }, () => (quiet(9), again(1)));
  expect(loud[0]).toBe(1);
  expect(loud).toEqual([...loud].sort((a, b) => b - a));
  expect(loud.slice(6)).toEqual([0, 0, 0, 0, 0, 0]);
  quiet(600);
  expect(again(1)).toBeGreaterThan(0.95);
});

test('a pastime that is not on the page is fainter', () => {
  const [on, off] = ['ember', 'hamlet'].map((front) => {
    const { ear, life } = listening();
    return ear.listen(later(life, 1, { tales: ['blown'] }), front)[0]!;
  });
  expect([on!.near, off!.near]).toEqual([true, false]);
  expect(off!.loud).toBeLessThan(on!.loud);
});

test('twenty habits at work do not become a rattle', () => {
  const { ear, life } = listening();
  const deeds = Object.entries(sounds).flatMap(([p, { done = {} }]) => Object.keys(done).map((key) => ({ p, key, args: {} }))).slice(0, 20);
  expect(deeds).toHaveLength(20);
  const habits = deeds.map((card, i) => ({ id: i + 1, name: '', on: true, made: 0, when: { p: 'ember', key: 'smoke' }, ifs: [], dos: [card], wear: [], heard: 0, done: 0, calls: [] }));
  let now = { ...later(life, 1), habits };
  ear.listen(now, 'ember');
  const minutes = Array.from({ length: 10 }, () => 0);
  for (let second = 0; second < 600; second++) {
    // Four of them do something every second, never the same four twice running.
    now = { ...later(now, 1), habits: now.habits.map((h, i) => (i % 5 === second % 5 ? { ...h, done: h.done + 1 } : h)) };
    const heard = ear.listen(now, 'ember').length;
    expect(heard).toBeLessThanOrEqual(2);
    minutes[Math.floor(second / 60)]! += heard;
  }
  expect(minutes[0]).toBeLessThanOrEqual(15);
  expect(Math.max(...minutes.slice(2))).toBeLessThanOrEqual(3);
});

test('a pastime without sounds is silent', () => {
  const { ear, life } = listening({});
  ear.did('ember', 'light');
  expect(ear.listen(later(life, 1, { tales: ['blown'], heard: ['ember.draught'] }), 'ember')).toEqual([]);
});

test('every sound is of something its pastime knows, short, and quiet', () => {
  for (const [id, { done = {}, comes = {}, told = {}, wrong: bad = [] }] of Object.entries(sounds)) {
    const { deeds, signals, tales } = game.pastimes.get(id)!;
    expect([Object.keys(done).filter((k) => !deeds[k]), Object.keys(comes).filter((k) => !signals[k]), Object.keys(told).filter((k) => !tales[k])]).toEqual([[], [], []]);
    for (const sound of [...Object.values(done), ...Object.values(comes), ...Object.values(told), bad, ...Object.values(own)]) for (const touch of sound) {
      expect((touch.at ?? 0) + (touch.up ?? 0) + touch.out).toBeLessThan(1.5);
      expect(touch.loud).toBeLessThanOrEqual(0.3);
    }
  }
});
