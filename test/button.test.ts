import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { but } from '../src/core/habits.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { DoCard, HabitDraft, Life, Tale } from '../src/core/types.ts';
// The buttons need the rules that they belong to, which begin here.
import { pastimes } from '../src/pastimes/index.ts';
import { BUTTONS, buttoned, onCoat } from '../src/pastimes/hamlet/button.ts';
import { befell } from '../src/pastimes/hamlet/moved.ts';
import { hamlet, whoCan, type Hamlet, type Person } from '../src/pastimes/hamlet/rules.ts';
import { hamletView } from '../src/pastimes/hamlet/view.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** Whoever has a button off the coat is somebody the player has picked out: they are found again, and what becomes of them is said first. */

const game = createGame(pastimes, twists, rooms);
const village = (l: Life) => l.pastimes.hamlet!.s as Hamlet;
const text = readFileSync(new URL('./saves/v27-pastime-2.json', import.meta.url), 'utf8');
const does = (life: Life, key: string, args: Record<string, string> = {}): Life => game.step(life, { do: 'deed', p: 'hamlet', key, args });
/** The village of somebody's first hour, with nothing else to answer, after the coat has hung there. */
function town(so: (s: Hamlet) => void = () => {}): Life {
  const life = structuredClone(read(text, game.pastimes).life);
  Object.assign(life, { habits: [], ennui: 0 });
  const s = village(life);
  Object.assign(s, { waits: '', choice: '', word: { who: 0, given: false, till: 99_999 }, grain: 900, fuel: 900 });
  so(s);
  return life;
}
const some = (l: Life, n: number, fits: (p: Person) => boolean = () => true): Person[] => village(l).people.filter((p) => p.trait !== 'goat' && p.name !== village(l).soul && p.at !== '' && p.at !== 'edge' && fits(p)).slice(0, n);
const give = (l: Life, all: readonly Person[]): Life => all.reduce((x, p) => does(x, 'button', { who: `p${p.id}` }), l);
const pass = (l: Life, seconds: number, tale: (t: Tale) => void = () => {}): Life => {
  for (const to = l.now + seconds; l.now < to;) l = game.step(l, { do: 'pass', to: Math.min(to, l.now + 10), here: true, at: 'hamlet' }, { call() {}, tale });
  return l;
};
const night = (l: Life): Life => game.step(game.step(game.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 8 * 3600 }), { do: 'return' });
const having = (l: Life, ...drafts: HabitDraft[]): Life => ({ ...l, habits: drafts.map((x, i) => fresh(x, i + 1, l.now)), nextHabit: drafts.length + 1 });
const card = (key: string, args: Record<string, string> = {}): DoCard => ({ p: 'hamlet', key, args });

test('in a village from before there were any nobody has one, and all three are on the coat', () => {
  expect(JSON.parse(text).life.pastimes.hamlet.v).toBe(27);
  const s = village(read(text, game.pastimes).life);
  expect(s.people.map((p) => p.button)).toEqual(s.people.map(() => null));
  expect([onCoat(s), s.memory.button]).toEqual([BUTTONS, false]);
});

test('there is nothing to give before the coat has hung there, nor where nobody is lost among the others', () => {
  const gives = (so: (s: Hamlet) => void): boolean => { const life = town(so); return buttoned(village(give(life, some(life, 1)))).length === 1; };
  expect([gives(() => {}), gives((s) => { s.coat = null; }), gives((s) => { s.people = s.people.slice(0, 8); })]).toEqual([true, false, false]);
});

test('three can have one, a fourth cannot, and one that was asked for can be given to somebody else', () => {
  const life = town();
  const four = some(life, 4);
  const all = give(life, four);
  expect(buttoned(village(all)).map((p) => p.id)).toEqual(four.slice(0, 3).map((p) => p.id));
  const other = does(does(all, 'unbutton', { who: `p${four[0]!.id}` }), 'button', { who: `p${four[3]!.id}` });
  expect(buttoned(village(other)).map((p) => p.id)).toEqual(four.slice(1).map((p) => p.id));
});

test('the death of whoever has one is told at length to somebody who is there, and the button is on the coat again', () => {
  const told: string[] = [];
  let life = town();
  for (let i = 0; i < 6; i++) {
    const [p] = some(life, 1, (x) => x.button === null);
    life = structuredClone(give(life, [p!]));
    const mine = village(life).people.find((x) => x.id === p!.id)!;
    Object.assign(mine, { till: village(life).day + 1, due: null, hurt: 0 });
    Object.assign(village(life), { eyes: [], choice: '', waits: '', word: { who: 0, given: false, till: 99_999 } });
    for (const x of village(life).people) if (x !== mine) Object.assign(x, { till: village(life).day + 40 });
    village(life).dead.forEach((d) => { d.day = village(life).day - 9; });
    life = pass(life, 80, (t) => { if (t.kind === 'button-died' && t.d.who === mine.name) { expect(t.w).toBeGreaterThanOrEqual(16); told.push(sayTale(t, game.pastimes)); } });
    expect(village(life).people.some((x) => x.id === mine.id)).toBe(false);
    expect(buttoned(village(life))).toEqual([]);
  }
  expect(told).toHaveLength(6);
  expect(new Set(told.map((x) => x.replace(/\b[A-Z]\w+/g, '#').replace(/\d+/g, '#'))).size).toBe(6);
  for (const x of told) expect(x.match(/[.!?](?= |$)/g)!.length, x).toBeGreaterThan(1);
});

test('after a night every button is on somebody, and it is said first whose it was and who has it now', () => {
  for (const i of [1, 2, 3]) {
    const before = give(withChances(town(), i), some(town(), 3));
    const life = night(before);
    const s = village(life);
    expect(buttoned(s)).toHaveLength(3);
    const evening = buttoned(village(before));
    for (const p of evening) expect(buttoned(s).some((x) => x.id === p.id || x.button === p.name), p.name).toBe(true);
    const gone = evening.filter((p) => !s.people.some((x) => x.id === p.id));
    expect(gone.length).toBeGreaterThan(0);
    const heirs = gone.map((p) => s.people.find((x) => x.button === p.name)!.name);
    const became = (hamletView.became!(before, life, 0) as readonly string[]).join(' ');
    for (const name of [...gone.map((p) => p.name), ...heirs]) expect(became.split('. ').slice(0, 2).join('. ')).toContain(name);
    const [first] = befell(s, false);
    expect(first!.what).toBe('lost');
    for (const name of heirs) expect(first!.says).toContain(name);
    // In the Chronicle each of them is told of once, by where the button is now.
    const read = hamletView.kept!(life).filter((x) => x.kind === 'button-on');
    expect(read.every((x) => x.first)).toBe(true);
    expect(read.map((x) => x.d.heir).sort()).toEqual(heirs.sort());
  }
});

test('whoever had been put there by hand as well is told of once', () => {
  const before = structuredClone(give(town(), some(town(), 3)));
  for (const p of village(before).people) Object.assign(p, { kept: p.button !== null });
  const life = night(before);
  const became = (hamletView.became!(before, life, 0) as readonly string[]).join(' ');
  for (const p of buttoned(village(before))) if (!village(life).people.some((x) => x.name === p.name)) expect(became.split(p.name), p.name).toHaveLength(2);
  expect(became).not.toContain('where you had put them');
});

test('the one who comes back brings the button along', () => {
  const life = town((s) => { const p = s.people.find((x) => x.name === s.soul)!; p.till = s.day + 1; p.due = null; Object.assign(s.memory, { granted: 0, asking: false }); });
  const soul = village(life).people.find((x) => x.name === village(life).soul)!;
  let now = pass(give(life, [soul]), 60);
  expect([village(now).memory.button, onCoat(village(now)), buttoned(village(now)).length]).toEqual([true, 2, 0]);
  for (let i = 0; i < 90 && buttoned(village(now)).length === 0; i++) {
    now = pass(now, 20);
    if (village(now).choice !== '' || (village(now).waits !== '' && village(now).waits !== 'back')) Object.assign(village((now = structuredClone(now))), { choice: '', waits: '' });
    if (village(now).waits === 'back') now = does(now, 'see');
  }
  expect(buttoned(village(now)).map((p) => p.name)).toEqual([soul.name]);
  expect(village(now).memory.button).toBe(false);
});

test('what befalls whoever has one comes before what befalls anybody else', () => {
  const life = town();
  const [a, b] = some(life, 2);
  const s = village(give(life, [b!]));
  s.just = { day: s.day, moved: [a!, b!].map((p) => ({ who: p.name, to: p.at as 'field' })), died: [{ who: 'Osk', at: 'at the Field' }] };
  s.losses = [];
  const people = s.people.map((p) => (p.id === a!.id || p.id === b!.id ? { ...p, kept: false } : p));
  expect(befell({ ...s, people }, false).map((x) => x.what)).toEqual(['picked', 'died', 'moved']);
  // Also where a habit has undone what a hand had said, for the one and the other.
  const undone = { ...s, people, just: { ...s.just, moved: s.just.moved.map((m) => ({ ...m, from: 'shrine' as const })) } };
  const told = befell(undone, false);
  expect(told.map((x) => x.what)).toEqual(['away', 'died', 'away']);
  expect(told[0]!.says).toContain(b!.name);
});

test('from the first one on a habit has a word for them, and none before that', () => {
  const life = town();
  const words = (l: Life) => [whoCan(village(l)).some((x) => x.value === '@button'), 'sense:hamlet.button' in l.firsts, 'deed:hamlet.keep' in l.firsts];
  expect(words(life)).toEqual([false, false, false]);
  const one = give(life, some(life, 1));
  expect(words(one)).toEqual([true, true, true]);
  const [p] = buttoned(village(one));
  const asks = (id: number) => hamlet.senses.button!.read(village(one), but(game.look(one, 'hamlet'), { subject: `p${id}` }));
  expect([asks(p!.id), asks(village(one).people.find((x) => x.id !== p!.id)!.id)]).toEqual(['yes', 'no']);
});

test('a habit that puts them somewhere takes the next one who is not there yet', () => {
  const life = town((s) => { for (const p of s.people) if (p.at === 'hill') p.at = 'field'; });
  const three = some(life, 3, (p) => p.at !== 'hill' && p.hurt <= 0 && p.trait !== 'stubborn' && !p.sulks && p.ill <= village(life).day);
  let now = structuredClone(having(give(life, three), { name: 'up there', when: { p: 'hamlet', key: 'died' }, ifs: [], dos: [card('put', { who: '@button', to: 'hill' })] }));
  for (const p of village(now).people) Object.assign(p, { held: 0, hurt: 0, ill: 0, ...(three.some((x) => x.id === p.id) && { born: village(now).day - 8, till: village(now).day + 60 }) });
  const put = hamlet.deeds.put!;
  const ctx = but(game.look(now, 'hamlet'), { habit: 1 });
  for (let i = 0; i < 3; i++) {
    expect(put.can(village(now), { who: '@button', to: 'hill' }, ctx)).toBe(true);
    put.act(village(now), { who: '@button', to: 'hill' }, ctx);
    expect(buttoned(village(now)).filter((p) => p.at === 'hill')).toHaveLength(i + 1);
  }
  expect(put.can(village(now), { who: '@button', to: 'hill' }, ctx)).toBe(false);
});

test('a habit can keep them where they are, and no other takes them from there meanwhile', () => {
  const life = town();
  const [p] = some(life, 1, (x) => x.at === 'field' && x.hate === 0);
  const now = structuredClone(give(life, [p!]));
  const s = village(now);
  const mine = s.people.find((x) => x.id === p!.id)!;
  // It was no hand that put them there, and all the others in the Field are gone.
  Object.assign(mine, { kept: false, held: 0, hurt: 0, ill: 0, sulks: false, by: 3 });
  s.people = s.people.filter((x) => x === mine || x.at !== 'field');
  const ctx = but(game.look(now, 'hamlet'), { habit: 1 });
  const taken = () => hamlet.deeds.put!.can(s, { who: '@from-field', to: 'wood' }, ctx);
  expect(taken()).toBe(true);
  expect(hamlet.deeds.keep!.can(s, {}, ctx)).toBe(true);
  hamlet.deeds.keep!.act(s, {}, ctx);
  expect([taken(), hamlet.deeds.keep!.can(s, {}, ctx)]).toEqual([false, false]);
  // That is not something for a hand, which has only to put them there.
  expect(hamlet.deeds.keep!.can(s, {}, but(ctx, { habit: 0 }))).toBe(false);
});
