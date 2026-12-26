import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { nameOf, titleOf } from '../src/core/habits.ts';
import { keepable } from '../src/core/lives.ts';
import { read, write } from '../src/core/save.ts';
import type { Habit, Life } from '../src/core/types.ts';
import { bazaarView } from '../src/pastimes/bazaar/view.ts';
import { pileOf } from '../src/pastimes/cipher/carved.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayAnswer } from '../src/ui/answer.ts';
import { foremost, sayBoth, sayDoer, thatNight } from '../src/ui/foremost.ts';
import { sayNotYet } from '../src/ui/habits.ts';
import { Session } from '../src/ui/session.ts';
import { Theirs } from '../src/ui/theirs.ts';
import { advises, doesHarm, numberOf, sayAlso, sayVerdict, side, verdictOf, type Verdict } from '../src/ui/verdict.ts';
import { asNamed, asWritten, nameIn, sayAsOf, sayNever } from '../src/ui/words.ts';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

/** Whoever has read of a habit in the Chronicle and goes to the list is not told the opposite there, and finds it by the same name. */

const game = createGame(pastimes, twists, rooms);
function page(name: string): Session {
  const text = readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem() {} });
  return new Session(game);
}
const SAVES = ['v25-first-morning', 'v25-rewritten-since', 'v25-second-morning'];
/** The one that a habit with these cards has in the save of somebody who had rewritten it. */
const POST = 36;

test.each(SAVES)('of the morning of %s and the list of habits neither says the opposite of the other', (name) => {
  const session = page(name);
  const { life } = session;
  const { worst, best, lost } = foremost(game, session);
  let n = 0;
  for (const [all, way] of [[lost, -1], [best, 1]] as const) for (const m of all) for (const x of [m.h!, ...m.with]) {
    const now = life.habits.find((y) => y.id === x.id)!;
    const v = verdictOf(game, session, now);
    if (!v?.word) continue;
    const [chronicle, list] = [`${sayDoer(thatNight(game, session, x).name, m)} ${sayBoth(game, session, x, way)}`, `${numberOf(game, v)} ${sayVerdict(game, life, now, v)}`];
    n++;
    if (now.made >= session.night()!.to) expect(chronicle).toMatch(/”, as you had it then, did that/);
    else if (way > 0) expect(/Let it rest/.test(chronicle), `${chronicle} | ${list}`).toBe(/Let it rest/.test(list));
    else expect(/Keep it/.test(chronicle), `${chronicle} | ${list}`).toBe(/Keep it/.test(list));
  }
  // Of what went most wrong the page says what is to be done, and that is this where nothing helps.
  for (const m of worst) {
    const now = life.habits.find((y) => y.id === m.h!.id)!;
    const v = verdictOf(game, session, now);
    if (v?.word !== 'leave') continue;
    n++;
    const [answer, list] = [sayAnswer(game, life, now, { worth: v, word: 'leave', by: 0, was: 16, then: 16 }, false, true), sayVerdict(game, life, now, v)];
    expect(/^Keep it/.test(answer), `${answer} | ${list}`).toBe(/^Keep it/.test(list));
  }
  expect(n).toBeGreaterThan(0);
});

test('what a habit costs and what it is good for is said in the same order on both pages', () => {
  const session = page('v25-rewritten-since');
  const x = foremost(game, session).best.flatMap((m) => [m.h!, ...m.with]).find((y) => { const v = verdictOf(game, session, y); return v && doesHarm(v); })!;
  // What a save from before says is to be done about it is not said again before it has been asked of the evening after the coming night.
  expect(verdictOf(game, session, x)!.word).toBeUndefined();
  advises(game, session, x, { word: 'rest', by: 50 });
  const v = verdictOf(game, session, x)!;
  expect(sayBoth(game, session, x, 1)).toBe('Let it rest all the same. Without it: more light, by 5.');
  expect(sayVerdict(game, session.life, x, v)).toBe('Let it rest. Without it: more light, although it helps with something. Times that a draught put it out: none with it, and 4 a night without it.');
});

test('of one that is to be kept although it costs something there is one piece of advice, and the cost is its price', () => {
  const session = page('v25-second-morning');
  const x = session.life.habits.find((y) => y.on)!;
  const births = { say: 'births, 8 a night and 1 without it', good: true, of: 'hamlet.born', often: { say: 'births', was: 1, now: 8 } };
  const v: Verdict = { odds: { better: -1, by: -72, changes: [{ p: 'ember', key: 'light', by: -72, gone: false }] }, minded: [births], idle: false, word: 'leave' };
  expect(sayAlso(game, session.life, x, v, -1)).toMatch(/^Keep it all the same\. Births: 8 a night with it, and 1 without it\. The price of that is 7 on most nights: less light( in the Ember)?\.$/);
  // Whoever is lost for it is its price already.
  const lost = { say: 'people gone, 3 a night and none without it', good: false, loss: true as const, of: 'hamlet.lost', often: { say: 'people gone', was: 0, now: 3 } };
  expect(sayAlso(game, session.life, x, { ...v, minded: [births, lost] }, -1)).toMatch(/ It has its price\. People gone: 3 a night with it, and none without it\. All in all that is 7 on most nights/);
  // Harm has a name also where nothing stands out in it.
  expect(sayAlso(game, session.life, x, { ...v, minded: [], odds: { ...v.odds, changes: [] } }, 1)).toBe('All the same it does harm. All in all most nights are worse with it, by 7.');
});

test('nothing is added where both say the same, and what is to be rewritten is not praised without a word of that', () => {
  const session = page('v25-second-morning');
  for (const x of session.life.habits) {
    const v = verdictOf(game, session, x);
    if (!v?.word) continue;
    const says = (way: 1 | -1, of: Verdict = v) => sayAlso(game, session.life, x, of, way);
    if (side(game, v) > 0) expect([says(1), says(-1).startsWith('Keep it all the same')]).toEqual(['', true]);
    if (v.word === 'rest') expect(says(-1)).toBe('');
    expect(says(1, { ...v, word: 'redo' })).toMatch(/had better be rewritten/);
  }
});

test('one that has been rewritten is told of a night by the name that it had, and says itself that it is another one since', () => {
  const session = page('v25-rewritten-since');
  const { life, left } = session;
  const x = life.habits.find((y) => y.id === POST)!;
  expect(thatNight(game, session, x).name).toBe(`“${nameIn(game, left!, x)}”, as you had it then,`);
  // What the list says is of the one that it is now.
  expect(sayBoth(game, session, x, -1)).toBe('');
  expect(sayNotYet(session, x, verdictOf(game, session, x))).toMatch(/^Has not done anything yet since you rewrote it\. On a night like this one it does something \d+ times$/);
  expect(sayNotYet({ left }, { id: 999, heard: 0, made: life.now }, undefined)).toBe('Not called yet');
  const gone = { life: { ...life, habits: life.habits.filter((y) => y !== x) }, left, night: () => session.night() } as unknown as Session;
  expect(thatNight(game, gone, x).name).toMatch(/”, which you have forgotten since,$/);
});

test('one that has been rewritten in the first evening says so as well, and how often it had done something before that goes on being known', () => {
  const life = game.begin(3, ['ember']);
  const draft = { name: 'Feed it', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'feed', args: {} }] };
  const old: Life = { ...life, ennui: 50, firsts: { ...life.firsts, ...Object.fromEntries(['signal:ember.dark', 'signal:ember.low', 'signal:ember.smoke', 'deed:ember.feed'].map((x) => [x, 0])) }, nextHabit: 2, habits: [{ ...fresh(draft, 1, 0), heard: 9, done: 7 }] };
  const wrote = (l: Life, key: string) => game.step(l, { do: 'write', habit: { ...draft, id: 1, when: { p: 'ember', key } } });
  const says = (l: Life) => sayNotYet({ left: undefined }, l.habits[0]!);
  // In a save from before anybody counted that it is missing.
  expect(old.habits[0]!.before).toBeUndefined();
  expect(says({ ...old, habits: [fresh(draft, 1, 0)] })).toBe('Not called yet');
  const now = wrote(old, 'low');
  expect([now.habits[0]!.before, says(now)]).toEqual([7, 'Not called yet since you rewrote it']);
  expect(says({ ...now, habits: [{ ...now.habits[0]!, heard: 2 }] })).toBe('Has not done anything yet since you rewrote it');
  const again = wrote({ ...now, habits: [{ ...now.habits[0]!, heard: 2, done: 2 }] }, 'smoke');
  expect(read(write({ wall: 0, life: again }), game.pastimes).life.habits[0]!.before).toBe(9);
});

test('one that has been rewritten is not said never to have done anything, nor what it did in one night to have been done in the words of the next day', () => {
  expect([sayNever({}), sayNever({ before: 0 }), sayNever({ before: 4 })]).toEqual(['has never done anything', 'has never done anything', 'has done nothing since you rewrote it']);
  expect([{ made: 5 }, { made: 5, before: 4 }, { made: 100, before: 4 }].map((x) => sayAsOf(x, 100))).toEqual(['', ', as you have it now', ', as you had it then']);
  const { life } = page('v25-second-morning');
  const x = life.habits.find((y) => y.done > 0)!;
  const leaves = (over: Partial<Habit>) => keepable({ ...life, habits: [{ ...x, heard: 0, done: 0, ...over }] }, game.pastimes).find((k) => k.kind === 'habit')!.parting;
  expect(leaves({})).toMatch(/never once asked/);
  for (const over of [{ heard: 3 }, { before: 0 }, { before: 9 }]) expect(leaves(over)).not.toMatch(/never once asked/);
});

test('that a habit has done something for the first time is not said where it had done it before it was rewritten, also once the page has been closed', () => {
  const { life, left } = page('v25-rewritten-since');
  const x = life.habits.find((y) => y.id === POST)!;
  const first = (then: readonly Habit[]) => { const theirs = new Theirs(game, life, [], then); theirs.called(life, x, x.dos, true); return theirs.first.map(({ id }) => id); };
  expect(first([])).toEqual([POST]);
  expect(first(left!.habits)).toEqual([]);
});

test('the page of a pastime calls a habit what every other page calls it, and what its cards do', () => {
  const { life } = page('v25-second-morning');
  const seen = asNamed(game, life);
  expect(asNamed(game, life)).toBe(seen);
  expect(seen.habits.map((x) => x.name)).toEqual(life.habits.map((x) => nameIn(game, life, x)));
  expect(new Set(seen.habits.map((x) => x.name)).size).toBe(life.habits.length);
  // What the rules find alike by its name is alike on the page as well.
  expect(asWritten(seen)).toBe(life);
  expect(pileOf(life.habits).same!.ids.length).toBeGreaterThan(pileOf(seen.habits).same?.ids.length ?? 0);
  const x = life.habits.find((y) => y.name === 'Give a cow')!;
  const s = life.pastimes.bazaar!.s as { lost: { by: number; at: number; d: object }[] };
  const gave: Life = { ...life, pastimes: { ...life.pastimes, bazaar: { ...life.pastimes.bazaar!, s: { ...s, lost: [{ kind: 'thread', who: 'Una', by: x.id, at: life.now, d: { who: 'Una', what: 'thread' } }] } } } };
  expect(bazaarView.kept!(asNamed(game, gave))[0]!.d.by).toBe('“Give whatever they will take, every time”');
});

test('a habit that goes by what it does is called something else once it does something else, and one that somebody has named is not', () => {
  const { life } = page('v25-second-morning');
  const x = life.habits.find((y) => y.name === 'Give whatever they will take')!;
  const written = (name: string) => game.step(life, { do: 'write', habit: { id: x.id, name, when: x.when, ifs: x.ifs, dos: x.dos } }).habits.find((y) => y.id === x.id)!;
  expect(written('Give a cow').name).toBe(nameOf(game.pastimes, x));
  expect(titleOf(game.pastimes, written('The one with the hens'))).toBe('The one with the hens');
});
