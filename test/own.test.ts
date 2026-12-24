import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import { sayIf, sayWhen } from '../src/core/say.ts';
import type { HabitDraft, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { follow, inARow, liesOn, sayKey, sayPress } from '../src/ui/own.ts';
import { twists } from '../src/twists/index.ts';
import { FAST, isMeant, own, ownOf, type Button, type Own, type Which } from '../src/twists/own.ts';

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
  Object.assign(start.pastimes.own!.s as Own, { buttons, stay: true });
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
  const alone = game.step(start, { do: 'forget', id: start.habits[1]!.id });
  // It takes along what it had left behind, so whoever changes their mind has nothing of it.
  const poor = { ...alone, ennui: 29 };
  expect(by(poor, 'back', { which: 'one' })).toBe(poor);
  const free = by({ ...alone, ennui: 31 }, 'back', { which: 'one' });
  expect(free.ennui).toBe(1);
  expect(mine(free)).toEqual({});
  expect(at(game.step(free, { do: 'deed', p: 'gate', key: 'ring' })).rung).toBe(1);
});

test('what a hand does in a row, as it has done several times before, is offered as one press at that moment and at no other', () => {
  const two = createGame([{ ...gate, deeds: { ...gate.deeds, sweep: { say: 'sweep', can: () => true, act: () => true } } } as unknown as Pastime], [], [own as never]);
  const later = (l: Life, seconds: number) => two.step(l, { do: 'pass', to: l.now + seconds, here: true });
  const hand = (l: Life, key: string) => two.step(l, { do: 'deed', p: 'gate', key });
  const both = (l: Life) => hand(later(hand(later(l, 60), 'ring'), 5), 'sweep');
  const twice = both(both(two.begin(1)));
  expect(inARow(two, twice, 'gate')).toBeUndefined();
  const often = both(twice);
  expect(inARow(two, often, 'gate')?.map((d) => d.key)).toEqual(['ring', 'sweep']);
  expect(inARow(two, later(often, 60), 'gate')).toBeUndefined();
  expect(inARow(two, hand(later(often, 5), 'ring'), 'gate')).toBeUndefined();
});

test('what a press is to do is written as it can be done without anybody having called', () => {
  const options = (_: unknown, forHabit: boolean) => (forHabit ? [{ value: '@it', say: 'the one it is about' }, { value: '@last', say: 'whoever came last' }] : [{ value: 'p1', say: 'Una' }]);
  const greet = (fits: string[]) => ({ say: 'greet {who}', slots: [{ name: 'who', options }], can: () => true, act: () => true, fits: () => fits });
  const offered = (fits: string[]) => {
    const by = createGame([{ ...gate, deeds: { ...gate.deeds, greet: greet(fits) } } as unknown as Pastime], [], [own as never]);
    let l = by.begin(1);
    for (let i = 0; i < 3; i++) for (const [wait, key, args] of [[60, 'greet', { who: 'p1' }], [5, 'ring', {}]] as const) l = by.step(by.step(l, { do: 'pass', to: l.now + wait, here: true }), { do: 'deed', p: 'gate', key, args });
    return inARow(by, l, 'gate');
  };
  expect(offered(['who=@it', 'who=@last'])?.[0]!.args).toEqual({ who: '@last' });
  expect(offered(['who=@it'])).toBeUndefined();
});

test('one without a name lies only where something comes of it, and one with a name where it has been put', () => {
  const l = life({ one: button() }, habit('own.one', [['gate.ring']]));
  expect(liesOn(l, 'one', button(), 'gate')).toBe(true);
  expect(liesOn({ ...l, deal: ['gate', 'yard'] }, 'one', button(), 'yard')).toBe(false);
  expect(liesOn({ ...l, deal: ['gate', 'yard'] }, 'one', button({ name: 'Tea' }), 'yard')).toBe(true);
  expect(liesOn(l, 'one', button({ name: 'Tea', on: 'yard' }), 'gate')).toBe(false);
  // One that stays down can be all that a habit there looks at, or waits for.
  for (const h of [habit('gate.comes', [['gate.ring']], 'down'), habit('own.one-up', [['gate.ring']])]) expect(liesOn(life({ one: button({ stays: FAST }) }, h), 'one', button(), 'gate')).toBe(true);
  // A word that is known by heart is said in the place that it is from.
  const says: Life = { ...l, habits: l.habits.map((h) => ({ ...h, dos: [{ p: 'heart', key: 'say', args: { which: 'a' } }] })), pastimes: { ...l.pastimes, heart: { ...l.pastimes.own!, s: { lines: { a: { p: 'gate', word: 'Tobit', step: 4 } } } } } };
  expect(liesOn(says, 'one', button(), 'gate')).toBe(true);
  const asleep = { ...l, habits: l.habits.map((h) => ({ ...h, on: false })) };
  expect(liesOn(asleep, 'one', button(), 'gate')).toBe(false);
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
  const all = createGame(pastimes, twists, [own as never]);
  const { life: old } = read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), all.pastimes);
  expect(old.pastimes).not.toHaveProperty('own');
  const now = all.step(old, { do: 'pass', to: old.now, here: true });
  const { own: added, ...rest } = now.pastimes;
  expect(added!.s).toMatchObject({ buttons: {}, bored: null });
  expect({ ...now, pastimes: rest }).toEqual(createGame(pastimes, twists).step(old, { do: 'pass', to: old.now, here: true }));
  expect(all.offers(now)).toEqual(all.offers(old));
  expect(read(write({ wall: 0, life: now }), all.pastimes).life).toEqual(now);
});

test('a save from when there were buttons and nothing asked for one keeps them, with what is written on them', () => {
  const all = createGame(pastimes, twists, rooms);
  const { life: old } = read(readFileSync(new URL('./saves/v5-own.json', import.meta.url), 'utf8'), all.pastimes);
  expect(ownOf(old)).toMatchObject({ buttons: { one: { name: 'Good night', stays: 600, was: 'ember.trim' } }, bored: null, kept: [] });
  expect(all.step(old, { do: 'deed', p: 'ember', key: 'trim' })).toBe(old);
});

/** Rooms with a bell each, that rings by itself and is answered by habit. All but the last have been finished. */
const room = (no: number): Pastime<{ rung: number }> => ({
  id: `room${no}`, no, name: `Room ${no}`, v: 1,
  begin: () => ({ rung: 0 }),
  beat: (_, ctx) => (ctx.signal('bell'), 60),
  signals: { bell: { say: 'the bell rings' } },
  senses: {},
  deeds: {
    ring: { say: 'ring', answers: 'bell', can: () => true, act: (s) => ((s.rung += 1), true) },
    once: { say: 'cut the rope', handOnly: true, can: () => true, act: () => true },
    leave: { say: 'leave', handOnly: true, light: true, can: (_, ctx) => !!ctx, act: (_, __, ctx) => (ctx.crack(), true) },
  },
  tales: {},
});
const house = createGame([1, 2, 3, 4].map(room) as unknown as Pastime[], [], [own as never]);
const there = (l: Life, minutes: number) => {
  for (let i = 0; i < minutes * 6; i++) l = house.step(l, { do: 'pass', to: l.now + 10, here: true });
  return l;
};
const does = (l: Life, p: string, key: string, args = {}) => house.step(l, { do: 'deed', p, key, args });
/** Three of four rooms are done with, and habits do all there is to do in them. */
function settled(): Life {
  let l = [1, 2, 3].reduce((x, n) => does(house.step(x, { do: 'pass', to: x.now + 5 }), `room${n}`, 'leave'), house.begin(1));
  l = house.step(l, { do: 'pass', to: l.now + 100 });
  for (const n of [1, 2, 3, 1, 2]) l = house.step({ ...l, ennui: 100, wonder: 1000 }, { do: 'write', habit: { name: 'x', when: { p: `room${n}`, key: 'bell' }, ifs: [], dos: [{ p: `room${n}`, key: 'ring', args: {} }] } });
  return l;
}
const mood = (l: Life) => ownOf(l)?.bored?.mood;

test('what habits have done alone for long enough asks to be let go, and only while somebody is there', () => {
  const alone = house.step(settled(), { do: 'pass', to: 90_000 });
  expect(mood(alone)).toBeUndefined();
  let l = there(alone, 13);
  expect(ownOf(l)!.bored).toMatchObject({ mood: 1 });
  expect(ownOf(l)!.bored!.what).toMatch(/^room[123]\.ring$/);
  // It gets no further in an empty room, and a room is empty a minute after somebody was last there.
  const empty = house.step(l, { do: 'pass', to: l.now + 120 });
  expect(mood(house.step(empty, { do: 'pass', to: l.now + 5000 }))).toBe(mood(empty));
  l = there(l, 6);
  expect(mood(l)).toBe(4);

  const what = ownOf(l)!.bored!.what.split('.')[0]!;
  const kept = does(l, 'own', 'keep');
  expect(ownOf(kept)!.buttons).toEqual({});
  expect(does(kept, what, 'ring')).not.toBe(kept);
  expect(ownOf(there(there(kept, 71), 6))!.bored!.what).not.toBe(`${what}.ring`);

  const gone = does(l, 'own', 'release');
  expect(does(gone, what, 'ring')).toBe(gone);
  expect(gone.firsts).toHaveProperty(['signal:own.one']);
  expect(gone.firsts).toHaveProperty(['deed:own.press']);
  // Nobody is asked for another one who has no use for the first.
  expect(mood(there(gone, 60))).toBeUndefined();
  const used = house.step(gone, { do: 'write', habit: { name: 'y', when: { p: 'own', key: 'one' }, ifs: [], dos: [{ p: 'room4', key: 'ring', args: {} }] } });
  const page = there(used, 60);
  expect(ownOf(page)!.bored).toMatchObject({ mood: 4 });
  expect(ownOf(page)!.bored!.what).toMatch(/^room[123]$/);
  const shut = does(does(page, 'own', 'set', { which: 'one', name: 'Here', on: ownOf(page)!.bored!.what, stays: '0' }), 'own', 'release');
  expect(ownOf(shut)!.buttons.one).toMatchObject({ name: 'Here', on: '' });
  expect(ownOf(shut)!.buttons.two).toMatchObject({ stays: FAST });
  expect(shut.firsts).toHaveProperty(['sense:own.two']);
});

test('one that has turned up elsewhere does what it is for when it is pressed there, and then says what it came to say', () => {
  const l = there(house.step(settled(), { do: 'pass', to: 90_000 }), 15);
  expect(mood(l)).toBe(2);
  const p = ownOf(l)!.bored!.what.split('.')[0]!;
  const now = does(l, 'own', 'pat');
  expect((now.pastimes[p]!.s as { rung: number }).rung).toBe((l.pastimes[p]!.s as { rung: number }).rung + 1);
  expect(mood(now)).toBe(4);
});

test('a button goes along into the next life with what is written on it, and nothing there is taken from a hand for it', () => {
  const all = createGame(pastimes, twists, rooms);
  const { life: old } = read(readFileSync(new URL('./saves/v4-finished.json', import.meta.url), 'utf8'), all.pastimes);
  const now = structuredClone(all.step(old, { do: 'pass', to: old.now, here: true }));
  Object.assign(ownOf(now)!, { buttons: { one: button({ name: 'Where to', on: 'hamlet', stays: 60, down: 99, was: 'ember.light' }) }, stay: true });
  const next = all.step(now, { do: 'end', keep: [] });
  expect(next.no).toBe(old.no + 1);
  expect(ownOf(next)!.buttons).toEqual({ one: { name: 'Where to', on: '', stays: 60, down: 0, was: '' } });
  const later = all.step(next, { do: 'pass', to: 5 });
  expect(later.firsts).toHaveProperty(['signal:own.one']);
  expect(ownOf(all.step(later, { do: 'deed', p: 'own', key: 'back', args: { which: 'one' } }))!.buttons).toEqual({});
});

test('a save with a button that stays down can go on changing what it says', () => {
  const all = createGame(pastimes, twists, rooms);
  const { life: old } = read(readFileSync(new URL('./saves/v5-own.json', import.meta.url), 'utf8'), all.pastimes);
  expect(mine(all.step(old, { do: 'deed', p: 'own', key: 'set', args: { which: 'one', name: 'Good day', on: '', stays: '600' } })).one!.name).toBe('Good day');
});

test('what a habit used to do and does no longer is not let go', () => {
  const l = there(house.step(settled(), { do: 'pass', to: 90_000 }), 11);
  const vain = { ...l, habits: l.habits.map((h) => ({ ...h, calls: h.calls.map((c) => ({ ...c, card: 1 })) })) };
  const stuck = house.step(vain, { do: 'pass', to: l.now + 5, here: true });
  expect(ownOf(there(l, 2))!.bored).not.toBeNull();
  expect(ownOf(stuck)!.bored).toBeNull();
});

test('nothing on the page moves by itself while somebody touches it', () => {
  expect(follow('', 'a.b 1', 2)).toBe('');
  expect(follow('a.b 1', 'a.b 2', 4.9)).toBe('a.b 1');
  expect(follow('a.b 1', 'a.b 2', 5)).toBe('a.b 2');
  expect(follow('a.b 4', '', 0)).toBe('');
});

test('a hand hears what came of its press, whoever did it', () => {
  const l = life({ one: button({ name: 'Rounds' }), two: button() }, habit('own.one', [press('two'), ['gate.let']]), habit('own.two', [['gate.ring']]));
  const called: Parameters<typeof sayPress>[3] = [];
  game.step(l, { do: 'deed', p: 'own', key: 'press', args: { which: 'one' } }, { call: (h, _, did) => { called.push({ h, did }); }, tale() {} });
  expect(sayPress(game, l, '“Rounds”', called)).toBe('“Rounds”: ring. There was nothing in the rest of it just now.');
  expect(sayPress(game, l, '“Rounds”', called.slice(0, 1).map((c) => ({ ...c, did: [] })))).toMatch(/nothing in it to do/);
  expect(sayPress(game, l, '“Rounds”', [])).toBe('');
});

test('the next one asks sooner once a habit has pressed the last button, and lives differ in who asks first', () => {
  let l = there(house.step(settled(), { do: 'pass', to: 90_000 }), 20);
  l = does(l, 'own', 'release');
  const uses = (life: Life, when: HabitDraft['when'], ...dos: HabitDraft['dos']) => house.step({ ...life, ennui: 100, wonder: 1000 }, { do: 'write', habit: { name: 'y', when, ifs: [], dos } });
  const mineOnly = uses(l, { p: 'own', key: 'one' }, { p: 'room4', key: 'ring', args: {} });
  const pressed = uses(mineOnly, { p: 'room4', key: 'bell' }, { p: 'own', key: 'press', args: { which: 'one' } });
  expect([mineOnly, pressed].map((x) => mood(there(x, 13)))).toEqual([undefined, expect.any(Number)]);
  expect(mood(there(mineOnly, 38))).toEqual(expect.any(Number));
  // Whoever has said no is left alone for as long as ever, whatever their habits press.
  const no = does(there(mineOnly, 50), 'own', 'keep');
  expect(mood(there(uses(no, { p: 'room4', key: 'bell' }, { p: 'own', key: 'press', args: { which: 'one' } }), 60))).toBeUndefined();
  // The third waits for the second button, and not for the first.
  const two = uses(does(there(mineOnly, 50), 'own', 'release'), { p: 'own', key: 'two' }, { p: 'room4', key: 'ring', args: {} });
  const third = (which: Which) => mood(there(uses(two, { p: 'room4', key: 'bell' }, { p: 'own', key: 'press', args: { which } }), 13));
  expect(third('one')).toBeUndefined();
  expect(third('two')).toEqual(expect.any(Number));

  const first = (seed: number) => ownOf(there(house.step({ ...settled(), seed }, { do: 'pass', to: 90_000 }), 13))!.bored!.what;
  expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(first)).size).toBeGreaterThan(1);
});

test('a button takes no room before it has a name or something to do', () => {
  const l = life({ one: button(), two: button(), three: button({ name: 'Tea' }) }, habit('own.one', [['gate.let']]));
  expect(Object.entries(mine(l)).filter(([w, b]) => isMeant(l, w as Which, b!)).map(([w]) => w)).toEqual(['one', 'three']);
});

test('a button with nothing written on it says what it is', () => {
  const l = life({ one: button() }, habit('own.one', [['gate.ring']]));
  expect(sayKey(game, l, 'one', { name: '' }, 'gate')).toBe('Ring');
  expect(sayKey(game, l, 'two', { name: 'Tea' }, 'gate')).toBe('Tea');
});
