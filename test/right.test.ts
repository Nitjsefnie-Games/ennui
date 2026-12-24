import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { HabitDraft, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { PAYS, right, rightOf } from '../src/twists/right.ts';
import { twists } from '../src/twists/index.ts';
import { atHand } from '../src/ui/ennui.ts';

/** There is ennui in having been right, once for each habit that somebody has thought of, and in nothing that only looks like it. */

/** A bell that asks for something every ten seconds, about one and the same rope. */
const bell: Pastime<{ at: string }> = {
  id: 'bell', no: 1, name: 'Bell', v: 1, begin: () => ({ at: '' }),
  signals: { quiet: { say: 'it is quiet' }, dusk: { say: 'it gets dark' }, forgot: { say: 'nobody knows how', shows: ['knows'] } },
  senses: { loud: { say: 'how loud it is', read: () => 5, steps: [1, 2, 3, 4, 5, 6] } },
  tales: { knows: { better: 'more', many: 'things learnt', say: [(d) => `${d.who} knows how.`] } },
  beat(_, ctx) {
    for (const key of ['quiet', 'dusk', 'forgot', 'knows']) ctx.first(key === 'knows' ? 'sense' : 'signal', key === 'knows' ? 'loud' : key);
    if (ctx.now % 10 === 0) for (const key of ['quiet', 'dusk', 'forgot']) ctx.signal(key, 'rope');
    if (ctx.now % 100 === 55) ctx.tell('knows', 4, { who: 'Osk' });
    return 1;
  },
  deeds: {
    ring: { say: 'ring it', can: () => true, act: () => true },
    never: { say: 'climb up', can: (_, __, ctx) => ctx.habit === 0, act: () => true },
    crack: { say: 'crack it', can: () => true, act: () => false },
    hang: { say: 'hang it {at}', slots: [{ name: 'at', options: () => ['up', 'down', 'over'].map((value) => ({ value, say: value })) }], can: () => true, act: (s, { at = '' }) => (s.at = at, true) },
    send: { say: 'send somebody', can: () => true, touches: () => [{ what: 'p1', say: 'sent Osk there' }], act: () => true },
  },
};
const small = createGame([bell as unknown as Pastime], [], [right as never]);
const habit = (key: string, deed: string, args: Record<string, string> = {}, least?: number): HabitDraft =>
  ({ name: 'x', when: { p: 'bell', key }, ifs: least === undefined ? [] : [{ p: 'bell', key: 'loud', op: 'atLeast', v: least }], dos: [{ p: 'bell', key: deed, args }] });
const pass = (life: Life, seconds: number, game = small): Life => { for (let i = 0; i < seconds; i++) life = game.step(life, { do: 'pass', to: life.now + 1, here: true, at: life.deal[0]! }); return life; };
const away = (life: Life, seconds: number, game = small): Life => game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + seconds }), { do: 'return' });
const writes = (life: Life, h: HabitDraft & { id?: number }, offer?: HabitDraft): Life => { const next = small.step(life, { do: 'write', habit: h, ...(offer && { offer }) }); expect(next).not.toBe(life); return next; };
const start: Life = { ...pass(small.begin(1), 1), ennui: 100, wonder: 1000 };
/** What comes of it over some time, beside what the habit took. */
const gained = (life: Life, seconds = 30): number => pass(life, seconds).ennui - life.ennui;

test('a habit that somebody has thought of pays the first time that it does what it was written for, and never again', () => {
  const life = writes(start, habit('quiet', 'ring'));
  const now = pass(life, 30);
  expect(now.ennui - life.ennui).toBe(PAYS);
  expect(gained(now, 200)).toBe(0);
  expect(now.lately.filter((t) => t.p === 'right').map((t) => [t.d.what, t.h])).toEqual([['x', life.habits[0]!.id]]);
  // What could not be done beside it is no fault of it, but what did no good was not right.
  const two = (deed: string): HabitDraft => ({ ...habit('quiet', 'ring'), dos: ['ring', deed].map((key) => ({ p: 'bell', key, args: {} })) });
  expect([gained(writes(start, two('never'))), gained(writes(start, two('crack')))]).toEqual([PAYS, 0]);
  expect(gained(writes(start, habit('quiet', 'crack')))).toBe(0);
});

test('nobody has thought of what they took as it was offered, or with only something thrown away or another number on it', () => {
  const offer = habit('quiet', 'hang', { at: 'up' }, 2);
  for (const as of [offer, { ...offer, ifs: [] }, habit('quiet', 'hang', { at: 'up' }, 4)]) expect(gained(writes(start, as, offer))).toBe(0);
  expect(gained(writes(start, habit('quiet', 'hang', { at: 'down' }, 2), offer))).toBe(PAYS);
  // Whoever changes it later has thought of it then.
  const took = pass(writes(start, offer, offer), 30);
  expect(gained(writes(took, { ...habit('quiet', 'hang', { at: 'down' }), id: took.habits[0]!.id }))).toBe(PAYS);
  // But not where that is what the page has said.
  const said = habit('quiet', 'hang', { at: 'down' }, 2);
  expect(gained(writes(took, { ...said, id: took.habits[0]!.id }, said))).toBe(0);
});

test('a word of its own is still its own after the page has put another one on it', () => {
  const mine = writes(start, habit('quiet', 'crack'));
  const as = habit('quiet', 'crack', {}, 2);
  const with2 = writes(mine, { ...as, id: mine.habits[0]!.id }, as);
  expect(with2.habits[0]!.owed).toEqual({ page: ['if bell.loud atLeast'], own: true });
});

test('the same again, or the same but for a word, has been thought of already, also after it was forgotten, and so has what is rewritten', () => {
  const once = pass(writes(start, habit('quiet', 'hang', { at: 'up' })), 30);
  const gone = small.step(once, { do: 'forget', id: once.habits[0]!.id });
  expect(gained(writes(gone, habit('quiet', 'hang', { at: 'up' })))).toBe(0);
  expect(gained(writes(gone, habit('quiet', 'hang', { at: 'down' })))).toBe(0);
  expect(gained(writes(gone, habit('dusk', 'hang', { at: 'down' })))).toBe(PAYS);
  expect(gained(writes(once, { ...habit('dusk', 'ring'), id: once.habits[0]!.id }))).toBe(0);
});

test('of two that undo each other in the same moment only the last has done anything', () => {
  const both = writes(writes(start, habit('quiet', 'hang', { at: 'up' })), habit('quiet', 'hang', { at: 'down' }, 1));
  const now = pass(both, 200);
  expect(now.ennui - both.ennui).toBe(PAYS);
  expect(rightOf(now)!.last!.all.map((x) => x.id)).toEqual([both.habits[1]!.id]);
});

test('where something is to come of it, it was right once that has come', () => {
  const life = writes(start, habit('forgot', 'send'));
  expect(gained(life, 40)).toBe(0);
  const now = pass(life, 60);
  expect(now.ennui - life.ennui).toBe(PAYS);
  // The tale says it, and nothing says it once more.
  expect(now.lately.some((t) => t.p === 'right')).toBe(false);
});

test('nobody is paid while they are away, but for each that was right for the first time, once, when they are back', () => {
  const life = writes(writes(start, habit('quiet', 'ring')), habit('dusk', 'hang', { at: 'up' }));
  const gone = small.step(small.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 7200 });
  expect(gone.ennui).toBe(life.ennui);
  const back = small.step(gone, { do: 'return' });
  expect(back.ennui - life.ennui).toBe(2 * PAYS);
  expect(rightOf(back)!.last).toEqual({ at: back.now, all: life.habits.map(({ id }) => ({ id, say: '' })), away: true });
  expect(away(back, 7200).ennui).toBe(back.ennui);
});

test('with nobody there it is waited for as well what comes of it, and said what it did', () => {
  const life = writes(start, habit('forgot', 'send'));
  // They are gone for as long as it takes to send somebody, and for not long enough to hear of it.
  expect(away(life, 50).ennui).toBe(life.ennui);
  const back = away(life, 120);
  expect(back.ennui - life.ennui).toBe(PAYS);
  expect(rightOf(back)!.last!.all).toEqual([{ id: life.habits[0]!.id, say: 'sent Osk there' }]);
});

test('what an old wording has set going is no merit of the new one', () => {
  const life = pass(writes(start, habit('forgot', 'send')), 20);
  const anew = writes(life, { ...habit('forgot', 'crack'), id: life.habits[0]!.id });
  expect(gained(anew, 100)).toBe(0);
});

const game = createGame(pastimes, twists, rooms);
const old = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;

test('a save from before this is read, nothing in it is paid for afterwards, and what is owed is kept with it', () => {
  const life = old('v11-pastimes-3-and-6');
  expect(rightOf(life)).toBeUndefined();
  const now = pass(life, 30, game);
  expect(rightOf(now)).toEqual({ had: [], now: [], waits: [], night: [], last: null });
  const later = away(now, 7200, game);
  expect(rightOf(later)!.last).toBeNull();
  const wrote = game.step({ ...now, ennui: 50, wonder: 1000 }, { do: 'write', habit: { name: 'x', when: { p: 'ember', key: 'smoke' }, ifs: [], dos: [{ p: 'ember', key: 'trim', args: {} }] } });
  expect(read(write({ wall: 0, life: wrote }), game.pastimes).life.habits.at(-1)!.owed).toEqual({ page: [], own: true });
});

test('where there is ennui to be had just now is said by the page and the deed, and pressing those brings no more than that', () => {
  const life: Life = { ...pass(old('v5-second-life'), 1, game), habits: [], heard: [] };
  const [most, ...others] = atHand(game, life);
  expect(most!.n).toBeGreaterThan(5);
  expect(others.every((x) => x.n <= most!.n)).toBe(true);
  let now = life;
  for (let i = 0; i < 4; i++) for (const key of most!.keys) now = game.step(now, { do: 'deed', p: most!.p, key });
  expect(now.ennui).toBeGreaterThan(life.ennui);
  expect(now.ennui - life.ennui).toBeLessThanOrEqual(most!.n + now.wonder - life.wonder);
  // Once there is nothing left in it nobody is sent there.
  expect(atHand(game, now).find((x) => x.p === most!.p)?.n ?? 0).toBeLessThan(most!.n);
});

test('what a habit does is not looked at any longer once it has been right, also for as long as nobody is there to be paid', () => {
  let asked = 0;
  const { ring, ...deeds } = bell.deeds;
  const eyes = createGame([{ ...bell, deeds: { ...deeds, ring: { ...ring!, touches: () => (asked += 1, []) } } } as unknown as Pastime], [], [right as never]);
  const life = eyes.step({ ...pass(eyes.begin(1), 1, eyes), ennui: 100, wonder: 1000 }, { do: 'write', habit: habit('quiet', 'ring') });
  const gone = eyes.step(eyes.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 7200 });
  // For a minute after they were last there somebody may have seen it.
  expect([gone.habits[0]!.done > 700, asked < 10]).toEqual([true, true]);
  expect(eyes.step(gone, { do: 'return' }).ennui - life.ennui).toBe(PAYS);
});
