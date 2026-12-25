import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { HabitDraft, Life, Pastime, Tale } from '../src/core/types.ts';
import type { Bazaar } from '../src/pastimes/bazaar/rules.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { rightOf } from '../src/twists/right.ts';
import { dearly, isDear } from '../src/ui/ennui.ts';
import { Session } from '../src/ui/session.ts';
import { concerns, sayFirst } from '../src/ui/theirs.ts';
import { burning } from '../src/pastimes/ember/box.ts';
import { wantsOf } from '../src/pastimes/wants.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';

/** What is somebody's own concern stands there until they have seen it, and what is dear is said before it is paid for. */

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
function sits(game: ReturnType<typeof createGame>, life?: Life): Session {
  vi.useFakeTimers({ now: 1e12 });
  vi.stubGlobal('localStorage', { getItem: () => (life ? write({ wall: 1e12, life }) : null), setItem() {} });
  return new Session(game);
}
const passes = (session: Session, seconds: number, at: string) => { for (let i = 0; i < seconds; i++) session.send({ do: 'pass', to: session.life.now + 1, here: true, at }); };

const all = createGame(pastimes, twists, rooms);
const text = readFileSync(new URL('./saves/v11-pastimes-3-and-6.json', import.meta.url), 'utf8');
/** A village in which this one has the player's word, or not. */
function village(given: boolean): { life: Life; s: Hamlet; name: string } {
  const life: Life = { ...structuredClone(read(text, all.pastimes).life), habits: [], spent: [] };
  const s = life.pastimes.hamlet!.s as Hamlet;
  const p = s.people.find((x) => x.trait !== 'goat' && x.name !== s.soul && x.at !== 'edge')!;
  Object.assign(p, { till: s.day + 1, kept: 0 });
  p.paid = null;
  s.word = { who: given ? p.id : 0, given, till: given ? 0 : s.day + 999 };
  return { life, s, name: p.name };
}

test('that somebody has died who has the player’s word is their concern, and that somebody else has is not', () => {
  for (const given of [true, false]) {
    const { life, name } = village(given);
    const session = sits(all, life);
    let died: Tale[] = [];
    for (let i = 0; i < 60 && died.length === 0; i++) {
      passes(session, 2, 'hamlet');
      died = session.life.lately.filter((t) => t.p === 'hamlet' && t.d.who === name && /^(died|yours)/.test(t.kind));
    }
    expect(died, String(given)).toHaveLength(1);
    expect(session.theirs.of(died[0]!)?.want).toBe(given ? 'word' : undefined);
  }
});

test('only talk about somebody is no concern, and whoever has cost something is one where it is grave, for as long as they are in mind', () => {
  const { life, name } = village(true);
  const about = (w: number): Pick<Tale, 'p' | 'd' | 'w'> => ({ p: 'hamlet', d: { who: name, at: 'the Field' }, w });
  expect(concerns(life, about(3))).toBeUndefined();
  expect(concerns(life, about(5))).toEqual({ name, want: 'word' });
  const paid = { ...village(false).life, spent: [{ at: life.now, n: 20, what: `to tell ${name} about Nobody`, by: 0 }] };
  expect(concerns(paid, about(5))).toBeUndefined();
  expect(concerns(paid, about(12))).toEqual({ name });
  expect(concerns({ ...paid, now: life.now + 7200 }, about(12))).toBeUndefined();
  // What a habit has paid for is the habit's.
  expect(concerns({ ...paid, spent: [{ ...paid.spent[0]!, by: 4 }] }, about(12))).toBeUndefined();
});

/** A bell that asks to be rung. Osk is sent to learn it, and knows it some time after that. */
const bell: Pastime<{ n: number; sent: number }> = {
  id: 'bell', no: 1, name: 'Bell', v: 1, begin: () => ({ n: 0, sent: 0 }), senses: {},
  signals: { quiet: { say: 'it is quiet' }, forgot: { say: 'nobody knows how', shows: ['knows'] } },
  tales: { knows: { better: 'more', many: 'things learnt', say: [(d) => `${d.who} knows how.`] } },
  beat(s, ctx) {
    s.n += 1;
    ctx.signal('quiet');
    ctx.signal('forgot');
    if (s.n % 10 === 9) ctx.tell('knows', 4, { who: s.sent > 0 ? 'Osk' : 'Una' });
    return 1;
  },
  deeds: {
    ring: { say: 'ring it', can: (s) => s.n % 3 === 0, because: () => 'it was still warm', act: () => true },
    send: { say: 'send somebody', can: () => true, touches: () => [{ what: 'p1', say: 'sent Osk there' }], act: (s) => { s.sent += 1; return true; } },
    buy: { say: 'buy a rope', can: (_, __, ctx) => ctx.ennui >= 12, costs: () => '12 ennui', act: (_, __, ctx) => { ctx.spend(12, 'to have a rope'); return true; } },
  },
};
const game = createGame([bell as Pastime]);
const whole = createGame([bell as Pastime], [], rooms);
const habit = (key: string, deed: string): HabitDraft => ({ name: deed, when: { p: 'bell', key }, ifs: [], dos: [{ p: 'bell', key: deed, args: {} }] });
const writes = (session: Session, h: HabitDraft & { id?: number }) => { session.life = { ...session.life, ennui: 50 }; session.send({ do: 'write', habit: h }); return h.id ?? session.life.habits.at(-1)!.id; };

test('a habit that a hand has written says once that it has done what it is for, and not again for having been written anew', () => {
  const session = sits(game);
  passes(session, 3, 'bell');
  const id = writes(session, habit('quiet', 'ring'));
  expect(session.theirs.first).toEqual([]);
  passes(session, 4, 'bell');
  expect(session.theirs.first).toEqual([{ id, anew: false }]);
  passes(session, 6, 'bell');
  expect(session.theirs.first).toHaveLength(1);
  // It is still to be told of where somebody has only looked at its cards and kept them.
  writes(session, { ...habit('quiet', 'ring'), id });
  expect(session.theirs.first).toHaveLength(1);
  session.theirs.first = [];
  writes(session, { ...habit('quiet', 'ring'), id, name: 'another' });
  passes(session, 6, 'bell');
  expect(session.theirs.first).toEqual([]);
  // Where it waits for something else it may have done the same a hundred times, and is only new as it is now.
  writes(session, { ...habit('forgot', 'ring'), id });
  passes(session, 6, 'bell');
  expect(session.theirs.first).toEqual([{ id, anew: true }]);
  // What it did in its old words, and nobody has been told of yet, is not said of its new ones.
  writes(session, { ...habit('quiet', 'ring'), id });
  expect(session.theirs.first).toEqual([]);
  // Nor is one that has been rewritten taken for a new one once the page is opened again.
  const again = sits(game, { ...session.life, habits: [{ ...fresh(habit('forgot', 'ring'), 9, 1), before: 3 }] });
  passes(again, 6, 'bell');
  expect(again.theirs.first).toEqual([{ id: 9, anew: true }]);
  // One that had done it before the page was opened is no news either.
  const old = sits(game, { ...session.life, habits: [{ ...fresh(habit('quiet', 'ring'), 9, 1), done: 3 }] });
  passes(old, 6, 'bell');
  expect(old.theirs.first).toEqual([]);
});

test('where something is to come of it, it has done what it is for once that has come', () => {
  const session = sits(game);
  passes(session, 9, 'bell');
  const id = writes(session, habit('forgot', 'send'));
  passes(session, 5, 'bell');
  // It has sent somebody, and nobody knows anything yet.
  expect(session.life.habits[0]!.done).toBeGreaterThan(0);
  expect(session.theirs.first).toEqual([]);
  passes(session, 20, 'bell');
  const known = session.life.lately.filter((t) => t.kind === 'knows');
  expect(known.map((t) => session.theirs.of(t)?.by)).toEqual([undefined, id, undefined]);
});

test('what a habit was right about is said by its name, also when the page was opened anew in between', () => {
  const first = sits(whole);
  passes(first, 9, 'bell');
  const id = writes(first, habit('forgot', 'send'));
  passes(first, 5, 'bell');
  const session = sits(whole, first.life);
  passes(session, 20, 'bell');
  const [known] = session.life.lately.filter((t) => t.kind === 'knows' && t.d.who === 'Osk');
  expect(session.theirs.of(known!)?.by).toBe(id);
  expect(rightOf(session.life)!.last!.all).toEqual([{ id, say: 'sent Osk there' }]);
});

/** Somebody goes out to look, and is back after a while, whoever has sent them. */
const road: Pastime<{ out: number }> = {
  id: 'road', no: 2, name: 'Road', v: 1, begin: () => ({ out: 0 }), senses: {}, signals: { dawn: { say: 'it is dawn' } },
  tales: Object.fromEntries(['back', 'lost', 'dust'].map((x) => [x, { say: [() => `There is ${x}.`] }])),
  beat(s, ctx) {
    ctx.signal('dawn');
    if (s.out > 0 && --s.out === 0) ctx.tell('back', 3);
    if (ctx.now % 7 === 0) ctx.tell('dust', 3);
    return 1;
  },
  deeds: { go: { say: 'send somebody', can: (s) => s.out === 0, comes: ({ far }) => (far ? [] : ['back', 'lost']), act: (s) => { s.out = 20; return true; } } },
};
const roads = createGame([road as Pastime]);
const comesOf = (session: Session) => session.life.lately.filter((t) => session.theirs.of(t)?.out).map((t) => t.kind);

test('what comes of something that a hand has set going is theirs, once, however little it weighs, and nothing that a habit has', () => {
  const session = sits(roads);
  session.send({ do: 'deed', p: 'road', key: 'go' });
  passes(session, 40, 'elsewhere');
  expect(comesOf(session)).toEqual(['back']);
  expect(session.theirs.awaits).toBe(false);
  const [t] = session.theirs.unread;
  session.theirs.reads(t!);
  expect(session.theirs.sent).toEqual([]);
  session.life = { ...session.life, ennui: 50 };
  session.send({ do: 'write', habit: { name: 'go', when: { p: 'road', key: 'dawn' }, ifs: [], dos: [{ p: 'road', key: 'go', args: {} }] } });
  passes(session, 60, 'elsewhere');
  expect(session.life.lately.filter((t) => t.kind === 'back').length).toBeGreaterThan(2);
  expect(comesOf(session)).toEqual(['back']);
});

test('it is still theirs when the page has been closed over it, and a save from before anybody took note of that has nothing to say', () => {
  let session = sits(roads);
  session.send({ do: 'deed', p: 'road', key: 'go' });
  const saved = session.text();
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem() {} });
  vi.setSystemTime(1e12 + 300_000);
  session = new Session(roads);
  expect([session.away, session.theirs.awaits, session.theirs.unread.map((t) => t.kind)]).toEqual([300, false, ['back']]);
  // Closed once more over what nobody has read, and then over what somebody has.
  const again = () => { const text = session.text(); vi.stubGlobal('localStorage', { getItem: () => text, setItem() {} }); return new Session(roads); };
  session = again();
  expect(session.theirs.unread.map((t) => [t.kind, session.theirs.of(t)?.out])).toEqual([['back', true]]);
  session.theirs.reads(session.theirs.unread[0]!);
  expect(again().theirs.unread).toEqual([]);
  const { sent, ...before } = JSON.parse(saved);
  expect(sent).toHaveLength(1);
  expect(read(JSON.stringify(before), roads.pastimes).sent).toBeUndefined();
});

test('what has stood there for as long as it takes to read greets nobody after the next night, and what came of it in the night does', () => {
  const session = sits(roads);
  session.send({ do: 'deed', p: 'road', key: 'go' });
  passes(session, 40, 'elsewhere');
  const { theirs, life: { now } } = session;
  const [t] = theirs.unread;
  // A night that nobody has seen it before leaves it to be told.
  theirs.wakes(now);
  expect(theirs.unread).toEqual([t]);
  // Nor is it told once more to whoever only opens the page anew.
  theirs.stands(t!);
  theirs.wakes(t!.at - 1);
  expect([theirs.unread, theirs.sent.map((x) => x.told)]).toEqual([[], [t]]);
  // That it has stood there goes along with the save, and one from before that was kept has only what nobody has read.
  const [sent] = read(session.text(), roads.pastimes).sent!;
  expect(sent).toMatchObject({ stood: true, told: { kind: 'back' } });
  theirs.wakes(now);
  expect([theirs.unread, theirs.sent]).toEqual([[], []]);
});

test('what waits on its page waits there still when the game has been closed, and in no other life; a save from before that has nothing waiting', () => {
  const session = sits(roads);
  expect(JSON.parse(session.text()).waits).toBeUndefined();
  const [back, gone] = ['back', 'nobody has words for this'].map((kind): Tale => ({ at: 1, p: 'road', kind, d: {}, w: 16, h: 0, card: 0 })) as [Tale, Tale];
  session.waits = [back, gone];
  const text = session.text();
  vi.stubGlobal('localStorage', { getItem: () => text, setItem() {} });
  const later = new Session(roads);
  expect(later.waits).toEqual([back]);
  later.bring(text);
  expect(later.waits).toEqual([]);
  const { waits: _, ...before } = JSON.parse(text);
  expect(read(JSON.stringify(before), roads.pastimes).waits).toBeUndefined();
});

test('how it ended is theirs also where it ends with their own press, and what somebody else had set going in a life that is brought is not', () => {
  const life = structuredClone(read(text, all.pastimes).life);
  const s = life.pastimes.bazaar!.s as Bazaar;
  const rival = { id: 1, name: 'Dov', road: 'hills' as const, trait: '', last: 2, sign: 'end' as const, line: 0 };
  s.sale = { lot: 'parrot', rivals: [rival], round: 0, paid: 0, skips: 0, at: 0, asked: true };
  const session = sits(all, { ...life, habits: [], ennui: 50, here: life.now });
  const sit = () => session.send({ do: 'deed', p: 'bazaar', key: 'stay', args: { long: 'round' } });
  expect([sit(), session.theirs.awaits, session.theirs.sent.length]).toEqual([true, true, 1]);
  expect([sit(), session.theirs.awaits]).toEqual([true, false]);
  expect(session.theirs.unread.map((t) => t.kind)).toEqual(['sale-won']);
  session.bring(session.text());
  expect(session.theirs.sent).toEqual([]);
});

test('whoever takes part in something hears how it ends: every deed for that names all of its ends', () => {
  const comes = (p: string, key: string, args = {}) => all.pastimes.get(p)!.deeds[key]!.comes!(args);
  const statute = all.pastimes.get('statute')!;
  for (const key of ['side', 'settle', 'seat']) expect(new Set(comes('statute', key))).toEqual(new Set([...Object.keys(statute.tales).filter((x) => x.startsWith('got-')), 'sides-rest']));
  for (const kind of comes('statute', 'dare', { what: 'yes' })) expect(statute.tales[kind], kind).toBeDefined();
  expect(comes('statute', 'dare', { what: 'no' })).toEqual([]);
});

test('nobody is told in the evening after of what a habit did while they were gone', () => {
  const session = sits(game);
  passes(session, 3, 'bell');
  writes(session, habit('quiet', 'ring'));
  session.send({ do: 'pass', to: session.life.now + 600, here: false });
  passes(session, 6, 'bell');
  expect(session.theirs.first).toEqual([]);
});

test('several at once are said in one sentence, and one by its name', () => {
  for (let id = 0; id < 12; id++) for (const anew of [true, false]) expect(sayFirst(['“Ring it”'], { id, anew })).toContain('“Ring it”');
  expect(sayFirst(['“A”', '“B”', '“C”'], { id: 1, anew: false })).toMatch(/“A”, “B” and “C”/);
});

test('what takes more than half of what there is, or a hundred, is said before it is paid for, and what is cheap or goes on is not', () => {
  expect([[8, 8], [12, 24], [12, 23], [100, 5000], [99, 300]].map(([n, of]) => isDear(n!, of!))).toEqual([false, false, true, true, false]);
  const life: Life = { ...game.begin(1), ennui: 20 };
  const card = { p: 'bell', key: 'buy', args: {} };
  expect(dearly(game, life, card)).toEqual({ n: 12, what: ' to have a rope' });
  expect(dearly(game, { ...life, ennui: 30 }, card)).toBeUndefined();
  expect(dearly(game, { ...life, ennui: 3 }, card)).toBeUndefined();
  expect(dearly(game, life, { ...card, key: 'send' })).toBeUndefined();
  expect(dearly(game, { ...life, spent: [{ at: 0, n: 12, what: 'to have a rope', by: 0 }] }, card)).toBeUndefined();
});

test('of what is paid for bit by bit all of it is said when it is begun, and nothing by whoever goes on', () => {
  const life: Life = structuredClone({ ...all.begin(1, ['ember']), ennui: 60 });
  (life.pastimes.ember!.s as Ember).end.open = 1;
  const card = { p: 'ember', key: 'watch', args: { what: 'end' } };
  const [want] = wantsOf('ember', life.pastimes.ember!.s).all;
  expect(dearly(all, life, card)?.n).toBe(want!.n);
  const begun = all.step(life, { do: 'deed', ...card });
  expect(begun.ennui).toBeLessThan(60);
  expect(dearly(all, begun, card)).toBeUndefined();
  // Also where a hand has paid for something else in between, and there is plenty.
  expect(dearly(all, { ...begun, ennui: 200, spent: [...begun.spent, { at: 0, n: 1, what: 'to have a rope', by: 0 }] }, card)).toBeUndefined();
});

test('what comes once is said before it is paid for however much there is', () => {
  const life: Life = structuredClone({ ...all.begin(1, ['ember']), ennui: 99 });
  const s = life.pastimes.ember!.s as Ember;
  s.box.open = 0;
  expect(dearly(all, life, { p: 'ember', key: 'burn', args: { what: 'map' } })?.n).toBe(burning(s.box));
});

test('whatever ennui could be for is marked on its page, so that the way there leads to it', () => {
  const source = (path: string) => readFileSync(new URL(`../src/pastimes/${path}`, import.meta.url), 'utf8');
  const [, ...places] = source('wants.ts').split(/\n {2}(?=(?:ember|hamlet|bazaar|tide|skirmish|statute|cipher|understudy)[:(])/);
  expect(places).toHaveLength(pastimes.length);
  for (const place of places) {
    const [p] = /^\w+/.exec(place)!;
    const marked = [...source(`${p}/view.ts`).matchAll(/'data-want'[:,] (.*?)(?:, '|, \w+:| \}|\);)/g)].flatMap(([, x]) => [...x!.matchAll(/'([^']+)'/g)].flatMap(([, y]) => y!.split(' ')));
    // Or it opens on a sheet of its own.
    marked.push(...[...source(`${p}/view.ts`).matchAll(/ want: '(\w+)', deed: /g)].map(([, key]) => key!));
    for (const [, key] of place.matchAll(/(?:one\(|key: )'(\w+)'/g)) expect(marked, `${p} ${key}`).toContain(key);
  }
});
