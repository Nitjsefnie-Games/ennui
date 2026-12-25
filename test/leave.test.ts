import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, parting, withDraft, type Night } from '../src/core/again.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Ctx, DoCard, Habit, HabitDraft, IfCard, Life, Pastime } from '../src/core/types.ts';
import { wouldDo } from '../src/core/vary.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { twists } from '../src/twists/index.ts';
import { sayDifference } from '../src/ui/again.ts';
import { newWords } from '../src/ui/habits.ts';
import { Session } from '../src/ui/session.ts';
import { goThrough, sayAsked } from '../src/ui/worth.ts';
import { playsWell } from './player.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists);
const NIGHT = 8 * 3600;
const leave = (long: 'now' | 'back'): DoCard => ({ p: 'mind', key: 'leave', args: { long } });
const LEAVE = leave('now');
const trim: DoCard = { p: 'ember', key: 'trim', args: {} };
const smoke = { p: 'ember', key: 'smoke' };
const always: IfCard = { p: 'ember', key: 'wax', op: 'atLeast', v: 0 };
const never: IfCard = { ...always, op: 'under' };

const evening = playsWell(game, game.begin(4), 420);
/** The evening with these habits and no others, for somebody who knows the card. */
const having = (...drafts: Omit<HabitDraft, 'name'>[]): Life => ({
  ...evening, ennui: 1000, wonder: 200, firsts: { ...evening.firsts, 'deed:mind.leave': 0 }, nextHabit: drafts.length + 1,
  habits: drafts.map((d, i) => fresh({ name: `h${i + 1}`, ...d }, i + 1, evening.now)),
});
/** The same, with somebody to light the candle and to feed it, so that there is something to be asked for all night. */
const kept = (...drafts: Omit<HabitDraft, 'name'>[]): Life => having(...drafts,
  ...[['dark', 'light'], ['low', 'feed']].map(([key, deed]) => ({ when: { p: 'ember', key: key! }, ifs: [], dos: [{ p: 'ember', key: deed!, args: {} }] })));
const later = (life: Life) => game.step(life, { do: 'pass', to: life.now + NIGHT });
const live = (life: Life, habits: readonly Habit[] = life.habits): Night => {
  const nights = again(game, life, habits, life.now + NIGHT);
  for (;;) {
    const { done, value } = nights.next();
    if (done) return value;
  }
};
const order = (life: Life) => life.habits.map((h) => h.id);

test('once a habit has left something be, none after it is asked, each remembers who it was, and nothing is unanswered', () => {
  const life = kept({ when: smoke, ifs: [], dos: [LEAVE] }, { when: smoke, ifs: [], dos: [trim] });
  const back = later(life);
  const [left, held] = back.habits as [Habit, Habit];
  expect(left.done).toBe(left.heard);
  expect(left.done).toBeGreaterThan(4);
  expect(held).toMatchObject({ heard: 0, done: 0 });
  expect(held.calls.map((c) => c.by)).toEqual([1, 1, 1, 1, 1]);
  expect(back.story.unanswered['ember.smoke']).toBe(life.story.unanswered['ember.smoke']);
});

test('a habit that is stopped by one of its cards leaves nothing be, and one that comes before has had its turn', () => {
  const stopped = later(kept({ when: smoke, ifs: [never], dos: [LEAVE] }, { when: smoke, ifs: [], dos: [trim] }));
  expect(stopped.habits[1]!.done).toBeGreaterThan(0);
  const late = later(kept({ when: smoke, ifs: [], dos: [trim] }, { when: smoke, ifs: [], dos: [LEAVE] }));
  expect(late.habits[0]!.done).toBeGreaterThan(0);
});

test('one card that leaves it be does what the same exception does on every habit after it', () => {
  const odd: IfCard = { p: 'ember', key: 'wax', op: 'under', v: 500 };
  const others = ['trim', 'feed', 'light'].map((key) => ({ when: smoke, dos: [{ p: 'ember', key, args: {} }] }));
  const one = later(kept({ when: smoke, ifs: [odd], dos: [LEAVE] }, ...others.map((x) => ({ ...x, ifs: [] }))));
  const each = later(kept({ when: smoke, ifs: [never], dos: [LEAVE] }, ...others.map((x) => ({ ...x, ifs: [{ ...odd, op: 'atLeast' as const }] }))));
  expect(one.habits[1]!.calls.length > 0).toBe(true);
  expect(one.pastimes).toEqual(each.pastimes);
});

test('whoever begins to leave something be is asked first, as it is shown before it is written, and any habit can be given another turn', () => {
  const life = having({ when: { ...smoke, key: 'dark' }, ifs: [], dos: [trim] }, { when: smoke, ifs: [], dos: [trim] }, { when: smoke, ifs: [always], dos: [trim] });
  const draft: HabitDraft = { name: 'x', when: smoke, ifs: [], dos: [LEAVE] };
  const wrote = game.step(life, { do: 'write', habit: draft });
  expect(order(wrote)).toEqual([1, 4, 2, 3]);
  expect(withDraft(life, draft).map((h) => h.id)).toEqual(order(wrote));
  // One that is rewritten into it as well, but not one that did so before and has been given its turn.
  expect(order(game.step(life, { do: 'write', habit: { ...life.habits[2]!, dos: [trim, LEAVE] } }))).toEqual([1, 3, 2]);
  const moved = game.step(wrote, { do: 'turn', id: 4, before: 3 });
  expect(order(moved)).toEqual([1, 2, 4, 3]);
  expect(order(game.step(moved, { do: 'write', habit: { ...moved.habits[2]!, ifs: [always] } }))).toEqual([1, 2, 4, 3]);
  expect(order(game.step(moved, { do: 'turn', id: 1, before: 0 }))).toEqual([2, 4, 3, 1]);
  expect(game.step(moved, { do: 'turn', id: 4, before: 4 })).toBe(moved);
  expect(game.step(moved, { do: 'turn', id: 4, before: 99 })).toBe(moved);
});

test('nobody has the card, or hears of it, who has not met it', () => {
  const { 'deed:mind.leave': _, ...firsts } = having().firsts;
  const life = { ...having(), firsts };
  expect(game.step(life, { do: 'write', habit: { name: 'x', when: smoke, ifs: [], dos: [LEAVE] } })).toBe(life);
  expect(newWords(game, { life, read: -1 }, 'ember')).not.toContain('leave it be …');
  expect(newWords(game, { life: having(), read: -1 }, 'ember')).toContain('leave it be …');
  expect(game.step(life, { do: 'deed', ...LEAVE })).toBe(life);
  expect(game.offers(having()).some((o) => o.p === 'mind')).toBe(false);
});

test('two nights part where a habit was held back, and it is said by whom; where nobody was, leaving it be changed nothing', () => {
  const life = kept({ when: smoke, ifs: [], dos: [LEAVE] }, { when: smoke, ifs: [], dos: [trim] });
  const [was, held] = [live(life, life.habits.slice(1)), live(life)];
  const names = new Map(life.habits.map((h) => [h.id, h.name]));
  expect(parting(was, held)).toMatchObject({ how: 'held', h: 2, by: 1 });
  expect(parting(held, was)).toMatchObject({ how: 'freed', h: 2, by: 1 });
  expect(sayDifference(game, life, was, held, names)).toContain('“h2” answered. Now “h1” leaves it be');
  expect(sayDifference(game, life, held, was, names)).toContain('“h1” left it be, and “h2” was not asked');
  expect(parting(live(life, life.habits.slice(2)), live(life, life.habits.filter((h) => h.id !== 2)))).toBeUndefined();
});

test('a habit that is rewritten to leave it be is told from one that found nobody', () => {
  const life = kept({ when: smoke, ifs: [], dos: [trim] });
  const change = (dos: DoCard[]) => live(life, life.habits.map((h) => (h.id === 1 ? { ...fresh({ ...h, dos }, 1, life.now) } : h)));
  const names = new Map(life.habits.map((h) => [h.id, h.name]));
  const [did, left] = [live(life), change([LEAVE])];
  expect(parting(did, left)).toMatchObject({ how: 'held', h: 1, by: 1 });
  expect(sayDifference(game, life, did, left, names)).toContain('“h1” answered. Now it leaves it be.');
  expect(sayDifference(game, life, left, did, names)).toContain('“h1” left it be. Now it answers.');
});

test('a night is shown as it will be before a habit that leaves something be until somebody is back is written', () => {
  const evening = kept({ when: smoke, ifs: [], dos: [trim] });
  // It is written the morning after, and the night before is lived again with it.
  const morning = game.step(later(evening), { do: 'return' });
  const draft = { ...morning.habits[0]!, dos: [trim, leave('back')] };
  const shown = live(evening, withDraft(morning, draft));
  const next = later({ ...evening, habits: game.step({ ...morning, ennui: 1000 }, { do: 'write', habit: draft }).habits });
  expect(shown.calls.filter((c) => c.h === 1 && c.did.length > 0).length).toBe(1);
  expect(shown.counts).toEqual(next.story.counts);
});

test('the page of habits says who held a habit back during an absence, and the Chronicle names the card behind what came of it', () => {
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const waiting: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  const life = kept({ when: { ...smoke, key: 'low' }, ifs: [], dos: [LEAVE] }, { when: { ...smoke, key: 'low' }, ifs: [], dos: [{ p: 'ember', key: 'feed', args: {} }] });
  const store = new Map([['ennui', write({ wall: 1e12 - NIGHT * 1000, life })]]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
  const session = new Session(game);
  const book = goThrough(game, session, () => true, () => {})!;
  for (let f = waiting.shift(); f; f = waiting.shift()) f();
  const [left, held] = life.habits as [Habit, Habit];
  expect(book.asked.get(2)).toMatchObject({ n: 0, by: { h: { id: 1 } } });
  expect(sayAsked(game, session.life, held, book.asked.get(2)!)).toContain('“h1” had left it be');
  expect(sayAsked(game, session.life, left, book.asked.get(1)!)).toContain('left it be');
  // It burnt out because nobody fed it, and that was the doing of the first card after the when.
  expect(session.night()!.best.find((t) => t.p === 'ember' && t.kind === 'starved')).toMatchObject({ h: 1, card: 1 });
});

test('a child that would leave something be is told from one that would do nothing', () => {
  const life = having();
  expect(wouldDo(game.pastimes, life, { ifs: [always], dos: [LEAVE] }, game.look(life, 'ember'))).toEqual([LEAVE]);
  expect(wouldDo(game.pastimes, life, { ifs: [never], dos: [LEAVE] }, game.look(life, 'ember'))).toEqual([]);
});

test('a habit that leaves something be is saved, kept for the next life and known there by its words', () => {
  const life = kept({ when: smoke, ifs: [], dos: [LEAVE] }, { when: smoke, ifs: [], dos: [trim] });
  const back = later(life);
  expect(read(write({ wall: 1, life: back }), game.pastimes).life).toEqual(back);
  const all = game.keepable(life);
  expect(all.find((k) => k.kind === 'habit' && k.key === '1')).toMatchObject({ p: 'ember' });
  expect(all.find((k) => k.key === 'deed:mind.leave')).toMatchObject({ kind: 'word', say: 'leave it be …' });
  const done = { ...life, deal: ['ember'], pastimes: { ...life.pastimes, ember: { ...life.pastimes.ember!, folded: true } } };
  const next = game.step(done, { do: 'end', keep: [{ kind: 'habit', p: 'ember', key: '1' }] });
  expect('deed:mind.leave' in next.firsts).toBe(true);
  expect(next.habits).toMatchObject([{ nature: true, dos: [LEAVE] }]);
});

/** A pastime that calls every ten seconds, by turns about one thing and another, and one that calls once. */
const bell: Pastime<{ n: number }> = {
  id: 'bell', no: 9, name: 'Bell', v: 1, begin: () => ({ n: 0 }), senses: {}, tales: {},
  beat(_, ctx) {
    ctx.signal('rings', ctx.now % 20 === 0 ? 'a' : 'b');
    ctx.signal('waits');
    return 10 - (ctx.now % 10);
  },
  signals: { rings: { say: 'it rings' }, waits: { say: 'it waits', once: true } },
  deeds: { answer: { say: 'answer', can: () => true, act: (s) => (s.n += 1) > 0 } },
};
const rung = createGame([bell as unknown as Pastime]);
const ringing = (key: string, ...dos: DoCard[][]): Life => ({ ...rung.begin(1), nextHabit: 9, habits: dos.map((x, i) => fresh({ name: `h${i + 1}`, when: { p: 'bell', key }, ifs: [], dos: x }, i + 1, 0)) });
const answer: DoCard = { p: 'bell', key: 'answer', args: {} };
const count = (life: Life) => (life.pastimes.bell!.s as { n: number }).n;
const pass = (life: Life, seconds: number, here = false) => rung.step(life, { do: 'pass', to: life.now + seconds, here });

test('what is left be until somebody is back is asked about once, and what is about something else once as well', () => {
  const life = pass(ringing('rings', [answer, leave('back')], [answer]), 5000);
  expect(count(life)).toBe(2);
  expect(life.habits[1]!.heard).toBe(0);
  expect(life.habits[0]!.calls.at(-1)).toMatchObject({ by: 1, back: true });
  expect(life.story.unanswered).not.toHaveProperty('bell.rings');
  expect(count(pass(rung.step(life, { do: 'return' }), 5000))).toBe(4);
  let watched = ringing('rings', [answer, leave('back')]);
  for (let i = 0; i < 300; i += 7) watched = pass(watched, Math.min(7, 300 - i));
  expect(watched).toEqual(pass(ringing('rings', [answer, leave('back')]), 300));
});

test('until somebody is back is as long as nobody is there, and means nothing to whoever is', () => {
  const life = ringing('rings', [leave('back')], [answer]);
  // It rings when it opens, and then every ten seconds.
  expect(count(pass(life, 100, true))).toBe(11);
  const gone = pass(pass(life, 100, true), 5000);
  expect(count(gone)).toBe(11);
  expect(count(pass(rung.step(gone, { do: 'return' }), 100, true))).toBe(21);
});

test('what is left be is forgotten when it is over, or when the habit that did it is no longer what it was, and never piles up', () => {
  const life = pass(ringing('rings', [answer, leave('back')]), 20);
  expect(life.quiet.length).toBe(2);
  expect(count(pass(rung.step(life, { do: 'rest', id: 1, on: false }), 100))).toBe(2);
  expect(pass(rung.step(life, { do: 'rest', id: 1, on: false }), 100).quiet).toEqual([]);
  const many = { ...bell, beat: (_: unknown, ctx: Ctx) => (ctx.signal('rings', String(ctx.now)), 10) };
  const crowded = createGame([many as unknown as Pastime]);
  expect(crowded.step(ringing('rings', [leave('back')]), { do: 'pass', to: 30 * 86_400 }).quiet.length).toBeLessThan(50);
});

test('a card that means nothing to whoever is there does not wear for it, and one that is rewritten has left nothing be', () => {
  const watched = pass(ringing('rings', [leave('back')]), 500, true);
  expect(watched.habits[0]!.wear[0]!.n).toBe(0);
  const gone = pass(ringing('rings', [answer, leave('back')]), 100);
  expect(gone.quiet.length).toBe(2);
  const known = { ...gone, wonder: 100, firsts: { ...gone.firsts, 'deed:mind.leave': 0, 'deed:bell.answer': 0 } };
  expect(rung.step(known, { do: 'write', habit: { ...known.habits[0]!, dos: [answer] } }).quiet).toEqual([]);
  // Whoever keeps its cards has not rewritten it.
  expect(rung.step(known, { do: 'write', habit: { ...known.habits[0]!, name: 'x' } }).quiet).toEqual(gone.quiet);
});

test('what comes once and waits is left be for the moment and no longer', () => {
  const life = pass(ringing('waits', [answer, leave('back')], [answer]), 100);
  expect([count(life), life.quiet.length]).toEqual([11, 0]);
});

test('a life from before anything could be left be until somebody is back has nothing that is', () => {
  const text = readFileSync(new URL('./saves/v5-second-life.json', import.meta.url), 'utf8');
  expect((JSON.parse(text) as { life: { v: number } }).life.v).toBe(5);
  expect(read(text, game.pastimes).life.quiet).toEqual([]);
});

test('an old life with many habits goes on as it did', () => {
  const { life } = read(readFileSync(new URL('./saves/v5-second-life.json', import.meta.url), 'utf8'), game.pastimes);
  const back = later(life);
  expect(back.habits.every((h) => h.calls.every((c) => c.by === undefined))).toBe(true);
  expect(order(back).slice(0, life.habits.length)).toEqual(order(life));
});
