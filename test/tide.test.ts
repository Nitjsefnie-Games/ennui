import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { hamlet, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { drives, floods, HOLDS, isHeld, KINDS, road, ROOM, sea, SPACE, standing, TAKES, tide, TIDE, used, USED, wanting, ways, WHERE, wetSand, would, type Tide } from '../src/pastimes/tide/rules.ts';
import { beside, drawn, lapse, type Box } from '../src/pastimes/tide/chart.ts';
import { ahead, front, near, STORY, type March } from '../src/pastimes/tide/march.ts';
import { PARCELS } from '../src/pastimes/tide/parcels.ts';
import { carried, LETTERS, unopened, type Post } from '../src/pastimes/tide/post.ts';
import { base, carve, flow, N, run, SEA, W, type Land } from '../src/pastimes/tide/water.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

const game = createGame([tide as unknown as Pastime]);
const of = (l: Life) => l.pastimes.tide!.s as Tide;
const pass = (l: Life, seconds: number, here = true) => game.step(l, { do: 'pass', to: l.now + seconds, here });
const spade = (l: Life, key: string, i: number) => game.step(l, { do: 'deed', p: 'tide', key, args: { at: `c${i}` } });
/** The same life with something about the shore changed. */
const given = (l: Life, change: (s: Tide) => void): Life => {
  const copy = structuredClone(l);
  change(of(copy));
  return copy;
};
const habit = (when: string, ...dos: [string, string][]) => ({
  name: 'x', when: { p: 'tide', key: when }, ifs: [], dos: dos.map(([key, at]) => ({ p: 'tide', key, args: { at } })),
});
const minded = (l: Life, ...habits: ReturnType<typeof habit>[]) => {
  // Nobody can be told to do what has never been done.
  const life = spade(spade(l, 'dig', 9 * W + 5), 'heap', 9 * W + 5);
  const made = habits.reduce((x, h) => game.step(x, { do: 'write', habit: h }), { ...life, ennui: 999, wonder: 999 });
  expect(made.habits).toHaveLength(habits.length);
  return made;
};
const sum = (all: readonly number[]) => all.reduce((a, b) => a + b, 0);

test('a river let through its bank finds its own way to the sea', () => {
  let life = pass(game.begin(1), 2);
  const reached = (l: Life) => road(of(l)).every((i) => of(l).water[i]! > 2);
  expect(reached(life)).toBe(false);
  for (const i of [5, 6, 5, 6].map((y) => y * W + 5)) life = spade(life, 'dig', i);
  expect(reached(pass(life, 45))).toBe(true);
});

test('what is dug has to go somewhere, and the bucket holds only so much', () => {
  let life = game.begin(2);
  const before = of(life).ground;
  for (let i = 0; i < ROOM + 2; i++) life = spade(life, 'dig', 8 * W + 2 + i);
  expect(of(life).bucket).toHaveLength(ROOM);
  for (let i = 0; i < ROOM + 2; i++) life = spade(life, 'heap', 8 * W + 2);
  expect(of(life).bucket).toBe('');
  expect(sum(of(life).ground)).toBe(sum(before));
  expect(of(life).ground[8 * W + 2]).toBeGreaterThan(before[8 * W + 2]!);
});

test('what is in the bucket goes into the sea in one go, and as much comes out of it as anybody wants, by a hand or by a habit', () => {
  const deed = (l: Life, key: string) => game.step(l, { do: 'deed', p: 'tide', key });
  const life = spade(pass(game.begin(2), TIDE), 'dig', 8 * W + 5);
  const { ground } = of(life);
  expect(of(deed(life, 'tip'))).toMatchObject({ bucket: '', ground });
  const full = deed(life, 'fill');
  expect(of(full).bucket).toHaveLength(ROOM);
  // It is no pastime, and nobody is bored by it.
  expect(full.ennui).toBe(life.ennui);
  expect(deed(full, 'fill')).toBe(full);
  const digs = habit('turn', ['dig', '@bar']);
  const again = pass(minded(full, { ...digs, dos: [...digs.dos, { ...digs.dos[0]!, key: 'tip', args: {} as { at: string } }] }), 6 * TIDE);
  expect(again.story.counts['tide.full']).toBeUndefined();
});

describe('water', () => {
  const flat = (): Land => ({ ground: Array<number>(N).fill(200), water: Array<number>(N).fill(0), reeds: Array<number>(N).fill(0), firm: Array<number>(SEA).fill(0), door: -1, stone: -1 });

  test('runs as much from one cell to the next as is said of it', () => {
    const l = flat();
    for (let i = 0; i < N; i++) [l.ground[i], l.water[i]] = [(i * 7919) % 700, i % 5 === 0 ? 0 : (i * 104_729) % 300];
    l.door = 8 * W + 5;
    const same: Land = { ...l, water: [...l.water] };
    for (let k = 0; k < 6; k++) {
      run(l, 150);
      for (let i = N - 1; i >= 0; i--) for (const j of [...(i % W < W - 1 ? [i + 1] : []), ...(i < SEA ? [i + W] : [])]) {
        const q = flow(same, i, j);
        same.water[i]! -= q;
        same.water[j]! += q;
      }
      for (let i = SEA; i < N; i++) same.water[i] = Math.max(0, 150 - same.ground[i]!);
      expect(l.water).toEqual(same.water);
    }
  });

  test('goes through a door towards the sea and not back', () => {
    const wall = (door: number, sea: number, wet = 11) => {
      const l = flat();
      for (let x = 0; x < W; x++) l.ground[8 * W + x] = x === 5 ? 200 : 900;
      l.door = door;
      l.water.fill(100, wet * W, (wet + 3) * W);
      for (let k = 0; k < 40; k++) run(l, sea);
      return { hills: sum(l.water.slice(0, 8 * W)), shore: sum(l.water.slice(9 * W, N - W)) };
    };
    expect(wall(8 * W + 5, 400).hills).toBe(0);
    expect(wall(-1, 400).hills).toBeGreaterThan(0);
    expect(wall(8 * W + 5, 0, 5).shore).toBeGreaterThan(0);
  });

  test('is neither made nor lost on its way, and wears away nothing that a stone stands on', () => {
    const l = flat();
    for (let y = 0; y < 15; y++) for (let x = 0; x < W; x++) l.ground[y * W + x] = 700 - y * 40;
    l.stone = 6 * W + 5;
    l.water[5 * W + 5] = 900;
    const [all, stood] = [sum(l.water), l.ground[l.stone]];
    for (let k = 0; k < 6; k++) {
      run(l, 0);
      expect(sum(l.water)).toBe(all);
      carve(l);
    }
    expect(l.ground[l.stone]).toBe(stood);
    expect(l.ground[5 * W + 5]).not.toBe(500);
  });
});

test('a habit made from what a hand did names the place by what it is', () => {
  let life = pass(game.begin(3), TIDE + 2);
  for (let n = 0; n < 7; n++) {
    for (let k = 0; k < 2; k++) life = spade(life, 'dig', WHERE['@bar']!.pick(of(life), -1));
    for (let k = 0; k < 2; k++) life = spade(life, 'heap', WHERE['@deep']!.pick(of(life), -1));
    life = pass(life, 3);
  }
  life = game.step(life, { do: 'form', p: 'tide', key: 'dig' });
  expect(life.habits[0]!.dos[0]!.args.at).toMatch(/^@/);
  expect(life.habits[0]!.name).not.toContain('there');
  // Wherever that has got to by the next tide, that is where it digs.
  const next = pass(life, 2 * TIDE);
  expect(life.habits[0]!.done).toBeLessThan(next.habits[0]!.done);
});

test('a habit with nowhere to put it says so, and one that empties the bucket puts it right', () => {
  const start = pass(game.begin(4), TIDE + 1);
  const digs = pass(minded(start, habit('turn', ['dig', '@bar'])), 12 * TIDE);
  expect(digs.story.counts['tide.full']).toBeGreaterThan(2);
  const both = pass(minded(start, habit('turn', ['dig', '@bar'], ['heap', '@high'])), 12 * TIDE);
  expect(both.story.counts['tide.full']).toBeUndefined();
});

test('to an empty shore comes at most one thing that wants an answer, and it is there on returning', () => {
  const life = pass(game.begin(5), 8 * TIDE);
  const away = pass(game.step(life, { do: 'return' }), 3 * 86_400, false);
  expect(of(away).waits).not.toBe('');
  expect(of(away).story - of(life).story).toBeLessThan(6);
  expect(away.story.counts['tide.waits']).toBe(1);
  const seen = game.step(pass(away, 1), { do: 'deed', p: 'tide', key: 'see' });
  expect(of(seen).waits).toBe('');
});

test('a hand is felt soon on a shore that has been left alone', () => {
  const away = pass(pass(game.begin(6), 200), 9000, false);
  const later = of(pass(away, 90)).t - of(away).t;
  expect(later).toBeGreaterThan(40);
  expect(of(pass(away, 90, false)).t - of(away).t).toBeLessThan(8);
});

describe('the line on the sand', () => {
  const ready = () => given(pass(game.begin(7), 3 * TIDE), (s) => {
    Object.assign(s, { story: 40, news: 38, met: ['crab', 'heron', 'folk', 'eel'], glint: '', waits: '', choice: '', bucket: '' });
  });
  /** Cells of the line, as many as it takes. */
  const cells = (s: Tide) => [...s.ground.keys()].filter((i) => i < 14 * W && wetSand(s, i)).slice(0, TAKES[s.signs]);
  const answer = (l: Life, key: 'dig' | 'heap'): Life => cells(of(l)).reduce((x, i) => spade(x, key, i), given(l, (s) => { s.bucket = key === 'dig' ? '' : 'ssssss'; }));

  test.each(['dig', 'heap'] as const)('is answered with the spade (%s), and the next one comes within half a minute', (key) => {
    let life = pass(ready(), TIDE);
    for (let n = 0; n < 4; n++) {
      expect(of(life).drawn).toBe(true);
      life = answer(life, key);
      expect(of(life)).toMatchObject({ signs: n + 1, drawn: false });
      life = pass(life, 30);
    }
    life = answer(life, key);
    if (key === 'dig') {
      // Going along the last one is not signing it yet.
      expect(of(life)).toMatchObject({ signs: 4, whole: true });
      for (let n = 0; n < ROOM; n++) {
        expect(life.pastimes.tide!.folded).toBe(false);
        life = spade(given(life, (s) => { s.bucket = 's'; }), 'heap', SPACE[n % SPACE.length]!);
      }
    }
    expect(of(life).signs).toBe(5);
    expect(life.pastimes.tide!.folded).toBe(true);
  });

  test('brings the sea in when it is agreed with, and keeps it out when it is covered up', () => {
    const life = pass(ready(), TIDE);
    const next = (l: Life) => sea({ ...of(l), t: (Math.floor(of(l).t / TIDE) + 1) * TIDE + TIDE / 2 });
    expect(next(answer(life, 'dig'))).toBeGreaterThan(next(life));
    expect(next(answer(life, 'heap'))).toBeLessThan(next(life));
  });

  test('is not answered by a habit, which spoils what a hand had begun', () => {
    const life = pass(ready(), TIDE);
    const [i] = cells(of(life));
    const begun = spade(minded(life, habit('full', ['dig', '@hand'])), 'dig', i!);
    expect(of(begun).along).toHaveLength(1);
    const later = pass(begun, TIDE);
    expect(of(later).signs).toBe(0);
    expect(of(later).along).toEqual([]);
  });
});

test('an otter that is given something to float on leaves the banks alone, and what it had turns up again when it goes', () => {
  const life = given(pass(game.begin(13), 2 * TIDE + 2), (s) => Object.assign(s, {
    choice: 'raft', until: 9, glint: '', door: 9 * W + 5, found: ['shoe', 'door'], met: ['otter'], folk: { otter: { at: 40, since: 0, sour: 0, name: '' } },
  }));
  const floats = game.step(life, { do: 'deed', p: 'tide', key: 'float' });
  expect(of(floats)).toMatchObject({ raft: 'door', door: -1 });
  const gone = pass(floats, 3 * TIDE);
  expect(of(gone).folk.otter).toBeUndefined();
  expect(of(gone).raft).toBe('');
  expect(of(gone).found).not.toContain('door');
  expect(of(game.step(life, { do: 'deed', p: 'tide', key: 'fetch' }))).toMatchObject({ raft: '', door: 9 * W + 5 });
});

test('a gull stands where an island would take least, and goes when there is one', () => {
  const life = pass(given(pass(game.begin(14), 5 * TIDE + 2), (s) => { s.story = 6; s.isle = -1; }), TIDE / 2);
  const { gull } = of(life);
  expect(gull).toBeGreaterThan(0);
  expect(of(life).salt[gull]).toBe(1);
  const built = pass(given(life, (s) => { s.ground[gull] = 330; }), TIDE);
  expect(of(built).isle).toBe(gull);
  expect(of(built).gull).toBe(-1);
});

test('the sea comes in and goes out, and every seventh tide it means it', () => {
  const s = of(game.begin(8));
  const heights = [...Array(7).keys()].map((n) => sea({ ...s, t: n * TIDE + TIDE / 2 }));
  expect(heights.filter((x) => x === Math.max(...heights))).toHaveLength(1);
  expect(sea({ ...s, t: 3 * TIDE })).toBeLessThan(Math.min(...heights));
});

test('a heron comes for still water with reeds beside it, and goes when somebody digs next to it', () => {
  const pond = given(pass(game.begin(9), 45), (s) => {
    Object.assign(s, { t: TIDE - 1, story: 5, news: 3, tracks: ['crab'], met: ['crab'], away: { crab: 0 } });
    s.names.push('@reeds');
    for (const i of [3 * W + 3, 3 * W + 8]) s.reeds[i] = 5;
  });
  const come = pass(pond, 2);
  expect(of(come).folk.heron).toBeDefined();
  const i = of(come).folk.heron!.at;
  expect(of(spade(come, 'dig', 9 * W + 5)).folk.heron).toBeDefined();
  const dug = spade(come, 'dig', i + 1);
  expect(of(dug).folk.heron).toBeUndefined();
  expect(dug.story.counts['tide.startled']).toBe(1);
});

describe('what comes ashore', () => {
  const asked = (what: string) => given(pass(game.begin(10), 2 * TIDE + 2), (s) => Object.assign(s, { choice: what, spot: 9 * W + 5, until: 4, again: false, glint: '' }));

  test.each(['whale', 'boat', 'geese', 'egg', 'chair', 'mole', 'jar', 'light', 'storm'])('the %s takes either of two answers, once, and they come to different things', (what) => {
    const life = asked(what);
    const [a, b] = ways(of(life)).map((way) => game.step(life, { do: 'deed', p: 'tide', key: way.key }));
    for (const l of [a!, b!]) expect(ways(of(l))).toEqual([]);
    const land = (l: Life) => ({ ...of(l), hand: 0, news: 0 });
    expect(land(a!)).not.toEqual(land(b!));
  });

  test('a whale that is to have a way to the sea is dug one by hand', () => {
    let life = game.step(asked('whale'), { do: 'deed', p: 'tide', key: 'trench' });
    for (let n = 0; n < 4; n++) {
      expect(of(life).choice).toBe('whale');
      life = spade(life, 'dig', of(life).spot + W * (1 + (n % 3)));
    }
    expect(of(life).choice).toBe('');
    expect(life.story.counts['tide.did-trench']).toBe(1);
  });

  test('does without an answer in the end, and does not say that it had one', () => {
    const later = pass(asked('boat'), 3 * TIDE);
    expect(ways(of(later))).toEqual([]);
    expect(later.story.counts['tide.lapsed']).toBe(1);
    expect(later.story.counts['tide.did-moor']).toBeUndefined();
  });
});

test('what the stone stands on is as high after ten tides as before', () => {
  const life = game.step(given(pass(game.begin(11), 2), (s) => { s.stone = -2; }), { do: 'deed', p: 'tide', key: 'stone', args: { at: `c${9 * W + 5}` } });
  expect(of(pass(life, 10 * TIDE)).ground[9 * W + 5]).toBe(of(life).ground[9 * W + 5]);
});

test('the shore gets used to a habit that always digs in the same place, and forgets it when it is told another', () => {
  const start = minded(pass(game.begin(12), TIDE + 1), habit('turn', ['dig', '@bar'], ['heap', '@high']));
  const stale = pass(start, (USED + 3) * TIDE);
  expect(used(of(stale))).toBe(true);
  expect(stale.story.counts['tide.back-again']).toBeGreaterThan(0);
  const [old] = stale.habits;
  const told = game.step(stale, { do: 'write', habit: { ...old!, dos: [{ p: 'tide', key: 'dig', args: { at: '@reeds' } }, old!.dos[1]!] } });
  expect(used(of(pass(told, 2 * TIDE)))).toBe(false);
});

test('whoever is asked about says what is wrong now, by the same rule by which they come', () => {
  let life = pass(game.begin(15), 5 * TIDE + 2);
  let told = 0;
  for (let n = 0; n < 25; n++) {
    life = pass(life, TIDE);
    for (const kind of KINDS) {
      const { say, lack } = standing(of(life), kind, false);
      expect(say).toBeTruthy();
      // Nobody new comes while something is wrong for them.
      if (lack) told += 1;
      if (of(life).folk[kind]?.since === Math.floor(of(life).t / TIDE)) expect(lack, kind).toBeUndefined();
    }
  }
  expect(told).toBeGreaterThan(10);
});

describe('a nest', () => {
  /** A shore on which the river is at the island by the time the swan comes. */
  const all = createGame(pastimes, twists, rooms);
  const old = read(readFileSync(new URL('./saves/v4-pastime-5.json', import.meta.url), 'utf8'), all.pastimes).life;
  const goes = (l: Life, seconds: number) => all.step(l, { do: 'pass', to: l.now + seconds, here: true, at: 'tide' });
  /** So many tides with somebody there who does this with a nest every few seconds. */
  const nests = (tides: number, tend: (l: Life, at: number) => Life) => {
    const [came, told] = [{ hatched: 0, drowned: 0, unsaid: 0 }, [] as string[]];
    let [life, said] = [old, false];
    for (let k = 0; k < tides * (TIDE / 4); k++) {
      const { swan } = of(life).folk;
      if (swan) {
        life = tend(life, swan.at);
        said = !!standing(of(life), 'swan', false).soon;
      }
      const next = goes(given(life, (s) => { Object.assign(s, { choice: '', waits: '' }); }), 4);
      if (swan && !of(next).folk.swan) {
        if (of(next).past.swan!.why === 'drowned') { came.drowned += 1; came.unsaid += Number(!said); told.push(standing(of(next), 'swan', false).say); } else came.hatched += 1;
      }
      life = next;
    }
    return { ...came, told };
  };

  test('that will go under is spoken of before it does', () => {
    const { drowned, unsaid, told } = nests(30, (l) => l);
    expect(drowned).toBeGreaterThan(1);
    expect(unsaid).toBe(0);
    // And afterwards it is said what would have helped.
    for (const say of told) expect(say).toMatch(/^The (river|sea) went over the nest\. \w+ spadefuls? more|^A habit of yours had dug at the nest/);
  });

  test('stays dry for whoever heaps up as much under it as the page says', () => {
    const { hatched, drowned } = nests(30, (life, at) => {
      for (let n = floods(of(life), at)?.more ?? 0; n > 0; n--) life = all.step(given(life, (s) => { s.bucket = 's'; }), { do: 'deed', p: 'tide', key: 'heap', args: { at: `c${at}` } });
      return life;
    });
    expect(hatched).toBeGreaterThan(1);
    expect(drowned).toBe(0);
  });

  test('that went under before that was remembered is spoken of as any other', () => {
    const before = given(old, (s) => { delete s.folk.swan; s.past.swan = { why: 'drowned', hand: false, at: 5, high: 0, id: 0, drills: 0, n: { drowned: 1 } }; s.away.swan = Math.floor(s.t / TIDE); });
    expect(standing(of(before), 'swan', false).say).not.toMatch(/undefined|went over/);
  });

  test('that a habit digs away is spoken of as that', () => {
    const at = 9 * W + 5;
    const nest = given(old, (s) => { s.bucket = ''; s.stone = -1; s.folk = { swan: { at, since: Math.floor(s.t / TIDE), sour: 0, name: 'Somebody', id: 0 } }; s.isle = at; });
    const s = of(nest);
    const ctx = { ...all.look(nest, 'tide'), habit: 7, first: () => false, tell() {}, signal() {} } as unknown as Parameters<(typeof tide.deeds)['dig']['act']>[2];
    expect(tide.deeds.dig!.touches!(s, { at: '@isle' }, ctx)).toContainEqual(expect.objectContaining({ what: 'swan' }));
    tide.deeds.dig!.act(s, { at: '@isle' }, ctx);
    expect(standing(s, 'swan', false)).toMatchObject({ say: expect.stringMatching(/^A habit of yours digs at the nest/), soon: true });
    // A hand knows what it has done.
    delete s.folk.swan!.cut;
    tide.deeds.dig!.act(s, { at: '@isle' }, { ...ctx, habit: 0 });
    expect(standing(s, 'swan', false).say).not.toMatch(/habit/);
  });

  test('can be asked after whichever place a habit digs at, also one that is nowhere just now', () => {
    const nest = given(old, (s) => { Object.assign(s, { isle: -1, gull: -1, broke: -1 }); s.folk.swan = { at: 9 * W + 5, since: 0, sour: 0, name: 'Somebody', id: 0 }; });
    const ctx = { ...all.look(nest, 'tide'), habit: 7 };
    const digs = Object.keys(WHERE).filter((at) => tide.deeds.dig!.touches!(of(nest), { at }, ctx).some((x) => x.what === 'swan'));
    expect(digs).toContain('@nest');
    expect(digs).not.toContain('@isle');
  });

  test('is not made where the river runs already', () => {
    const island = given(old, (s) => { s.isle = 9 * W + 5; s.water[s.isle] = 7; delete s.folk.swan; });
    expect(standing(of(island), 'swan', false)).toMatchObject({ at: 9 * W + 5, lack: expect.stringMatching(/river/) });
  });
});

test('the page asks first after whoever lives here and will not be able to stay, and shows a place for whoever would come', () => {
  let life = pass(game.begin(15), 60);
  expect(wanting(of(life), false)).toBe('crab');
  for (let i = 0; i < 20; i++) {
    life = pass(life, TIDE / 2 + 1);
    const s = of(life);
    const kind = wanting(s, false);
    if (!kind) continue;
    expect(s.met.includes(kind) || s.tracks.includes(kind)).toBe(true);
    expect(standing(s, kind, false).at, kind).toBeGreaterThanOrEqual(0);
  }
  const nest = given(life, (s) => { s.folk = { swan: { at: 12 * W + 5, since: 0, sour: 0, name: 'Somebody', id: 0 } }; s.ground[12 * W + 5] = 150; });
  expect(wanting(of(nest), false)).toBe('swan');
});

test('nothing is put where it is already, and a habit does not say so either', () => {
  const life = given(pass(game.begin(22), 2), (s) => { s.stick = 9 * W + 5; s.names.push('@stick'); });
  const moved = spade(life, 'stick', 10 * W + 5);
  expect(of(moved).stick).toBe(10 * W + 5);
  expect(tide.deeds.stick!.fits!(of(life), { at: `c${10 * W + 5}` }, game.look(life, 'tide'))).not.toContain('at=@stick');
  const places = (key: string) => tide.deeds[key]!.slots![0]!.options(of(life), true).map((x) => x.value);
  expect(places('stick')).not.toContain('@stick');
  expect(places('heap')).toContain('@stick');
});

test('what is said of the sand reads as a sentence however much of it the sea gets over', () => {
  const life = game.begin(15);
  // So many patches of it, dry and wet.
  const said = [0, 400].flatMap((water) => Array.from({ length: 14 }, (_, n) => { const s = structuredClone(of(life)); s.salt = s.salt.map((__, i) => Number(i < n)); s.water = s.water.map(() => water); return standing(s, 'crab', false).say; }));
  expect(said).toContain('The sea does not get over any of the sand, and it would take twelve patches.');
  for (const say of said) expect(say).not.toMatch(/none patches|undefined|one patches/);
});

test('one stroke through the sand tires as one deed', () => {
  let life = pass(game.begin(16), 2);
  for (let i = 0; i < ROOM; i++) life = spade(life, 'dig', 8 * W + 2 + i);
  expect(life.tired['tide.dig']).toBe(1);
});

test('whoever moves into the hut has left the village, and when they die there the hut is empty', () => {
  const both = createGame([hamlet, tide] as unknown as Pastime[]);
  let life = both.begin(17, ['hamlet']);
  life.pastimes.hamlet!.folded = true;
  life = both.step(life, { do: 'return' });
  const village = (l: Life) => l.pastimes.hamlet!.s as Hamlet;
  life = both.step(life, { do: 'pass', to: life.now + 40, here: true });
  const who = village(life).people[0]!;
  village(life).people[0] = { ...who, till: village(life).day + 3 };
  life.pastimes.hamlet!.folded = false;
  life = given(life, (s) => {
    s.folk.folk = { at: 9 * W + 3, since: 0, sour: 0, name: who.name, id: who.id };
    s.ground[9 * W + 3] = 700;
  });
  const next = both.step(life, { do: 'pass', to: life.now + 25, here: true });
  expect(village(next).people.find((p) => p.id === who.id)!.at).toBe('');
  const later = both.step(next, { do: 'pass', to: next.now + 3 * TIDE, here: true });
  expect(village(later).people.some((p) => p.id === who.id)).toBe(false);
  expect(of(later).folk.folk?.id).not.toBe(who.id);
  expect(later.story.counts['tide.hut-died']).toBe(1);
});

test('wherever on the shore a hand has worked, a habit has a better name for it than where the hand was', () => {
  const life = pass(game.begin(18), 5 * TIDE + 30);
  const fits = tide.deeds.dig!.fits!;
  const ctx = game.look(life, 'tide') as Parameters<typeof fits>[2];
  for (let i = 0; i < 15 * W; i++) expect(fits(of(life), { at: `c${i}` }, ctx), String(i)).not.toContain('at=@hand');
});

test('the first line somebody dug is remembered as they dug it, and not the holes before it', () => {
  let life = spade(pass(game.begin(19), 2), 'dig', 9 * W + 9);
  const line = [5, 6, 7, 8].map((y) => y * W + 5);
  for (const i of line) life = spade(life, 'dig', i);
  expect(of(life).first).toEqual(line);
});

test('to take back what a hand has just done bores nobody, and to go on with something else does', () => {
  // Nobody has asked for it, and the hand has done it often enough to be bored.
  const life = given({ ...pass(game.begin(20), 2), tired: { 'tide.dig': 4, 'tide.heap': 4, 'tide.stone': 4 } }, (s) => { s.stone = 9 * W + 2; });
  const gain = (l: Life, next: Life) => next.ennui - l.ennui;
  const [here, there] = [9 * W + 5, 9 * W + 8];
  const dug = spade(life, 'dig', here);
  expect(gain(life, dug)).toBeGreaterThan(0);
  const back = spade(pass(dug, 5), 'heap', here);
  expect(gain(dug, back)).toBe(0);
  expect(gain(back, spade(pass(back, 5), 'dig', here))).toBe(0);
  expect(gain(back, spade(pass(back, 5), 'dig', there))).toBeGreaterThan(0);
  const moved = spade(life, 'stone', here);
  expect(gain(life, moved)).toBeGreaterThan(0);
  expect(gain(moved, spade(pass(moved, 5), 'stone', there))).toBe(0);
  // The next tide has seen neither.
  const later = pass(moved, TIDE);
  expect(gain(later, spade(later, 'stone', there))).toBeGreaterThan(0);
});

test('a shore from before that was remembered goes on as it was', () => {
  const text = readFileSync(new URL('./saves/v24-pastime-4.json', import.meta.url), 'utf8');
  const old = (JSON.parse(text) as { life: Life }).life;
  expect(old.pastimes.tide!.v).toBe(5);
  const { life } = read(text, game.pastimes);
  expect(of(life)).toEqual({ ...of(old), lately: [], firm: Array(SEA).fill(0), march: { ...of(old).march, via: -1, has: false, been: [] } });
  expect(of(spade(life, 'dig', 9 * W + 5)).lately).toEqual([`dig c${9 * W + 5}`]);
});

test('a shore from before roots held anything goes on as it was, with the letter that lies there', () => {
  const text = readFileSync(new URL('./saves/v26-pastime-4.json', import.meta.url), 'utf8');
  const old = (JSON.parse(text) as { life: Life }).life;
  expect(old.pastimes.tide!.v).toBe(6);
  const { life } = read(text, game.pastimes);
  expect(of(life)).toEqual({ ...of(old), firm: Array(SEA).fill(0), post: { ...of(old).post, ...unopened() } });
  expect(of(pass(life, 2 * TIDE)).post!.no).toBeGreaterThanOrEqual(2);
});

describe('sand over roots', () => {
  const at = 5 * W + 5;
  /** A heap of four spadefuls on dry land, the last of them put down by a hand, over roots or over nothing. */
  const heaped = (reeds: number) => spade(given(pass(game.begin(3), TIDE), (s) => {
    Object.assign(s, { stone: -1, folk: {}, rain: 999, bucket: 'ss', story: 0 });
    s.ground = s.ground.map((_, i) => (i < SEA ? base(i) : 90));
    s.ground[at] = base(at) + 180;
    s.water.fill(0);
    s.reeds.fill(0);
    s.reeds[at] = reeds;
  }), 'heap', at);

  test('holds, where sand alone slides, until a spade takes it away with the roots', () => {
    const [held, loose] = [heaped(3), heaped(0)];
    expect([isHeld(of(held), at), isHeld(of(loose), at)]).toEqual([true, false]);
    expect(held.story.counts['tide.holds']).toBe(1);
    const [stood, slid] = [held, loose].map((l) => of(pass(l, 3 * TIDE)).ground[at]! - of(l).ground[at]!);
    expect(stood).toBe(0);
    expect(slid).toBeLessThan(-60);
    const dug = of(spade(held, 'dig', at));
    expect([isHeld(dug, at), dug.bucket.at(-1)]).toEqual([false, 'r']);
  });

  test('lets go in the end, and that is said', () => {
    const late = pass(heaped(3), (HOLDS + 1) * TIDE);
    expect(isHeld(of(late), at)).toBe(false);
    expect(late.story.counts['tide.rotted']).toBe(1);
  });

  test('is foreseen under a finger, and a habit can do it with roots that it has fetched', () => {
    const bare = given(heaped(0), (s) => { s.bucket = 'ssr'; });
    expect(isHeld(would(of(bare), 'heap', [at]), at)).toBe(false);
    expect(isHeld(would(of(spade(bare, 'heap', at)), 'heap', [at]), at)).toBe(true);
    const grown = given(pass(game.begin(3), TIDE + 1), (s) => { s.reeds[9 * W + 9] = 8; s.names.push('@reeds'); s.stick = at; s.names.push('@stick'); });
    const both = { ...minded(grown, habit('turn', ['dig', '@reeds'], ['heap', '@stick'], ['heap', '@stick'])) };
    const life = given(both, (s) => { s.bucket = 'sss'; s.reeds[9 * W + 9] = 8; s.reeds[at] = 0; s.firm.fill(0); s.water[at] = 0; });
    expect(isHeld(of(pass(life, TIDE)), at)).toBe(true);
  });
});

test('whom a stroke would drive off is known before it is made', () => {
  const at = 6 * W + 5;
  const life = given(pass(game.begin(3), TIDE), (s) => { s.folk = { heron: { at, since: 0, sour: 0, name: 'Somebody', id: 0 } }; Object.assign(s, { bucket: 'sss', stone: -1, friend: null }); });
  for (const [what, i, goes] of [['dig', at + 2, true], ['heap', at - 2 * W, true], ['dig', at + 3, false], ['dig', at + 3 * W, false]] as const) {
    const s = of(life);
    expect(drives(s, would(s, what, [i]), [i]).some(({ say }) => /would leave/.test(say)), `${what} ${i}`).toBe(goes);
    expect(!of(spade(life, what, i)).folk.heron, `${what} ${i}`).toBe(goes);
  }
});

test('a finger takes in the squares it is drawn over, lets go of them on its way back, and takes no more than the bucket does', () => {
  const at = (x: number) => 9 * W + x;
  const can = (_: number, after: number) => after < 3;
  const first = drawn([], at(2), at(2), can);
  expect(first).toEqual([at(2)]);
  const far = drawn(first, at(2), at(6), can);
  expect(far).toEqual([at(2), at(3), at(4)]);
  expect(drawn(far, at(6), at(3), can)).toEqual([at(2), at(3)]);
  expect(drawn(first, at(2), at(3) + W, can)).toEqual([at(2), at(3) + W]);
});

test('the name of a place lies over nobody and over no other name, and stays where it was for as long as it can', () => {
  const [size, chart] = [20, [200, 200] as const];
  const name = (at: readonly [number, number], taken: readonly Box[], was?: number) => beside(at, [50, 10], size, taken, chart, was);
  const heron: Box = [90, 70, 20, 28];
  const free = name([100, 100], [])!;
  expect(free.way).toBe(0);
  const other = name([100, 100], [heron])!;
  expect(other.way).not.toBe(0);
  // It has gone, and the name does not hop back.
  expect(name([100, 100], [], other.way)).toEqual(other);
  expect(name([100, 100], [heron, other.box])!.way).not.toBe(other.way);
  // At the edge all of it is still on the chart, and where everything is taken it is not written.
  for (const at of [[2, 2], [198, 198], [2, 198]] as const) { const [x, y, wide, high] = name(at, [])!.box; expect(Math.min(x, y, 200 - x - wide, 200 - y - high)).toBeGreaterThanOrEqual(0); }
  expect(name([100, 100], [[0, 0, 200, 200]])).toBeUndefined();
});

test('nothing on the chart is drawn further off by a frame that comes before the last one', () => {
  expect(lapse(2000, 1000)).toBe(0);
  expect(lapse(1000, 1016)).toBeCloseTo(0.016);
  expect(lapse(0, 60_000)).toBeLessThan(1);
});

describe('whoever crosses the shore in a later life', () => {
  /** The shore of somebody who has finished it so often, a moment after the first of them have come. */
  const back = (again: number, seed = 1): Life => {
    const life = game.begin(seed);
    return pass({ ...life, finished: { tide: again }, no: 1 + again }, 20);
  };
  const column = (l: Life) => of(l).march as March;
  /** Dry level sand from the hills to the sea, with the river out of the way. */
  const flat = (l: Life, change: (s: Tide) => void = () => {}) => given(l, (s) => {
    s.ground = s.ground.map((_, i) => (i < N - W ? base(i) + 200 : 90));
    s.water.fill(0);
    change(s);
  });
  const go = (l: Life) => game.step(l, { do: 'deed', p: 'tide', key: 'march' });

  test('nobody comes in a first life, and in the second and third it is not the same', () => {
    expect(of(pass(game.begin(1), 200)).march).toBeNull();
    expect(column(back(1)).cast).toBe('boots');
    expect(column(back(2)).cast).toBe('feet');
  });

  test('they go straight on, and a spadeful in front of them turns them', () => {
    const life = go(flat(back(1)));
    const { at } = column(life);
    expect(ahead(of(life)).end).toBe('round');
    expect(ahead(of(given(life, (s) => { s.ground[at + 3 * W]! += 60; }))).way.slice(0, 4)).toEqual([at, at + W, at + 2 * W, at + 2 * W + 1]);
    expect(column(pass(life, 9)).at).toBe(at + 2 * W);
  });

  test('a habit that heaps the sand up in front of them where they are to turn sees them home', () => {
    const start = flat(back(1), (s) => { s.bucket = 'ssssss'; });
    const met = { ...start, ennui: 99, wonder: 99, firsts: { ...start.firsts, 'signal:tide.level': 0, 'deed:tide.heap': 0 } };
    const habits = [habit('level', ['heap', '@front']), { ...habit('ready'), dos: [{ p: 'tide', key: 'march', args: {} }] }];
    const written = habits.reduce<Life>((l, h) => game.step(l, { do: 'write', habit: h }), met);
    expect(written.habits).toHaveLength(2);
    const taught = pass(go(written), 80);
    expect(taught.story.counts['tide.home-boots-1']).toBe(1);
    expect(pass(go(start), 80).story.counts['tide.home-boots-1']).toBeUndefined();
  });

  test('nobody walks through a stone or a door', () => {
    const life = flat(back(1));
    const { at } = column(life);
    for (const thing of ['stone', 'door'] as const) expect(ahead(of(given(life, (s) => { s[thing] = at + 2 * W; }))).way.slice(0, 3)).toEqual([at, at + W, at + W + 1]);
  });

  test('where they would go once a hand had done something is where they go when it has', () => {
    const life = given(back(1, 3), (s) => { s.bucket = 'ssss'; s.stone = 9 * W + 9; });
    const { at } = column(life);
    for (const [what, i] of [['heap', at + 2 * W], ['dig', at + W], ['stone', at + W]] as const)
      expect(ahead(would(of(life), what, [i])), what).toEqual(ahead(of(spade(life, what, i))));
  });

  test('whoever follows the hand would come to it and wait, or stop at what is in the way', () => {
    const life = flat(back(1), (s) => { s.march!.turns = 0; s.march!.n = 1; });
    const { at } = column(life);
    const to = (i: number, change: (s: Tide) => void = () => {}) => ahead(of(given(life, (s) => { s.touched = i; s.march!.to = 2; change(s); })));
    expect(to(at + 2 * W)).toEqual({ way: [at, at + W, at + 2 * W], end: 'waits', has: false });
    expect(to(at + 2 * W, (s) => { s.stone = at + W; })).toEqual({ way: [at], end: 'stuck', has: false });
  });

  test('boots shun deep water, and bare feet dry sand', () => {
    const boots = flat(back(1));
    const deep = given(boots, (s) => { s.water[front(column(boots))] = 80; });
    expect(ahead(of(deep)).way[1]).toBe(column(boots).at + 1);
    const feet = flat(back(2));
    expect(ahead(of(feet)).end).toBe('stuck');
    expect(ahead(of(given(feet, (s) => { s.water[front(column(feet))] = 20; }))).way).toHaveLength(2);
  });

  test('from the second on they mostly have somebody to fetch, which no single stroke brings about, whatever stands on the shore', () => {
    const cells = Array.from({ length: SEA }, (_, i) => i).filter((i) => i >= W);
    const home = (s: Tide) => ahead(s).end === 'home';
    let [fetched, twice] = [0, 0];
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const start = given(flat(back(1, seed)), (s) => { Object.assign(s, { stone: 10 * W + 6, door: 9 * W + 8, bucket: 'ssssss' }); Object.assign(s.march!, { at: -1, next: 0, no: 1 + (seed % 2) }); });
      let life = start;
      while (column(life).at < 0) life = pass(life, 1);
      const s = of(life);
      const { via, at } = column(life);
      // There is not such a place on every shore.
      if (via < 0) continue;
      fetched += 1;
      const spaded = (s: Tide, by: number, c: readonly number[]) => ({ ...s, ground: s.ground.map((g, i) => (c.includes(i) ? g + by : g)) });
      const lines = cells.flatMap((i) => [1, W, W + 1, W - 1].map((step) => [0, 1, 2, 3, 4, 5].map((k) => i + k * step).filter((j, k, all) => j < SEA && (k === 0 || near(j, all[k - 1]!)))));
      const once = [...[...lines, ...cells.map((i) => [i])].filter((c) => !c.includes(at)).flatMap((c) => [60, -60].map((by) => spaded(s, by, c))), ...cells.filter((i) => i !== at).flatMap((i) => [{ ...s, stone: i }, { ...s, door: i }])];
      expect(once.filter(home).length, `${seed}`).toBe(0);
      twice += Number(once.some((then) => ahead(then).way.some((j) => j !== at && home(spaded(then, 60, [j])))));
    }
    expect(fetched).toBeGreaterThan(3);
    expect(twice).toBe(fetched);
  });

  test('whoever has been fetched goes along, and waits there again when they all begin again', () => {
    const life = go(flat(back(1), (s) => { Object.assign(s.march!, { via: s.march!.at + 3 * W, n: 5 }); }));
    const { via } = column(life);
    expect(ahead(of(life))).toMatchObject({ end: 'round', has: true });
    const got = pass(life, 12);
    expect(column(got)).toMatchObject({ n: 6, has: true, via });
    expect(got.story.counts['tide.fetched-boots']).toBe(1);
    // The boat is right there, and they do not get in without the one that waits elsewhere.
    expect(ahead(of(given(life, (s) => { s.march!.to = s.march!.at + W; s.march!.via = 7 * W + 5; }))).end).not.toBe('home');
    expect(column(pass(given(got, (s) => { s.water[column(got).at] = 200; s.ground[column(got).at] = 100; }), 4))).toMatchObject({ n: 5, has: false });
  });

  test('bare feet go on by the same water once they have fetched somebody', () => {
    // Water that five of them wade through, and small ones do not.
    const life = given(flat(back(2), (s) => { for (let y = 1; y < 15; y++) s.water[y * W + 5] = 90; }), (s) => { Object.assign(s.march!, { at: 13 * W + 5, from: 13 * W + 5, dir: 2, via: 11 * W + 5, n: 5, to: 2 * W + 5 }); });
    const { way, end } = ahead(of(life));
    expect(end).toBe('home');
    const been = [column(life).at];
    let now = go(life);
    for (let k = 0; k < 80 && column(now).at >= 0; k++) {
      now = pass(given(now, (s) => { for (let y = 1; y < 15; y++) s.water[y * W + 5] = 90; }), 1);
      if (column(now).at >= 0 && column(now).at !== been.at(-1)) been.push(column(now).at);
    }
    expect(been).toEqual(way);
    expect(now.story.counts['tide.fetched-feet']).toBe(1);
  });

  test('those nobody helps find a way of their own, and after the last of them there is something to answer', () => {
    let life = pass(back(1), 40 * TIDE);
    expect(column(life)).toMatchObject({ no: STORY, asks: true });
    life = game.step(life, { do: 'deed', p: 'tide', key: 'fold' });
    expect(column(pass(life, 9 * TIDE))).toMatchObject({ no: STORY, at: -1 });
  });

  test('none that has not been seen before comes while nobody is there', () => {
    const life = pass(game.step(back(1), { do: 'return' }), 3 * 86_400, false);
    expect(column(life).no).toBe(0);
  });
});

describe('a letter', () => {
  const at = (x: number, y: number) => y * W + x;
  const lives = (i: number) => ({ at: i, since: 0, sour: 0, name: 'Somebody', id: 0 });
  /** A river that runs straight down in the middle of a bare shore, with the heron on its left and the swan on its right, and a letter by the spring. */
  const shore = (change: Partial<Post> = {}, seed = 3): Life => {
    const life = given(pass(game.begin(seed), TIDE), (s) => {
      Object.assign(s, { story: 40, news: 99, choice: '', waits: '', glint: '', spring: 5, stone: -1, door: -1, folk: { swan: lives(at(8, 6)), beaver: lives(at(2, 9)) }, signs: 5 });
      s.ground = s.ground.map((_, i) => (i < N - W ? base(i) + (i % W === 5 ? 60 : 150) : 90));
      s.water = s.water.map((_, i) => (i % W === 5 ? 60 : 0));
      s.reeds.fill(0);
      s.post = { no: 0, at: 5, to: 'swan', via: '', shun: [], goes: null, tries: 0, next: 0, had: {}, last: 0, ...unopened(), ...change };
    });
    return life;
  };
  const send = (l: Life) => game.step(l, { do: 'deed', p: 'tide', key: 'send' });
  /** Another bed, that leads past the swan, and a bank across the first one. */
  const led = (l: Life) => given(l, (s) => {
    for (const i of [at(5, 5), at(6, 5), ...Array.from({ length: 10 }, (_, y) => at(7, 5 + y))]) { s.ground[i] = base(i) - 40; s.water[i] = 60; }
    s.ground[at(5, 6)] = base(at(5, 6)) + 150;
  });

  test('goes where the ground leads it, which is said beforehand, and one that goes astray lies there again', () => {
    expect(carried(of(shore())).end).toBe('sea');
    const lost = pass(send(shore()), 14);
    expect(lost.story.counts['tide.post-out']).toBe(1);
    expect(of(lost).post).toMatchObject({ no: 0, at: 5, goes: null, tries: 1 });
    expect(carried(of(led(shore()))).end).toBe('there');
    const got = pass(send(led(shore())), 14);
    expect(got.story.counts['tide.post-swan-1']).toBe(1);
    expect(of(got).post).toMatchObject({ no: 1, at: -1 });
  });

  test('is read by whoever is not to see it, and is not there before it has been to whoever is to have it first', () => {
    const near = (change: Partial<Post>) => given(led(shore(change)), (s) => { s.folk.beaver = lives(at(4, 3)); });
    expect(carried(of(near({ shun: ['beaver'] })))).toMatchObject({ end: 'read', by: 'beaver' });
    expect(pass(send(near({ shun: ['beaver'] })), 14).story.counts['tide.post-read']).toBe(1);
    expect(carried(of(near({ via: 'beaver' }))).end).toBe('there');
    expect(carried(of(led(shore({ via: 'beaver' }))))).toMatchObject({ end: 'missed', by: 'beaver' });
  });

  test('asks for nothing that is so already, and never for what cannot be done', () => {
    for (let seed = 1; seed < 12; seed++) for (let no = 0; no < LETTERS; no++) {
      const life = pass(given(shore({ no, at: -1 }, seed), (s) => { Object.assign(s.folk, { crab: lives(at(9, 12)), otter: lives(at(5, 11)) }); }), 1);
      const { post } = of(life);
      expect(post!.at).toBeGreaterThanOrEqual(0);
      if (no < LETTERS - 1) expect(carried(of(life)).end, `${seed} ${no}`).not.toBe('there');
      else expect(post).toMatchObject({ to: 'sea', shun: ['crab', 'swan', 'beaver', 'otter'].slice(0, post!.shun.length) });
    }
  });

  test('is let go by a habit that waits until it would get there', () => {
    const waits = (l: Life) => game.step({ ...l, ennui: 999, wonder: 999, firsts: { ...l.firsts, 'sense:tide.arrives': 0, 'deed:tide.send': 0, 'signal:tide.posted': 0, 'signal:tide.turn': 0 } }, { do: 'write', habit: { name: 'x', when: { p: 'tide', key: 'turn' }, ifs: [{ p: 'tide', key: 'arrives', op: 'is', v: 'yes' }], dos: [{ p: 'tide', key: 'send', args: {} }] } });
    expect(waits(shore()).habits).toHaveLength(1);
    expect(of(pass(waits(shore()), TIDE + 20)).post).toMatchObject({ no: 0, tries: 0 });
    expect(of(pass(waits(led(shore())), TIDE + 20)).post!.no).toBe(1);
  });

  test('of the story waits for somebody to be there, and any other goes by itself', () => {
    const away = (no: number) => of(pass(shore({ no, next: 0 }), 86_400, false)).post!;
    expect(away(2)).toMatchObject({ no: 2, goes: null, tries: 0 });
    expect(away(LETTERS).last).not.toBe(0);
  });

  test('for the sea gets there past nobody, and is the last of the story', () => {
    const lost = pass(send(shore({ no: LETTERS - 1, to: 'sea', shun: ['swan', 'beaver'] })), 14);
    expect(lost.story.counts['tide.post-sea']).toBe(1);
    expect(of(lost).post!.no).toBe(LETTERS);
    // Whoever is not to see it stands in the way, and it waits for another one for as long as that takes.
    let life = led(shore({ no: LETTERS - 1, to: 'sea', shun: ['swan'] }));
    for (let n = 0; n < 5; n++) life = pass(send(life), 14);
    expect(life.story.counts['tide.post-read']).toBe(5);
    expect(of(life).post).toMatchObject({ no: LETTERS - 1, to: 'sea', at: of(life).spring });
  });

  test('is for somebody else once whom it was for has gone, and asks for less once it has gone wrong three times', () => {
    const gone = pass(given(shore(), (s) => { delete s.folk.swan; }), 1);
    expect(gone.story.counts['tide.post-gone']).toBe(1);
    expect(of(gone).post).toMatchObject({ to: 'beaver', at: 5, tries: 0 });
    expect(of(pass(given(shore(), (s) => { s.folk = {}; }), 1)).post!.at).toBe(-1);
    let life = shore({ no: 4, to: 'swan', via: 'beaver' });
    for (let n = 0; n < 3; n++) life = pass(send(life), 14);
    expect(life.story.counts['tide.post-minds']).toBe(1);
    expect(of(life).post).toMatchObject({ to: 'swan', via: '', shun: [], tries: 3 });
  });

  describe('that the river is not to know of', () => {
    /** The first parcel lies there, for the swan, past the beaver. */
    const parcel = (change: Partial<Post> = {}) => given(shore({ no: LETTERS, story: true, ...change }), (s) => { s.post!.bed = [...s.ground]; });
    const across = (l: Life, reeds: number) => given(l, (s) => { s.reeds[at(5, 5)] = reeds; s.bucket = 'ssss'; });

    test('goes straight through sand, round what holds, and into a hole', () => {
      const { way } = carried(of(parcel()));
      expect(way).toContain(at(5, 5));
      const loose = [1, 2, 3, 4].reduce((l) => spade(l, 'heap', at(5, 5)), across(parcel(), 0));
      expect(carried(of(loose)).way).toEqual(way);
      expect(carried(of(spade(across(parcel(), 3), 'heap', at(5, 5)))).way).not.toContain(at(5, 5));
      expect(carried(of(given(parcel(), (s) => { s.stone = at(5, 5); }))).way).not.toContain(at(5, 5));
      expect(carried(of(led(parcel()))).way).toContain(at(7, 5));
      // The same sand turns a letter.
      expect(carried(of(given(loose, (s) => { s.post!.bed = []; }))).way).not.toContain(at(5, 5));
      expect(pass(send(loose), 14).story.counts['tide.post-through']).toBe(1);
    });

    test('is about something else each time, one after the other, and only where somebody is there', () => {
      let life = given(parcel(), (s) => { s.post = { ...s.post!, at: -1, story: false, bed: [], next: 0 }; });
      expect(of(pass(life, 9 * TIDE, false)).post).toMatchObject({ part: 0 });
      const heard: string[] = [];
      for (let k = 0; k < PARCELS.length; k++) {
        for (let n = 0; n < 99 && !of(life).post!.story; n++) life = pass(given(life, (s) => Object.assign(s, { choice: '', waits: '' })), 2);
        expect(of(life).post).toMatchObject({ part: k, story: true });
        if (k !== 6) expect(carried(of(life)).end, `${k}`).not.toBe('there');
        life = pass(given(life, (s) => { s.post!.goes = { way: [s.spring], end: 'there' }; }), 2);
        heard.push(...Object.keys(life.story.counts).filter((x) => /opened/.test(x) && !heard.includes(x)));
      }
      expect(heard).toEqual(PARCELS.map((_, k) => `tide.opened-${k + 1}`));
      // The river has a place of its own then, and is never further from it than a step.
      const { home } = of(life).post!;
      const been = Array.from({ length: 12 }, () => { life = pass(life, 10 * TIDE); return Math.abs(of(life).spring - home); });
      expect([...new Set(been)].sort()).toEqual([0, 1]);
    });

    test('asks nothing of the one it is meant for where somebody else is to pass it on, and says so of whoever is away', () => {
      for (let seed = 1; seed < 9; seed++) for (const part of [0, 3, 5]) {
        const { post } = of(pass(given(shore({ no: LETTERS, at: -1, part }, seed), (s) => { Object.assign(s.folk, { crab: lives(at(9, 12)), otter: lives(at(4, 11)) }); }), 1));
        if (post!.meant !== '') expect([post!.via, ...post!.shun], `${seed} ${part}`).not.toContain(post!.meant);
      }
      const read = (d: Record<string, string | number>) => tide.tales['opened-2']!.say[0]!(d);
      expect(read({ to: 'the crab', meant: 'the heron', away: 1 })).toMatch(/^The crab has sent for the heron, .*The heron has stood in it/);
      expect(read({ to: 'the crab', meant: 'the heron' })).toMatch(/^How wide/);
    });

    test('takes more than one thing that holds wherever two of them will do', () => {
      const held = (s: Tide, ...cells: number[]) => ({ ...s, firm: s.firm.map((n, i) => (cells.includes(i) ? 9 : n)) });
      const gets = (s: Tide) => carried(s).end === 'there';
      let twice = 0;
      for (let seed = 1; seed < 9; seed++) {
        const s = of(pass(given(shore({ no: LETTERS, at: -1 }, seed), (s) => { Object.assign(s.folk, { crab: lives(at(9, 12)), otter: lives(at(4, 11)) }); }), 1));
        expect(gets(s), `${seed}`).toBe(false);
        const { way } = carried(s);
        if (way.some((i) => gets(held(s, i)))) continue;
        twice += Number(way.some((i) => carried(held(s, i)).way.some((j) => gets(held(s, i, j)))));
      }
      expect(twice).toBeGreaterThan(4);
    });

    test('is waited for by those whom it is about, and the river opens an eye when it has gone wrong three times', () => {
      const life = parcel({ to: 'beaver', via: '' });
      expect(of(pass(given(life, (s) => { s.reeds[at(9, 9)] = 8; s.t = 3 * TIDE - 1; }), 2)).folk.beaver!.at).toBe(at(2, 9));
      let lost = life;
      for (let n = 0; n < 3; n++) lost = pass(send(lost), 14);
      expect(lost.story.counts['tide.post-peeks']).toBe(1);
      expect(of(lost).post).toMatchObject({ story: true, part: 0, bed: [], to: 'beaver' });
    });
  });

  test('is never to go uphill, whoever moves about while it lies there', () => {
    const asks = (change: Partial<Post>, beaver: number) => of(pass(given(shore({ no: 5, ...change }), (s) => { s.folk.beaver!.at = beaver; s.t = 3 * TIDE - 1; }), 1)).post!;
    // Low water is when they move. The beaver may do so in that very moment.
    const turned = asks({ to: 'swan', via: 'beaver' }, at(2, 14));
    expect(turned.to === 'beaver' ? turned.via : turned.to).toBe('swan');
    // And nobody gets past a heron that stands right before the spring.
    const shut = given(shore({ no: 5, to: 'swan', shun: ['heron'] }), (s) => { s.folk.heron = lives(at(5, 2)); s.t = 3 * TIDE - 1; });
    expect(of(pass(shut, 1)).post).toMatchObject({ to: 'swan', shun: [] });
  });

  test('comes to a shore from before there were any', () => {
    const all = createGame(pastimes, twists, rooms);
    const old = read(readFileSync(new URL('./saves/v6-three-finished.json', import.meta.url), 'utf8'), all.pastimes).life;
    expect(of(old).post).toBeUndefined();
    let life = given(old, (s) => { s.folk = { heron: lives(at(3, 4)), swan: lives(at(8, 10)) }; s.march = null; });
    for (let k = 0; k < 30 && (of(life).post?.at ?? -1) < 0; k++) life = all.step(given(life, (s) => { Object.assign(s, { choice: '', waits: '' }); }), { do: 'pass', to: life.now + 2, here: true, at: 'tide' });
    expect(of(life).post!.at).toBe(of(life).spring);
  });
});

test('what has been heaped up under a nest does not slide away, until somebody digs there', () => {
  const at = 9 * W + 5;
  const life = given(pass(game.begin(3), TIDE), (s) => { s.stone = -1; s.folk = { swan: { at, since: 1, sour: 0, name: 'Somebody', id: 0 } }; s.ground[at] = s.ground[at]! + 200; s.water.fill(0); s.rain = 999; });
  const high = of(life).ground[at]!;
  expect(of(pass(life, 2 * TIDE)).ground[at]).toBe(high);
  expect(of(pass(given(life, (s) => { delete s.folk.swan; }), 2 * TIDE)).ground[at]).toBeLessThan(high - 30);
  expect(of(spade(given(life, (s) => { s.bucket = ''; }), 'dig', at)).ground[at]).toBeLessThan(high);
});

test('a habit begins with what shows in the mud already', () => {
  const life = given(pass(game.begin(3), TIDE + 10), (s) => Object.assign(s, { glint: 'shoe', lies: 9 * W + 3, waits: '' }));
  const dug = pass(minded(life, habit('glint', ['dig', '@it'])), 2);
  expect(dug.habits[0]!.done).toBeGreaterThan(0);
});
