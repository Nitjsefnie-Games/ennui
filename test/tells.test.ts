import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { withDraft } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { nameOf, refusal } from '../src/core/habits.ts';
import type { DoCard, HabitDraft, IfCard, WhenCard } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { isVain, judgeWords, type Answer, sayAtOnce, sayWarmer, warmer } from '../src/ui/ahead.ts';
import { blank } from '../src/ui/habits.ts';
import { liveOthers, nightAhead, tonight } from '../src/ui/odds.ts';
import { sayPromiseShort } from '../src/ui/promise.ts';
import { sayFirst, sayUnder } from '../src/ui/purpose.ts';
import { Session } from '../src/ui/session.ts';
import { soonOf } from '../src/ui/soon.ts';
import { tellsOf } from '../src/ui/tells.ts';
import { judgeOne, sayInFull, sayNoWish } from '../src/ui/verdict.ts';

/** Whoever writes a habit for a reason of their own is told what comes of it, and not only that nights come to the same. The save is that of somebody who was told so of nine habits in ten, and these are some of theirs. */
const game = createGame(pastimes, twists, rooms);
const text = readFileSync(new URL('./saves/v21-written-for-a-reason.json', import.meta.url), 'utf8');
let session: Session;
beforeEach(() => {
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  session = new Session(game);
  session.page = 'hamlet';
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
const on = (key: string): WhenCard => ({ p: 'hamlet', key });
const does = (key: string, args = {}): DoCard => ({ p: 'hamlet', key, args });
const write = (when: WhenCard, ifs: IfCard[], ...dos: DoCard[]): HabitDraft => ({ name: nameOf(game.pastimes, { when, dos }), when, ifs, dos });
/** What the page says of it before it is paid for. */
function told(draft: HabitDraft): Answer {
  const { life } = session;
  const habits = withDraft(life, draft);
  const id = draft.id ?? life.nextHabit;
  let said: Answer | undefined;
  whole(judgeWords(game, session, habits, habits.find((x) => x.id === id)!, life.habits.find((x) => x.id === id), (_, answer) => { said = answer; }));
  return said!;
}
const nights = (draft: HabitDraft) => ({ draft, habits: withDraft(session.life, draft) });
test('before there is an answer it is said what a habit is written for, as that is on the nights that it is held against, and that number stays', () => {
  const { life } = session;
  const [eve, draft] = [tonight(game, session), write(on('grown'), [], does('put', { who: '@it', to: 'wood' }))];
  const [was, now] = [{ life: eve, habits: life.habits }, { life: eve, habits: nights(draft).habits }];
  const say = () => sayAtOnce(game, life, nightAhead(session), was, draft, 'without it');
  expect(say()).toMatch(/^(|Days on which work was left undone: \d+ last night\.)$/);
  whole(liveOthers(game, nightAhead(session), [was], 1));
  expect(say()).toMatch(/^Days on which work was left undone: \d+ a night without it, so far\.$/);
  whole(liveOthers(game, nightAhead(session), [was]));
  const known = say();
  whole(liveOthers(game, nightAhead(session), [now], 1));
  expect([say(), known]).toEqual([known, expect.stringMatching(/^Days on which work was left undone: \d+ a night without it\.$/)]);
  // Of what nobody counts it is said how often it comes up.
  expect(sayAtOnce(game, life, nightAhead(session), was, write(on('post'), [], does('leave-goat')), 'without it')).toMatch(/^“There is something on the post at the Edge”: (\d+ a night|not once in a night)\.$/);
});

test('each wording is told to be warmer or colder than the one before it, and the same both ways round', () => {
  const [wood, field] = ['wood', 'field'].map((to) => nights(write(on('grown'), [], does('put', { who: '@it', to })))) as [ReturnType<typeof nights>, ReturnType<typeof nights>];
  const eve = tonight(game, session);
  whole(liveOthers(game, nightAhead(session), [wood, field].map(({ habits }) => ({ life: eve, habits }))));
  expect([warmer(game, session, eve, field, wood), warmer(game, session, eve, wood, field)]).toEqual([1, -1]);
  expect(sayWarmer(game, session.life, field.draft, wood.draft, 1)).toBe('Warmer. At the Wood, and not at the Field.');
  expect(sayWarmer(game, session.life, field.draft, wood.draft, 0)).toBe('Neither warmer nor colder than before.');
  // How it was a moment before is said where that is more than chance. Where nights do not agree on two numbers nobody is told that they are the same, or reads them once more.
  const days = (was: number, now: number, differs = false) => ({ of: on('grown'), shows: ['undone'], was, now, differs, steady: false, never: false });
  const say = (way: 0 | 1, x: ReturnType<typeof days>) => sayWarmer(game, session.life, field.draft, wood.draft, way, x);
  expect([say(0, days(21, 27)), say(0, days(87, 88))]).toEqual(['', 'Neither warmer nor colder than before.']);
  expect([say(1, days(90, 27, true)), say(0, days(0, 27, true))]).toEqual(['Warmer. At the Wood, and not at the Field. Days on which work was left undone: 90 before.', 'Days on which work was left undone: none before.']);
  // Right under a count of the same it needs no name.
  const under = (over: string) => sayWarmer(game, session.life, field.draft, wood.draft, 1, days(90, 27, true), over);
  expect(under('Fewer days on which work was left undone: 27 a night, and 80 as you have it. But more births: 9 a night, and 2 as you have it.')).toBe('Warmer: 90 before. At the Wood, and not at the Field.');
  expect(under('Better than what you have, with more births: 9 a night, and 2 as you have it. But fewer days on which work was left undone: 27 a night, and 80 as you have it.')).toBe(say(1, days(90, 27, true)));
  expect(say(1, days(21, 27))).toBe('Warmer, all in all. At the Wood, and not at the Field.');
  expect([sayFirst(game, session.life, days(29, 26)), sayFirst(game, session.life, days(29, 30))])
    .toEqual(['Days on which work was left undone: 26 a night with it, and 29 without it. That may be chance.', 'Days on which work was left undone: 30 a night, with it or without it.']);
  // Under a line that says how many there are as they have it.
  expect([days(29, 26), days(90, 27, true), days(29, 30), days(9, 0), days(1, 0)].map((x) => sayUnder(game, session.life, x).replace('Days on which work was left undone: ', '')))
    .toEqual(['26 a night like this. That may be chance.', '27 a night like this.', '30 a night like this.', 'none like this. That may be chance.', 'hardly any like this.']);
});

const goat = write(on('post'), [{ p: 'hamlet', key: 'gave', op: 'isNot', v: 'goat' }], does('leave-goat'));
const cradle = write(on('died'), [], does('cradle', { who: '@pupil' }));

test('what comes of a habit of which most nights come to the same is told in the words of its place, and what it was written for stands behind that', () => {
  expect(told(write(on('snow'), [], does('cradle', { who: '@knows' })))).toMatchObject({ number: '', say: expect.stringMatching(/^Days of burning furniture: \d+ a night, like this or as you have it\. Children who slept in the cradle: \d+ a night like this, and none as you have it\. All in all the night (comes to the same|is a little (better|worse) for it)\.$/) });
  // Somebody has two that take turns: one of them has something to do only because of the other.
  session.life = { ...session.life, habits: session.life.habits.filter((x) => x.dos[0]!.key !== 'leave-goat') };
  expect(told(goat).rest).toMatch(/“Leave ten armfuls on the post” does something \d+ times a night like this, and nothing as you have it\./);
});

test('a price that has no part in the number is told as one', () => {
  expect(told(write(on('grown'), [], does('put', { who: '@it', to: 'wood' })))).toMatchObject({ bad: false, number: expect.stringMatching(/^\+\d+$/),
    say: expect.stringMatching(/^Better than what you have, with fewer days on which work was left undone: \d+ a night, and \d+ as you have it\. But fewer births: \d+ a night, and \d+ as you have it\.$/), rest: expect.stringMatching(/Against it: more days without bread: \d+ a night, and \d+ as you have it/) });
  // Of other words on one that somebody has it is told what is otherwise than with theirs.
  const strike = session.life.habits.find((x) => x.when.key === 'dark' && x.when.p === 'ember')!;
  expect(told({ id: strike.id, name: strike.name, when: strike.when, ifs: [{ p: 'ember', key: 'force', op: 'under', v: 3 }], dos: strike.dos })).toMatchObject({ bad: true, number: expect.stringMatching(/^−\d+$/), say: 'Worse than what you have, with less light.', rest: expect.stringMatching(/Times the sky went out: \d+ a night like this, and none as you have it\./) });
});

test('nobody is told the name of something bad that they have not met, but that there is something', () => {
  const nights = Array.from({ length: 4 }, () => [{ counts: {}, calls: {} }, { counts: { 'hamlet.taken': 6 }, calls: {} }] as const);
  const { life } = session;
  expect('tale:hamlet.taken' in life.firsts).toBe(false);
  expect(tellsOf(game, life, nights, 0)).toEqual({ tells: [], unmet: ['hamlet.taken'] });
  expect(tellsOf(game, { ...life, firsts: { ...life.firsts, 'tale:hamlet.taken': 1 } }, nights, 0)).toEqual({ tells: [{ of: 'hamlet.taken', was: 0, now: 6, way: -1 }] });
});

test('what comes and goes from night to night is not put down to a habit', () => {
  const night = (n: number) => ({ counts: { 'hamlet.bare': n }, calls: {} });
  const of = (all: readonly (readonly [number, number])[]) => tellsOf(game, session.life, all.map(([a, b]) => [night(a), night(b)] as const), 0).tells.length;
  expect([of([[2, 11], [3, 12], [1, 11], [2, 10]]), of([[2, 40], [3, 4], [1, 2], [2, 3]]), of([[9, 9], [8, 8], [7, 7], [9, 9]])]).toEqual([1, 0, 0]);
});

test('whatever a habit is said to do in the next minutes it does for whoever keeps it and waits, to those who were named', () => {
  session.life = { ...session.life, ennui: 100 };
  const { life } = session;
  const soon = whole(soonOf(game, session, withDraft(life, write(on('snow'), [], does('cradle', { who: '@knows' }))), life.nextHabit));
  const puts = write(on('died'), [], does('put', { who: '@youngest', to: 'wood' }));
  const next = whole(soonOf(game, session, withDraft(life, puts), life.nextHabit));
  expect(soon[0]!.say).toMatch(/^give the cradle to [A-Z]\w+$/);
  expect(next[0]!.say).toMatch(/^put [A-Z]\w+ at the Wood$/);
  const kept = game.step(life, { do: 'write', habit: puts });
  const done: number[] = [];
  const last = game.step(kept, { do: 'pass', to: life.now + 600, here: true, at: 'hamlet' }, { tale() {}, call(h, { at }, did) { if (h.id === life.nextHabit && did.length > 0) done.push(at - life.now); } });
  expect(last.now).toBe(life.now + 600);
  expect(done.length).toBeGreaterThan(0);
  expect(next.map((x) => x.after).every((at) => done.includes(at))).toBe(true);
});

test('what is said of a habit before it is paid for is said after that as well', () => {
  session.life = { ...session.life, ennui: 100 };
  const before = told(cradle);
  expect(session.send({ do: 'write', habit: cradle })).toBe(true);
  const { life } = session;
  const x = life.habits.at(-1)!;
  const worth = whole(judgeOne(game, session, life.habits, x));
  const after = sayInFull(game, life, x, { ...worth, word: 'leave' }, 2).join(' ');
  const numbers = [...`${before.say} ${before.rest}`.matchAll(/(\w[^.:]*: \d+ a night) like this/g)].map(([, y]) => y!);
  expect(numbers.length).toBeGreaterThan(0);
  for (const y of numbers) expect(after).toContain(`${y} with it`);
});

test('in the line about an evening what is clear is not lost behind what is wanted', () => {
  const same = { better: 0, by: 0 } as const;
  expect(sayPromiseShort(1, same, [{ say: 'more births', way: 1 }], { say: 'more light', way: 0 })).toBe('Your change: more births, and no clear sign of more light.');
  expect(sayPromiseShort(1, same, [], { say: 'more light', way: 0 })).toBe('Your change: much the same, and no clear sign of more light.');
});

test('one that is written from nothing has no card on it that the page has chosen, and cannot be kept like that', () => {
  const { life } = session;
  expect(blank('ember')).toMatchObject({ when: { p: 'ember', key: '' }, ifs: [], dos: [] });
  const about = blank('hamlet', on('died'));
  expect(about).toMatchObject({ when: on('died'), ifs: [], dos: [] });
  expect(refusal(life, game.pastimes, about)).toBeDefined();
});

test('what is wanted is answered where nothing clear comes of it, and not beside something that says the opposite', () => {
  const v = { odds: { better: 0, by: 0, changes: [] }, minded: [], idle: false, word: 'leave', wanted: 'tale hamlet.born' } as const;
  const births = { of: { p: 'hamlet', key: 'few' }, shows: ['born'], was: 15, now: 24, differs: true, steady: true, never: false };
  expect(sayNoWish(game, v)).toBe('More births: no clear difference.');
  expect(sayNoWish(game, { ...v, purpose: births })).toBe('');
  expect(sayNoWish(game, { ...v, minded: [{ say: 'births', good: true, of: 'hamlet.born' }] })).toBe('');
  // It is there for whoever reads on, and not in the first words.
  expect(sayInFull(game, session.life, session.life.habits[0]!, v, 2).map((x) => x.includes('More births: no clear difference.'))).toEqual([false, true]);
});

test('what is said of another habit is not said any more once that one rests', () => {
  const [mine, other] = ['leave-goat', 'leave-wood'].map((key) => session.life.habits.find((x) => x.dos[0]!.key === key)!);
  expect(whole(judgeOne(game, session, session.life.habits, mine!)).tells?.some((x) => x.h === other!.id)).toBe(true);
  session.send({ do: 'rest', id: other!.id, on: false });
  expect(whole(judgeOne(game, session, session.life.habits, mine!)).tells?.some((x) => x.h === other!.id) ?? false).toBe(false);
});

test('one that never does anything is not sold without a question, and one that is only too dear just now is', () => {
  const v = { idle: true, asked: true };
  const { life } = session;
  const tells = { dos: [does('tell', { who: '@youngest', of: '@last' })] };
  expect(isVain(game, life, cradle, v, [])).toBe(true);
  expect(isVain(game, life, cradle, v, [{ after: 60, say: 'give the cradle to Marl' }])).toBe(false);
  expect(isVain(game, life, cradle, { ...v, asked: false }, [])).toBe(false);
  expect(isVain(game, { ...life, ennui: 0 }, tells, v, [])).toBe(false);
});
