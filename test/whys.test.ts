import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { shades } from '../src/pastimes/ember/idle.ts';
import { candle, ember, type Ember } from '../src/pastimes/ember/rules.ts';
import { emberView } from '../src/pastimes/ember/view.ts';
import { askedOf, BURNS } from '../src/pastimes/ember/works.ts';
import { BELIEFS, believed, type Seen } from '../src/pastimes/ember/whys.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What there is on the wall for whoever has nothing to do, and what those who live there make of what is done to the candle. */

const game = createGame(pastimes, twists, rooms);
const text = readFileSync(new URL('./saves/v10-pastime-1.json', import.meta.url), 'utf8');
const saved = (): Life => structuredClone(read(text, game.pastimes).life);
const flame = (life: Life) => life.pastimes.ember!.s as Ember;
const does = (life: Life, key: string, args: Record<string, string> = {}) => game.step(life, { do: 'deed', p: 'ember', key, args });
const watch = (life: Life, seconds: number, at = 'ember') => {
  for (const to = life.now + seconds; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 2, here: true, at });
  return life;
};
/** The same with a hand that strikes a match whenever it is dark. */
const lit = (life: Life, seconds: number) => {
  for (const to = life.now + seconds; life.now < to;) life = watch(flame(life).lit ? life : does(life, 'light'), 2);
  return life;
};
const habit = (life: Life, when: string, key: string) => game.step({ ...life, ennui: 50 }, { do: 'write', habit: { name: key, when: { p: 'ember', key: when }, ifs: [], dos: [{ p: 'ember', key, args: {} }] } });
const told = (life: Life, kind: string) => life.story.counts[`ember.${kind}`] ?? 0;
const why = (life: Life) => emberView.decides!(life).find((x) => x.want === 'why');

test('a save from before anybody had asked goes on as it was, and somebody asks in it', () => {
  const old = (JSON.parse(text) as { life: Life }).life.pastimes.ember!;
  expect(old.v).toBe(10);
  const life = saved();
  expect(Object.keys(flame(life))).toEqual(Object.keys(candle()));
  expect(flame(life)).toMatchObject(old.s as object);
  expect(why(life)).toBeUndefined();
  expect(why(watch(life, 200))).toBeDefined();
});

describe('whoever has written three habits', () => {
  /** Nobody has seen the wick smoke yet, nor anything on the wall. */
  function idle(): Life {
    let life = game.begin(3);
    // Whoever takes their time about it has a wick that is never long.
    while (life.now < 150) life = watch(!flame(life).lit && flame(life).steady > 5 ? does(life, 'light') : flame(life).wax < 300 ? does(life, 'feed') : life, 2);
    expect(flame(life).met.shadow).toBe(false);
    for (const [when, key] of [['dark', 'light'], ['draught', 'shield'], ['low', 'feed']] as const) life = habit(life, when, key);
    expect(life.habits).toHaveLength(3);
    return lit(life, 14);
  }
  test('has something to look at, and whoever finds out what is wrong with it hears the knock soon after', () => {
    const life = idle();
    expect(shades(flame(life))).toEqual(['chair', 'jug', 'coat']);
    expect(emberView.describe(life)).toContain('bright button');
    const jug = does(life, 'peer', { what: 'jug' });
    expect(shades(flame(jug))).toEqual(['chair', 'coat']);
    expect([told(jug, 'shade-jug'), flame(jug).met.shadow]).toEqual([1, false]);
    const coat = watch(does(jug, 'peer', { what: 'coat' }), 8);
    expect([told(coat, 'knocking'), flame(coat).met.shadow, shades(flame(coat))]).toEqual([1, true, []]);
    expect(flame(does(coat, 'look')).looking).toBe(true);
    // Nobody knocks twice.
    expect(told(watch(coat, 120), 'knocking')).toBe(1);
  });
  test('hears it as ever if they do nothing', () => {
    const life = lit(idle(), 90);
    expect([told(life, 'shadow'), told(life, 'knocking'), told(life, 'shade-coat')]).toEqual([1, 1, 0]);
  });
});

/** Somebody has asked about this. */
function asked(what: Seen): Life {
  const life = saved();
  for (const x of Object.keys(BELIEFS) as Seen[]) if (x !== what) flame(life).whys.told[x] = { is: 'nothing', when: '' };
  Object.assign(flame(life).whys, { asks: what, said: true });
  return life;
}

test('they ask what a habit does it for, wait for as long as it takes, and ask about another one later', () => {
  let life = saved();
  // On another page nobody hears of it, but its name is marked.
  life = watch(life, 200, 'hamlet');
  expect(game.pastimes.get('ember')!.waits!(flame(life), game.look(life, 'ember')).map((x) => x.want)).toEqual(['why']);
  expect(told(life, 'why-shield')).toBe(0);
  life = lit(life, 60);
  expect(told(life, 'why-shield')).toBe(1);
  const it = why(life)!;
  const [mine] = life.habits.filter((h) => h.dos.some((d) => d.key === 'shield')).sort((a, b) => b.done - a.done);
  expect(it.lead).toContain(`“${mine!.name}”`);
  expect(it.choices).toHaveLength(BELIEFS.shield.ways.length);
  life = does(life, 'explain', it.choices[0]!.args);
  expect(flame(life).whys.told.shield?.is).toBe('draught');
  expect([why(life), why(watch(life, 300))]).toEqual([undefined, undefined]);
  expect(flame(watch(life, 700)).whys.asks).toBe('trim');
});

test('nobody asks about what no habit does', () => {
  const life = { ...saved(), habits: [] };
  expect(why(watch(life, 900))).toBeUndefined();
});

test('where a habit waits for something else they notice, and can be told something else', () => {
  let life = does(asked('trim'), 'explain', { how: 'clock' });
  life.habits = life.habits.filter((h) => h.dos.some((d) => d.key === 'trim'));
  expect(why(watch(life, 700))).toBeUndefined();
  life.habits[0]!.when = { p: 'ember', key: 'draught' };
  life = watch(life, 700);
  expect(flame(life).whys.asks).toBe('trim');
  expect(flame(does(life, 'explain', { how: 'claps' })).whys.told.trim?.is).toBe('claps');
});

describe('what they are told they go by, each time that it is done', () => {
  const then = (what: Seen, how: string, key: string, change: Partial<Ember>, more: Partial<Ember['guests']> = {}): [Ember, Ember] => {
    const life = asked(what);
    Object.assign(flame(life), { lit: true, wax: 600, wick: 720, coming: 0, lull: 9, shield: 0, stale: 0 }, change);
    Object.assign(flame(life).guests, { who: '', next: 20, held: 0, windows: 0, busy: 0 }, more);
    return [flame(does(life, key)), flame(does(does(life, 'explain', { how }), key))];
  };
  test.each<[Seen, string, Partial<Ember>, (without: Ember, s: Ember) => boolean]>([
    ['shield', 'draught', {}, (_, s) => s.guests.held > 0],
    ['shield', 'cold', {}, (a, s) => s.guests.windows > 0 && s.wax < a.wax],
    ['shield', 'waves', {}, (a, s) => s.guests.next > a.guests.next],
    ['trim', 'wick', {}, (a, s) => s.wax > a.wax],
    ['trim', 'clock', {}, (a, s) => s.lull > a.lull],
    ['trim', 'claps', {}, (a, s) => s.wax === a.wax && s.lull === a.lull && s.whys.moves > 0],
    ['feed', 'supper', { wax: 1000 }, (a, s) => !a.lit && s.lit && s.wax === 500],
    ['feed', 'who', { wax: 200 }, (a, s) => s.wax + s.whys.aside === a.wax && s.whys.aside > 0],
    ['light', 'match', { lit: false }, (a, s) => s.wick > a.wick],
    ['light', 'blink', { lit: false }, (_, s) => s.guests.windows > 0],
  ])('%s: %s', (what, how, change, so) => {
    const [without, s] = then(what, how, what, change);
    expect(so(without, s)).toBe(true);
    expect(believed(s).map((x) => x.key)).toContain(`why-${what}`);
  });

  test('and bring what they have put aside once the dish is empty', () => {
    const life = does(asked('feed'), 'explain', { how: 'who' });
    life.habits = [];
    Object.assign(flame(life), { lit: true, wax: 10, wick: 300 });
    Object.assign(flame(life).whys, { aside: 300 });
    const s = flame(watch(life, 12));
    expect([s.lit, s.whys.aside]).toEqual([true, 0]);
    expect(s.wax).toBeGreaterThan(0);
  });

  test('and what they take out of the dish is noticed by whoever has a habit for when it runs low', () => {
    const life = does(asked('shield'), 'explain', { how: 'cold' });
    flame(life).whys.told = { shield: flame(life).whys.told.shield! };
    Object.assign(flame(life), { lit: true, wax: 310, coming: 0, shield: 0 });
    const next = does(life, 'shield');
    expect(next.habits.some((h) => h.when.key === 'low')).toBe(true);
    expect(flame(next).wax).toBeGreaterThan(500);
  });

  test('also in the night before, for whoever goes through it once more', () => {
    const [then, now] = [flame(asked('trim')), flame(does(asked('trim'), 'explain', { how: 'clock' }))];
    expect(ember.settled!(then, now)?.whys.told.trim?.is).toBe('clock');
    expect(ember.settled!(now, now)).toBeUndefined();
    expect(Object.keys(ember.settled!(then, now)!)).toEqual(Object.keys(candle()));
  });

  test('and there are words for all of it', () => {
    for (const [what, { ways }] of Object.entries(BELIEFS)) for (const x of [`why-${what}`, ...ways.flatMap(({ value }) => [`told-${value}`, `minds-${value}`])]) expect(ember.tales[x], x).toBeDefined();
  });
});

test('whoever asks what it is going to be is told something else each time that it has grown, and never what it is', () => {
  const says = [0.17, 0.3, 0.4, 0.6, 0.8, 0.9, 0.97].map((far) => { const s = flame(saved()); Object.assign(s, { kind: '', end: { ...s.end, open: 0, sat: Math.ceil(far * 3900) } }); return askedOf(s); });
  expect(new Set(says).size).toBe(BURNS - 2);
  for (const x of says) expect(x).toMatch(/^(?!.*candle).{20,}$/);
});
