import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import { sayIf, sayWhen } from '../src/core/say.ts';
import type { HabitDraft, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { FAST, own, type Button, type Own, type Which } from '../src/twists/own.ts';

/** Somebody comes to the gate every ten seconds, each time somebody else, and is let in or not. */
const gate = {
  id: 'gate', no: 1, name: 'Gate', v: 1,
  begin: () => ({ n: 0, let: [] as string[], rung: 0 }),
  beat(s, ctx) {
    s.n += 1;
    ctx.signal('comes', `p${s.n}`);
    ctx.signal('late', `p${s.n}`);
    return 10;
  },
  signals: { comes: { say: 'somebody comes' }, late: { say: 'it is late' } },
  senses: {},
  deeds: {
    let: { say: 'let them in', can: (_, __, ctx) => ctx.subject !== '', act: (s, _, ctx) => (s.let.push(ctx.subject), true) },
    ring: { say: 'ring', answers: 'comes', can: () => true, act: (s) => ((s.rung += 1), true) },
    once: { say: 'cut the rope', handOnly: true, can: () => true, act: () => true },
  },
  tales: {},
} satisfies Pastime<{ n: number; let: string[]; rung: number }>;
const game = createGame([gate as unknown as Pastime], [], [own as never]);

const habit = (when: string, dos: [string, Record<string, string>?][], down?: string): HabitDraft => {
  const card = (s: string) => ({ p: s.split('.')[0]!, key: s.split('.')[1]! });
  return { name: when, when: card(when), ifs: down ? [{ ...card('own.one'), op: 'is', v: down }] : [], dos: dos.map(([k, args = {}]) => ({ ...card(k), args })) };
};
const press = (which: Which): [string, Record<string, string>] => ['own.press', { which }];
const button = (more: Partial<Button> = {}): Button => ({ name: '', on: '', stays: 0, down: 0, was: 'gate.none', ...more });
/** A life in which these buttons are there, and these habits, whatever they may cost. */
function life(buttons: Own['buttons'], ...habits: HabitDraft[]): Life {
  const start = structuredClone(game.step(game.begin(1), { do: 'pass', to: 0, here: true }));
  (start.pastimes.own!.s as Own).buttons = buttons;
  for (const key of ['signal:own.one', 'signal:own.one-up', 'signal:own.two', 'sense:own.one', 'deed:own.press', 'signal:gate.comes', 'signal:gate.late', 'deed:gate.let', 'deed:gate.ring']) start.firsts[key] = 0;
  return habits.reduce((l, h) => {
    const next = game.step({ ...l, ennui: 100, wonder: 1000 }, { do: 'write', habit: h });
    expect(next.habits).toHaveLength(l.habits.length + 1);
    return next;
  }, start);
}
const pass = (l: Life, seconds: number) => game.step(l, { do: 'pass', to: l.now + seconds });
const by = (l: Life, key: string, args = {}) => game.step(l, { do: 'deed', p: 'own', key, args });
const at = (l: Life) => l.pastimes.gate!.s as { let: string[]; rung: number };
const mine = (l: Life) => (l.pastimes.own!.s as Own).buttons;

test('a press is about whoever the habit that pressed was called for', () => {
  const l = pass(life({ one: button() }, habit('gate.comes', [press('one')]), habit('own.one', [['gate.let']])), 30);
  expect(at(l).let).toEqual(['p1', 'p2', 'p3']);
});

test('a hand presses the same button, and several habits answer', () => {
  const l = by(life({ one: button() }, habit('own.one', [['gate.ring']]), habit('own.one', [['gate.ring']])), 'press', { which: 'one' });
  expect(at(l).rung).toBe(2);
});

test('one that stays down comes up when its time is over, watched or not, and a press begins that time anew', () => {
  const start = by(life({ one: button({ stays: 60 }) }, habit('own.one-up', [['gate.ring']])), 'press', { which: 'one' });
  expect(mine(start).one!.down).toBe(start.now + 60);
  const later = by(pass(start, 40), 'press', { which: 'one' });
  expect(at(pass(later, 59)).rung).toBe(0);
  const up = pass(later, 61);
  expect(at(up).rung).toBe(1);
  expect(mine(up).one!.down).toBe(0);
  let watched = later;
  for (let i = 0; i < 61; i++) watched = pass(watched, 1);
  expect(watched).toEqual(up);
});

test('it comes up in time also when nobody has been there for days', () => {
  const l = pass(life({ one: button({ stays: 3600 }) }, habit('gate.late', [press('one')]), habit('own.one-up', [['gate.ring']])), 271_000);
  const [last] = l.habits;
  const quiet = game.step(l, { do: 'forget', id: last!.id });
  const { down } = mine(quiet).one!;
  expect(at(pass(quiet, down - l.now - 1)).rung).toBe(0);
  expect(at(pass(quiet, down - l.now)).rung).toBe(1);
});

test('one that stays down until it is pressed again makes a habit do its work every other time', () => {
  const l = pass(life({ one: button({ stays: FAST }) }, habit('gate.comes', [press('one')]), habit('gate.late', [['gate.let']], 'down')), 60);
  expect(at(l).let).toEqual(['p1', 'p3', 'p5']);
});

test('two that press each other are stopped, and whatever else happens at that moment is still answered', () => {
  const l = pass(life({ one: button(), two: button() }, habit('gate.comes', [press('one')]), habit('own.one', [press('two')]), habit('own.two', [press('one')]), habit('gate.late', [['gate.ring']])), 30);
  expect(l.firsts).toHaveProperty(['failure:own.knot']);
  expect(l.firsts).not.toHaveProperty(['failure:mind.knot']);
  expect(at(l).rung).toBe(3);
});

test('what a button was is the habits’ alone, and can be had back while nothing waits for the button', () => {
  const start = life({ one: button({ was: 'gate.ring' }) }, habit('gate.comes', [['gate.ring']]), habit('own.one', [['gate.let']]));
  expect(game.offers(start).some((o) => o.key === 'ring')).toBe(false);
  expect(game.step(start, { do: 'deed', p: 'gate', key: 'ring' })).toBe(start);
  expect(at(pass(start, 20)).rung).toBe(2);
  // Of a whole page as well, but for what only a hand can do.
  const page = life({ one: button({ was: 'gate' }) });
  expect(game.offers(page).filter((o) => o.p === 'gate').map((o) => o.key)).toEqual(['once']);
  expect(by(start, 'back', { which: 'one' })).toBe(start);
  const free = by(game.step(start, { do: 'forget', id: start.habits[1]!.id }), 'back', { which: 'one' });
  expect(mine(free)).toEqual({});
  expect(at(game.step(free, { do: 'deed', p: 'gate', key: 'ring' })).rung).toBe(1);
});

test('its cards go by what is written on it', () => {
  const start = life({ one: button({ stays: 60 }) });
  const say = (l: Life) => [sayWhen(game, { p: 'own', key: 'one' }, l), sayIf(game, { p: 'own', key: 'one', op: 'is', v: 'down' }, l)];
  expect(say(start)).toEqual(['When your button is pressed', 'if your button is down']);
  const named = by(start, 'set', { which: 'one', name: 'Good night', on: '', stays: '600' });
  expect(say(named)).toEqual(['When “Good night” is pressed', 'if “Good night” is down']);
  for (const wrong of [{ name: 'x'.repeat(17) }, { name: 'a “b”' }, { stays: '7' }, { on: 'nowhere' }])
    expect(by(start, 'set', { which: 'one', name: 'Good night', on: '', stays: '600', ...wrong })).toBe(start);
});

test.each(['v1', 'v4-pastime-5', 'v5-second-life'])('the save %s from before there were any opens as it was', (name) => {
  const all = createGame(pastimes, twists, rooms);
  const { life: old } = read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), all.pastimes);
  expect(old.pastimes).not.toHaveProperty('own');
  const now = all.step(old, { do: 'pass', to: old.now, here: true });
  const { own: added, ...rest } = now.pastimes;
  expect(added!.s).toEqual({ buttons: {}, chain: { at: 0, n: 0 } });
  expect({ ...now, pastimes: rest }).toEqual(createGame(pastimes, twists).step(old, { do: 'pass', to: old.now, here: true }));
  expect(all.offers(now)).toEqual(all.offers(old));
  expect(read(write({ wall: 0, life: now }), all.pastimes).life).toEqual(now);
});

test('a button goes along into the next life with what is written on it, and nothing there is taken from a hand for it', () => {
  const all = createGame(pastimes, twists, rooms);
  const { life: old } = read(readFileSync(new URL('./saves/v4-finished.json', import.meta.url), 'utf8'), all.pastimes);
  const now = structuredClone(all.step(old, { do: 'pass', to: old.now, here: true }));
  (now.pastimes.own!.s as Own).buttons = { one: button({ name: 'Where to', on: 'hamlet', stays: 60, down: 99, was: 'ember.light' }) };
  const next = all.step(now, { do: 'end', keep: [] });
  expect(next.no).toBe(old.no + 1);
  expect(mine(next)).toEqual({ one: { name: 'Where to', on: '', stays: 60, down: 0, was: '' } });
  expect(mine(all.step(next, { do: 'deed', p: 'own', key: 'back', args: { which: 'one' } }))).toEqual({});
});
