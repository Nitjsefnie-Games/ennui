import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { sayWhen } from '../src/core/say.ts';
import type { HabitDraft, Life, Pastime, Tale } from '../src/core/types.ts';
import { around, bare, heart, heartOf, mistaken, WORD, wordsOf, type Heart } from '../src/twists/heart.ts';

/** What is known by heart, and what comes of it in the life in which it was learnt. */

/** Every hour somebody falls into the well, and every ten seconds a bell rings in both places. */
const place = (id: string, no: number): Pastime => ({
  id, no, name: id, v: 1, begin: () => ({ n: 0, rung: 0 }),
  beat(s, ctx) {
    const it = s as { n: number };
    it.n += 1;
    ctx.signal('bell');
    if (id === 'well' && it.n % 360 === 1) ctx.tell('fell', 14, { who: it.n === 1 ? 'Tobit' : 'Una', by: 'Hob' });
    return 10;
  },
  signals: { bell: { say: 'the bell rings' } }, senses: {},
  deeds: { ring: { say: 'ring', answers: 'bell', can: () => true, act: (s) => (((s as { rung: number }).rung += 1), true) } },
  tales: { fell: { say: [(d) => `${d.who} fell into the well. ${d.by} had moved the bucket.`] } },
});
const game = createGame([place('well', 1), place('yard', 2), place('barn', 3)], [], [heart as never]);
const pass = (l: Life, seconds: number, here = true, told?: Tale[]): Life => game.step(l, { do: 'pass', to: l.now + seconds, here }, told && { call() {}, tale: (t) => told.push(t) });
const heartIn = (l: Life): Heart => heartOf(l)!;
const learn = (l: Life, word: string): Life => game.step(l, { do: 'deed', p: 'heart', key: 'learn', args: { what: `well.fell.${heartIn(l).moments[0]!.at}`, word } });
const say = (l: Life): Life => game.step(l, { do: 'deed', p: 'heart', key: 'say', args: { which: 'a' } });
const rings = (p: string): HabitDraft => ({ name: p, when: { p, key: 'bell' }, ifs: [], dos: [{ p, key: 'ring', args: {} }] });
const rung = (l: Life, p: string) => (l.pastimes[p]!.s as { rung: number }).rung;

/** All three places are open, and somebody has fallen into the well. */
function begun(...habits: HabitDraft[]): Life {
  const start = structuredClone(game.begin(1));
  for (const id of ['yard', 'barn']) start.pastimes[id] = { v: 1, opened: 0, folded: false, next: 1, s: { n: 0, rung: 0 } };
  const life = pass(pass(start, 1), 30);
  return { ...habits.reduce((l, habit) => game.step({ ...l, ennui: 100 }, { do: 'write', habit }), life), ennui: 100 };
}
/** So many minutes of somebody being there. */
function minutes(l: Life, n: number, told?: Tale[]): Life {
  for (let i = 0; i < n * 2; i++) l = pass(l, 30, true, told);
  return l;
}

test('any moment that has stayed with somebody can be learnt by one of its words, once, for ennui', () => {
  const life = begun();
  expect(heartIn(life).moments).toHaveLength(1);
  expect(learn(life, 'into')).toBe(life);
  expect(learn(life, 'ladder')).toBe(life);
  const next = learn(life, 'bucket');
  expect(next.ennui).toBe(60);
  expect(next.learnt).toMatchObject({ well: { n: 1 } });
  expect(next.spent.at(-1)).toMatchObject({ n: 40, by: 0 });
  expect(learn({ ...next, ennui: 100, pastimes: { ...next.pastimes, heart: { ...next.pastimes.heart!, s: { ...heartIn(next), moments: heartIn(life).moments } } } }, 'well').learnt.well!.n).toBe(1);
});

test('a habit can wait for its like to happen again, also with nobody there', () => {
  const life = learn(begun(), 'bucket');
  expect(sayWhen(game, { p: 'heart', key: 'a' }, life)).toBe('When it happens again: “bucket”');
  const waits = game.step({ ...life, ennui: 100 }, { do: 'write', habit: { name: 'x', when: { p: 'heart', key: 'a' }, ifs: [], dos: [{ p: 'yard', key: 'ring', args: {} }] } });
  expect(rung(waits, 'yard')).toBe(0);
  expect(rung(pass(waits, 7200, false), 'yard')).toBe(2);
});

test('it is told on by others, not as it was and shorter each time, until one word is enough', () => {
  const told: Tale[] = [];
  const life = minutes(learn(begun(), 'bucket'), 25, told);
  const mine = told.filter((t) => t.p === 'heart');
  expect(mine.map((t) => t.kind)).toEqual(['aloud', 'theirs', 'less', 'word']);
  expect(mine[0]!.d.text).toBe('Tobit fell into the well. Hob had moved the bucket.');
  expect(mine[1]!.d.text).toBe('Hob fell into the well. Tobit had moved the bucket.');
  expect(mine[2]!.d.text).toBe('had moved the bucket');
  expect(mine[3]!.d.word).toBe('bucket');
  expect(heartIn(life).lines.a!.step).toBe(WORD);
});

test('a night takes it one step further, and no more', () => {
  const life = learn(begun(), 'bucket');
  const morning = pass(life, 8 * 3600, false);
  expect(heartIn(morning).lines.a!.step).toBe(0);
  expect(heartIn(minutes(morning, 2)).lines.a!.step).toBe(1);
});

test('while they laugh no habit does anything in that place, and those elsewhere go on', () => {
  const life = minutes(learn(begun(rings('well'), rings('yard')), 'bucket'), 25);
  expect(say(learn(begun(), 'bucket')).pastimes.heart!.s).not.toHaveProperty('laughs.well');
  const said = say(life);
  const then = pass(said, 59);
  expect(rung(then, 'well')).toBe(rung(said, 'well'));
  expect(rung(then, 'yard')).toBe(rung(said, 'yard') + 5);
  expect(rung(pass(then, 60), 'well')).toBeGreaterThan(rung(said, 'well'));
  // Nobody brings up that nothing was done meanwhile.
  expect(then.story.unanswered['well.bell']).toBe(said.story.unanswered['well.bell']);
});

test('that one word is enough is news until somebody has said it, and never in another life', () => {
  const life = minutes(learn(begun(), 'bucket'), 25);
  const news = (l: Life) => wordsOf(l, 'well').map((x) => x.news);
  expect([news(life), wordsOf(life, 'yard')]).toEqual([[true], []]);
  expect(news(pass(say(life), 900))).toEqual([false]);
  expect(news({ ...life, pastimes: { ...life.pastimes, heart: { ...life.pastimes.heart!, s: heart.goesOn!(heartIn(life)) } } })).toEqual([false]);
});

test('said over and over it is not funny any more, until it has had a rest', () => {
  let life = say(minutes(learn(begun(), 'bucket'), 25));
  const laughs = (l: Life) => Math.max(0, (heartIn(l).laughs.well ?? 0) - l.now);
  const all = [laughs(life)];
  for (let i = 0; i < 3; i++) all.push(laughs((life = say(pass(life, 90)))));
  expect(all).toEqual([60, 30, 15, 0]);
  expect(laughs(say(pass(life, 600)))).toBe(60);
});

test('one word is enough in another life as well, and a card that names it goes on meaning it', () => {
  const life = minutes(learn(begun(), 'bucket'), 25);
  const next = heart.goesOn!(heartIn(life));
  expect(next).toMatchObject({ moments: [], lines: { a: { word: 'bucket', old: true, step: WORD } } });
  const young = begun();
  const there: Life = { ...young, pastimes: { ...young.pastimes, heart: { ...young.pastimes.heart!, s: { ...next, moments: heartIn(young).moments } } } };
  expect(heartIn(say(there)).laughs.well).toBe(there.now + 60);
  // What is learnt now has a place of its own, and not one that a habit still speaks of.
  const waits = game.step(there, { do: 'pass', to: there.now + 1, here: true });
  const kept: Life = { ...waits, habits: [{ ...begun(rings('yard')).habits[0]!, when: { p: 'heart', key: 'b' } }] };
  expect(Object.keys(heartIn(learn(kept, 'well')).lines)).toEqual(['a', 'c']);
});

test('two who are named change places, and one gives way to somebody else', () => {
  const m = { at: 1, p: 'well', kind: 'fell', w: 14 };
  expect(mistaken({ ...m, d: { who: 'Tobit', by: 'Hob', n: 3 } }, [])).toEqual({ who: 'Tobit', d: { who: 'Hob', by: 'Tobit', n: 3 } });
  expect(mistaken({ ...m, d: { who: 'Tobit' } }, ['Tobit', 'Una'])!.d).toEqual({ who: 'Una' });
  for (const d of [{}, { how: 'Three' }, { who: 'Tobit' }] as Record<string, string>[]) expect(mistaken({ ...m, d }, [])).toBeUndefined();
});

test('a word is what is left of it by itself', () => {
  expect(['“Una’s', 'bucket.”', 'the', 'there', 'cow.', 'ox'].map(bare)).toEqual(['Una', 'bucket', '', '', 'cow', '']);
  expect(around('Tobit has put off dying for as long as you were away.', 'Tobit')).toBe('Tobit has put off');
  expect(around('“Go yourself,” Kit has said.', 'Kit')).toBe('Go yourself, Kit has');
});
