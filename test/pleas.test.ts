import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { hangsIn, madeUp } from '../src/pastimes/hamlet/coat.ts';
import { teller } from '../src/pastimes/hamlet/ears.ts';
import { goIn, pleaChoices, priceOf, seenAt, standing } from '../src/pastimes/hamlet/pleas.ts';
import { crafts, type Hamlet, type Person } from '../src/pastimes/hamlet/rules.ts';
import { wantsOf } from '../src/pastimes/wants.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { toCome } from '../src/ui/ennui.ts';

/** What a morning has to want for what the night has brought, and what there is to do for whoever saves and has too little. */

const game = createGame(pastimes, twists, rooms);
const village = (l: Life) => l.pastimes.hamlet!.s as Hamlet;
const does = (life: Life, key: string, args: Record<string, string> = {}): Life => game.step(life, { do: 'deed', p: 'hamlet', key, args });
/** A village in a save from before there was any of this, with nothing else to answer. */
function town(ennui: number, so: (s: Hamlet) => void = () => {}): Life {
  const life = structuredClone(read(readFileSync(new URL('./saves/v14-pastime-2.json', import.meta.url), 'utf8'), game.pastimes).life);
  Object.assign(life, { habits: [], ennui });
  const s = village(life);
  Object.assign(s, { waits: '', choice: '', word: { who: 0, given: false, till: 99_999 }, grain: 900, fuel: 900 });
  so(s);
  return life;
}
function watch(life: Life, seconds: number, done: (s: Hamlet) => boolean): Life {
  for (let i = 0; i < seconds && !done(village(life)); i += 10) {
    life = game.step(life, { do: 'pass', to: life.now + 10, here: true, at: 'hamlet' });
    const s = village(life);
    // Whatever else is asked meanwhile has an answer.
    if (s.choice !== '' || s.waits !== '' || (s.word.who !== 0 && !s.word.given)) Object.assign(village((life = structuredClone(life))), { choice: '', waits: '', word: { who: 0, given: false, till: 99_999 } });
  }
  return life;
}
const night = (life: Life): Life => game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 8 * 3600 }), { do: 'return' });
const evening = (): Life => watch(town(40), 900, (s) => s.pleas?.is === 'said');
const morning = (): Life => watch(night(evening()), 300, (s) => s.pleas!.is === 'open');

test('in the evening it is known that two will want something in the morning, and in its first minutes they are there', () => {
  const said = evening();
  expect(village(said).pleas).toMatchObject({ is: 'said', two: [] });
  // Whoever has too little for anything is told as well.
  expect(toCome({ ...said, ennui: 0 })).toMatchObject({ p: 'hamlet', sure: true, when: expect.stringContaining('night') });
  const life = morning();
  const two = standing(village(life));
  expect(two).toHaveLength(2);
  expect(new Set(two.map((x) => x.kind)).size).toBe(2);
  expect(new Set(two.map((x) => x.who)).size).toBe(2);
  expect(wantsOf('hamlet', village(life)).all.find((x) => x.key === 'pleas')).toMatchObject({ n: Math.min(...two.map(priceOf)) });
  // They are to be seen there, and go on counting where they work.
  for (const p of village(life).people) expect(seenAt(village(life), p)).toBe(two.some((x) => x.who === p.id) ? '' : p.at);
  expect(two.some((x) => village(life).people.find((p) => p.id === x.who)!.at !== '')).toBe(true);
  // What each would have, and what becomes of the other, is said before it is paid for.
  for (const x of pleaChoices(village(life))) expect(x.note).toContain('goes home');
});

test('whoever was away before anybody could tell them has two at the doors all the same, and a coat that was worn hangs there again', () => {
  const worn = town(0, (s) => { s.coat = { at: s.company, is: 'gone', n: 1, beside: [], when: 0, peace: [] }; });
  expect(village(worn).pleas).toBeUndefined();
  const { pleas, coat } = village(watch(night(worn), 400, (s) => s.pleas?.is === 'open' && s.coat!.is === 'hangs'));
  expect([pleas!.is, coat!.is]).toEqual(['open', 'hangs']);
});

test('one of them has what they want, for what it takes, and the other one goes home and sits down', () => {
  const life = morning();
  const [x, other] = standing(village(life)) as [ReturnType<typeof standing>[number], ReturnType<typeof standing>[number]];
  const who = `p${x.who}`;
  expect(does({ ...life, ennui: priceOf(x) - 1 }, 'plea', { who }).ennui).toBe(priceOf(x) - 1);
  const was = village(life).people.find((p) => p.id === x.who)!;
  const next = does({ ...life, ennui: 50 }, 'plea', { who });
  const [s, p] = [village(next), village(next).people.find((y) => y.id === x.who)!];
  expect(next.ennui).toBe(50 - priceOf(x));
  expect({ stay: p.till > was.till, learn: crafts(p.knows).length > crafts(was.knows).length, child: s.people.length > village(life).people.length, peace: p.hate === 0 }[x.kind]).toBe(true);
  const left = s.people.find((y) => y.id === other.who)!;
  expect(left.sulks || left.at === '').toBe(true);
  expect([standing(s), s.pleas!.is]).toEqual([[], 'gone']);
});

test('nobody is worse off for not answering, and after a night two of those who are alive by then stand there', () => {
  const life = morning();
  const those = standing(village(life)).map((x) => x.who);
  const later = watch(life, 1200, (s) => s.pleas!.is === 'gone');
  expect(village(later).pleas!.is).toBe('gone');
  expect(village(later).people.filter((p) => those.includes(p.id) && p.sulks)).toEqual([]);
  const next = watch(night(life), 300, (s) => s.pleas!.is === 'open');
  expect(standing(village(next))).toHaveLength(2);
  expect(goIn(village(next))).toBeGreaterThan(300);
});

test('two who were told that it is over do not take against each other again', () => {
  const life = morning();
  const [a, b] = village(life).people.filter((p) => p.trait !== 'goat' && p.name !== village(life).soul) as [Person, Person];
  Object.assign(a, { hate: b.id });
  Object.assign(b, { hate: a.id });
  village(life).pleas!.two = [{ kind: 'peace', who: a.id, of: b.id }];
  const s = village(does({ ...life, ennui: 50 }, 'plea', { who: `p${a.id}` }));
  expect(s.people.filter((p) => [a.id, b.id].includes(p.id)).map((p) => p.hate)).toEqual([0, 0]);
  expect(madeUp(s, a, b)).toBe(true);
});

test('where there are not two who want anything nobody is told that two are sure to come', () => {
  const life = town(40, (s) => { s.pleas = { at: s.company, is: 'said', two: [], n: 0 }; s.people = s.people.filter((p) => p.trait === 'goat'); });
  const soon = wantsOf('hamlet', village(life)).soon!;
  expect([soon.sure, soon.in]).toEqual([undefined, undefined]);
  expect(soon.when).toContain('once');
});

test('the coat hangs there again by the time that was said, for whoever has enough for it and for whoever has not', () => {
  const when = (ennui: number): number => {
    let life = town(ennui, (s) => { s.coat = { at: s.company, is: 'gone', n: 1, beside: [], when: 0, peace: [] }; s.pleas = { at: s.company + 9999, is: 'gone', two: [], n: 0 }; });
    const from = life.now;
    life = watch(life, 2400, (s) => s.coat!.is === 'hangs');
    return life.now - from;
  };
  const { soon, late } = hangsIn(village(town(0, (s) => { s.coat = { at: s.company, is: 'gone', n: 1, beside: [], when: 0, peace: [] }; })));
  // Whatever else comes at that moment goes first, for two or three minutes.
  for (const [ennui, said] of [[80, soon], [0, late]] as const) {
    expect(when(ennui)).toBeGreaterThanOrEqual(said - 20);
    expect(when(ennui)).toBeLessThan(said + 300);
  }
});

test('whoever saves for something and has too little is told long stories, each another one, and there is ennui in them', () => {
  const short = (ennui: number) => town(ennui, (s) => { s.coat = { at: s.company, is: 'hangs', n: 0, beside: [], when: 0, peace: [] }; });
  // Whoever has enough hears of nobody.
  expect(teller(village(watch(short(200), 400, (s) => !!teller(s))))).toBeUndefined();
  // Nor does somebody who is far from it.
  expect(teller(village(watch(short(2), 400, (s) => !!teller(s))))).toBeUndefined();
  let life = short(20);
  const heard: string[] = [];
  for (let i = 0; i < 4; i++) {
    life = watch(life, 400, (s) => !!teller(s));
    const p = teller(village(life));
    expect(p, String(i)).toBeDefined();
    heard.push(p!.trait);
    const { ennui } = life;
    life = does(life, 'heed', { who: `p${p!.id}` });
    // The first is new, and the more of them somebody has listened to the more there is in it.
    expect(life.ennui - ennui).toBeGreaterThanOrEqual(i === 0 ? 0 : 1);
    expect(teller(village(life))).toBeUndefined();
  }
  expect(new Set(heard).size).toBe(4);
});
