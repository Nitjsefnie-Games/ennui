import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { DAYS } from '../src/pastimes/hamlet/lend.ts';
import { questions } from '../src/pastimes/hamlet/questions.ts';
import { price, span, type Hamlet, type Person } from '../src/pastimes/hamlet/rules.ts';
import { was } from '../src/pastimes/hamlet/view.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { dearly } from '../src/ui/ennui.ts';

/** Days for which somebody has only waited are not days that they have lived: nobody pays for them, and nobody is told about them. */

const game = createGame(pastimes, twists, rooms);
const text = readFileSync(new URL('./saves/v25-first-morning.json', import.meta.url), 'utf8');
const saved = (): Life => read(text, game.pastimes).life;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const deed = (life: Life, key: string, args: Args = {}): Life => game.step(life, { do: 'deed', p: 'hamlet', key, args });
const day = (life: Life): Life => game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
const WAITED = 390;
/** Somebody of thirty days who had to be dead `WAITED` days ago, in a village that lacks nothing and where nobody else does anything. */
function late(change: (p: Person, s: Hamlet) => void = () => {}): { life: Life; id: number } {
  const life = saved();
  const s = village(life);
  Object.assign(life, { habits: [], ennui: 200 });
  const p = s.people.find((x) => x.trait !== 'goat' && x.name !== s.soul)!;
  Object.assign(s, { grain: 1500, fuel: 1500, cough: 99999, waits: '', choice: '', holder: 0, loans: [], word: { who: 0, given: false, till: 1e6 }, asks: { ...s.asks, ever: true } });
  p.due = null;
  Object.assign(p, { born: s.day - WAITED - 30, till: s.day - WAITED, knows: 0, love: 0, hate: 0, at: '', ill: 0, hurt: 0, sulks: false });
  change(p, s);
  return { life, id: p.id };
}
const one = (life: Life, id: number) => village(life).people.find((p) => p.id === id)!;

test('whoever has shown what they had waited with has lived no longer for that, and a word to them takes no more', () => {
  const { life, id } = late((p, s) => Object.assign(s, { waits: 'lantern', holder: p.id }));
  let next = deed(life, 'see');
  expect(village(next).holder).toBe(0);
  expect([one(next, id).till > village(next).day, span(one(next, id))]).toEqual([true, 30]);
  Object.assign(village(next).word, { who: id, given: false, till: village(next).day + 3 });
  expect(questions(village(next), undefined, 700, 0).find((x) => x.key === 'promise')!.guess).toMatch(/^It takes about 30 ennui/);
  next = deed(next, 'promise');
  for (let i = 0; i < 12 && one(next, id); i++) next = day(next);
  const [s, d] = [village(next), village(next).dead.find((x) => x.id === id)!];
  expect([d.days, price(s, d)]).toEqual([30, 30]);
  expect(d.waited).toBeGreaterThanOrEqual(WAITED);
  expect(next.lately.findLast((t) => t.p === 'hamlet' && t.kind === 'died' && t.d.who === d.name)!.d).toMatchObject({ days: 30, waited: d.waited });
  expect(was(s, d)).toMatch(new RegExp(`, for 30 days\\D.* ${d.waited} more went by in waiting for you`));
});

test('whoever is given days after they had waited has those and their own, and none of the waiting', () => {
  // They wait to have your word, which nobody has given them.
  const { life, id } = late((p, s) => {
    Object.assign(s.word, { who: p.id, till: s.day + 3 });
    for (const x of s.people) if (x !== p && x.trait !== 'goat') Object.assign(x, { born: s.day - 10, till: s.day + 24, hate: 0 });
  });
  const giver = village(life).people.find((x) => x.till - village(life).day === 24 && x.name !== village(life).soul && x.at !== 'edge')!;
  giver.due = null;
  const next = deed(life, 'lend', { who: `p${id}`, of: `p${giver.id}` });
  expect(village(next).loans).toHaveLength(1);
  expect([span(one(next, id)), one(next, id).till - village(next).day]).toEqual([30 + DAYS, DAYS + 1]);
});

test('what adds to the days of those who are there adds to what whoever is waiting has lived, and no more', () => {
  const { life, id } = late((p, s) => Object.assign(s, { choice: 'choir', until: s.day + 9, holder: p.id }));
  const young = village(life).people.find((x) => x.id !== id && x.due === null && x.trait !== 'goat')!;
  const next = deed(life, 'choir-hush');
  expect(one(next, young.id).till - young.till).toBe(2);
  expect(span(one(next, id))).toBe(32);
});

test('in a save in which days of waiting were taken for days lived they are not any more, as far as it can be told', () => {
  const old = JSON.parse(text) as { life: Life };
  const place = old.life.pastimes.hamlet!;
  expect(place.v).toBe(23);
  const s = place.s as Hamlet;
  const [a, b, c, e] = s.people.filter((p) => p.trait !== 'goat') as [Person, Person, Person, Person];
  for (const p of [a, b, c, e]) delete (p as Partial<Person>).due;
  Object.assign(a, { born: s.day - 420, till: s.day + 3 });
  // Somebody had noted it, and only after it had gone wrong.
  Object.assign(b, { born: s.day - 420, till: s.day + 9, due: s.day - 16 });
  // Nobody is born to so many, and some have had more all the same.
  Object.assign(c, { born: s.day - 30, till: s.day + 12 });
  Object.assign(e, { born: s.day - 420, till: s.day + 3 });
  s.loans = [{ who: e.id, of: 1, name: e.name, from: 'Osk', due: s.day - 9 }];
  s.dead = [{ id: 9001, name: 'Finch', at: '', trait: 'tells', days: 414, waited: 21 }, { id: 9002, name: 'Wen', at: '', trait: 'sings', days: 41 }, ...s.dead];
  s.word = { who: 9001, given: true, till: s.day + 20 };
  const now = village(read(JSON.stringify(old), game.pastimes).life);
  const spans = [a, b, c, e].map(({ id }) => span(now.people.find((p) => p.id === id)!));
  expect(spans).toEqual([35, 35, 42, 35 + DAYS]);
  expect(now.dead.slice(0, 2)).toMatchObject([{ days: 35, waited: 400 }, { days: 41 }]);
  expect([price(now, now.dead[0]!), now.dead[1]!.waited]).toEqual([35, undefined]);
  // So it is in a village that somebody has played.
  const played = readFileSync(new URL('./saves/v19-pastime-2.json', import.meta.url), 'utf8');
  const most = (s: Hamlet) => Math.max(...s.people.filter((p) => p.trait !== 'goat').map(span));
  expect([most(village((JSON.parse(played) as { life: Life }).life)), most(village(read(played, game.pastimes).life))]).toEqual([403, 35]);
  // Whoever is there lives on as they were.
  expect(now.people.map((p) => p.till)).toEqual(s.people.map((p) => p.till));
});

test('a word that takes much of what there is, though only later, is asked about once more before it is given', () => {
  const { life, id } = late((p, s) => Object.assign(s.word, { who: p.id, till: s.day + 3 }));
  const [promise, offer] = [{ p: 'hamlet', key: 'promise', args: {} }, { p: 'hamlet', key: 'offer', args: { who: `p${id}` } }];
  expect(dearly(game, { ...life, ennui: 11 }, promise)).toEqual({ n: 30, what: '', later: true });
  expect(dearly(game, { ...life, ennui: 90 }, promise)).toBeUndefined();
  // Nobody is asked about what cannot be done.
  expect(dearly(game, { ...life, ennui: 11 }, offer)).toBeUndefined();
  village(life).word = { who: 0, given: false, till: 0 };
  expect(dearly(game, { ...life, ennui: 11 }, offer)).toEqual({ n: 30, what: '', later: true });
  // The question says that it can be taken back.
  const given = deed({ ...life, ennui: 0 }, 'offer', offer!.args);
  expect(village(deed(given, 'release', { of: `p${id}` })).word).toMatchObject({ who: 0, given: false });
});
