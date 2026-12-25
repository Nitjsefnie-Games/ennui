import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Args, Habit, Life } from '../src/core/types.ts';
import { fight, KEEPS, type Act, type Check, type Keep, type Order, type Post, type Told } from '../src/pastimes/skirmish/fight.ts';
import { isKeep, isSeen, KEEP_NAME, KEEP_RULE, keepOf, keptOn, twoIn } from '../src/pastimes/skirmish/keeps.ts';
import { askable } from '../src/pastimes/skirmish/pair.ts';
import { lastWord, unless, would } from '../src/pastimes/skirmish/reckon.ts';
import { against, clanOf, lastOf, nightArg, skirmish, willful, type Skirmish } from '../src/pastimes/skirmish/rules.ts';
import { onestep } from '../src/pastimes/skirmish/study.ts';
import { pastimes } from '../src/pastimes/index.ts';

const game = createGame(pastimes.filter((p) => p.id === 'skirmish'));
const of = (life: Life) => life.pastimes.skirmish!.s as Skirmish;
const saved = readFileSync(new URL('./saves/v23-pastime-5.json', import.meta.url), 'utf8');
const but = (life: Life, change: (s: Skirmish, life: Life) => void): Life => { const next = structuredClone(life); change(of(next), next); return next; };
const at = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds, here: true, at: 'skirmish' });
const deed = (life: Life, key: string, args: Args = {}) => {
  const next = game.step(life, { do: 'deed', p: 'skirmish', key, args });
  expect(next, key).not.toBe(life);
  return next;
};

const order = (check: Check, then: Act, otherwise: Act = 'wait'): Order => ({ if: check, do: then, else: otherwise });
const post = (x: number, y: number, o: Order): Post => ({ x, y, order: o, bent: '', shoes: 2 });
const [walks, waits] = [order('always', 'step'), order('always', 'wait')];
function met(what: Keep, x: number, y: number, ours: Post[], theirs: Post[]) {
  const told: Told = { turns: [], frames: [] };
  const result = fight(ours, theirs, false, told, { what, x, y });
  return { result, turns: told.turns, all: told.frames, acts: (i: number) => told.turns.filter((t) => t.who === i).map((t) => t.act) };
}

test('nobody gets past a planted boot, and no shoe does', () => {
  expect(met('plant', 2, 4, [], [post(2, 0, walks)]).result.held).toBe(true);
  expect(met('plant', 2, 4, [], [post(2, 0, order('always', 'throw'))]).result.held).toBe(true);
  expect(fight([], [post(2, 0, walks)]).held).toBe(false);
});
test('whoever stands beside the soup has two helpings, and then goes on', () => {
  const { acts, result } = met('soup', 2, 3, [post(3, 3, waits)], [post(2, 0, walks)]);
  expect(acts(0).slice(0, 3)).toEqual(['eats', 'eats', 'wait']);
  expect(acts(1).filter((x) => x === 'eats')).toHaveLength(2);
  expect(result.held).toBe(false);
});
test('whoever comes near the roast goes there first', () => {
  const { all } = met('roast', 2, 3, [], [post(1, 0, walks)]);
  expect(all.some((f) => f[0]!.x === 2 && f[0]!.y < 3)).toBe(true);
});
test('a doll is one of ours to theirs, until it lies there', () => {
  const { turns, all } = met('doll', 1, 2, [], [post(1, 1, order('before', 'shove', 'step'))]);
  expect(turns[0]).toMatchObject({ act: 'shove', fate: 'toppled', kept: true });
  expect(all[4]![0]).toMatchObject({ x: 1, y: 2 });
});
test('when somebody walks into the bell all of ours get up, and it can be asked for on a card', () => {
  const { all, turns } = met('bell', 2, 3, [post(0, 3, order('always', 'shove')), post(4, 5, order('rung', 'hold'))], [post(2, 1, walks)]);
  // Whoever has shoved the air lies there until it rings.
  expect(all[2]![0]!.down).toBeGreaterThan(0);
  expect(all[4]![0]!.down).toBe(0);
  expect(turns.filter((t) => t.who === 1 && t.act === 'hold').length).toBeGreaterThan(0);
  expect(turns.find((t) => t.who === 1 && t.beat === 1)!.act).toBe('wait');
});
test('everybody falls over the shoelace once, wherever in that row they come', () => {
  const { all } = met('laces', 0, 3, [], [post(4, 1, walks), post(1, 2, walks)]);
  expect(all.map((f) => f[0]!.down > 0).filter((x, i, a) => x && !a[i - 1])).toHaveLength(1);
  expect(all.some((f) => f[1]!.down > 0 && f[1]!.y === 3)).toBe(true);
});
test('whoever steps on the doormat wipes their feet, and whoever is shoved there is gone', () => {
  const { acts, all } = met('mat', 1, 3, [post(1, 4, order('before', 'shove'))], [post(1, 1, walks)]);
  expect(acts(1)).not.toContain('wipes');
  expect(all.at(-1)![1]!.gone).toBe(true);
  expect(met('mat', 1, 3, [], [post(1, 1, walks)]).acts(0).slice(0, 3)).toEqual(['step', 'step', 'wipes']);
  // Whoever is standing on it already is not shoved out by what goes on elsewhere, and is by whoever stands before them.
  const beside = met('mat', 1, 3, [post(3, 4, order('before', 'shove'))], [post(1, 1, walks), post(3, 3, waits)]);
  expect(beside.turns.some((t) => t.act === 'shove' && t.fate === 'moved')).toBe(true);
  expect(beside.all.every((f) => !f[1]!.gone)).toBe(true);
});
test('whoever stands beside the roundabout is taken three places round', () => {
  const { all, acts } = met('round', 1, 3, [], [post(1, 1, walks)]);
  expect(acts(0).filter((x) => x === 'rides')).toHaveLength(3);
  expect(all.filter((_, i) => i % 2 === 0).slice(1, 5).map(([f]) => `${f!.x}${f!.y}`)).toEqual(['12', '23', '14', '03']);
});
test('the first of theirs to reach the night light goes home with it, and the next one goes on', () => {
  const { all, result } = met('lamp', 2, 3, [], [post(2, 1, walks), post(2, 0, walks)]);
  expect(all.at(-1)![0]!.gone).toBe(true);
  expect(result).toMatchObject({ held: false, by: 1 });
});
test('whoever comes to the feather bed sleeps until somebody helps them up', () => {
  const { all } = met('bed', 1, 3, [], [post(1, 1, walks)]);
  expect(all.at(-1)![0]).toMatchObject({ x: 1, y: 3 });
  const helped = met('bed', 1, 3, [], [post(1, 1, walks), post(0, 2, order('down', 'help', 'step'))]);
  expect(helped.all.at(-1)![0]!.y).toBeGreaterThan(3);
});
test('without anything on the cloth a fight is what it was', () => {
  const [ours, theirs] = [[post(2, 4, order('before', 'shove'))], [post(2, 0, walks), post(1, 1, order('before', 'shove', 'step'))]];
  expect(fight(ours, theirs, false, undefined, undefined)).toEqual(fight(ours, theirs));
});

/** The story is over, and somebody is on the page. */
const over = (): Life => {
  const life = but(read(saved, game.pastimes).life, (s, l) => {
    Object.assign(s, { step: 99, relit: false, look: false, offer: null, phase: 'quiet', until: l.now, recent: [true], latest: '', rush: [], reader: true });
    s.clans = s.clans.filter((c) => c.banner !== 'light' && c.banner !== 'match');
    for (const c of s.clans) for (const f of [...c.line, ...(c.past?.theirs ?? [])]) f.read = true;
    l.habits = [];
  });
  life.pastimes.skirmish!.folded = true;
  life.at = 'skirmish';
  return life;
};
/** The first time that two come as one. */
function both(): Life {
  let life = over();
  for (let i = 0; i < 60 && !(of(life).banner === 'both' && of(life).phase === 'edge'); i++) life = at(but(life, (s) => { s.recent[0] = true; s.latest = ''; }), 5);
  expect(of(life).banner).toBe('both');
  return life;
}
/** One change of a word or a place that keeps them out. */
function answer(life: Life): Life {
  const s = of(life);
  const { line } = clanOf(s, 'both')!;
  const past = { ...lastOf(s) ?? s.clans.find((c) => c.past)!.past!, banner: 'both' as const, theirs: line, far: false, now: undefined };
  delete (past as { now?: number }).now;
  const way = [...onestep(s, s.line, (i) => !willful(s.people[i]!))].find((l) => against(s, past, l));
  expect(way).toBeDefined();
  return but(life, (x, l) => { x.line = structuredClone(way!); x.mine = null; x.hand = l.now; x.asks = false; });
}

test('two who came as one and were sent home leave something, once, and it is made of both', () => {
  const life = both();
  const two = twoIn(clanOf(of(life), 'both')!.line);
  const many = of(life).people.length;
  let next = deed(answer(life), 'come');
  while (of(next).phase === 'fight') next = at(next, 1);
  const s = of(next);
  expect(clanOf(s, 'both')!.past!.result.held).toBe(true);
  const what = keepOf(two[0]!, two[1]!);
  expect(s.people.slice(many)).toEqual([{ name: KEEP_NAME[what], trait: what, rested: false }]);
  expect(s.line).toHaveLength(s.people.length);
  // It is by the wall, and nobody has to have it.
  expect(keptOn(s.people, s.line)).toBeUndefined();
  // Those two have left what they had to leave, and others can be asked once that has been on the cloth for a visit.
  expect(askable(s)).toEqual([]);
  const visit = (on: boolean) => but(next, (x) => {
    const { past } = x.clans.find((c) => c.past && c.banner !== 'both')!;
    Object.assign(past!, { id: x.raids + 1, people: structuredClone(x.people), ours: x.line.map((p) => ({ ...p })) });
    past!.ours.at(-1)!.on = on;
  });
  expect(askable(of(visit(false)))).toEqual([]);
  const later = visit(true);
  const pairs = askable(of(later));
  expect(pairs.length).toBeGreaterThan(0);
  expect(pairs.map(([a, b]) => keepOf(a, b))).not.toContain(what);
  const [a, b] = pairs[0]!;
  const asked = deed(but(later, (x) => { x.phase = 'quiet'; }), 'two', { pair: `${a}+${b}` });
  expect(of(asked)).toMatchObject({ phase: 'edge', banner: 'both' });
  expect(twoIn(clanOf(of(asked), 'both')!.line).sort()).toEqual([a, b].sort());
});

const things = (...all: Keep[]): Life => but(over(), (s) => {
  for (const what of all) {
    s.people.push({ name: KEEP_NAME[what], trait: what, rested: false });
    s.line.push({ on: false, x: 2, y: 3, order: { if: 'always', do: 'wait', else: 'wait' } });
  }
});
test('there is room for one of them, it is told nothing, and a night that is called leaves it where it is', () => {
  let life = things('soup', 'bell');
  const n = of(life).people.length;
  const [soup, bell] = [`s${n - 2}`, `s${n - 1}`];
  const free = [0, 4].flatMap((x) => [3, 4, 5].map((y) => `c${x}${y}`)).filter((c) => !of(life).line.some((p) => p.on && `c${p.x}${p.y}` === c));
  life = deed(life, 'place', { who: soup, to: free[0]! });
  expect(keptOn(of(life).people, of(life).line)?.what).toBe('soup');
  life = deed(life, 'place', { who: bell, to: free[1]! });
  expect(keptOn(of(life).people, of(life).line)).toMatchObject({ what: 'bell' });
  expect(of(life).line.filter((p, i) => p.on && isKeep(of(life).people[i]!.trait))).toHaveLength(1);
  expect(game.step(life, { do: 'deed', p: 'skirmish', key: 'tell', args: { who: bell, what: 'do:shove' } })).toBe(life);
  const night = of(life).nights.find((x) => x.line.some((p, i) => p.on && of(life).line[i]!.x !== p.x))!;
  const then = deed(life, 'stand', { as: nightArg(night) });
  expect(keptOn(of(then).people, of(then).line)?.what).toBe('bell');
  expect(of(deed(then, 'place', { who: bell, to: 'wall' })).line.at(-1)!.on).toBe(false);
});
test('each of them has a name, a rule and a tale, and goes on through a night and a save', () => {
  for (const what of KEEPS) {
    expect(KEEP_RULE[what]).toMatch(/\.$/);
    for (const kind of [`left-${what}`, `found-keep-${what}`]) expect(skirmish.tales[kind], kind).toBeDefined();
    const life = but(things(what), (s) => { Object.assign(s.line.at(-1)!, { on: true, x: 0, y: 5 }); });
    const later = read(write({ wall: 0, life: game.step(life, { do: 'pass', to: life.now + 40_000 }) }), game.pastimes).life;
    expect(of(later).people.map((p) => p.trait)).toContain(what);
  }
});

test('what has been left is nobody: not whoever stands before the candle, nor anybody who goes along into another life', () => {
  const life = but(things('mat'), (s) => {
    for (const p of s.line) if (p.on && p.x === 2) p.on = false;
    Object.assign(s.line[0]!, { on: true, x: 2, y: 3 });
    Object.assign(s.line.at(-1)!, { on: true, x: 2, y: 4 });
    s.nights = [{ ...s.nights[0]!, line: structuredClone(s.line) }];
  });
  expect(skirmish.deeds.tell!.touches!(of(life), { who: '@middle', what: 'do:shove' }, game.look(life, 'skirmish'))).toMatchObject([{ what: 's0' }]);
  const night = skirmish.memories!.offer(of(life)).find((x) => x.key.startsWith('n'))!;
  const { line } = night.data as { line: Skirmish['line'] };
  expect(line.map((p) => p.on)).toEqual(of(life).line.map((p, i) => p.on && !isKeep(of(life).people[i]!.trait)));
});
test('what is told of it the first time is what has happened', () => {
  const { turns } = met('soup', 2, 3, [post(3, 3, waits)], [post(4, 0, waits)]);
  const [ours, theirs] = [turns.find((t) => t.kept)!, met('soup', 2, 3, [], [post(2, 0, walks)]).turns.find((t) => t.kept)!];
  expect([isSeen('soup', ours, false), isSeen('soup', theirs, true)]).toEqual([false, true]);
  // Whoever is shoved off the doormat has not wiped their feet.
  const shoved = met('mat', 1, 3, [post(1, 4, order('before', 'shove'))], [post(1, 1, walks)]).turns.filter((t) => t.kept);
  expect(shoved.length).toBeGreaterThan(0);
  expect(shoved.some((t) => isSeen('mat', t, t.who > 0))).toBe(false);
});

const habit = (id: number, key: string, dos: Habit['dos'], ifs: Habit['ifs'] = []): Habit => ({ id, name: `Habit ${id}`, on: true, made: 0, when: { p: 'skirmish', key }, ifs, dos, wear: [...ifs, ...dos].map(() => ({ n: 0, base: 0, now: 0 })), heard: 0, done: 0, calls: [] });
const does = (key: string, args: Args = {}) => ({ p: 'skirmish', key, args });
test('what they ask waits for a hand, and no habit answers it before that has been there', () => {
  const life = but(both(), (_, l) => { l.habits = [habit(1, 'edge', [does('stand', { as: '@last' }), does('come')])]; });
  expect(of(life).asks).toBe(true);
  expect(of(at(life, 60)).line).toEqual(of(life).line);
  expect(of(at(life, 240))).toMatchObject({ phase: 'edge', banner: 'both', asks: true });
  // Whoever turns to another page has not said that it is to wait for ever.
  const away = game.step(life, { do: 'pass', to: life.now + 700, here: true, at: 'elsewhere' });
  expect(of(away).raids).toBeGreaterThan(of(life).raids);
  const seen = deed(life, 'come');
  expect(of(seen).asks).toBe(false);
  expect(of(at(seen, 30)).raids).toBeGreaterThan(of(life).raids);
});

test('a habit that lets them come does not shut out those after it, and the last to have everybody stand somewhere has the last word', () => {
  const start = but(over(), (s) => { s.clans = s.clans.filter((c) => c.past && c.banner !== 'both'); s.mine = null; });
  const { nights } = of(start);
  const [a, b] = [nights[0]!, nights.find((n) => JSON.stringify(n.line) !== JSON.stringify(nights[0]!.line))!];
  const life = but(start, (_, l) => {
    l.habits = [habit(1, 'edge', [does('stand', { as: nightArg(a) }), does('come')]), habit(2, 'edge', [does('stand', { as: nightArg(b) })])];
  });
  let next = life;
  while (of(next).raids === of(life).raids) next = at(next, 1);
  const stood = lastOf(of(next))!;
  b.line.forEach((p, i) => { if (p.on) expect(stood.ours[i]).toMatchObject({ x: p.x, y: p.y, order: p.order }); });
  // What was overruled has never been seen, so nobody gets to know it.
  expect(Object.keys(of(next).uses)).toContain(nightArg(b));
  expect(Object.keys(of(next).uses)).not.toContain(nightArg(a));
  const past = of(life).clans.find((c) => c.past)!.past!;
  expect(would(life, past)).toMatchObject({ who: { id: 2 }, many: 2 });
  // Whoever tells one of them something after that has it.
  const third = but(life, (_, l) => { l.habits.push(habit(3, 'edge', [does('place', { who: 's1', to: 'c03' })])); });
  expect(would(third, past)).toMatchObject({ who: { id: 3 }, many: 3 });
  const other = but(life, (s) => { s.line[0] = { ...s.line[0]!, on: false }; });
  expect(unless(other, past)).toContain('“Habit 2” has the last word');
  // Whoever only looks at that flag is told as well, whatever a hand has done just now.
  const looked = deed(other, 'plan', { of: past.banner });
  expect(lastWord(looked, past)).toBe('“Habit 2” has the last word of two.');
  expect(lastWord(but(looked, (_, l) => { l.habits.shift(); }), past)).toBe('');
  // One alone has nobody to have the last word against.
  expect(unless(but(other, (_, l) => { l.habits.shift(); }), past)).not.toContain('last word');
});

test('every field is there from the first day, and stays, also in a save from before that', () => {
  const fields = (life: Life) => Object.keys(of(life)).sort();
  const fresh = fields(game.begin(3));
  expect(fresh).toEqual(expect.arrayContaining(['asks', 'held', 'idle', 'lost', 'mine', 'plan', 'wished', 'wishes']));
  const { life } = read(saved, game.pastimes);
  expect(fields(life)).toEqual(fresh);
  expect(of(life)).toMatchObject({ lost: 0, idle: false, plan: null, wishes: null, wished: null, asks: false });
  expect(of(life).people.every((p) => p.rested === false)).toBe(true);
  // What there was is kept: a plan, a line-up that held, somebody who had slept in.
  const file = JSON.parse(saved) as { life: Life };
  const old = file.life.pastimes.skirmish!;
  old.v = 6;
  Object.assign(old.s as object, { plan: 'onion', lost: 3, wished: 2, held: of(life).line, uses: { 'n1:one': { n: 331, at: 9 }, 'n2:other': { n: 66, at: 9 }, '+flip': { n: 4, at: 9 } } });
  (old.s as Skirmish).clans[0]!.card = 'n2:other';
  (old.s as { people: { rested?: true }[] }).people[0]!.rested = true;
  const six = read(JSON.stringify(file), game.pastimes).life;
  expect(of(six)).toMatchObject({ plan: 'onion', lost: 3, wished: 2, held: of(life).line, idle: false });
  // A card that was overruled each time was counted all the same.
  expect(of(six).uses).toEqual({ 'n2:other': { n: 66, at: 9 }, '+flip': { n: 4, at: 9 } });
  expect(of(six).people.map((p) => p.rested).slice(0, 2)).toEqual([true, false]);
  expect(fields(at(game.step(life, { do: 'pass', to: life.now + 86_400 }), 600))).toEqual(fresh);
});
