import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { fareOf } from '../src/core/again.ts';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Ctx, Life } from '../src/core/types.ts';
import { askerOf, crafts, FINDINGS, goatGone, hamlet, HELD, listening, outlook, PLACE_SAY, POST, READING, rooted, soilGoes, stoneOf, tellable, WALK, wanting, whyNot, wise, type Hamlet, type Person, type Place } from '../src/pastimes/hamlet/rules.ts';
import { goes } from '../src/pastimes/hamlet/bucket.ts';
import { whose } from '../src/pastimes/hamlet/whose.ts';
import { hamletView, purpose } from '../src/pastimes/hamlet/view.ts';
import { questions } from '../src/pastimes/hamlet/questions.ts';
import { shortAt } from '../src/pastimes/hamlet/short.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { Reasons } from '../src/ui/why.ts';

const game = createGame([hamlet as unknown as (typeof pastimes)[number]]);
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const pass = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds });
const watch = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds, here: true });
const news = (life: Life) => Object.keys(life.firsts).filter((k) => /^(rule|place):/.test(k)).length;

/** A hand that puts everyone where they wish to be, once a day. */
function tended(life: Life, days: number): Life {
  for (let i = 0; i < days; i++) {
    life = pass(life, 20);
    for (const p of village(life).people) life = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p.id}`, to: p.wish } });
  }
  return life;
}

test('nothing new is shown to nobody: it waits, whoever has it lives until it is seen, and only one thing waits', () => {
  const left = tended(game.begin(4), 12);
  const back = pass(left, 40_000);
  const s = village(back);
  expect(s.waits).not.toBe('');
  expect(news(back)).toBeLessThanOrEqual(news(left) + 1);
  expect(village(pass(back, 40_000)).story).toBe(s.story);
  if (s.holder) expect(s.people.some((p) => p.id === s.holder)).toBe(true);
  const seen = game.step(back, { do: 'deed', p: 'hamlet', key: 'see' });
  expect(village(seen).waits).toBe('');
  expect(Object.keys(seen.firsts).length).toBeGreaterThan(Object.keys(back.firsts).length);
});

test('whoever only watches is shown what is new, and the story goes on for them', () => {
  const left = tended(game.begin(4), 10);
  // What a day brings is there to be seen on that day.
  let seen = left;
  for (let i = 0; i < 40; i++) {
    seen = watch(seen, 20);
    expect(village(seen).waits).toBe('');
  }
  const s = village(seen);
  expect(s.story).toBe(village(left).story + 40);
});

test('two crafts standing in one place become a custom', () => {
  const life = tended(game.begin(4), 45);
  const s = village(life);
  const [a, b] = s.people.filter((p) => p.trait !== 'goat' && s.day - p.born >= 4);
  s.customs = [];
  s.waits = '';
  s.story = 50;
  s.lastFind = 0;
  // Nothing else is found meanwhile.
  s.found = Object.fromEntries(FINDINGS.map((f) => [f.craft, 1]));
  for (const p of s.people) p.knows = 0;
  // Two who get on, so that no fight comes between them.
  [a!.love, b!.love, a!.hate, b!.hate] = [b!.id, a!.id, 0, 0];
  Object.assign(a!, { knows: 1, at: 'watch', till: s.day + 20, sulks: false, hurt: 0, ill: 0 });
  Object.assign(b!, { knows: 2, at: 'field', till: s.day + 20, sulks: false, hurt: 0, ill: 0 });
  expect(village(watch(life, 100)).customs).toEqual([]);
  b!.at = 'watch';
  expect(village(watch(life, 100)).customs).toEqual(['lantern']);
});

test('a village from before this version goes on from its own day', () => {
  const { life } = read(readFileSync(new URL('./saves/v2-pastime-2.json', import.meta.url), 'utf8'), createGame(pastimes).pastimes);
  expect(village(life).story).toBe(village(life).day);
  expect(village(life).people.length).toBe(10);
});

/** A village as the save from the last version left it, with nothing waiting and a hand here at this moment. */
function settled(): Life {
  const { life } = read(readFileSync(new URL('./saves/v2-something-waiting.json', import.meta.url), 'utf8'), createGame(pastimes).pastimes);
  delete life.pastimes.ember;
  life.deal = ['hamlet'];
  Object.assign(village(life), { waits: '', holder: 0, hand: life.now, news: village(life).story });
  return life;
}

test('what waited in a village from the last version can still be seen', () => {
  const { life } = read(readFileSync(new URL('./saves/v2-something-waiting.json', import.meta.url), 'utf8'), createGame(pastimes).pastimes);
  expect(village(life).waits).not.toBe('');
  const seen = createGame(pastimes).step(life, { do: 'deed', p: 'hamlet', key: 'see' });
  expect(village(seen).waits).toBe('');
});

test('the one who comes back asks for the last thing only while somebody looks, and lives until they are let go', () => {
  const life = settled();
  const s = village(life);
  const p = s.people.find((x) => x.trait !== 'goat' && s.day - x.born >= 4)!;
  Object.assign(p, { name: s.soul, trait: 'looks', at: 'field', wish: 'field', till: s.day + 1, hurt: 0, ill: 0 });
  Object.assign(s.memory, { lives: 3, granted: 2, due: 0, asking: true });
  s.hand = life.now - 60;
  const back = pass(life, 40_000);
  expect(village(back).waits).toBe('asks');
  expect(village(back).memory.granted).toBe(2);
  const seen = game.step(back, { do: 'deed', p: 'hamlet', key: 'see' });
  expect(village(seen).memory.granted).toBe(3);
  const gone = game.step(pass(seen, 90_000), { do: 'deed', p: 'hamlet', key: 'let' });
  expect(gone.pastimes.hamlet!.folded).toBe(true);
});

test('an odd day can be decided by a hand, and decides itself when none does', () => {
  const life = settled();
  Object.assign(village(life), { waits: 'flood', grain: 600, fuel: 600, soil: 500 });
  const odd = game.step(life, { do: 'deed', p: 'hamlet', key: 'see' });
  expect(village(odd)).toMatchObject({ choice: 'flood', grain: 600, fuel: 600 });
  expect(village(game.step(odd, { do: 'deed', p: 'hamlet', key: 'flood-wood' }))).toMatchObject({ choice: '', grain: 700, fuel: 300 });
  const later = pass(odd, 400);
  expect(village(later).choice).toBe('');
  expect(later.story.counts['hamlet.flood-field']).toBe(1);
  expect(game.step(later, { do: 'deed', p: 'hamlet', key: 'flood-wood' })).toBe(later);
});

test('what is left on the post brings back something that depends on what it was', () => {
  const life = settled();
  Object.assign(village(life), { thing: true, grain: 400, fuel: 400, soil: 500 });
  const leave = (key: string) => village(game.step(life, { do: 'deed', p: 'hamlet', key }));
  expect(leave('leave-grain').people.length).toBe(village(life).people.length + 1);
  expect(leave('leave-wood').soil).toBe(800);
  expect(leave('leave-wood').thing).toBe(false);
});

test('whoever leaves the goat twice has it back, and is told so, and whoever has lost it reads in the morning that it is the goat', () => {
  const life = settled();
  const s = village(life);
  Object.assign(s, { thing: true, gave: 'goat', same: 1 });
  if (!s.people.some((p) => p.trait === 'goat')) s.people.push({ ...s.people[0]!, id: 9000, name: 'The goat', trait: 'goat', love: 0, hate: 0, knows: 0 });
  s.people.find((p) => p.trait === 'goat')!.till = s.day + 200;
  const next = game.step(life, { do: 'deed', p: 'hamlet', key: 'leave-goat' });
  expect(village(next).people.filter((p) => p.trait === 'goat')).toHaveLength(1);
  const tale = next.lately.find((t) => t.kind === 'leave-same')!;
  for (const way of [0, 1, 2]) expect(sayTale({ ...tale, way }, game.pastimes)).toMatch(/goat|sent back/i);
  // Of ten sacks it is said that they were taken.
  expect(sayTale({ ...tale, d: { what: 'ten sacks' }, way: 0 }, game.pastimes)).toContain('The ten sacks have been taken');
  expect(goatGone(village(next), { ...village(next), people: village(next).people.filter((p) => p.trait !== 'goat') })).toMatch(/^The goat has died/);
  expect(goatGone(village(next), village(next))).toBeUndefined();
});

test('a habit that sends everybody to the Edge fills the village and no more, and a village with every name in it goes on', () => {
  const life = settled();
  const s = village(life);
  s.customs = ['post'];
  s.way = POST;
  if (!s.open.includes('edge')) s.open.push('edge');
  life.habits = [];
  const told = game.step({ ...life, ennui: 100, wonder: 1000 }, {
    do: 'write', habit: { name: 'Out', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@it', to: 'edge' } }] },
  });
  let [most, now] = [0, told];
  for (let i = 0; i < 240; i++) {
    now = pass(now, 120);
    // Whoever walks out at once has somewhere to eat, and nobody dies of it.
    Object.assign(village(now), { grain: 900, fuel: 900 });
    most = Math.max(most, village(now).people.length);
  }
  expect(now.story.counts['hamlet.brought']).toBeGreaterThan(0);
  expect(most).toBeLessThanOrEqual(22);
  // As many as there were in lives that this has already happened to.
  const crowd = village(told);
  while (crowd.people.length < 60) crowd.people.push({ ...crowd.people[0]!, id: crowd.next++, name: `Somebody ${crowd.next}`, at: 'edge', since: crowd.day });
  const names = ['Oda', 'Bram', 'Wen', 'Tilda', 'Osk', 'Mirre', 'Jory', 'Pell', 'Anselm', 'Ibb', 'Sunniva', 'Dov', 'Marl', 'Hesper', 'Quill', 'Rook', 'Tamsin', 'Ulf', 'Vesna', 'Yarrow',
    'Zeb', 'Corrie', 'Edda', 'Finch', 'Greta', 'Hob', 'Isolde', 'Kit', 'Lorn', 'Moss', 'Nell', 'Orrin', 'Posy', 'Reed', 'Sorrel', 'Thane', 'Una', 'Wick', 'Agnes', 'Tobit'];
  names.forEach((name, i) => { crowd.people[i]!.name = name; });
  expect(village(pass(told, 28_800)).people.length).toBeLessThanOrEqual(22);
});

test('they see through a card that has said the same for years, and one other word on it cures them', () => {
  const life = settled();
  const put = (to: string) => ({ id: 1, name: 'Work', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@it', to } }] });
  life.habits = [];
  // Days are long only once nobody has been there for an hour.
  life.here = life.now - 4000;
  const told = game.step({ ...life, ennui: 100, wonder: 1000 }, { do: 'write', habit: put('field') });
  const years = (n: number) => n * 24 * 120;
  expect(wise(village(pass(told, years(5))))).toBe(false);
  // The song is heard some time before it makes a difference, and longer before than a night.
  const sung = pass(told, years(20));
  expect(sung.story.counts['hamlet.seen']).toBe(1);
  expect(wise(village(sung))).toBe(false);
  const bored = pass(told, years(30));
  expect(wise(village(bored))).toBe(true);
  expect(bored.story.counts['hamlet.seen']).toBe(1);
  const habit = bored.habits[0]!;
  expect(wise(village(pass(bored, years(3))))).toBe(true);
  const other = game.step(bored, { do: 'write', habit: { ...put('@bare'), id: habit.id } });
  expect(wise(village(pass(other, years(3))))).toBe(false);
});

test('whatever a new habit is told to wait for, what it begins with can do something about it', () => {
  const start = hamlet.deeds.put!;
  const first = Object.fromEntries(start.slots!.map((x) => [x.name, x.options(village(settled()), true)[0]!.value]));
  for (const key of ['died', 'hungry', 'cold']) {
    let life: Life = { ...settled(), habits: [], ennui: 100 };
    life.here = life.now - 4000;
    life = game.step(life, { do: 'write', habit: { name: key, when: { p: 'hamlet', key }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { ...first, ...start.starts!(key) } }] } });
    expect(pass(life, 86_400).habits[0]!.done, key).toBeGreaterThan(0);
  }
});

test('a habit finds the goat, though it never works', () => {
  const life = tended(game.begin(4), 12);
  const s = village(life);
  const goat = s.people.find((p) => s.day - p.born >= 4)!;
  Object.assign(goat, { name: 'The goat', trait: 'goat', at: 'wood', hurt: 0 });
  const ctx = Object.create(game.look(life, 'hamlet'), { habit: { value: 1 } }) as Ctx;
  const put = hamlet.deeds.put!;
  expect(put.can(s, { who: '@is-goat', to: 'field' }, ctx)).toBe(true);
  expect(put.can(s, { who: '@is-goat', to: 'wood' }, ctx)).toBe(false);
  expect(put.because!(s, { who: '@is-goat', to: 'wood' }, ctx)).toBe('the goat stood at the Wood already');
  goat.trait = 'why';
  expect(put.because!(s, { who: '@is-goat', to: 'wood' }, ctx)).toBe('there was no goat');
});

test('whoever wants to be somewhere that nobody has found yet is not said to be at the Edge', () => {
  const life = tended(game.begin(4), 2);
  const s = village(life);
  const p = s.people.find((x) => s.day - x.born >= 4 && x.trait !== 'goat')!;
  Object.assign(p, { at: 'field', wish: 'shrine', hurt: 0 });
  const ctx = Object.create(game.look(life, 'hamlet'), { habit: { value: 1 }, subject: { value: `p${p.id}` } }) as Ctx;
  const why = (args: Record<string, string>) => hamlet.deeds.put!.because!(s, args, ctx);
  expect(why({ who: '@it', to: '@wish' })).toBe(`${p.name} wanted to be somewhere that was not there yet`);
  expect(why({ who: '@it', to: 'field' })).toBe(`${p.name} stood at the Field already`);
  p.hurt = s.day + 2;
  expect(why({ who: '@it', to: 'wood' })).toBe(`${p.name} was hurt`);
});

/** The people of a settled village, grown, well and with nothing against each other, all of them in the Field and with nothing in their heads. */
function plain(life: Life) {
  const s = village(life);
  Object.assign(s, { grain: 800, fuel: 800, lost: [], thing: false, choice: '', way: 0, open: ['field', 'wood', 'chandlery', 'watch', 'hill', 'edge'], customs: [], written: '' });
  s.people = s.people.filter((p) => p.trait !== 'goat' && p.name !== s.soul);
  for (const p of s.people) Object.assign(p, { at: 'field', since: s.day - 9, born: s.day - 8, till: s.day + 40, trait: 'stubborn', moved: 0, love: 0, hate: 0, knows: 0, hurt: 0, ill: 0, asked: 0, sulks: false, kept: false });
  return s;
}

test('a habit begins with those who are waiting already', () => {
  const life = { ...settled(), habits: [], ennui: 100 };
  const s = plain(life);
  s.people[0]!.at = '';
  const write = game.step(life, { do: 'write', habit: { name: 'x', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@it', to: 'wood' } }] } });
  const after = village(watch(write, 20));
  expect(after.people.find((p) => p.id === s.people[0]!.id)!.at).toBe('wood');
  expect(after.just.moved).toContainEqual({ who: s.people[0]!.name, to: 'wood' });
});

test('what a village did today names each of them once, where habits have put them and where they still are', () => {
  const life = settled();
  const s = plain(life);
  const [a, b, c, d] = s.people as [Person, Person, Person, Person];
  s.just = { day: s.day, moved: [[a, 'field'], [a, 'wood'], [b, 'wood'], [c, 'wood'], [d, 'wood'], [a, 'watch']].map(([p, to]) => ({ who: (p as Person).name, to: to as Place })), died: [{ who: d.name, at: 'at the Wood' }] };
  a.at = 'watch';
  b.at = 'wood';
  // A hand has taken one of them back since, and one is dead.
  Object.assign(c, { at: 'field', kept: true });
  s.people = s.people.filter((p) => p !== d);
  expect(hamletView.describe(life)).toContain(` ${d.name} died at the Wood. ${a.name} to the Watch, ${b.name} to the Wood, out of habit.`);
});

test('whoever goes to look for the other light gets past what stopped the last one only with what it takes, and is home again after that', () => {
  const life = settled();
  const s = plain(life);
  const [a, b] = s.people as [Hamlet['people'][number], Hamlet['people'][number]];
  const send = (from: Life, id: number) => {
    let l = game.step(from, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${id}`, to: 'edge' } });
    for (let i = 0; i < 6; i++) l = game.step(watch(l, 20), { do: 'deed', p: 'hamlet', key: 'see' });
    return l;
  };
  const dark = send(life, a.id);
  expect(village(dark).way).toBe(1);
  expect(village(dark).people.find((p) => p.id === a.id)!.at).toBe('field');
  expect(village(send(dark, b.id)).way).toBe(1);
  village(dark).people.find((p) => p.id === b.id)!.knows = 1;
  expect(village(send(dark, b.id)).way).toBe(2);
});

/** Three of them put somewhere by a hand, on the last day of a winter, in a village in which nobody else does anything. */
function placed(change: (s: Hamlet) => void, places = ['wood', 'chandlery', 'watch'], lately = false) {
  const from = settled();
  village(from).day = 48 - 1;
  const s = plain(from);
  // Whoever is stubborn is moved once and never again.
  for (const p of s.people) p.trait = 'counts';
  change(s);
  const by = new Map(s.people.slice(0, 3).map((p, i) => [p.id, places[i]!]));
  let life: Life = { ...from, habits: [] };
  for (const [id, to] of by) life = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${id}`, to } });
  const those = (l: Life) => village(l).people.filter((p) => by.has(p.id));
  expect(those(life).map((p) => [p.at, p.kept])).toEqual([...by.values()].map((to) => [to, true]));
  // That was a while ago.
  if (!lately) for (const p of those(life)) p.held = 0;
  return { life, by, those };
}

test('whoever changes places in spring was not put there by a hand any more, and whoever stays where they were was', () => {
  // Two of them stand side by side, so one takes the place of the other and has not moved.
  const { life, by, those } = placed((s) => { s.customs = ['procession']; }, ['wood', 'wood', 'watch']);
  const spring = watch(life, 60);
  expect(village(spring).day % 24).toBeGreaterThan(0);
  expect(new Set(those(spring).map((p) => p.at === by.get(p.id)))).toEqual(new Set([true, false]));
  for (const p of those(spring)) expect(p.kept, `${p.name}, from ${by.get(p.id)} to ${p.at}`).toBe(p.at === by.get(p.id));
  // Without that custom nobody moves, and it was the hand.
  const still = placed(() => {});
  expect(still.those(watch(still.life, 60)).map((p) => [p.at, p.kept])).toEqual([...still.by.values()].map((to) => [to, true]));
});

test('whoever is somewhere else than a moment ago is said to have been brought there by the one that did it, or by what else moves people', () => {
  const all = createGame(pastimes, twists, rooms);
  const seen = new Set<string>();
  let { life } = read(readFileSync(new URL('./saves/v21-written-for-a-reason.json', import.meta.url), 'utf8'), all.pastimes);
  // The bench stands where the old would go to by themselves.
  Object.assign(village(life), { customs: [...new Set([...village(life).customs, 'procession'])], bench: { made: 1, at: 'wood' } });
  for (let i = 0; i < 700; i++) {
    const was = new Map(village(life).people.map((p) => [p.id, p.at]));
    life = all.step(life, { do: 'pass', to: life.now + 1, here: true });
    for (const p of village(life).people) {
      if ((was.get(p.id) ?? '') === p.at || p.at === '') continue;
      const cause = whose(village(life), `p${p.id}`);
      const put = `put them at ${PLACE_SAY[p.at]}`;
      const by = life.hands.all.findLast((x) => x.what === `p${p.id}` && x.at === life.now && x.say === put)?.by;
      if (by !== undefined) expect(cause, `${p.name} at ${life.now}`).toMatchObject({ by, say: put });
      else {
        expect(cause?.by, `${p.name} at ${life.now}`).toBeUndefined();
        expect(cause!.say).toContain(PLACE_SAY[p.at]);
        expect(cause!.say).not.toContain('not known');
      }
      seen.add(p.went ?? 'habit');
    }
  }
  expect([...seen]).toEqual(expect.arrayContaining(['habit', 'spring', 'bench']));
});

test('of whoever stood somewhere before that was written down it is said that it is not known, and nobody is named, but for a hand', () => {
  const all = createGame(pastimes, twists, rooms);
  for (const name of ['v5-pastime-2', 'v10-pastime-2', 'v24-pastime-2']) {
    const s = village(read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), all.pastimes).life);
    const there = s.people.filter((p) => p.at !== '' && p.at !== 'edge').map((p) => [p, whose(s, `p${p.id}`)] as const);
    expect(there.length, name).toBeGreaterThan(0);
    for (const [p, cause] of there) expect(cause, `${p.name} in ${name}`).toEqual(p.kept ? expect.objectContaining({ by: 0, say: `put them at ${PLACE_SAY[p.at as Place]}` }) : { say: `Who has put them at ${PLACE_SAY[p.at as Place]}, or what, is not known any more.` });
  }
});

test('whatever else moves somebody says so of them: what is written, the way back from the Edge, their own mind, what wants them elsewhere, a day with a name', () => {
  const of = (life: Life, p: Person) => { const s = village(life); const now = s.people.find((x) => x.id === p.id)!; return [now.at, now.went, whose(s, `p${p.id}`)?.say]; };
  /** One of them who stood at the Wood by a habit, in a village in which nobody does anything. */
  const one = (change: (s: Hamlet, p: Person) => void): [Life, Person] => {
    const life: Life = { ...settled(), habits: [] };
    const s = plain(life);
    const p = Object.assign(s.people[0]!, { trait: 'counts' as const, at: 'wood' as const, by: 7, went: null });
    change(s, p);
    return [life, p];
  };
  const [stone, reads] = one((s, p) => { s.written = 'field'; Object.assign(p, { at: '', since: s.day - 40 }); });
  expect(of(watch(stone, 30), reads)).toEqual(['field', 'written', 'Nobody had told them anything, so they went to the Field, as it was written on the stone by the doors.']);
  const [edge, back] = one((s, p) => { Object.assign(p, { at: 'edge', left: 'wood', since: s.day - 20 }); });
  expect(of(watch(edge, 30), back)).toEqual(['wood', 'edge', 'They have come back from the Edge, and stand at the Wood as they did before that.']);
  const [own, goer] = one((_, p) => { p.wish = 'chandlery'; });
  goes(village(own), goer);
  expect(of(own, goer)).toEqual(['chandlery', 'self', 'They went to the Chandlery by themselves, and have not asked you.']);
  const [day, wants] = one((s, p) => { p.wish = 'watch'; s.calendar.days = [{ who: 'Zeb', trait: 'restless', on: (s.day + 1) % 24, n: 0 }]; });
  expect(of(watch(day, 30), wants)).toEqual(['watch', 'day', 'It was a day on which everybody goes where they would like to be, and so they went to the Watch.']);
  const [goat, taken] = one((_, p) => { p.trait = 'goat'; });
  hamlet.takes!.goat!(village(goat), 1, game.look(goat, 'hamlet'));
  expect(of(goat, taken)).toEqual(['', 'away', 'They were wanted somewhere else. That was neither your hand nor a habit.']);
  // Told that too few of them dig, some go when the snow has gone.
  const [bread] = one((s) => { Object.assign(s, { day: 47, grain: 0 }); Object.assign(s.hunger, { why: 'hands' }); for (const x of s.people) Object.assign(x, { trait: 'counts', at: 'wood', born: 39, till: 90, since: 40 }); });
  const spring = village(watch(bread, 30));
  const dig = spring.people.filter((x) => x.went === 'bread');
  expect(dig.length).toBeGreaterThan(0);
  for (const x of dig) expect(whose(spring, `p${x.id}`)).toEqual({ say: 'They went to the Field by themselves when the snow had gone, since you had told them that too few of them dig.' });
});

test('whoever was put somewhere by a hand is said to have been, until something else moves them', () => {
  const { life, those } = placed((s) => { s.customs = ['procession']; }, ['wood', 'chandlery', 'watch']);
  const says = (l: Life) => those(l).map((p) => whose(village(l), `p${p.id}`));
  expect(says(life)[0]).toMatchObject({ by: 0, say: 'put them at the Wood' });
  const spring = says(watch(life, 60)).filter((x) => x?.by === undefined);
  expect(spring.length).toBeGreaterThan(0);
  for (const x of spring) expect(x!.say).toMatch(/^On the first of spring .* nobody had sent them\.$/);
  // What is taken back is as it was before the hand.
  const [p] = those(life) as [Person];
  Object.assign(p, { went: 'bench', kept: false });
  const there = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p.id}`, to: 'field' } });
  expect(whose(village(there), `p${p.id}`)).toMatchObject({ by: 0, say: 'put them at the Field' });
  const back = game.step(there, { do: 'deed', p: 'hamlet', key: 'undo', args: { who: `p${p.id}` } });
  expect(whose(village(back), `p${p.id}`)!.say).toContain('bench');
  expect([whose(village(life), 'field'), whose(village(life), 'p999')]).toEqual([undefined, undefined]);
});

test('no spring moves those whom a hand has put somewhere in these last days, and no habit after it', () => {
  const { life, by, those } = placed((s) => { s.customs = ['procession']; s.people.slice(3).forEach((p, i) => { p.at = (['field', 'wood', 'hill'] as const)[i % 3]!; }); }, ['wood', 'chandlery', 'watch'], true);
  const youngest = { name: 'x', when: { p: 'hamlet', key: 'thaw' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@youngest', to: 'field' } }] };
  const spring = watch({ ...life, habits: [fresh(youngest, 1, life.now)], nextHabit: 2 }, 60);
  expect(those(spring).map((p) => p.at)).toEqual([...by.values()]);
  // Everybody else has gone round one place.
  expect(spring.lately.map((t) => t.kind)).toContain('procession');
});

test('in a village that has seen through its habit, a spring that moves somebody whom a hand had placed is told as such', () => {
  const told = (life: Life) => watch(life, 60).lately.map((t) => t.kind).filter((k) => k.startsWith('procession'));
  const village24 = (s: Hamlet) => Object.assign(s, { customs: ['procession'], years: 24 });
  expect(told(placed(village24).life)).toEqual(['procession-kept']);
  // Whoever has not seen through anything does as much as before, and whoever was not placed does no less.
  expect(told(placed((s) => { s.customs = ['procession']; }).life)).toEqual(['procession']);
  const { life, those } = placed(village24);
  for (const p of those(life)) p.kept = false;
  expect(told(life)).toEqual(['procession']);
});

test('what is said of the way the soil is going is what the next days do to it', () => {
  const life: Life = { ...settled(), habits: [] };
  const s = plain(life);
  const summer = 24 + 7;
  // Also where they have seen through a habit, and where one day in six is too holy to dig on.
  for (const [holy, years, days] of [['', 0, 1], ['', 24, 1], ['field', 0, 6]] as const) for (let farmers = 0; farmers < s.people.length; farmers++) {
    Object.assign(s, { day: summer, soil: 700, holy, years });
    s.people.forEach((p, i) => Object.assign(p, { trait: 'counts', wish: 'field', at: i < farmers ? 'field' : 'shrine', born: summer - 8, till: summer + 40 }));
    const { dug, day, six } = soilGoes(s);
    let after = life;
    for (let i = 0; i < days; i++) after = watch(after, 20);
    expect(Math.sign(village(after).soil - 700), `${farmers} of them, ${holy || 'nothing'} holy, ${years} years`).toBe(Math.sign(days > 1 ? six : day));
    expect(dug).toBe(farmers > 0);
    // Under the snow it mends, whoever stands there.
    Object.assign(s, { day: 24 + 19 });
    expect(village(watch(life, 20)).soil).toBeGreaterThan(700);
  }
});

test('whoever will not be told twice can be known before they are told', () => {
  const life = settled();
  const [p] = plain(life).people;
  const put = (from: Life, to: string) => game.step(from, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p!.id}`, to } });
  const now = (l: Life) => village(l).people.find((x) => x.id === p!.id)!;
  expect(rooted(now(life))).toBe(false);
  const once = put(life, 'wood');
  expect([now(once).at, rooted(now(once))]).toEqual(['wood', true]);
  expect(now(put(once, 'hill')).at).toBe('wood');
});

test('whoever does what is written was not put there by a hand', () => {
  const { life, by } = placed(() => {});
  const s = village(life);
  s.written = 'hill';
  // Nobody loses their place with the mark on them any more, but a save from before may hold somebody who has.
  const [p] = s.people.filter((x) => by.has(x.id));
  Object.assign(p!, { at: '', since: s.day - 9 });
  const after = village(watch(life, 20)).people.find((x) => x.id === p!.id)!;
  expect([after.at, after.kept]).toEqual(['hill', false]);
});

test('whoever goes to live elsewhere is nowhere that a hand has put them', () => {
  const { life, by } = placed(() => {});
  const [id] = by.keys();
  const s = village(life);
  hamlet.beat(s, Object.create(game.look(life, 'hamlet'), { world: { value: (key: string, otherwise: unknown) => (key === 'settler' ? id : otherwise) } }) as Ctx);
  const p = s.people.find((x) => x.id === id)!;
  expect([p.at, p.kept]).toEqual(['', false]);
});

test('whoever takes somebody at the post takes nobody who lives elsewhere', () => {
  const from = settled();
  const s = plain(from);
  const [first] = s.people;
  // More than six, and nobody at home whom anybody could take.
  s.people = Array.from({ length: 8 }, (_, i) => ({ ...first!, id: 900 + i, name: `N${i}`, trait: 'counts', at: '', hurt: s.day + 99 }));
  Object.assign(s, { thing: true, gave: 'grain', same: 2 });
  const after = village(game.step({ ...from, habits: [] }, { do: 'deed', p: 'hamlet', key: 'leave-grain' }));
  expect([after.same, after.people.length]).toEqual([3, 8]);
});

test('no more go to the Edge than the others can do without', () => {
  const life = settled();
  const s = plain(life);
  const out = s.people.reduce((l, p) => game.step(l, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p.id}`, to: 'edge' } }), life);
  expect(village(out).people.filter((p) => p.at === 'edge').length).toBeLessThanOrEqual(1 + s.people.length / 4);
});

test.each(['v2-pastime-2', 'v5-pastime-2'])('a night takes nothing from the village of %s, and the first day back does not either', (name) => {
  const all = createGame(pastimes, twists);
  const { life } = read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), all.pastimes);
  const knows = (l: Life) => crafts(village(l).people.reduce((n, p) => n | p.knows, 0));
  const left = all.step(life, { do: 'pass', to: life.now + 20, here: true });
  const back = all.step(left, { do: 'pass', to: left.now + 8 * 3600 });
  expect(knows(back)).toEqual(expect.arrayContaining(knows(left)));
  expect(village(back).people.length).toBeGreaterThanOrEqual(village(left).people.length - 2);
  const day = village(back).day;
  let later = back;
  while (village(later).day < day + 4) later = all.step(later, { do: 'pass', to: later.now + 20, here: true });
  expect(knows(later)).toEqual(expect.arrayContaining(knows(back)));
});

test('two who cannot stand each other do not get anywhere together', () => {
  const life = settled();
  const s = plain(life);
  const [a, b] = s.people as [Hamlet['people'][number], Hamlet['people'][number]];
  [a.hate, b.hate, a.hurt, b.hurt] = [b.id, a.id, 0, 0];
  const both = [a, b].reduce((l, p) => game.step(l, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p.id}`, to: 'edge' } }), life);
  const after = Array.from({ length: 9 }).reduce((l: Life) => watch(l, 20), both);
  expect(village(after).way).toBe(0);
  expect(after.firsts).toHaveProperty(['tale:hamlet.way-quarrel']);
});

test('on the morning after somebody has found out where the light stops there is something on the post', () => {
  const life = settled();
  const s = plain(life);
  Object.assign(s, { way: POST, left: 0, waits: '', thing: false, lastFind: s.story });
  const found = s.story;
  let after = life;
  while (village(after).left === 0 && village(after).story < found + 9) after = watch(after, 20);
  expect(village(after)).toMatchObject({ left: 1, thing: true });
  expect(village(after).story).toBeLessThanOrEqual(found + 2);
  expect(after.firsts).toHaveProperty(['tale:hamlet.left-1']);
});

test('in a small village whoever goes to the Edge comes back with somebody', () => {
  const life = settled();
  const s = plain(life);
  Object.assign(s, { way: POST, left: 4 });
  s.people = s.people.slice(0, 5);
  const [a] = s.people as [Hamlet['people'][number]];
  let after = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${a.id}`, to: 'edge' } });
  for (let i = 0; i < 5; i++) after = watch(after, 20);
  expect(after.firsts).toHaveProperty(['tale:hamlet.met']);
  expect(village(after).people.find((p) => p.id === a.id)!.at).toBe('field');
});

test('whoever has got further than anybody is home again, alive, and keeps it until there is somebody to tell', () => {
  const life = settled();
  const s = plain(life);
  // Nothing else that is new is due before they are back.
  Object.assign(s, { story: 0, seen: 0, news: 0 });
  const [a] = s.people as [Hamlet['people'][number]];
  const out = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${a.id}`, to: 'edge' } });
  const back = pass(out, 60_000);
  expect(village(back)).toMatchObject({ way: 0, waits: 'way-1', holder: a.id });
  expect(village(back).people.find((p) => p.id === a.id)!.at).not.toBe('edge');
  // The Edge says who has been there, and does not say that nobody has.
  expect(purpose(life, 'edge')).toContain('Nobody has gone to look.');
  expect(purpose(back, 'edge')).toContain(`${a.name} has been out there, and has something to show you.`);
  const seen = game.step(back, { do: 'deed', p: 'hamlet', key: 'see' });
  expect(village(seen).way).toBe(1);
  expect(village(seen).yours.map((x) => [x.kind, x.errand])).toContainEqual(['way-1', true]);
});

test('whoever is at the Edge comes home, whatever waits to be seen and whoever has it', () => {
  for (const waits of ['letters', 'way-1', 'flood']) for (const post of [false, true]) {
    const life = settled();
    const s = plain(life);
    const [a, b] = s.people as [Hamlet['people'][number], Hamlet['people'][number]];
    Object.assign(s, { waits, holder: waits === 'flood' ? 0 : a.id, ...(post && { way: POST, left: 4 }) });
    for (const p of [a, b]) Object.assign(p, { at: 'edge', left: 'wood', since: s.day - (p === a ? 9 : 2) });
    // Nobody is there to see anything, and has not been for a while.
    const now = village(pass({ ...life, here: life.now - 600 }, 60));
    expect(now.people.filter((p) => p.at === 'edge'), `${waits} ${post}`).toEqual([]);
    expect(now).toMatchObject({ waits, holder: s.holder, way: s.way });
    if (s.holder) expect(now.people.some((p) => p.id === a.id)).toBe(true);
  }
});

test('what came of an errand of the hand is kept as one, though whoever knows it is out once more before they have told it', () => {
  const [again, stuck] = [true, false].map((sent) => {
    const life = settled();
    const s = plain(life);
    const [a, b] = s.people as [Hamlet['people'][number], Hamlet['people'][number]];
    Object.assign(s, { waits: 'way-1', holder: a.id });
    a.sent = true;
    // Sent once more by a habit, or in an older save, where they waited out there.
    if (sent) hamlet.deeds.put!.act(s, { who: `p${a.id}`, to: 'edge' }, Object.create(game.look(life, 'hamlet'), { habit: { value: 1 } }) as Ctx);
    else Object.assign(a, { at: 'edge', left: 'wood', since: s.day - 90 });
    const home = pass({ ...life, here: life.now - 600 }, 120);
    expect(village(home).people.filter((p) => p.at === 'edge')).toEqual([]);
    return { life, home, b };
  }) as [{ life: Life; home: Life; b: Person }, { life: Life; home: Life; b: Person }];
  const kept = (l: Life) => village(l).yours.filter((x) => x.errand).map((x) => x.kind);
  const see = (l: Life) => game.step(l, { do: 'deed', p: 'hamlet', key: 'see' });
  for (const { home } of [again, stuck]) expect([kept(home), kept(see(home))]).toEqual([[], ['way-1']]);
  // Nor is it told while they are out as if it were the errand of somebody else, who is out as well.
  const { life, b } = stuck;
  Object.assign(village(life).people.find((p) => p.id === b.id)!, { at: 'edge', left: 'wood', sent: true, since: village(life).day });
  expect(village(see(life)).people.find((p) => p.id === b.id)!.sent).toBe(true);
});

test('those who set out after somebody who has something to tell are not brought home by its being told', () => {
  const life = settled();
  const s = plain(life);
  const [a, b] = s.people as [Hamlet['people'][number], Hamlet['people'][number]];
  Object.assign(s, { waits: 'way-1', holder: a.id });
  Object.assign(b, { at: 'edge', left: 'wood', since: s.day - 1 });
  const seen = village(game.step(life, { do: 'deed', p: 'hamlet', key: 'see' }));
  expect(seen).toMatchObject({ way: 1, waits: '' });
  expect(seen.people.find((p) => p.id === b.id)!.at).toBe('edge');
});

test('whoever is out finishes the walk when somebody at home works out once more where the light stops', () => {
  const life = settled();
  const s = plain(life);
  const [a, b] = s.people as [Hamlet['people'][number], Hamlet['people'][number]];
  Object.assign(s, { way: POST, left: 4, found: { ...s.found, road: 1 }, brewing: { road: 2 } });
  Object.assign(a, { trait: 'restless', at: 'wood' });
  Object.assign(b, { at: 'edge', left: 'wood', since: s.day });
  const now = village(watch(life, 20));
  expect(crafts(now.people.find((p) => p.id === a.id)!.knows)).toContain('road');
  expect(now.people.find((p) => p.id === b.id)!.at).toBe('edge');
});

test('over a night nobody is out for longer than two walks, though something waits to be shown and habits go on sending', () => {
  let life = settled();
  const s = plain(life);
  const [a] = s.people as [Hamlet['people'][number]];
  Object.assign(s, { waits: 'letters', holder: a.id });
  for (const p of s.people) p.trait = 'counts';
  Object.assign(life, { habits: [], ennui: 1e4 });
  for (const key of ['frost', 'snow', 'thaw']) life = game.step(life, { do: 'write', habit: { name: key, when: { p: 'hamlet', key }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@oldest', to: 'edge' } }] } });
  life = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${a.id}`, to: 'edge' } });
  let sent = 0;
  for (let night = 0; night < 3; night++) {
    for (let i = 0; i < 240; i++) {
      life = pass(life, 120);
      const now = village(life);
      const out = now.people.filter((p) => p.at === 'edge');
      sent += Number(out.length > 0);
      for (const p of out) expect(now.day - p.since, `${p.name} on day ${now.day}`).toBeLessThanOrEqual(2 * WALK);
    }
    expect(village(life).waits).not.toBe('');
    const { holder } = village(life);
    if (holder) expect(village(life).people.some((p) => p.id === holder)).toBe(true);
    // In the morning it can still be seen, and the next evening goes as the last one did.
    life = watch(game.step(life, { do: 'deed', p: 'hamlet', key: 'see' }), 20);
  }
  expect(sent).toBeGreaterThan(40);
});

test('no habit sends anybody after somebody who has gone to the Edge', () => {
  const life = settled();
  const s = plain(life);
  const [a, b] = s.people as [Hamlet['people'][number], Hamlet['people'][number]];
  a.at = 'edge';
  b.parents = [a.id];
  const ctx = Object.create(game.look(life, 'hamlet'), { habit: { value: 1 }, subject: { value: `p${a.id}` } }) as Ctx;
  const put = hamlet.deeds.put!;
  for (const to of ['@there', '@parent', '@bare']) {
    const args = { who: `p${b.id}`, to };
    const after = structuredClone(s);
    if (put.can(after, args, ctx)) put.act(after, args, ctx);
    expect(after.people.find((p) => p.id === b.id)!.at, to).not.toBe('edge');
  }
});

test('nobody is asked to sit up who has gone to the Edge since they asked', () => {
  const { s, a } = asking();
  s.asks.who = a.id;
  expect(askerOf(s)?.id).toBe(a.id);
  a.at = 'edge';
  expect(askerOf(s)).toBeUndefined();
});

test('a hand is told why somebody cannot be put where it wants them', () => {
  const s = plain(settled());
  const [a, b] = s.people as [Hamlet['people'][number], Hamlet['people'][number]];
  expect(whyNot(s, { ...a, trait: 'goat', name: 'The goat' }, 'edge')).toBe('The goat would not stay at the Edge.');
  expect(whyNot(s, { ...a, name: s.soul }, 'edge')).toContain('not yet');
  expect(whyNot(s, { ...a, moved: 1 }, 'wood')).toContain('moved once');
  const child = { ...a, name: 'Kit', born: s.day - 3 };
  expect(whyNot({ ...s, open: ['field', 'wood'] }, child, 'field')).toBe('Kit is still a child, and stays by the doors.');
  if (!s.open.includes('school')) s.open.push('school');
  expect(whyNot(s, child, 'field')).toBe('Kit is still a child. Children go nowhere but to the School.');
  expect(whyNot(s, { ...child, born: s.day - 1 }, 'school')).toBe('Kit is still a child, and too small even for the School.');
  for (const p of s.people.slice(2)) p.at = 'edge';
  expect(whyNot(s, b, 'edge')).toBe('Nobody else could be spared.');
});

test('those whom the next thing needs come, whoever else stands in the wrong place', () => {
  const life = settled();
  const s = plain(life);
  Object.assign(s, { story: 30, news: 30, lastFind: 30, found: { candles: 7 }, day: s.day - (s.day % 8) + 1 });
  for (const p of s.people) Object.assign(p, { born: s.day - 8, till: s.day + 40, since: s.day });
  Object.assign(s.people[0]!, { trait: 'afraid', at: 'chandlery' });
  Object.assign(s.people[1]!, { trait: 'thrifty', at: 'field' });
  expect(village(watch(life, 200)).people.some((p) => p.trait === 'counts')).toBe(true);
});

test('how a village does is what there is to see of it: what is in store counts, and nothing that is bad for it makes it more', () => {
  const { say } = hamlet.fares!;
  const life = tended(game.begin(4), 60);
  const but = (change: (s: Hamlet) => void) => {
    const s = structuredClone(village(life));
    change(s);
    return fareOf(hamlet.fares!, s);
  };
  const is = but(() => {});
  expect(but((s) => { s.grain = s.fuel = 900; })).toBeGreaterThan(but((s) => { s.grain = s.fuel = 0; }) + 100);
  // Whoever is gone has not left more in the barn for anybody.
  for (const grain of [0, 200, 900]) expect(but((s) => { s.grain = grain; s.people.pop(); })).toBeLessThan(but((s) => { s.grain = grain; }));
  expect(but((s) => { for (const p of s.people) p.sulks = true; })).toBeLessThan(is);
  // A place where nobody knows how it is done is only somewhere to stand.
  expect(but((s) => { s.open.push('chandlery'); s.people[0]!.at = 'chandlery'; for (const p of s.people) p.knows = 0; }))
    .toBeLessThanOrEqual(but((s) => { s.people[0]!.at = ''; for (const p of s.people) p.knows = 0; }) + 10);
  // As many as there can be, who know everything and stand everywhere, are still no full village while the grain or the wood runs low.
  const full = (grain: number, fuel: number, places = 7) => but((s) => {
    s.open = ['field', 'wood', 'chandlery', 'watch', 'hill', 'school', 'shrine', 'edge'];
    s.people = Array.from({ length: 20 }, (_, i) => ({ ...s.people[0]!, id: 100 + i, at: s.open[i % places]!, knows: 511, sulks: false, hurt: 0, ill: 0, born: s.day - 10, trait: 'gentle' as const }));
    [s.grain, s.fuel] = [grain, fuel];
  });
  expect(say(full(900, 900))).toMatch(/^A full village/);
  for (const [grain, fuel] of [[0, 900], [590, 900], [900, 0], [900, 410]] as const) expect(say(full(grain, fuel))).not.toMatch(/^A full village/);
  expect(full(900, 900, 1)).toBeLessThan(full(900, 900));
  // With as little in store as before, more people are more people, and no news of the grain or the wood.
  const short = (n: number) => {
    const s = structuredClone(village(life));
    s.people = Array.from({ length: n }, (_, i) => ({ ...s.people[0]!, id: 100 + i, at: s.open[0]!, knows: 511 }));
    [s.grain, s.fuel] = [60, 50];
    return new Map(hamlet.fares!.parts(s).map((x) => [x.key, x.n]));
  };
  const [some, many] = [short(8), short(20)];
  expect([...many].flatMap(([key, n]) => (key && n !== some.get(key) ? [key] : []))).toEqual(['people', 'up']);
});

test('a village lacks grain when the Field says that there is none, and wood only in the winter', () => {
  const s = structuredClone(village(tended(game.begin(4), 60)));
  const lacks = (day: number, grain: number, fuel: number) => hamlet.fares!.lacks!({ ...s, day, grain, fuel }).map((x) => x.key);
  const [summer, winter, enough] = [8, 20, s.people.length * 10];
  expect(lacks(summer, enough, 0)).toEqual([]);
  expect(lacks(summer, enough - 1, 0)).toEqual(['grain']);
  expect(lacks(winter, 0, enough)).toEqual(['grain']);
  expect(lacks(winter, enough, 0)).toEqual(['wood']);
});

test('an empty Field is lacking hands while there is little grain, and whoever was sent away from it is missing until they are back', () => {
  const { life, s, a, b } = asking();
  for (const p of s.people) Object.assign(p, { at: 'wood' });
  const lacks = () => hamlet.fares!.lacks!(s);
  const few = s.people.length * 30;
  s.grain = few;
  expect(lacks()).toEqual([]);
  s.grain = few - 1;
  expect(lacks().map((x) => [x.key, x.what])).toEqual([['hands', 'field']]);
  // Nobody could do anything there in the snow.
  s.day += 12;
  expect(lacks()).toEqual([]);
  s.day -= 12;
  a.at = 'field';
  expect(lacks()).toEqual([]);

  const took = hamlet.deeds.put!.touches!(s, { who: `p${a.id}`, to: 'wood' }, game.look(life, 'hamlet')).find((t) => t.what === 'field')!.less!;
  a.at = 'wood';
  const { still } = lacks()[0]!;
  expect(still(took)).toBe(true);
  [a.at, b.at] = ['field', 'wood'];
  expect(still(took)).toBe(false);
  s.people = s.people.filter((p) => p !== a);
  expect(still(took)).toBe(false);
  // What was eaten at a feast is missed for some days.
  const feast = hamlet.deeds.feast!.touches!(s, {}, game.look(life, 'hamlet'))[0]!.less!;
  expect(still(feast)).toBe(true);
  s.day += 6;
  expect(still(feast)).toBe(false);
});

test('a feast takes the sacks that it says it takes', () => {
  const life = tended(game.begin(4), 60);
  const s = village(life);
  Object.assign(s, { grain: 300 });
  s.people[0]!.knows |= FINDINGS.find((f) => f.craft === 'feasts')!.bit;
  const { costs } = hamlet.deeds.feast!;
  const ctx = game.look(life, 'hamlet');
  expect(costs!(s, {}, ctx)).toMatch(/^20 sacks, and /);
  const after = village(game.step(life, { do: 'deed', p: 'hamlet', key: 'feast' }));
  expect(after.grain).toBe(100);
  // Whoever has fewer is told what it takes to call one.
  expect(costs!(after, {}, ctx)).toMatch(/^20 sacks, out of 25 or more, and /);
});

/** A village in which somebody has asked about the dead, on a summer day, with two of them to tell of and the ennui for it. */
function asking(): { life: Life; s: Hamlet; a: Hamlet['people'][number]; b: Hamlet['people'][number]; c: Hamlet['people'][number] } {
  const life = { ...settled(), habits: [], ennui: 100 };
  const s = plain(life);
  s.day += 9 - (s.day % 24);
  for (const p of s.people) Object.assign(p, { born: s.day - 8, till: s.day + 40, trait: 'gentle', parents: [] });
  const [a, b, c] = s.people as [typeof s.people[number], typeof s.people[number], typeof s.people[number]];
  s.dead = [
    { id: 901, name: 'Una', at: 'field', trait: 'sings', days: 30, love: b.id, hate: c.id },
    { id: 902, name: 'Ulf', at: 'wood', trait: 'afraid', days: 21, love: 0, hate: 0 },
  ];
  s.asks = { who: a.id, of: 902, day: s.day, ever: true };
  return { life, s, a, b, c };
}
const tellOf = (life: Life, who: number, of: number) => game.step(life, { do: 'deed', p: 'hamlet', key: 'tell', args: { who: `p${who}`, of: `p${of}` } });
const one = (life: Life, id: number) => village(life).people.find((p) => p.id === id)!;

test('nobody is told the same story twice, by hand or by habit, nor asks for it, and a habit with nobody left to tell says so', () => {
  const { life, a, s } = asking();
  const told = tellOf({ ...life, ennui: 500 }, a.id, 901);
  expect(one(told, a.id).stories).toEqual([901]);
  // They take after somebody else since, and could be told of the first one once more.
  const next = structuredClone(tellOf(told, a.id, 902));
  expect(one(next, a.id)).toMatchObject({ trait: 'afraid', stories: [901, 902] });
  expect(tellOf(next, a.id, 901)).toBe(next);
  const ctx = Object.create(game.look(next, 'hamlet'), { habit: { value: 7 } });
  const args = { who: `p${a.id}`, of: 'p901' };
  const { can, because } = hamlet.deeds.tell!;
  expect(can(village(next), args, ctx)).toBe(false);
  expect(because!(village(next), args, ctx)).toBe(`${a.name} had heard all of Una already`);
  for (const p of village(next).people) if (p.id !== a.id) p.trait = 'sings';
  expect(because!(village(next), args, ctx)).toMatch(/^there was nobody left to tell about Una/);
  // Nobody asks for what they have heard, however long that goes on.
  let now = structuredClone(tellOf({ ...life, ennui: 500 }, a.id, 901));
  for (const p of village(now).people) Object.assign(p, { stories: [901, 902], till: s.day + 400 });
  Object.assign(village(now), { asks: { who: 0, of: 0, day: 0, ever: true }, grain: 9000, fuel: 9000 });
  for (let i = 0; i < 48; i++) {
    now = watch(now, 20);
    const { who, of } = village(now).asks;
    if (who !== 0) expect(village(now).people.find((p) => p.id === who)?.stories ?? []).not.toContain(of);
  }
});

test('whoever is told about one of the dead takes after them, with whom they loved and whom they could not stand', () => {
  const { life, a, b, c } = asking();
  const told = tellOf(life, a.id, 901);
  expect(told.ennui).toBe(70);
  expect(one(told, a.id)).toMatchObject({ trait: 'sings', wish: 'watch', love: b.id, hate: c.id, at: 'field' });
  expect(one(told, b.id).love).toBe(a.id);
  expect(one(told, c.id).hate).toBe(a.id);
  expect(village(told).asks).toMatchObject({ who: 0, ever: true });
  // Whoever asks afterwards what a habit did there finds it with the one who heard it.
  const { touches } = game.pastimes.get('hamlet')!.deeds.tell!;
  expect(touches!(village(life), { who: `p${a.id}`, of: 'p901' }, game.look(life, 'hamlet'))).toEqual([{ what: `p${a.id}`, say: 'told them what Una was like' }]);
  // Whoever is like that already has nothing to hear.
  expect(tellOf(told, a.id, 901)).toBe(told);
});

test('whoever comes back hears what is known again, where somebody stands again and that there is grain, and nothing of what was so before', () => {
  const s = structuredClone(village(tended(game.begin(4), 12)));
  Object.assign(s, { lost: [], day: 20, grain: 900, fuel: 900 });
  const mended = (was: Partial<Hamlet>, now: Partial<Hamlet> = {}) => hamlet.fares!.mended!({ ...s, ...was }, { ...s, ...now });
  expect(mended({})).toEqual([]);
  expect(mended({ lost: ['candles', 'letters'] })).toContain('Nothing is forgotten any more.');
  expect(mended({ lost: ['candles', 'letters', 'road'] }, { lost: ['road'] })).toContain('They know how to make candles and letters again.');
  expect(mended({ lost: ['candles', 'letters', 'road', 'faith', 'feasts'] }, { lost: ['road'] })).toContain('They know four things again.');
  expect(mended({}, { lost: ['road'] })).toEqual([]);
  expect(mended({ grain: 0 })).toEqual(['There is grain again.']);
  // A handful is no end of it.
  expect(mended({ grain: 0 }, { grain: s.people.length * 11 })).toEqual([]);
  expect(mended({ people: s.people.map((p) => ({ ...p, at: '' as const })) }, {}).includes('No place stands empty any more.')).toBe(s.open.every((at) => at === 'edge' || s.people.some((p) => p.at === at)));
});

test('what is said before somebody is told is what the village lacks', () => {
  const { s, a, b } = asking();
  s.found = { lullaby: 1 };
  const una = s.dead[0]!;
  expect(wanting(s, una, a)).toEqual({ alike: [], craft: 'lullaby' });
  Object.assign(b, { trait: 'sings', knows: 32 });
  expect(wanting(s, una, a)).toEqual({ alike: [b] });
});

test('the first of them asks in the second winter, and not an empty room', () => {
  const { life, s } = asking();
  const first = (story: number, day: number, step: typeof watch) => {
    const l = structuredClone(life);
    Object.assign(village(l), { story, seen: story, day: s.day - (s.day % 24) + day, asks: { who: 0, of: 0, day: 0, ever: false } });
    // Something else may have been due before it, and in the last days of the snow it waits for nothing.
    return village(step(l, 80)).asks.ever;
  };
  expect(first(40, 18, watch)).toBe(true);
  expect(first(40, 7, watch)).toBe(false);
  expect(first(18, 18, watch)).toBe(false);
  expect(first(40, 18, (l, n) => pass({ ...l, here: l.now - 500 }, n))).toBe(false);
});

test('nobody is asked about again before the season is over, unless somebody has answered', () => {
  const { life, s } = asking();
  s.day += 18 - (s.day % 24);
  Object.assign(s, { story: 40, seen: 40, asks: { who: 0, of: 0, day: 0, ever: true } });
  const once = watch(life, 20);
  const { asks } = village(once);
  expect(asks.who).not.toBe(0);
  expect(village(watch(once, 60)).asks).toEqual(asks);
  const told = tellOf(once, asks.who, asks.of);
  expect(village(watch(told, 60)).asks.who).not.toBe(0);
});

test('who was listening is left alone by it when they have somebody, or are of one family', () => {
  const { s, a, b, c } = asking();
  const una = s.dead[0]!;
  expect(listening(s, a, una)).toEqual({ widow: b, foe: c });
  b.love = 77;
  c.hate = 77;
  expect(listening(s, a, una)).toEqual({});
  Object.assign(b, { love: 0, parents: [a.id] });
  expect(listening(s, a, una).widow).toBeUndefined();
});

test('a habit that could tell nobody says what was in its way', () => {
  const { life, s, a } = asking();
  const why = (args: Record<string, string>, subject = '', ennui = 100) =>
    hamlet.deeds.tell!.because!(s, args, Object.create(game.look({ ...life, ennui }, 'hamlet'), { habit: { value: 1 }, subject: { value: subject } }) as Ctx);
  expect(why({ who: '@it', of: '@it' }, `p${a.id}`)).toBe(`it was about ${a.name}, who was alive`);
  expect(why({ who: '@youngest', of: '@it' })).toBe('it was not about anybody there');
  expect(why({ who: `p${a.id}`, of: '@is-why' })).toBe('none of the dead whose names are left asked why');
  expect(why({ who: `p${a.id}`, of: 'p901' }, '', 5)).toBe('it takes 30 ennui to tell all of Una, and there was less than that');
});

test('it costs a day for each day they had, half of that in winter, and cannot be done with less', () => {
  const { life, s, a } = asking();
  expect(tellOf({ ...life, ennui: 29 }, a.id, 901).ennui).toBe(29);
  s.day += 10;
  expect(tellOf({ ...life, ennui: 15 }, a.id, 901).ennui).toBe(0);
});

test('a habit answers whoever asks until there is nothing left to tell it with, and that is told', () => {
  const { life, s } = asking();
  // Nobody has to die for somebody to be asked about.
  s.dead.push(...(['why', 'counts', 'hungry', 'thrifty'] as const).map((trait, i) => ({ id: 903 + i, name: `Zeb ${i}`, at: 'field' as const, trait, days: 30, love: 0, hate: 0 })));
  const habit = { name: 'x', when: { p: 'hamlet', key: 'asked' }, ifs: [], dos: [{ p: 'hamlet', key: 'tell', args: { who: '@it', of: '@asked' } }] };
  const met = { ...life.firsts, 'signal:hamlet.asked': 0, 'deed:hamlet.tell': 0 };
  const night = pass(game.step({ ...life, firsts: met, ennui: 100, wonder: 1000 }, { do: 'write', habit }), 40_000);
  expect(night.habits[0]!.done).toBeGreaterThan(1);
  expect(night.ennui).toBeLessThan(35);
  expect(night.story.counts['hamlet.spent']).toBeGreaterThan(0);
  // Whom it told of whom, and what that took, can be read afterwards.
  for (const x of night.spent) expect(x).toMatchObject({ by: night.habits[0]!.id, what: expect.stringMatching(/^to tell \S+ about \S+/) });
});

test('a card that costs something says what it takes, as far as that is known before anybody calls it', () => {
  const { life, s } = asking();
  const costs = (of: string) => hamlet.deeds.tell!.costs!(s, { who: '@it', of }, game.look(life, 'hamlet'));
  expect(costs('@last')).toBe('30 ennui whenever there is that much, as things stand, for all of Una, and half of that in winter. It hands on what they were like, and not what they knew');
  expect(costs('@asked')).toBe('21 to 30 ennui whenever there is that much, as things stand, and half of that in winter. It hands on what they were like, and not what they knew');
  s.day += 10;
  expect(costs('@is-afraid')).toBe('11 ennui whenever there is that much, as things stand, for all of Ulf, and twice that once the snow goes. It hands on what they were like, and not what they knew');
  s.dead = [];
  expect(costs('@last')).toBe('one ennui for each day that they had, and half of that in winter. It hands on what they were like, and not what they knew');
});

test('that telling is about to get dearer is said once a winter, in time, to whoever is there and has somebody to tell of', () => {
  const { life, s } = asking();
  s.day += 13 - (s.day % 24);
  const said = (l: Life, step: typeof watch) => {
    const days: number[] = [];
    for (let i = 0; i < 30; i++) {
      const was = l.story.counts['hamlet.shorter'] ?? 0;
      l = step(l, 20);
      if ((l.story.counts['hamlet.shorter'] ?? 0) > was) days.push(village(l).day % 24);
    }
    return days;
  };
  expect(said(life, watch)).toEqual([21]);
  expect(said({ ...life, here: life.now - 500 }, pass)).toEqual([]);
  const early = structuredClone(life);
  village(early).asks.ever = false;
  Object.assign(village(early), { story: 0, seen: 0 });
  expect(said(early, watch)).toEqual([]);
});

test('somebody asks in every season once they have dead to ask about, and nothing comes of it when nobody answers', () => {
  const { life, s } = asking();
  Object.assign(s, { story: 40, seen: 40, asks: { who: 0, of: 0, day: 0, ever: true } });
  const seasons = new Set<number>();
  let now: Life = life;
  for (let i = 0; i < 24; i++) {
    const was = village(now).asks;
    now = watch(now, 20);
    if (village(now).asks.who !== 0 && village(now).asks.who !== was.who) seasons.add(Math.floor((village(now).day % 24) / 6));
  }
  expect(seasons.size).toBe(4);
  expect(now.ennui).toBe(life.ennui);
  expect(now.story.unanswered).not.toHaveProperty(['hamlet.asked']);
});

test('of the dead those stay who have been told about', () => {
  const { life, a } = asking();
  const told = tellOf(life, a.id, 902);
  let now = told;
  // One of them at a time, and not every day.
  for (let i = 0; i < 24; i++) {
    const s = village(now);
    s.people.find((p) => p.id !== a.id && p.trait !== 'goat')!.till = s.day;
    // Nobody asks about the first of them, or she would stay for that.
    for (const d of s.dead) if (d.id === 901) delete d.asked;
    now = watch(now, 20);
  }
  const { dead } = village(now);
  // Whoever somebody has asked about meanwhile takes nobody's place.
  expect(dead.filter((d) => d.asked === undefined || d.told !== undefined)).toHaveLength(6);
  expect(dead.map((d) => d.id)).toContain(902);
  expect(dead.map((d) => d.id)).not.toContain(901);
});

test('a village from before anybody asked goes on, and asks only about those who die from now on', () => {
  const all = createGame(pastimes, twists, rooms);
  const { life } = read(readFileSync(new URL('./saves/v7-pastime-2.json', import.meta.url), 'utf8'), all.pastimes);
  expect(village(life).asks).toMatchObject({ who: 0, ever: false });
  expect(village(life).dead.length).toBeGreaterThan(0);
  expect(tellable(village(life))).toEqual([]);
  const later = Array.from({ length: 150 }).reduce((l: Life) => all.step(l, { do: 'pass', to: l.now + 20, here: true }), life);
  expect(village(later).asks.ever).toBe(true);
});

/** The same village on the day on which one of them, who counts the days, has asked for your word. */
function asked(): ReturnType<typeof asking> {
  const { life, s, a, b, c } = asking();
  Object.assign(a, { till: s.day + 5, knows: 4 });
  s.asks.who = 0;
  const now = watch(life, 20);
  expect(village(now).word).toEqual({ who: a.id, given: false, till: village(now).day + 8 });
  return { life: now, s: village(now), a, b, c };
}
const does = (life: Life, key: string) => game.step(life, { do: 'deed', p: 'hamlet', key });
/** Until somebody has died whose last day is brought near. */
const buried = (life: Life, id: number) => { one(life, id).till = village(life).day + 1; return watch(life, 20); };

test('whoever had your word is to be told about whole, whatever the season, and passes on what they knew', () => {
  const { life, a, b } = asked();
  // What it will come to is said before it is given.
  expect(hamlet.deeds.promise!.costs!(village(life), {}, game.look(life, 'hamlet'))).toBe(`about ${a.till - a.born} ennui, later`);
  const given = does(life, 'promise');
  expect(given.ennui).toBe(life.ennui);
  let now = buried(given, a.id);
  const { days } = village(now).dead.find((d) => d.id === a.id)!;
  // However many die after them, their name stays.
  for (let i = 0; i < 7; i++) now = buried(now, village(now).people.find((p) => p.id !== b.id && p.trait !== 'goat')!.id);
  village(now).day += 18 - (village(now).day % 24);
  Object.assign(one(now, b.id), { trait: 'why', knows: 0, till: village(now).day + 20 });
  const told = tellOf(now, b.id, a.id);
  expect(told.ennui).toBe(now.ennui - days!);
  expect(one(told, b.id)).toMatchObject({ trait: 'gentle', knows: 4 });
  expect(village(told).word.who).toBe(0);
  expect(told.story.counts['hamlet.word-kept']).toBe(1);
});

test('the morning says what became of a word overnight, and who has what they knew', () => {
  const { life, a, b } = asked();
  const became = (left: Life, now: Life, since = 0) => [hamletView.became!(left, now, since) ?? []].flat().join(' ') || undefined;
  const given = does(life, 'promise');
  const dead = buried(given, a.id);
  expect(became(given, dead)).toMatch(new RegExp(`^${a.name} has died, and has your word\\. It takes \\d+ ennui to keep it, with \\d+ days left as you came back\\.$`));
  Object.assign(one(dead, b.id), { trait: 'why', knows: 0, till: village(dead).day + 20 });
  const told = tellOf(dead, b.id, a.id);
  expect(became(told, told)).toBe(`You kept your word to ${a.name}. ${b.name} knows everything that ${a.name} knew.`);
  // In a village a night is several generations.
  const heir = village(told).people.find((p) => p.id !== a.id && p.id !== b.id && p.trait !== 'goat')!;
  const later = structuredClone(told);
  village(later).people = village(later).people.filter((p) => p.id !== b.id);
  for (const p of village(later).people) p.knows = p.id === heir.id ? 4 : 0;
  expect(became(told, later)).toBe(`You kept your word to ${a.name}. ${b.name} has died since, and ${heir.name} knows everything that ${a.name} knew.`);
  // They may have died before the evening was over.
  expect(became(later, later)).toBe(became(told, later));
  one(later, heir.id).knows = 0;
  expect(became(told, later)).toBe(`You kept your word to ${a.name}. ${b.name} has died since, and nobody knows when winter comes any more.`);
  // What was paid for before that evening has had its morning.
  expect(became(told, later, told.now + 1)).toBeUndefined();
  // A habit may have kept it in the night.
  const by = structuredClone(told);
  for (const x of by.spent) x.by = 9;
  expect(became({ ...dead, now: dead.now - 1 }, by)).toBe(`You kept your word to ${a.name}. ${b.name} knows everything that ${a.name} knew.`);
  // Whoever is told about them after that is told about somebody, and no word is kept once more.
  Object.assign(one(told, heir.id), { trait: 'sings', till: village(told).day + 20 });
  const more = tellOf({ ...told, now: told.now + 20, ennui: 100 }, heir.id, a.id);
  expect(more.spent.length).toBeGreaterThan(told.spent.length);
  expect(became(more, more, told.now + 1)).toMatch(new RegExp(`^${heir.name} has not forgotten what you said about ${a.name}`));
});

test('the morning says who has waited for the player all night, and who has died where a hand had put them, and of anybody else nothing', () => {
  const { life, a, b } = asking();
  const became = (left: Life, now: Life) => [hamletView.became!(left, now, left.now) ?? []].flat().join(' ') || undefined;
  const left = structuredClone(life);
  const s = village(left);
  s.word.who = 0;
  // Nobody else knows it, and they have two days left.
  for (const p of s.people) p.knows = 0;
  Object.assign(one(left, a.id), { knows: 4, born: s.day - 30, till: s.day + 2, paid: b.name });
  const later = pass(left, 8 * 3600);
  const there = one(later, a.id);
  const over = village(later).day - (there.due ?? there.till);
  expect(over).toBeGreaterThan(100);
  const waits = [`${a.name} would have died ${over} days ago, and has waited for you instead.`, `${a.name} has been meaning to die for ${over} days, and wanted to see you first.`, `They came for ${a.name} ${over} days ago, and were told that you would be back.`][a.id % 3]!;
  expect(became(left, later)).toBe(waits);
  // It comes before what became of a word, and that is said as well.
  const [was, now] = [structuredClone(left), structuredClone(later)];
  village(was).word = { who: 990, given: false, till: 0 };
  was.spent = [{ at: was.now, n: 20, what: `to keep your word, and tell ${a.name} about Wen`, by: 0 }];
  expect(became(was, now)).toBe(`${waits} You kept your word to Wen. ${a.name} has not forgotten any of it.`);
  // Whoever had waited as long already has been told of, and nobody is told of somebody they had nothing to do with.
  expect(became(later, later)).toBeUndefined();
  one(left, a.id).paid = null;
  one(left, a.id).kept = false;
  expect(became(left, later)).toBeUndefined();
  // Once they are gone, whom a hand had put there is named with the place.
  one(left, a.id).kept = true;
  const gone = structuredClone(later);
  village(gone).people = village(gone).people.filter((p) => p.id !== a.id);
  village(gone).losses = [{ who: a.name, how: 'died at the Field', read: 0 }];
  expect(became(left, gone)).toBe(`${a.name} has died at the Field, where you had put them.`);
  // Of several there are only the names, as on the page.
  one(left, b.id).kept = true;
  village(gone).losses.push({ who: b.name, how: 'died at the Wood', read: 0 });
  expect(became(left, gone)).toBe(`${a.name} and ${b.name} are gone from where you had put them.`);
});

test('what a word takes, until when, and what comes of it is said before it is given and for as long as it is not kept', () => {
  const { life, a } = asked();
  const terms = [/24 days (of|after) their death/, /not counting those when you are away/, /If you break it, nobody asks again for two years/];
  // It stands with the answer, and what comes of saying nothing with the question.
  const [answer] = questions(village(life), undefined, 700, 0);
  expect(answer!.key).toBe('promise');
  for (const term of terms) expect(answer!.guess).toMatch(term);
  expect(hamletView.describe(life)).toMatch(/If you say nothing, they stop asking in 8 days/);
  const given = does(life, 'promise');
  village(given).just.moved = [];
  for (const term of terms) expect(hamletView.describe(given)).toMatch(term);
  const dead = buried(given, a.id);
  dead.pastimes.hamlet!.s = { ...village(dead), just: { day: -9, moved: [], died: [] } };
  expect(hamletView.describe(dead)).toMatch(new RegExp(`${a.name} your word.*There are 24 days left for that, not counting those when you are away`));
});

test('whoever was the last to know several things takes them along in one sentence', () => {
  const { life, s, a } = asking();
  for (const p of s.people) p.knows = 0;
  a.knows = FINDINGS.filter((f) => ['candles', 'calendar', 'feasts', 'letters', 'road'].includes(f.craft)).reduce((all, f) => all | f.bit, 0);
  const now = buried(life, a.id);
  const told = now.lately.filter((t) => t.p === 'hamlet' && t.kind.startsWith('lost'));
  expect(told).toHaveLength(1);
  expect(told[0]!.d.what).toMatch(/^[^,]+, [^,]+ and three other things$/);
  expect(village(now).lost).toHaveLength(5);
});

test('no habit spends on anybody else what is put by for a word that was given', () => {
  const { life, s, a, b } = asked();
  const can = (l: Life, habit: number, ennui: number) => {
    const ctx = Object.create(game.look({ ...l, ennui }, 'hamlet'), { habit: { value: habit } }) as Ctx;
    const args = { who: `p${b.id}`, of: 'p902' };
    return hamlet.deeds.tell!.can(village(l), args, ctx) || hamlet.deeds.tell!.because!(village(l), args, ctx);
  };
  const given = does(life, 'promise');
  const age = s.day - a.born;
  expect(can(life, 1, 21)).toBe(true);
  expect(can(given, 1, 21 + age - 1)).toBe(`what there was had been put by for ${a.name}, who had your word`);
  expect(can(given, 1, 21 + age)).toBe(true);
  // The card says both, and does not promise that a word is cheaper to keep in winter.
  const costs = (of: string) => hamlet.deeds.tell!.costs!(village(given), { who: '@it', of }, game.look(given, 'hamlet'));
  expect(costs('p902')).toBe(`21 ennui whenever there is that much beside the ${age} that are put by for ${a.name}, as things stand, for all of Ulf, and half of that in winter. It hands on what they were like, and not what they knew`);
  // What is taken in the end is said, and not only what they have lived so far.
  expect(costs('@word')).toBe(`${a.till - a.born} ennui whenever there is that much, as things stand, for all of ${a.name}, who has your word, and no less in winter`);
  expect(hamlet.deeds.tell!.costs!(s, { who: '@it', of: '@word' }, game.look(life, 'hamlet'))).toBe('one ennui for each day that they had, and no less in winter');
  const owed = buried(given, a.id);
  for (const day of [9, 19]) {
    village(owed).day += day - (village(owed).day % 24);
    expect(hamlet.deeds.tell!.costs!(village(owed), { who: '@it', of: '@last' }, game.look(owed, 'hamlet'))).toContain('no less in winter');
  }
  // A hand can do as it likes.
  expect(can(given, 0, 21)).toBe(true);
});

test('an absence neither lets a question for your word go by nor breaks one that was given, and a year of being there does', () => {
  const { life, a } = asked();
  const away = pass({ ...life, here: life.now - 3600 }, 40_000);
  expect(village(away).word).toMatchObject({ who: a.id, given: false });
  expect(one(away, a.id)).toBeDefined();
  const owed = buried(does(life, 'promise'), a.id);
  const night = pass(owed, 40_000);
  expect(village(night).word).toMatchObject({ who: a.id, given: true });
  // Whoever comes back hears that it has waited, and how long there is.
  expect(hamletView.now!(night)).toMatch(/^You gave \S+ your word, and it has waited for you: \d+ days are left\. (They have|There is) /);
  const year = Array.from({ length: 25 }).reduce((l: Life) => watch(l, 20), owed);
  expect(year.story.counts['hamlet.word-lost']).toBe(1);
  expect(village(year).word).toMatchObject({ who: 0, given: false });
  // Whoever says in time that it will come to nothing is asked again sooner.
  // That is not among what there is to do: it has to be said about whom.
  expect(game.offers(owed).filter((o) => o.key === 'release')).toMatchObject([{ args: { of: `p${a.id}` } }]);
  const back = game.step(owed, { do: 'deed', p: 'hamlet', key: 'release', args: { of: `p${a.id}` } });
  expect(village(back).word.who).toBe(0);
  expect(village(back).word.till).toBeLessThan(village(year).word.till);
  // The same can be said to them while they are alive, at the same price, and a card has to say which of the two it means.
  const given = does(life, 'promise');
  const [dead, alive] = ['@word', '@alive'].map((of) => ({ of })) as [{ of: string }, { of: string }];
  const can = (l: Life, args: { of: string }) => hamlet.deeds.release!.can(village(l), args, game.look(l, 'hamlet'));
  expect([given, owed].map((l) => [can(l, dead), can(l, alive)])).toEqual([[false, true], [true, false]]);
  const unsaid = game.step(given, { do: 'deed', p: 'hamlet', key: 'release', args: { of: `p${a.id}` } });
  expect(village(unsaid).word).toMatchObject({ who: 0, given: false, till: village(given).day + 24 });
  expect(unsaid.ennui).toBe(given.ennui);
  expect(unsaid.lately.at(-1)!.kind).toBe('word-unsaid');
  expect(can(unsaid, alive)).toBe(false);
  // Whoever says nothing is not asked by the same one for ever.
  expect(village(Array.from({ length: 9 }).reduce((l: Life) => watch(l, 20), life)).word.who).toBe(0);
});

test('a card from an older save that takes a word back says whose, and does it as before', () => {
  const save = JSON.parse(readFileSync(new URL('./saves/v12-pastime-2.json', import.meta.url), 'utf8')) as { life: Life };
  const card = { name: 'x', when: { p: 'hamlet', key: 'died' }, ifs: [], dos: [{ p: 'hamlet', key: 'release', args: {} }] };
  Object.assign(save.life.habits[0]!, card);
  const whole = createGame(pastimes, twists, rooms);
  const { life } = read(JSON.stringify(save), whole.pastimes);
  expect(life.habits[0]!.dos).toEqual([{ p: 'hamlet', key: 'release', args: { of: '@word' } }]);
  const [d] = village(life).dead;
  village(life).word = { who: d!.id, given: true, till: village(life).day + 9 };
  expect(hamlet.deeds.release!.can(village(life), life.habits[0]!.dos[0]!.args, whole.look(life, 'hamlet'))).toBe(true);
});

test('whoever comes back to a village in which nothing else has waited is asked for something', () => {
  const { life, s } = asking();
  Object.assign(s, { story: 40, seen: 28, odd: ['elder', 'bees', 'flood', 'stone', 'theatre', 'twins', 'choir', 'beloved', 'statue', 'goat'], memory: { ...s.memory, due: 0 } });
  s.found = Object.fromEntries(FINDINGS.map((f) => [f.craft, 1]));
  s.lastFind = 40;
  const back = pass({ ...life, here: life.now - 3600 }, 12 * 3600);
  expect(village(back).waits === '' || village(back).word.who !== 0).toBe(true);
  expect(game.doable(back).map((d) => d.key)).toContain('promise');
});

test('a village from before anybody asked for a word goes on, and somebody asks for it', () => {
  const all = createGame(pastimes, twists, rooms);
  const text = readFileSync(new URL('./saves/v8-pastime-2.json', import.meta.url), 'utf8');
  expect(JSON.parse(text).life.pastimes.hamlet.s).not.toHaveProperty('word');
  const { life } = read(text, all.pastimes);
  expect(village(life).word).toEqual({ who: 0, given: false, till: 0 });
  const later = Array.from({ length: 120 }).reduce((l: Life) => all.step(l, { do: 'pass', to: l.now + 20, here: true }), life);
  expect(later.story.counts['hamlet.word-asked']).toBeGreaterThan(0);
});

/** A village with a habit, in which a hand has just put the youngest who knows nothing at the Watch. */
function justPut(args: Record<string, string>, key = 'lost') {
  const { life, s, a, b, c } = asking();
  // Nobody asks to be anywhere else, and nobody has anything against anybody.
  for (const p of s.people) Object.assign(p, { wish: 'field', trait: 'hungry' });
  a.born = s.day - 5;
  const met = { ...life.firsts, [`signal:hamlet.${key}`]: 0 };
  const wrote = game.step({ ...life, firsts: met, wonder: 1000 }, { do: 'write', habit: { name: 'x', when: { p: 'hamlet', key }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args }] } });
  const put = game.step(wrote, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${a.id}`, to: 'watch' } });
  /** Whether a habit could do that at this moment, or else why not. */
  const asked = (l: Life, who: string, to: string, subject = `p${a.id}`) => {
    const ctx = Object.create(game.look(l, 'hamlet'), { habit: { value: 1 }, subject: { value: subject } }) as Ctx;
    return hamlet.deeds.put!.can(village(l), { who, to }, ctx) || hamlet.deeds.put!.because!(village(l), { who, to }, ctx);
  };
  return { life: put, a, b, c, asked };
}

test('whoever a hand has just put somewhere is passed over by “whoever”, and a card about them leaves them there and says so', () => {
  const { life, a, asked } = justPut({ who: '@pupil', to: 'hill' });
  const why = `you had put ${a.name} at the Watch yourself, and no habit undoes that for some days`;
  expect(asked(life, '@it', 'hill')).toBe(why);
  // Somebody else is as good, and is taken instead.
  expect(asked(life, '@pupil', 'hill')).toBe(true);
  for (const p of village(life).people) if (p.id !== a.id) p.knows = 1;
  expect(asked(life, '@pupil', 'hill')).toBe(why);
  // Where they stand already that is what is in the way.
  expect(asked(life, '@it', 'watch')).toBe(`${a.name} stood at the Watch already`);
  // They can be told about somebody all the same.
  expect(hamlet.deeds.tell!.can(village(life), { who: '@pupil', of: '@last' }, Object.create(game.look(life, 'hamlet'), { habit: { value: 1 } }) as Ctx)).toBe(true);
  // A hand can do as it likes, and what it decides last is what counts.
  expect(one(game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${a.id}`, to: 'wood' } }), a.id).at).toBe('wood');
});

test('what a hand has decided stands for some days, and no longer', () => {
  const { life, a, asked } = justPut({ who: '@pupil', to: 'hill' });
  let now = life;
  let days = 0;
  while (asked(now, '@it', 'hill') !== true) {
    now = watch(now, 20);
    Object.assign(one(now, a.id), { hate: 0, ill: 0, hurt: 0 });
    days += 1;
  }
  expect(days).toBe(HELD);
  expect(one(now, a.id).at).toBe('watch');
});

test('nobody is left beside somebody they cannot stand, or with a cough, by a card that is about them', () => {
  const { life, a, b, asked } = justPut({ who: '@it', to: 'hill' });
  Object.assign(one(life, a.id), { hate: b.id });
  expect(asked(life, '@it', 'hill')).not.toBe(true);
  one(life, b.id).at = 'watch';
  expect(asked(life, '@it', 'hill')).toBe(true);
  Object.assign(one(life, a.id), { hate: 0, ill: village(life).day + 3 });
  expect(asked(life, '@it', 'hill')).toBe(true);
});

test('whoever asks about somebody a hand has placed hears which habit would have moved them, and that it did not', () => {
  const { life, a } = justPut({ who: '@it', to: 'hill' }, 'asked');
  const why = new Reasons(game);
  Object.assign(village(life).asks, { who: 0, day: -9 });
  Object.assign(village(life), { story: 40, seen: 40, day: village(life).day + 18 - (village(life).day % 24) });
  one(life, a.id).held = village(life).day + 8;
  let now = life;
  // Until it is they who ask.
  for (let i = 0; i < 12 && !why.yielded('hamlet', `p${a.id}`); i++) {
    for (const p of village(now).people) if (p.id !== a.id) p.trait = 'goat';
    one(now, a.id).held = village(now).day + 8;
    now = game.step(now, { do: 'pass', to: now.now + 20, here: true }, { call() {}, tale: (t) => why.tale(t), stuck: (...x) => why.stuck(...x), touched: (...x) => why.touched(...x) });
  }
  expect([...why.yielded('hamlet', `p${a.id}`)!.values()][0]!.say).toBe(`put them at the Hill, but you had put ${a.name} at the Watch yourself, and no habit undoes that for some days`);
  expect(why.did('hamlet', `p${a.id}`)).toBeUndefined();
});

test('a village from before a hand counted for some days goes on, and whom a hand had just put somewhere counts', () => {
  const all = createGame(pastimes, twists, rooms);
  const text = readFileSync(new URL('./saves/v9-pastime-2.json', import.meta.url), 'utf8');
  const old = JSON.parse(text).life.pastimes.hamlet;
  expect(old.v).toBe(8);
  const { life } = read(text, all.pastimes);
  const s = village(life);
  expect(s.people.map((p) => p.held)).toEqual(old.s.people.map((p: Person) => (p.kept ? p.since + HELD : 0)));
  expect(s.people.some((p) => p.held > s.day)).toBe(true);
  expect(s.yours).toEqual([]);
  expect(village(all.step(life, { do: 'pass', to: life.now + 3600 })).day).toBeGreaterThan(s.day);
});

test('what a place says of what has run out is what becomes of it while everybody stays where they are', () => {
  const { life, s } = asking();
  const YEAR = 24;
  const [spring, autumn, snow] = [2, 13, 19].map((x) => s.day - (s.day % YEAR) + x) as [number, number, number];
  let [over, out] = [0, 0];
  for (const of of ['grain', 'fuel'] as const) for (const day of [spring, autumn, snow]) for (const store of [0, 150]) for (let n = 0; n <= s.people.length; n++) {
    const from = structuredClone(life);
    const at = village(from);
    // Nobody is born, dies, falls out with anybody or comes along: they only work and eat.
    const still = (v: Hamlet) => { v.people = v.people.slice(0, s.people.length); for (const p of v.people) Object.assign(p, { trait: 'gentle', wish: 'hill', love: 0, hate: 0, hurt: 0, ill: 0, sulks: false, born: v.day - 8, till: v.day + 40, had: v.day }); };
    Object.assign(at, { day, grain: 500, fuel: 500, soil: 700, [of]: store, cough: 9999, story: 0, seen: 0, waits: '', memory: { ...at.memory, due: 0 } });
    at.people.forEach((p, i) => { p.at = i < n ? (of === 'grain' ? 'field' : 'wood') : 'hill'; });
    still(at);
    const said = outlook(at, of);
    const enough = at.people.length * (of === 'grain' ? 10 : 7);
    let now = from;
    for (let i = 1; i <= 10; i++) {
      now = watch(now, 20);
      still(village(now));
      const [has, name] = [village(now)[of], `${of} ${store} on day ${day % YEAR} with ${n} at it, ${i} days on`];
      if (said.over === i) { expect(has, name).toBeGreaterThanOrEqual(enough); over += 1; }
      // It is not over before it has run out.
      if (said.over !== undefined && i < said.over && store === 0) expect(has, name).toBeLessThan(enough);
      if (said.out !== undefined && i < said.out) expect(has, name).toBeGreaterThanOrEqual(0);
      if (said.out === i) { expect(has, name).toBe(0); out += 1; }
    }
    // With enough coming in nobody goes without before the snow.
    if (said.share >= 100 && !said.winter) expect(said.out ?? 99, `${of}, ${n} of them`).toBeGreaterThanOrEqual(said.till);
  }
  expect(over).toBeGreaterThan(10);
  expect(out).toBeGreaterThan(10);
});

test('what came of an errand that a hand had sent somebody on can be read again, whatever is told after it, and of one that a habit did not', () => {
  const { life, s } = asking();
  Object.assign(s, { way: POST, left: 4, story: 60, lastFind: 60 });
  s.people = s.people.slice(0, 5);
  const [a] = s.people as [Person];
  const back = (from: Life) => { let l = from; for (let i = 0; i < 6; i++) l = watch(l, 20); return village(l); };
  const sent = back(game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${a.id}`, to: 'edge' } }));
  const met = (v: Hamlet) => v.yours.filter((x) => x.kind === 'met').map((x) => [x.d.who, x.errand]);
  expect(met(sent)).toEqual([[a.name, true]]);
  // Whoever a hand had put somewhere before that is somebody it is kept of in any case, and it is one thing all the same.
  const placed = structuredClone(life);
  one(placed, a.id).kept = true;
  expect(met(back(game.step(placed, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${a.id}`, to: 'edge' } })))).toEqual([[a.name, true]]);
  expect(hamletView.kept!({ ...life, pastimes: { hamlet: { ...life.pastimes.hamlet!, s: sent } } }).map((x) => x.kind)).toContain('met');
  const out = structuredClone(life);
  Object.assign(one(out, a.id), { at: 'edge', left: 'field', since: s.day });
  expect(back(out).yours.filter((x) => x.errand)).toEqual([]);
});

test('what befalls somebody whom a hand has put somewhere is kept with it, talk is not, and there is an end to it', () => {
  const { life, a } = justPut({ who: '@pupil', to: 'hill' });
  one(life, a.id).till = village(life).day + 1;
  // They are there for some days after they have been put there, and ask for nothing in that time.
  village(life).word.till = 9999;
  const { yours } = village(watch(life, 80));
  expect(yours.map((x) => x.d.who)).toEqual([a.name]);
  let now = life;
  for (let i = 0; i < 60; i++) {
    for (const p of village(now).people) p.kept = true;
    now = watch(now, 20);
    expect(village(now).yours.length).toBeLessThanOrEqual(12);
    for (const x of village(now).yours) expect(x.kind).not.toMatch(/^(love|hate|wish)$/);
  }
});

test('whoever reads a stone has read it after the days that the Hill says it takes, and a hand that put them there is not undone before that', () => {
  const { life, a } = justPut({ who: '@pupil', to: 'field' });
  const s = village(life);
  s.lost = ['calendar'];
  for (const p of s.people) p.knows = 0;
  let now = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${a.id}`, to: 'hill' } });
  let days = 0;
  while (one(now, a.id).knows === 0 && days < 20) {
    now = watch(now, 20);
    days += 1;
  }
  expect(days).toBe(READING);
  expect(one(now, a.id).at).toBe('hill');
});

test('what is said of a shortage is so: who is there and who can work, what is left, and whether the snow goes first', () => {
  const { s, a, b } = asking();
  const n = s.people.length;
  const year = s.day - (s.day % 24);
  const says = (at: 'field' | 'wood', day: number, store: number, there: readonly Partial<Person>[]) => {
    const now = structuredClone(s);
    Object.assign(now, { day: year + day, soil: 900, holy: '', years: 0, grain: 500, fuel: 500, [at === 'field' ? 'grain' : 'fuel']: store });
    now.people.forEach((p, i) => Object.assign(p, { at: 'hill', born: now.day - 9, till: now.day + 9, hurt: 0, ill: 0, wish: 'hill', ...(there[i] && { at, ...there[i] }) }));
    return shortAt(now, at, 700, 0)?.join(' ') ?? '';
  };
  const [SUMMER, WINTER, LAST] = [8, 19, 22];
  // Somebody who lies there is not nobody, and a goat is not somebody.
  expect(says('field', SUMMER, 0, [])).toContain('Nobody is in the Field.');
  expect(says('field', SUMMER, 0, [{ hurt: 9999 }, { ill: 9999 }])).toContain(`${a.name} and ${b.name} are in the Field, and in no state to work.`);
  expect(says('wood', WINTER, 0, [{ trait: 'goat' }])).toContain('Only the goat is in the Wood.');
  // One feeds some of them, and more of them feed all.
  expect(says('field', SUMMER, 0, [{}])).toMatch(/feeds .* of them, and it does not end like that\. .* goes without/);
  expect(says('field', SUMMER, 0, [{}, {}, {}])).toMatch(/bring in more than is eaten\. There is something over again in .*Nobody goes without for as long as/);
  // With something left in the winter it is said how long that lasts, and nothing is over again before it has run out.
  expect(says('field', WINTER, n * 20, [{}, {}, {}])).toMatch(/^What there is will be gone in a few days, and nothing grows until the snow goes/);
  expect(says('field', LAST, n * 25, [{}, {}, {}])).toMatch(/^What there is lasts until the snow goes, in a day or two\. Then the Field feeds all of them\./);
  // The pile and what is cut are burnt together, and what is left when the snow goes is not said to run out.
  expect(says('wood', WINTER, n * 14, [])).toContain('What there is will be gone in a few days. Nobody is in the Wood.');
  expect(says('wood', LAST, n * 14, [])).toContain('What there is lasts until then.');
  expect(says('wood', LAST, n * 14, [{}])).toMatch(/With what .* cuts, the pile lasts until then\./);
  expect(says('wood', WINTER, 0, [])).toContain('They are burning the chairs.');
  // With enough of it nothing is said.
  expect(says('field', SUMMER, n * 30, [])).toBe('');
});

/** What must be so in the village where a tale says this of it. */
const SO: readonly [says: RegExp, so: (s: Hamlet, d: Readonly<Record<string, string | number>>) => boolean][] = [
  [/Nobody has taken the place yet/, (s, d) => !s.people.some((p) => PLACE_SAY[p.at as Place] === d.at)],
  [/Somebody else is standing there/, (s, d) => s.people.some((p) => PLACE_SAY[p.at as Place] === d.at)],
  // Somebody may have worked it out later on the same day.
  [/to everyone’s surprise/, (s) => s.found.calendar === s.day || !s.people.some((p) => crafts(p.knows).includes('calendar'))],
  [/on which it was going to/, (s) => s.people.some((p) => crafts(p.knows).includes('calendar'))],
  [/That is a long life/, (_, d) => Number(d.days) >= 26],
  [/not many, even as they count/, (_, d) => Number(d.days) < 26],
  [/standing very close/, (s, d) => s.people.filter((p) => (p.at === '' ? 'their own door' : PLACE_SAY[p.at]) === d.at).length > 1],
  [/When I am on the Hill/, (s) => s.open.includes('hill')],
];

test('what is told of the village is so at the moment at which it is told', () => {
  const met = new Set<RegExp>();
  for (const seed of [4, 11, 23]) {
    let life = tended(game.begin(seed), 12);
    for (let day = 0; day < 260; day++) {
      life = game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
      const s = village(life);
      for (const t of life.lately.filter((x) => x.at > life.now - 20)) for (const say of hamlet.tales[t.kind]!.say) for (const [says, so] of SO) {
        if (!says.test(say(t.d))) continue;
        met.add(says);
        expect(so(s, t.d), `${seed}, day ${s.day}: ${say(t.d)}`).toBe(true);
      }
      // Whoever comes is put where most of the others are, by hand, so that nobody lies down alone.
      for (const p of s.people) if (p.at === '') life = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p.id}`, to: day % 3 === 0 ? 'wood' : 'field' } });
    }
  }
  expect([...met].map(String)).toEqual(expect.arrayContaining(['/Somebody else is standing there/', '/to everyone’s surprise/', '/on which it was going to/', '/That is a long life/', '/standing very close/']));
});

test('a place is called empty once those who wait for a death have been asked, and not when one of them has filled it', () => {
  const told = (habits: Life['habits']) => {
    const { life, those } = placed((s) => { s.missed = 2; }, ['wood', 'wood', 'watch']);
    const p = those(life).find((x) => x.at === 'watch')!;
    p.till = village(life).day + 1;
    // Nobody else stands there, and somebody is idle.
    for (const x of village(life).people) if (x !== p && x.at !== 'wood') x.at = '';
    let now: Life = { ...life, habits };
    for (let i = 0; i < 6; i++) now = watch(now, 20);
    const tale = now.lately.find((t) => t.kind === 'yours-3')!;
    expect(tale.d.who).toBe(p.name);
    expect(village(now).yours.filter((x) => x.kind === 'yours-3')).toHaveLength(1);
    return hamlet.tales['yours-3']!.say[0]!(tale.d);
  };
  expect(told([])).toMatch(/Nobody has taken the place yet/);
  const when = { p: 'hamlet', key: 'died' };
  const fills = { id: 1, name: 'fill it', on: true, made: 0, when, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@idle', to: '@there' } }], wear: [{ n: 0, base: 0, now: 0 }], heard: 0, done: 0, calls: [] };
  expect(told([fills])).toMatch(/Somebody else is standing there/);
});

test('a place that somebody has left empty is still theirs to fill, and where others stand it is not called empty', () => {
  const say = (kind: string, d: Readonly<Record<string, string | number>>) => hamlet.tales[kind]!.say.map((x) => x(d)).join(' ');
  expect(say('yours-3', { who: 'Orrin', at: 'the Watch', trait: '' })).toContain('Nobody has taken the place yet. They are leaving that to you.');
  expect(say('yours-3', { who: 'Orrin', at: 'the Watch', trait: '', others: 1 })).not.toContain('Nobody has taken');
  expect(say('dark', {})).toContain('the goat');
  expect(say('dark', { goatless: 1 })).not.toContain('the goat');
});

/** A village with a Hill on which three things are to be read, and nobody who could explain any of them. */
function stones() {
  const { life, a, b, c } = justPut({ who: '@it', to: 'hill.calendar' });
  const s = village(life);
  Object.assign(s, { lost: ['calendar', 'feasts', 'candles'], found: { candles: 1, calendar: 1, feasts: 1, graves: 1 }, open: ['field', 'wood', 'chandlery', 'watch', 'hill'], grain: 900 });
  for (const p of s.people) Object.assign(p, { knows: 0, till: s.day + 60 });
  Object.assign(one(life, a.id), { held: 0, kept: false });
  return { life, a, b, c };
}
const put = (life: Life, id: number, to: string) => game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${id}`, to } });
const days = (life: Life, n: number) => Array.from({ length: n }).reduce((l: Life) => watch(l, 20), life);

test('whoever is put on the Hill reads what it was said that they would, whatever is forgotten meanwhile', () => {
  const { life, a, b } = stones();
  // Nobody has chosen, so it is what a village needs first, and for the next one what is needed after that.
  expect(stoneOf(village(life), one(life, a.id))).toBe('candles');
  const now = put(life, a.id, 'hill');
  expect(one(now, a.id).stone).toBe('candles');
  expect(stoneOf(village(now), one(now, b.id))).toBe('calendar');
  village(now).way = 4;
  village(now).lost.unshift('lullaby');
  const read = days(now, READING);
  expect(crafts(one(read, a.id).knows)).toEqual(['candles']);
  expect(village(read).lost).not.toContain('candles');
  // What has stopped somebody on the way is on everybody's mind.
  expect(stoneOf(village(now), one(now, b.id))).toBe('lullaby');
});

test('a hand or a card can choose the stone, and then nobody else explains anything meanwhile', () => {
  const { life, a, b } = stones();
  // They are of one family, and have nothing against each other.
  for (const x of [a, b]) one(life, x.id).parents = [999];
  Object.assign(one(life, b.id), { at: 'hill', knows: FINDINGS.find((f) => f.craft === 'graves')!.bit });
  const now = put(life, a.id, 'hill.calendar');
  expect(one(now, a.id)).toMatchObject({ at: 'hill', stone: 'calendar', meant: true });
  const read = days(now, READING);
  expect(crafts(one(read, a.id).knows)).toEqual(['calendar']);
  expect(read.lately.some((t) => t.kind === 'recalled' && t.d.meant === 1)).toBe(true);
  // Whoever has read it is there to learn like everybody.
  expect(one(read, a.id).stone).toBeFalsy();
  // Another stone is begun from the beginning.
  const other = put(days(now, 3), a.id, 'hill.candles');
  expect(one(other, a.id)).toMatchObject({ stone: 'candles', lesson: 0 });
  one(other, a.id).lesson = READING - 1;
  expect(crafts(one(days(other, 1), a.id).knows)).toEqual(['candles']);
});

test('the goat reads nothing, whoever is told to read what they read already goes on with it, and nobody who reads a stone is said to have been taught', () => {
  const { life, a, b, c } = stones();
  one(life, c.id).trait = 'goat';
  expect(one(put(life, c.id, 'hill'), c.id).stone).toBeFalsy();
  const now = days(put(life, a.id, 'hill'), 3);
  const { stone, lesson } = one(now, a.id);
  expect(lesson).toBeGreaterThan(1);
  expect(one(put(now, a.id, `hill.${stone}`), a.id)).toMatchObject({ stone, meant: true, lesson });
  // What they have learnt from somebody beside them is not read off a stone.
  const taught = structuredClone(now);
  Object.assign(one(taught, b.id), { at: 'hill', knows: FINDINGS.find((f) => f.craft === 'graves')!.bit });
  expect(one(put(taught, a.id, `hill.${stone}`), a.id)).toMatchObject({ stone, meant: true, lesson: 0 });
  // Somebody dies beside them who was the last to know something.
  const read = put(now, a.id, `hill.${stone}`);
  Object.assign(one(read, b.id), { at: 'hill', knows: FINDINGS.find((f) => f.craft === 'graves')!.bit, till: village(read).day + 1 });
  const dead = watch(read, 20);
  expect(dead.lately.map((t) => t.kind)).toContain('lost');
  expect(dead.lately.map((t) => t.kind)).not.toContain('lostnear');
});

test('a card says which stone, does nothing where nobody has forgotten that, and says so', () => {
  const { life, a } = stones();
  const ctx = Object.create(game.look(life, 'hamlet'), { habit: { value: 1 }, subject: { value: `p${a.id}` } }) as Ctx;
  const { can, because, slots, called } = hamlet.deeds.put!;
  expect(can(village(life), { who: '@it', to: 'hill.calendar' }, ctx)).toBe(true);
  expect(slots![1]!.options(village(life), true)).toContainEqual({ value: 'hill.calendar', say: 'at the Hill, to read when winter comes' });
  expect(slots![1]!.options(village(life), true).map((o) => o.value)).not.toContain('hill.road');
  expect(called!({ who: '@youngest', to: 'hill.calendar' })).toBe('put the youngest at the Hill, to read when winter comes');
  village(life).lost = ['feasts'];
  expect(can(village(life), { who: '@it', to: 'hill.calendar' }, ctx)).toBe(false);
  expect(because!(village(life), { who: '@it', to: 'hill.calendar' }, ctx)).toBe('nobody had forgotten when winter comes');
});

test('a day on which work is left undone is counted: nobody in the Wood, nobody in the Field while there is no snow, or somebody by the doors who could be in either', () => {
  const counted = (change: (s: Hamlet) => void) => {
    const life = settled();
    const s = village(life);
    Object.assign(s, { day: 26, holy: '', lost: [] });
    s.people.forEach((p, i) => Object.assign(p, { trait: 'gentle', wish: 'hill', at: i % 2 === 0 ? 'field' : 'wood', born: 10, since: 12, till: 60, hurt: 0, ill: 0, sulks: false }));
    change(s);
    const day = game.step(life, { do: 'pass', to: life.now + 20 });
    return (day.story.counts['hamlet.undone'] ?? 0) - (life.story.counts['hamlet.undone'] ?? 0) > 0;
  };
  const all = (at: Place | '') => (s: Hamlet) => { for (const p of s.people) p.at = at; };
  expect(counted(() => {})).toBe(false);
  expect(counted(all('field'))).toBe(true);
  expect(counted(all('wood'))).toBe(true);
  // Nobody has anything to do in the Field once it snows.
  expect(counted((s) => { all('wood')(s); s.day = 42; })).toBe(false);
  expect(counted((s) => { s.people[0]!.at = ''; })).toBe(true);
  // Whoever is ill, or a child, is not idle, and in its first year nobody expects anything of a village.
  expect(counted((s) => { Object.assign(s.people[0]!, { at: '', ill: 40 }); })).toBe(false);
  expect(counted((s) => { Object.assign(s.people[0]!, { at: '', born: 25 }); })).toBe(false);
  expect(counted((s) => { all('field')(s); s.day = 12; for (const p of s.people) p.born = 0; })).toBe(false);
});

test('whoever was told about somebody and took after them is remembered as that, and with whom it was', () => {
  const life = structuredClone(settled());
  const s = plain(life);
  const [a] = s.people as [Person];
  Object.assign(a, { trait: 'restless', till: s.day + 1 });
  Object.assign(s, { asks: { ...s.asks, ever: true }, dead: [{ id: 9001, name: 'Osk', at: 'field', trait: 'why', days: 3, love: 0, hate: 0 }] });
  const told = game.step({ ...life, habits: [], ennui: 50 }, { do: 'deed', p: 'hamlet', key: 'tell', args: { who: `p${a.id}`, of: 'p9001' } });
  expect(village(watch(told, 40)).dead.find((d) => d.id === a.id)).toMatchObject({ trait: 'why', after: 'Osk' });
});
