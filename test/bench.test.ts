import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { withDraft } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { nameOf } from '../src/core/habits.ts';
import type { DoCard, HabitDraft, IfCard, Life, Pastime, WhenCard } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { judgeWords, type Answer } from '../src/ui/ahead.ts';
import { alikeTo, isWhole, sayBroken, sayPoints, trialOf, triesOf, tryWords } from '../src/ui/bench.ts';
import { openDo } from '../src/ui/habits.ts';
import { Session } from '../src/ui/session.ts';
import { live } from '../src/ui/sleeper.ts';
import { sayDo } from '../src/ui/words.ts';

/** Whoever writes a habit is told what they have already, what this one would take from whom, and what each word would come to, before they pay for any. */

const game = createGame(pastimes, twists, rooms);
const text = readFileSync(new URL('./saves/v22-pastime-2.json', import.meta.url), 'utf8');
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
const put = (key: string, to = 'wood', ifs: IfCard[] = []): HabitDraft => write(on(key), ifs, does('put', { who: '@it', to }));
const LITTLE: IfCard = { p: 'hamlet', key: 'grain', op: 'under', v: 100 };
const with_ = (...drafts: HabitDraft[]): Life => drafts.reduce<Life>((life, x) => ({ ...life, habits: withDraft(life, x), nextHabit: life.nextHabit + 1 }), { ...session.life, habits: [] });

test('whoever writes what they have already is told so, also of one that rests, and nobody is told so of the one that they rewrite', () => {
  const life = with_(put('grown'), put('died', 'field'));
  const [first] = life.habits;
  expect(alikeTo(game, life, put('grown'))).toMatchObject({ same: true, x: { id: first!.id } });
  expect(alikeTo(game, life, put('grown'))!.say).toMatch(/^You have that already: “.*”\.$/);
  expect(alikeTo(game, { ...life, habits: life.habits.map((x) => ({ ...x, on: false })) }, put('grown'))!.say).toMatch(/^You have that already, and it rests: “.*”\.$/);
  expect(alikeTo(game, life, { ...put('grown'), id: first!.id })).toBeUndefined();
  // The same for another reason, or something else then, is another habit.
  for (const x of [put('died'), put('grown', 'field')]) expect(alikeTo(game, life, x)).toBeUndefined();
});

test('of one that only asks something else before it is said what that is', () => {
  const [plain, asks] = [put('grown'), put('grown', 'wood', [LITTLE])];
  expect(alikeTo(game, with_(plain), asks)).toMatchObject({ same: false, say: expect.stringMatching(/does the same then, and never asks if .* is under /) as string });
  expect(alikeTo(game, with_(asks), plain)!.say).toMatch(/does the same then, but only if .* is under /);
  const life = with_(asks);
  expect(alikeTo(game, { ...life, habits: life.habits.map((x) => ({ ...x, on: false })) }, plain)).toBeUndefined();
});

test('what it breaks off is said by name where it is about to come, by how often where a night has it, and not at all where it breaks nothing off', () => {
  const mine = { ever: 'the last cup from the shelf', n: 3, p: 'x', what: 'shelf' };
  const next = [{ after: 20, say: 'look round' }, { after: 130, say: 'take a cup', breaks: { say: 'take the blue cup, which is the last', p: 'x', what: 'shelf' } }];
  expect(sayBroken(next, mine)).toEqual({ say: 'In 2 minutes it would take the blue cup, which is the last.', p: 'x', what: 'shelf' });
  const night = (now?: number, had?: number | null) => sayBroken(next.slice(0, 1), now === undefined ? undefined : { ...mine, n: now }, typeof had === 'number' ? { ...mine, n: had } : had)?.say;
  expect(night(3)).toBe('On one night like this it took the last cup from the shelf, 3 times.');
  // Beside the words that somebody has it is said how it is with those, also where it is the same.
  expect(night(3, 1)).toBe('On one night like this it took the last cup from the shelf, 3 times, and once as you have it.');
  expect(night(3, 3)).toBe('On one night like this it took the last cup from the shelf, 3 times, and as often as you have it.');
  expect(night(3, null)).toBe('On one night like this it took the last cup from the shelf, 3 times, and never as you have it.');
  expect(night(undefined, 3)).toBe('On one night like this it took the last cup from the shelf no more, and 3 times as you have it.');
  // Once in a night is chance.
  expect([night(), night(1), night(1, 1), night(undefined, null)]).toEqual([undefined, undefined, undefined, undefined]);
});

test('a night counts what each habit has broken off, and nothing for those that have not', () => {
  const cups: Pastime<{ n: number }> = {
    id: 'cups', no: 1, name: 'Cups', v: 1, begin: () => ({ n: 5 }), beat: (_, ctx) => { ctx.signal('noon'); return 60; }, senses: {}, tales: {},
    signals: { noon: { say: 'it is noon' } },
    deeds: {
      take: { say: 'take a cup', can: () => true, act: (s) => { s.n -= 1; return true; }, touches: (s) => [{ what: 'shelf', say: 'took a cup', ...(s.n <= 2 && { breaks: { say: 'take one of the last cups', ever: 'one of the last cups' } }) }] },
      dust: { say: 'dust the shelf', can: () => true, act: () => true, touches: () => [{ what: 'shelf', say: 'dusted it' }] },
    },
  };
  const small = createGame([cups] as unknown as Pastime[]);
  let life = small.step(small.begin(1), { do: 'leave' });
  for (const key of ['take', 'dust']) life = { ...life, habits: withDraft(life, { name: key, when: { p: 'cups', key: 'noon' }, ifs: [], dos: [{ p: 'cups', key, args: {} }] }), nextHabit: life.nextHabit + 1 };
  const { undone } = whole(live(small, { what: 'undone', life, habits: life.habits, seconds: 600 }));
  const [take, dust] = life.habits.map((x) => undone.get(x.id)!);
  expect(take!.n).toBeGreaterThan(5);
  expect(take!.broken).toEqual({ ever: 'one of the last cups', n: take!.n - 3, p: 'cups', what: 'shelf' });
  expect(dust!.broken).toBeUndefined();
});

test('a word that is tried in a list comes to what stands over the cards once it is on them, and is known there for as long as it is of now', () => {
  const draft = put('grown');
  const tries = triesOf(game, session, draft, (d, v) => { (d.dos[0]!.args as Record<string, string>).to = v; });
  expect(tries.known('hill')).toBeUndefined();
  const came = whole(tries.ask('hill'));
  expect(tries.known('hill')).toEqual(came);
  expect(draft).toEqual(put('grown'));
  const { life } = session;
  const habits = withDraft(life, put('grown', 'hill'));
  let said: Answer | undefined;
  whole(judgeWords(game, session, habits, habits.find((x) => x.id === life.nextHabit)!, undefined, (_, x) => { said ??= x; }));
  expect(came.say.startsWith(said!.say)).toBe(true);
  expect([came.way, came.by]).toEqual([said!.way, said!.by]);
  // Neither another card nor another habit beside it leaves the number where it was.
  expect(trialOf(game, session, put('grown', 'hill', [LITTLE]))).toBeUndefined();
  session.send({ do: 'rest', id: life.habits.find((x) => x.on && !x.nature)!.id, on: false });
  expect(tries.known('hill')).toBeUndefined();
});

test('what they have already is not tried anew', () => {
  const x = session.life.habits.find((y) => y.on)!;
  const { say, number } = whole(tryWords(game, session, { name: '', when: x.when, ifs: x.ifs, dos: x.dos }));
  expect([number, say.startsWith('You have that already')]).toEqual(['=', true]);
  // It is said of each such word as soon as the list is opened.
  expect(triesOf(game, session, { name: '', when: x.when, ifs: x.ifs, dos: x.dos }, (d, v) => { d.name = v; }).known('')!.say).toBe(say);
});

test('a deed comes onto a card with what was chosen before it, and with nothing that nobody has chosen', () => {
  const { life } = session;
  const open = openDo(game, life, { p: 'hamlet', key: 'put' }, on('grown'));
  // Whom it is about is the one that it waits for, and where they are to go nobody has said.
  expect(open.args).toEqual({ who: '@it', to: '' });
  expect(isWhole(game, life, write(on('grown'), [], open))).toBe(false);
  expect(triesOf(game, session, write(on('grown'), [], open), (d, v) => { d.when = on(v); }).can('died')).toBe(false);
  expect(isWhole(game, life, put('grown'))).toBe(true);
  expect(nameOf(game.pastimes, { when: on('grown'), dos: [open] })).toBe('Put …');
  // Whoever closes the page over it finds it again with the gap in it.
  expect(sayDo(game, open, life.pastimes.hamlet!.s)).toBe('put the one it is about …');
  expect(openDo(game, life, { p: 'hamlet', key: 'put' }, on('grown'), does('put', { who: '@oldest', to: 'wood' })).args).toEqual({ who: '@oldest', to: 'wood' });
  expect(openDo(game, life, { p: 'hamlet', key: 'put' }, on('grown'), { ...does('put', { who: '@oldest', to: 'wood' }), p: 'ember' }).args).toEqual({ who: '@it', to: '' });
});

test('what the points are is one sentence, and names what they come of', () => {
  const change = (key: string, by: number) => ({ p: 'hamlet', key, by, gone: false });
  const say = sayPoints(game, { better: 1, by: 60, changes: [change('people', 50), change('up', 20), change('grain', -10)] });
  expect(say).toMatch(/^100 points are one whole place at its best all night, and not at its worst; these come mostly of .* and .*, with .* against them\.$/);
  expect(say.match(/\./g)).toHaveLength(1);
  expect(sayPoints(game, { better: -1, by: -10, changes: [change('grain', -10)] })).toMatch(/; this one comes mostly of [^,]*\.$/);
  expect(sayPoints(game, { better: 0, by: 0, changes: [] })).toBe('100 points are one whole place at its best all night, and not at its worst.');
});
