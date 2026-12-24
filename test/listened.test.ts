import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, IfCard, Life, TaleData } from '../src/core/types.ts';
import type { Coin } from '../src/pastimes/cipher/coined.ts';
import type { Cipher } from '../src/pastimes/cipher/rules.ts';
import { partsOf, signOf } from '../src/pastimes/cipher/tongue.ts';
import { YARD } from '../src/pastimes/cipher/yard.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { soFar, specOf, TASKS, tasksOf } from '../src/twists/tasks.ts';

/** The nights that somebody behind the wall asks for: words made of two, said by habits and heard one at a time. */

const game = createGame(pastimes, twists, rooms);
const of = (life: Life) => life.pastimes.cipher!.s as Cipher;
const NIGHT = 8 * 3600;
const altered = (life: Life, change: (s: Cipher) => void): Life => {
  const twin = structuredClone(life);
  change(of(twin));
  return twin;
};
const pass = (life: Life, seconds: number, at = 'cipher'): Life => {
  for (const to = life.now + seconds; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 3, here: true, at });
  return life;
};
const signs = (life: Life, w: Coin): string => `=${partsOf(w).map((x) => signOf(of(life).tongue, x)).join(' ')}`;
const lay = (life: Life, w: Coin): Life => game.step(life, { do: 'deed', p: 'cipher', key: 'lay', args: { who: signs(life, w) } });
/** A finished yard with everybody in it and nothing on its nails, beside a village, and no habit but those that see to the candle. */
const yard = (): Life => {
  const load = (name: string) => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
  const [life, { pastimes: { cipher } }] = [load('v19-pastime-2'), load('v23-pastime-7')];
  const candle = (when: string, key: string, ...ifs: IfCard[]): HabitDraft => ({ name: key, when: { p: 'ember', key: when }, ifs, dos: [{ p: 'ember', key, args: {} }] });
  const habits = [candle('dark', 'light'), candle('smoke', 'trim'), candle('low', 'feed'), candle('draught', 'shield', { p: 'ember', key: 'stale', op: 'under', v: 2 }),
    { name: 'dig', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@it', to: '@missed' } }] }].map((x, i) => fresh(x, 900 + i, 0));
  return altered({ ...life, habits, deal: [...life.deal, 'cipher'], pastimes: { ...life.pastimes, cipher: { ...cipher!, opened: life.now, next: life.now } } }, (s) => {
    for (const w of YARD) Object.assign(s.yard[w], { n: 1, big: 1, awake: true, up: w === 'moon' });
    Object.assign(s, { nails: [], own: null, uses: {} });
    Object.assign(s.coined, { want: null, up: 0, seen: life.now });
  });
};
const asking = (life: Life, key: string, d: TaleData): Life => {
  const next = pass(life, 3);
  return { ...next, pastimes: { ...next.pastimes, [TASKS]: { ...next.pastimes[TASKS]!, s: { ...tasksOf(next)!, now: { p: 'cipher', key, d, at: next.now, nights: 0 }, gifts: ['chalk', 'egg'], tally: null, was: null } } } };
};
const last = (life: Life) => game.pastimes.get('cipher')!.senses.word!.read(of(life), game.look(life, 'cipher'));

test('of all that is said in one breath only the first word is heard, and another one after a while', () => {
  const before = yard();
  // A save from before anybody listened.
  expect(of(before).heard).toEqual([]);
  expect(last(before)).toBe('none');
  const life = lay(lay(before, 'cat*shrink'), 'grow*water');
  expect(last(life)).toBe('cat*shrink');
  expect(last(lay(game.step(life, { do: 'pass', to: life.now + 200 }), 'grow*water'))).toBe('cat*shrink');
  expect(last(lay(game.step(life, { do: 'pass', to: life.now + 300 }), 'grow*water'))).toBe('grow*water');
});

test('the words that a night is about are the next riddles, and the one that there was comes round again', () => {
  const start = altered(yard(), (s) => {
    s.coined.tried = s.coined.tried.filter((w) => !['cat*shrink', 'grow*water', 'fall+go'].includes(w));
    Object.assign(s.coined, { want: { w: 'fall+go', tries: [] }, asked: ['fall+go'], name: 'moon+fire', visits: 1 });
  });
  const words = 'cat*shrink grow*water water*cat';
  let life = pass(asking(start, 'story', { words, n: 12 }), 6);
  expect(of(life).coined.want!.w).toBe('cat*shrink');
  expect(of(life).coined.asked).not.toContain('fall+go');
  life = pass(lay(life, 'cat*shrink'), 40);
  expect(of(life).coined.want!.w).toBe('grow*water');
  life = lay(life, 'grow*water');
  for (let i = 0; i < 20 && of(life).coined.want?.w !== 'water*cat' && !of(life).coined.tried.includes('water*cat'); i++) life = pass(life, 3);
  life = lay(life, 'water*cat');
  // Nothing is lacking for it any more, and what they had wanted before is asked for some time.
  expect(of(life).coined.tried).toEqual(expect.arrayContaining(words.split(' ')));
  expect(of(life).coined.asked).not.toContain('fall+go');
});

/** A habit from words: `p.when`, `p.sense op value`, and a deed `p.deed slot=value` or a word that is laid. `last` is the last word that was heard. */
const card = (life: Life, when: string, ifs: readonly string[], ...dos: string[]): HabitDraft => {
  const at = (x: string) => { const [p, key] = x.split('.') as [string, string]; return { p, key }; };
  const sense = (x: string): IfCard => { const [word, op, v] = x.replace(/^last/, 'cipher.word').split(' ') as [string, 'is', string]; return { ...at(word), op, v: /^\d+$/.test(v) ? Number(v) : v }; };
  return { name: `${when} ${dos.join()}`, when: at(when), ifs: ifs.map(sense), dos: dos.map((x) => {
    if (/[+*]/.test(x)) return { p: 'cipher', key: 'lay', args: { who: signs(life, x as Coin) } };
    const [deed, ...args] = x.split(' ') as [string, ...string[]];
    return { ...at(deed), args: Object.fromEntries(args.map((y) => y.split('='))) };
  }) };
};

test('each of these nights takes what was found by hand and a thought beside it, and there is more than one way', { timeout: 60_000 }, () => {
  const life = altered(yard(), (s) => { for (const w of ['cat*shrink', 'grow*water', 'water*cat', 'water*not', 'come*cat', 'go*not', 'tree*bird', 'fire*moon', 'wind*tree', 'stone*water', 'moon*fire', 'fire*bird', 'bird*fire', 'fire*cat', 'cat*bird', 'bird*moon', 'moon*door', 'door*me', 'me*fire', 'water*tree', 'bird*cat', 'cat*me', 'fire*water', 'moon*water'] as Coin[]) if (!s.coined.tried.includes(w)) s.coined.tried.push(w); });
  const DRAUGHT = 'ember.draught';
  /** Each says its word after the one before it, and the first whenever there is none that another one waits for. */
  const chain = (words: readonly (readonly string[])[], when = DRAUGHT) => words.map(([w, ...more], i) => card(life, when, i > 0 ? [`last is ${words[i - 1]![0]}`] : words.slice(0, -1).map(([x]) => `last isNot ${x}`), w!, ...more));
  const each = (...words: string[]) => chain(words.map((w) => [w]));
  const [spring, summer, autumn, winter] = ['tree*bird', 'fire*moon', 'wind*tree', 'stone*water'];
  const season = (when: string, name: string, w: string, ...ifs: string[]) => card(life, when, [`hamlet.season is ${name}`, ...ifs], w);
  const once = ([['spring', spring], ['summer', summer], ['autumn', autumn], ['winter', winter]] as const).map(([name, w]) => season(DRAUGHT, name, w!, `last isNot ${w}`));
  const [kitten, puddle, insult, towel] = ['cat*shrink', 'grow*water', 'water*cat', 'water*not'];
  const [mark, wipe] = [`${TASKS}.mark`, `${TASKS}.wipe`];
  const turns = (cat: string) => [card(life, DRAUGHT, [`last isNot ${kitten}`, `last isNot ${puddle}`, `last isNot ${insult}`], kitten!, wipe), card(life, DRAUGHT, [`last is ${insult}`], kitten!, mark), card(life, DRAUGHT, [`last is ${kitten}`], puddle!), card(life, DRAUGHT, [`last is ${puddle}`, `${TASKS}.marks under 1`], insult!, cat), card(life, DRAUGHT, [`last is ${puddle}`, `${TASKS}.marks atLeast 1`], towel!, cat)];
  const story = chain([[kitten!], [puddle!], [insult!, 'come*cat']]);
  const asks = (key: string, done: number) => specOf(game.pastimes, { p: 'cipher', key })!.asks(of(life), done, game.look(life, 'cipher'))!;
  const nights: readonly [key: string, d: TaleData, plain: readonly HabitDraft[][], ...ways: readonly HabitDraft[][]][] = [
    ['year', asks('year', 0), [[card(life, 'hamlet.thaw', [], spring!), card(life, 'hamlet.frost', [], autumn!), card(life, 'hamlet.snow', [], winter!)], once.map((x) => ({ ...x, ifs: x.ifs.slice(0, 1) }))],
      once, [card(life, 'hamlet.thaw', [], spring!), card(life, 'hamlet.snow', [], winter!), once[1]!, once[2]!]],
    ['story', asks('story', 0), [[card(life, DRAUGHT, [], kitten!, puddle!, insult!)], each(kitten!, puddle!, insult!), chain([[kitten!], [puddle!], [insult!, 'come*cat']], 'cipher.stone')],
      story, chain([[kitten!], [puddle!], [insult!, 'go*not']])],
    ['story', asks('story', 1), [story], turns('come*cat'), turns('go*not')],
    ['ring', { n: 4 }, [[card(life, DRAUGHT, [], 'fire*moon', 'moon*fire', 'fire*bird', 'bird*fire')], each('fire*cat', 'cat*me', 'me*fire')],
      each('fire*moon', 'moon*fire', 'fire*bird', 'bird*fire'), each('fire*cat', 'cat*bird', 'bird*moon', 'moon*fire')],
    ['ring', { n: 6 }, [each('fire*moon', 'moon*fire', 'fire*bird', 'bird*fire')],
      each('fire*cat', 'cat*bird', 'bird*moon', 'moon*door', 'door*me', 'me*fire'), each('water*tree', 'tree*bird', 'bird*cat', 'cat*me', 'me*fire', 'fire*water')],
  ];
  const comes = (key: string, d: TaleData, habits: readonly HabitDraft[]) => {
    const evening = asking(life, key, d);
    const eve = game.step({ ...evening, habits: [...evening.habits, ...habits.map((x, i) => fresh(x, 950 + i, 0))] }, { do: 'leave' });
    return [1, 2].map((i) => {
      let end: Life = eve;
      for (const x of game.along(withChances(eve, i), [eve.now + NIGHT], undefined, [])) end = x as Life;
      return soFar(end, game.pastimes)!;
    });
  };
  for (const [key, d, plain, ...ways] of nights) {
    for (const [i, some] of [[], ...plain].entries()) for (const came of comes(key, d, some)) expect(came.map((x) => x.ok), `${key} ${d.n}, plain ${i}: ${came.map((x) => x.n).join()}`).toContain(false);
    for (const [i, way] of ways.entries()) for (const came of comes(key, d, way)) expect(came.map((x) => x.ok), `${key} ${d.n}, way ${i}: ${came.map((x) => x.n).join()}`).not.toContain(false);
  }
});

test('whoever is in a place is asked by those who are there', () => {
  const life = pass(yard(), 3);
  const asked = (at: string) => {
    const there = pass(life, 3, at);
    const place = there.pastimes[TASKS]!;
    const waiting: Life = { ...there, pastimes: { ...there.pastimes, [TASKS]: { ...place, s: { ...tasksOf(there)!, now: null, shut: true, last: null, done: {} } } } };
    return tasksOf(game.step(waiting, { do: 'deed', p: TASKS, key: 'open', args: {} }))!.now!;
  };
  expect(asked('cipher').p).toBe('cipher');
  expect(specOf(game.pastimes, asked('cipher'))).toBeDefined();
  expect(asked('ember').p).toBe('ember');
});

test('what a habit lays at night is no guess at a riddle, and whoever has found everything can ask for the last word at once', () => {
  const start = altered(yard(), (s) => { Object.assign(s.coined, { want: { w: 'fall+go', tries: ['sleep*me'] }, asked: ['fall+go'], tried: s.coined.tried.filter((w) => w !== 'fall+go') }); });
  expect('sense:cipher.word' in start.firsts).toBe(false);
  expect('sense:cipher.word' in pass(start, 9).firsts).toBe(true);
  const [word] = of(start).coined.tried;
  const lays = { ...start, habits: [...start.habits, fresh(card(start, 'ember.draught', [], word!), 950, 0)] };
  const night = game.step(game.step(lays, { do: 'leave' }), { do: 'pass', to: start.now + NIGHT });
  expect(of(night).heard[0]!.w).toBe(word);
  expect(of(night).coined.want!.tries).toEqual(['sleep*me']);
});
