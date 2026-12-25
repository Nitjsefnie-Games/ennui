import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { withDraft } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { nameOf } from '../src/core/habits.ts';
import type { HabitDraft } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { judgeWords, type Answer } from '../src/ui/ahead.ts';
import { commonTo, sayHelp } from '../src/ui/nobody.ts';
import { moveOn, nightAhead, oddsBetween, tonight } from '../src/ui/odds.ts';
import { Session } from '../src/ui/session.ts';
import { notesTry, sayCommon, triesAt } from '../src/ui/common.ts';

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
