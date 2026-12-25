import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { withDraft } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { nameOf } from '../src/core/habits.ts';
import type { HabitDraft } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { judgeWords, sayAgo, type Answer } from '../src/ui/ahead.ts';
import { inTurn, triesOf, type Trial } from '../src/ui/bench.ts';
import { commonTo, sayHelp } from '../src/ui/nobody.ts';
import { moveOn, nightAhead, oddsBetween, tonight } from '../src/ui/odds.ts';
import { Session } from '../src/ui/session.ts';
import { isNews, notesNews, notesTry, sayCommon, triesAt } from '../src/ui/common.ts';
import { UNMET } from '../src/ui/tells.ts';

/** Whoever tries one habit after another against the same trouble hears what became of that trouble each time, and after a few what they had in common. */

const game = createGame(pastimes, twists, rooms);
const text = readFileSync(new URL('./saves/v15-pastime-2.json', import.meta.url), 'utf8');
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
const put = (key: string, who: string, to = 'field'): HabitDraft => {
  const [when, dos] = [{ p: 'hamlet', key }, [{ p: 'hamlet', key: 'put', args: { who, to } }]];
  return { name: nameOf(game.pastimes, { when, dos }), when, ifs: [], dos };
};
/** What stands over the cards of one that is tried, as the page takes note of it. */
function tries(draft: HabitDraft): Answer {
  const habits = withDraft(session.life, draft);
  let said: Answer | undefined;
  whole(judgeWords(game, session, habits, habits.at(-1)!, undefined, (_, x) => { said = x; }));
  notesTry(game, session, draft, habits, said!.way > 0);
  return said!;
}
const LATE = [put('hungry', '@from-wood'), put('hungry', '@youngest'), put('scant', '@youngest')];

test('over a habit that takes a trouble down and leaves the night much the same, that trouble is what is said first', () => {
  const { way, number, say, rest } = tries(LATE[1]!);
  expect([way, number]).toEqual([0, '']);
  const [, now, was] = /^Fewer days without bread: (\d+) a night, and (\d+) as you have it\. .*All in all the night /.exec(say)!.map(Number) as [number, number, number];
  expect(now).toBeLessThan(was);
  // It is said once.
  expect(rest).not.toMatch(/days without bread/i);
});

test('after three against one thing, and not before, it is said what they have in common and that the same would do elsewhere, and never where', () => {
  for (const [i, x] of LATE.entries()) {
    expect(triesAt(game, session, x), String(i)).toBeUndefined();
    tries(x);
  }
  const common = triesAt(game, session, LATE[2]!)!;
  expect(common.tries.map((x) => x.now)).toEqual(common.tries.map((x) => x.now).sort((a, b) => a - b));
  const { say, write } = whole(commonTo(game, session, common));
  expect(say).toMatch(/^Days without bread: all of these wait until the grain runs low, or until the grain will hardly last the winter, and that is not the moment for it\. The same on another occasion.* would leave (none|\d+ a night)/);
  expect(write).toBeUndefined();
  for (const key of ['bowl', 'grown', 'died', 'wish', 'thins']) expect(say).not.toContain(game.pastimes.get('hamlet')!.signals[key]!.say);
  // Nothing of it was given away: they still have to find it, and then they are told that it is what they were after.
  const found = tries(put('bowl', '@spare'));
  expect(found.number).toMatch(/^\+/);
  expect(found.say).toMatch(/^Better than what you have, with fewer days without bread: \d+ a night, and \d+ as you have it\./);
});

/** The list of whom a habit is about, or of what it waits for. */
const whom = (draft: HabitDraft) => triesOf(game, session, draft, (d, v) => { (d.dos[0]!.args as Record<string, string>).who = v; });
const what = (draft: HabitDraft) => triesOf(game, session, draft, (d, v) => { d.when = { p: 'hamlet', key: v }; });

test('in a list a word that leaves the night the same says how much of the trouble is left with it, as the sentence does, and those that leave less come first', () => {
  const list = whom(LATE[0]!);
  const words = ['@oldest', '@from-wood', '@youngest'];
  expect(words.map((x) => list.known(x))).toEqual([undefined, undefined, undefined]);
  const came = words.map((x) => whole(list.ask(x)));
  for (const { way, number, say, left } of came) {
    expect([way, ['0', '±'].includes(number)]).toEqual([0, true]);
    // The sentence says one number for two that are nearly the same, and that is the one with the word.
    expect(Number(/days without bread: (\d+) a night/i.exec(say)![1])).toBe(left!.n);
    expect(left!.over).toMatch(/^Days without bread: \d+ a night as you have it\.$/);
  }
  expect(new Set(came.map((x) => x.left!.over)).size).toBe(1);
  expect(words.map((x) => list.known(x))).toEqual(came);
  const left = came.toSorted(inTurn).map((x) => x.left!.n);
  expect(left).toEqual(left.toSorted((a, b) => a - b));
  expect(new Set(left).size).toBeGreaterThan(1);
});

test('what stands over the list is not said again under a word, and every other number keeps how it is as they have it', () => {
  const others = [];
  for (const x of ['@oldest', '@from-wood', '@youngest', '@spare']) {
    const { say, left, under } = whole(whom(LATE[0]!).ask(x));
    const [short, was] = [under!(left!.of), /(\d+) a night as you have it/.exec(left!.over)![1]!];
    expect(say).toMatch(new RegExp(`days without bread: .*(, and ${was}|, like this or) as you have it`, 'i'));
    expect(short).toMatch(new RegExp(`days without bread: ${left!.n} a night( like this)?\\.`, 'i'));
    expect(short).not.toMatch(new RegExp(`days without bread: [^.]*as you have it`, 'i'));
    // All that is left out is that.
    expect(short.replace(/ like this\./, '.')).toBe(say.replace(`, and ${was} as you have it`, '').replace(', like this or as you have it', '').replace(/(bread: \d+ a night) like this\./, '$1.'));
    if (short.includes(' as you have it')) others.push(short);
    // Where something else is counted there nothing is left out.
    expect(under!('hamlet.other')).toBe(say);
  }
  expect(others.length).toBeGreaterThan(0);
});

test('what makes a night better or worse comes before and after those, by its number, and what never does anything is the last that leaves it the same', () => {
  const one = (number: string, way: Trial['way'], by: number, n?: number): Trial => ({ number, way, by, say: '', ...(n !== undefined && { left: { of: '', n, over: '' } }) });
  const all = [one('−9', -1, -90), one('–', 0, 0), one('0', 0, 30, 300), one('+6', 1, 60), one('±', 0, 0, 90), one('0', 0, 40, 300), one('+7', 1, 70)];
  expect(all.toSorted(inTurn).map((x) => [x.number, x.left?.n ?? x.by])).toEqual([['+7', 70], ['+6', 60], ['±', 90], ['0', 300], ['0', 300], ['–', 0], ['−9', -90]]);
  expect(all.toSorted(inTurn)[3]!.by).toBe(40);
});

test('a number of points stays one, and nothing is counted that nobody is after', () => {
  const found = whole(whom(put('bowl', '@youngest')).ask('@spare'));
  expect([found.number, found.left]).toEqual([expect.stringMatching(/^\+\d+$/), undefined]);
  // What waits for something else is for something else, until two have been tried against one thing.
  const grown = () => whole(what(put('hungry', '@oldest')).ask('grown'));
  expect(grown().left).toBeUndefined();
  for (const x of LATE) tries(x);
  expect(grown()).toMatchObject({ number: '0', left: { over: expect.stringMatching(/^Days without bread: /) as string } });
});

test('of what there had better be more of nobody is told how much is left', () => {
  const few = whole(whom(put('few', '@youngest')).ask('@oldest'));
  expect([few.way, few.left]).toEqual([0, undefined]);
});

test('that something comes of it which nobody has seen yet is said once for the same thing, and again to whoever comes back to those cards', () => {
  const [a, b] = [LATE[0]!, LATE[1]!];
  const [one, both] = [['hamlet.one'], ['hamlet.one', 'hamlet.other']];
  expect([a, b].map((x) => isNews(session, one, x))).toEqual([true, true]);
  notesNews(session, one, a);
  notesNews(session, one, b);
  expect([a, b].map((x) => isNews(session, one, x))).toEqual([true, false]);
  expect(isNews(session, both, b)).toBe(true);
  session.life = { ...session.life, no: session.life.no + 1 };
  expect(isNews(session, one, b)).toBe(true);
});

test('that sentence is not used up where nobody could read it, and is left out of what has been said already', () => {
  const [idle, spare] = [put('died', '@idle'), put('died', '@spare')];
  const says = (x: HabitDraft) => { const { say, rest } = tries(x); return [say, rest].map((y) => y.includes(UNMET)); };
  // In a list there is nothing behind “more”.
  expect(whole(whom(idle).ask('@idle')).say).not.toContain(UNMET);
  expect([says(idle), says(spare)]).toEqual([[false, true], [false, true]]);
  notesNews(session, Object.keys(game.pastimes.get('hamlet')!.tales).map((x) => `hamlet.${x}`), idle);
  expect([says(idle), says(spare)]).toEqual([[false, true], [false, false]]);
});

test('of several words with the same to come only the first says so where it is read', () => {
  // As if they had not seen anything yet of what these do to the village.
  const { life } = session;
  session.life = { ...life, firsts: Object.fromEntries(Object.entries(life.firsts).filter(([key]) => !key.startsWith('tale:'))) };
  const before = session.life;
  const says = (x: HabitDraft) => whole(whom(x).ask((x.dos[0]!.args as Record<string, string>).who!)).say.includes(UNMET);
  const anew = () => { session = new Session(game); session.page = 'hamlet'; session.life = before; };
  const [a, b] = [put('died', '@youngest'), put('grown', '@spare')];
  expect([a, b].map((x) => { anew(); return says(x); })).toEqual([true, true]);
  for (const all of [[a, b], [b, a]]) { anew(); expect(all.map(says)).toEqual([true, false]); }
});

test('once it is another evening the count that was read of the last one is said to be of other nights, where it is another number', () => {
  const [draft, eve] = [LATE[1]!, tonight(game, session)];
  const was = { eve, last: { draft, habits: withDraft(session.life, draft) } };
  const first = Number(/: (\d+) a night/.exec(tries(draft).say)![1]);
  expect(sayAgo(game, session, was, eve, was.last)).toBe('');
  const { life } = session;
  const s = structuredClone(life.pastimes.hamlet!.s) as { people: { id: number }[] };
  s.people = s.people.slice(0, 5);
  session.life = { ...life, pastimes: { ...life.pastimes, hamlet: { ...life.pastimes.hamlet!, s } } };
  expect(moveOn(game, session)).toBe(true);
  tries(draft);
  expect(sayAgo(game, session, was, tonight(game, session), { draft, habits: withDraft(session.life, draft) })).toBe(`Days without bread: ${first} like this a while ago, on other nights.`);
  const other = LATE[0]!;
  tries(other);
  expect(sayAgo(game, session, was, tonight(game, session), { draft: other, habits: withDraft(session.life, other) })).toMatch(new RegExp(`^(Days without bread: ${first} before, on other nights\\.)?$`));
});

test('what has been tried is remembered when the evening gives way to another one, and is over with the next night', () => {
  for (const x of LATE) tries(x);
  const before = tonight(game, session);
  const { life } = session;
  const s = structuredClone(life.pastimes.hamlet!.s) as { people: { id: number }[] };
  s.people = s.people.slice(0, 5);
  session.life = { ...life, pastimes: { ...life.pastimes, hamlet: { ...life.pastimes.hamlet!, s } } };
  expect(moveOn(game, session)).toBe(true);
  expect(tonight(game, session)).not.toBe(before);
  expect(triesAt(game, session, LATE[0]!)?.tries).toHaveLength(3);
  session.life = { ...life, no: life.no + 1 };
  expect(triesAt(game, session, LATE[0]!)).toBeUndefined();
});

test('of what there had better be more of nobody is told what it has in common, since that would be how to have less', () => {
  for (const who of ['@youngest', '@oldest', '@spare']) tries(put('few', who));
  expect(game.pastimes.get('hamlet')!.signals.few!.shows).toEqual(['born']);
  expect(triesAt(game, session, put('few', '@youngest'))).toBeUndefined();
});

test('a night is said to be a little better or worse only where the nights that were asked say so', () => {
  const save = JSON.parse(readFileSync(new URL('./saves/v18-pastime-2.json', import.meta.url), 'utf8')) as { wall: number };
  vi.setSystemTime(save.wall);
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(save), setItem: () => {} });
  session = new Session(game);
  session.page = 'hamlet';
  const drafts = [put('hungry', '@youngest'), put('hungry', '@from-wood'), put('scant', '@youngest'), put('died', '@youngest')];
  const said = drafts.map((x) => {
    const { say, way } = tries(x);
    const [life, habits, seconds] = [tonight(game, session), withDraft(session.life, x), nightAhead(session)];
    return { say, way, better: whole(oddsBetween(game, seconds, { life, habits: session.life.habits }, { life, habits })).better };
  });
  // After a night a gain that is one has a number, and then nothing is a little better.
  expect(said.some((x) => x.way === 0 && / All in all the night comes to the same\.$/.test(x.say))).toBe(true);
  for (const x of said) if (/ is a little (better|worse) /.test(x.say)) expect(x.better, x.say).toBe(x.say.includes('better') ? 1 : -1);
});

test('each way out has words of its own, and where no habit does it that is what is said', () => {
  const of = { of: { p: 'hamlet', key: 'hungry' }, shows: ['bare'] };
  const one = (draft: HabitDraft, now: number) => ({ draft, eve: session.life, was: 300, now, good: false });
  const [late, all] = [{ of, tries: [one(LATE[1]!, 90), one(LATE[0]!, 200), one(put('hungry', '@oldest'), 290)] }, { of, tries: [one(LATE[1]!, 90), one(put('died', '@youngest'), 200), one(put('wish', '@it'), 290)] }];
  const say = (...x: Parameters<typeof sayCommon> extends [unknown, unknown, ...infer R] ? R : never) => sayCommon(game, session.life, ...x);
  expect(say(late, { was: 300, when: 12, own: 0 })).toBe('Days without bread: all of these wait until the grain runs low, and that is not the moment for it. The same on another occasion would leave 12 a night, and as another word on a habit that you have already none. The best of these leaves 90.');
  expect(say(late, { was: 300, word: 12 })).toContain('The same on another occasion, and with one other word, would leave 12 a night.');
  expect(say(late, { was: 300, own: 5 })).toBe('Days without bread: all of these add a habit to those that you have. The same, as another word on one of those, would leave 5 a night. The best of these leaves 90.');
  // Whoever has put other words on a habit of theirs has added none.
  expect(say({ of, tries: late.tries.map((x) => ({ ...x, draft: { ...x.draft, id: 5 } })) }, { was: 300, own: 5 })).toBe('Days without bread: all of these wait until the grain runs low. The same, as another word on a habit that you have already, would leave 5 a night. The best of these leaves 90.');
  expect(say(late, undefined, 7)).toContain('and it is not when, but what. Something else done then would leave 7 a night.');
  expect(say(all, { was: 300, when: 12 })).toContain('each of these waits for something else, and none of that is the moment for it.');
  expect(say(late)).toMatch(/none of that does much about it\.$/);
  // Before anybody has tried it is only said that there is something.
  const weak = { when: of.of, of, n: 81, plain: LATE[0]!, helps: null, other: { was: 81, when: 10 } };
  expect(sayHelp(game, session.life, weak)).toBe('Something can be done about it: 10, and not 81.');
  expect(sayHelp(game, session.life, weak, true)).toBe('Nothing that waits for this did any good, but something does on another occasion: 10, and not 81.');
});
