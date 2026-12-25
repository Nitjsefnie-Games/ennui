import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { withChances } from '../src/core/odds.ts';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { folk, YEAR, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { plight, sayPlight, weighsPlight } from '../src/pastimes/hamlet/plight.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What the page of pastime 2 says while they get fewer, and what comes of doing it. */

const game = createGame(pastimes, twists, rooms);
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const saved = (name = 'v24-pastime-2'): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const day = (life: Life): Life => game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
/** So many days with somebody there, who does what the page says or does not. */
function lives(life: Life, n: number, does: boolean, seen: (s: Hamlet, was: Hamlet) => void): Life {
  for (let i = 0; i < n; i++) {
    const was = village(life);
    life = day(life);
    for (let k = 0; does && k < 4; k++) {
      const way = plight(village(life), 700, life.ennui)?.way;
      if (!way) break;
      life = game.step(life, { do: 'deed', p: 'hamlet', key: way.key, args: way.args });
    }
    seen(village(life), was);
  }
  return life;
}

test('of old age no two of them die on one day, and whoever does what the page says keeps more of them than whoever does not', () => {
  const sum = { left: 0, done: 0 };
  for (let i = 1; i <= 4; i++) for (const does of [false, true]) {
    lives(withChances(saved('v19-pastime-2'), i), 3 * YEAR, does, (s, was) => {
      const gone = was.people.filter((p) => !s.people.some((x) => x.id === p.id) && p.name !== s.soul && s.day >= p.till && p.at !== 'edge');
      expect(gone.length, `day ${s.day}`).toBeLessThanOrEqual(1);
      sum[does ? 'done' : 'left'] += folk(s) / (4 * 3 * YEAR);
    });
  }
  expect(sum.done).toBeGreaterThan(sum.left + 1);
});

test('one thing is said to be lacking, and it stays the same until it is done or something else weighs clearly more', () => {
  let [other, done] = [0, 0];
  for (let i = 1; i <= 4; i++) lives(withChances(saved('v19-pastime-2'), i), 2 * YEAR, false, (s, was) => {
    if (!was.plight?.done && s.plight?.done) done += 1;
    if (was.plight && s.plight && !was.plight.done && !s.plight.done && was.plight.why !== s.plight.why) other += 1;
  });
  expect(other).toBeLessThanOrEqual(4);
  expect(done).toBeGreaterThan(other);
});

test('whoever does it is told so at once, for some days, and then what came of it', () => {
  for (let i = 1; i <= 3; i++) {
    let life = withChances(saved('v19-pastime-2'), i);
    // Until there is something about the bread to be pressed, and then until nothing more of it is.
    const way = () => { const x = plight(village(life), 700, life.ennui); return x?.way?.args.to === 'field' ? x.way : undefined; };
    for (let n = 0; n < 72 && !way(); n++) life = day(life);
    for (let n = 0; n < 5 && way(); n++) life = game.step(life, { do: 'deed', p: 'hamlet', key: way()!.key, args: way()!.args });
    expect(village(life).plight).toMatchObject({ why: 'bread', done: true });
    const were = new Set(village(life).people.map((p) => p.id));
    const born = (s: Hamlet) => s.people.filter((p) => !were.has(p.id) && p.parents.some((id) => were.has(id))).length;
    for (let n = 0; n < 5; n++) {
      life = day(life);
      const s = village(life);
      expect(s.plight, `chance ${i}, day ${n}`).toMatchObject({ why: 'bread', done: true });
      expect(/ born/.test(sayPlight(s))).toBe(born(s) > 0);
    }
  }
});

test('that they are going to be fewer is said before they are, and nothing is said of it with nobody there', () => {
  const life = saved();
  const s = village(life);
  delete s.plight;
  const all = s.people.filter((p) => p.trait !== 'goat' && p.name !== s.soul);
  while (folk(s) < 12) s.people.push({ ...structuredClone(all[0]!), id: s.next++, name: `N${s.next}`, love: 0 });
  Object.assign(s.most, { n: folk(s), day: s.day, low: { n: folk(s), day: s.day } });
  Object.assign(s, { grain: 200, soil: 900 });
  s.people.forEach((p, i) => Object.assign(p, { till: s.day + 9, at: i < 2 ? 'field' : 'wood', born: s.day - 22, wish: 'field', trait: p.trait === 'goat' ? 'goat' : 'gentle', hurt: 0, ill: 0, sulks: false }));
  weighsPlight(s, 700, true);
  expect(sayPlight(s)).toMatch(/^\w+ of them, and \w+ are old\. .*more should dig\.$/);
  weighsPlight(s, 700, false);
  expect(s.plight).toBeUndefined();
  expect(sayPlight(s)).toBe('');
});
