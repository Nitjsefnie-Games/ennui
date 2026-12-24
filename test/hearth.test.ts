import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, Life } from '../src/core/types.ts';
import { folk, hamlet, HELD, whyNot, YEAR, type Hamlet, type Person, type Place } from '../src/pastimes/hamlet/rules.ts';
import { questions } from '../src/pastimes/hamlet/questions.ts';
import { noSince, shrunk } from '../src/pastimes/hamlet/since.ts';
import { laid, table } from '../src/pastimes/hamlet/table.ts';
import { undoing } from '../src/pastimes/hamlet/undo.ts';
import { helps, sayWanes, sends, wanes } from '../src/pastimes/hamlet/wanes.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What the page of pastime 2 says of the worst that happens there, and in time: whose doing it was, that it goes on, and who has waited. */

const game = createGame(pastimes, twists, rooms);
const saved = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const day = (life: Life): Life => game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
const days = (life: Life, n: number): Life => { for (let i = 0; i < n; i++) life = day(life); return life; };
const deed = (life: Life, key: string, args = {}): Life => game.step(life, { do: 'deed', p: 'hamlet', key, args });
const one = (life: Life, id: number) => village(life).people.find((p) => p.id === id)!;
const put = (key: string, who: string, to: string): HabitDraft => ({ name: `${key} ${who} ${to}`, when: { p: 'hamlet', key }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who, to } }] });
const having = (life: Life, ...drafts: readonly HabitDraft[]): Life => ({ ...life, habits: [...life.habits, ...drafts.map((x, i) => fresh(x, life.nextHabit + i, life.now))], nextHabit: life.nextHabit + drafts.length });
const habit = (life: Life) => (id: number) => life.habits.find((h) => h.id === id);

/** Grown people in the middle of their lives, on this day of the tenth year. */
function town(places: readonly Place[], on = 3, over: Partial<Hamlet> = {}): Life {
  const life = structuredClone({ ...saved('v17-pastime-2'), habits: [], taken: [], ennui: 0 });
  const s = village(life);
  const like = s.people.find((p) => p.trait !== 'goat' && p.name !== s.soul)!;
  const today = YEAR * 9 + on;
  Object.assign(s, { day: today, grain: 800, fuel: 800, soil: 1000, open: ['field', 'wood', 'chandlery', 'watch', 'hill', 'school', 'edge'], lost: [], choice: '', waits: '', holder: 0, cough: 9999, holy: '', customs: ['lantern'], short: { grain: false, winter: false, fuel: false, heads: false, soil: false },
    without: { who: '', days: 0, hand: false, till: 0, by: 0, made: 0, ate: false }, word: { who: 0, given: false, till: 9999 }, asks: { who: 0, of: 0, day: 0, ever: false }, most: { n: places.length, day: today, left: 2 * YEAR, low: { n: places.length, day: today }, since: noSince() }, losses: [], laid: 1, undo: null, looked: 9, ...over });
  s.bucket = { ...s.bucket, open: 0, whose: '', at: '' };
  s.people = places.map((at, i): Person => ({ ...structuredClone(like), id: 1000 + i, name: `N${i}`, trait: 'counts', wish: 'field', at, born: today - 9 - (i % 5), till: today + 22, since: today - 5, parents: [], love: 0, hate: 0, knows: 32, lesson: 0, hurt: 0, ill: 0, sulks: false, asked: 0, moved: 0, kept: false, held: 0, by: 0 }));
  s.next = 2000;
  return life;
}
const of = (place: Place, n: number): Place[] => Array.from({ length: n }, () => place);

test('a habit is blamed for what it did as it is written now, and what it did before that is told as that', () => {
  let life = having(town([...of('field', 6), ...of('hill', 3)], 23), put('thaw', '@from-field', 'wood'), put('thaw', '@from-field', 'hill'));
  const [wood, hill] = life.habits.map((h) => h.id) as [number, number];
  village(life).most.n = 14;
  life = days(life, 2);
  expect(shrunk(village(life), habit(life))).toMatch(/“thaw @from-field wood” took one of them from the Field, and “thaw @from-field hill” took one of them from the Field\.$/);
  life = game.step(life, { do: 'write', habit: { ...put('snow', '@knows', 'school'), id: wood } });
  const said = shrunk(village(life), habit(life));
  expect(said).toContain('hat your habits said before you rewrote them took one of them from the Field');
  expect(said).toContain('“thaw @from-field hill” took one');
  expect(said).not.toContain('@knows');
  // What it does from then on is its own again, and what was is not forgotten over it.
  const again = having(life);
  again.habits = again.habits.map((h) => (h.id === wood ? { ...h, when: { p: 'hamlet', key: 'thaw' }, dos: put('', '@from-field', 'wood').dos } : h));
  village(again).day = YEAR * 10 - 1;
  const now = days(again, 2);
  expect(village(now).most.since.by[wood]).toMatchObject({ hands: 1, made: habit(now)(wood)!.made });
  expect(village(now).most.since.then).toEqual({ sacks: 0, hands: 1, dead: 0 });
  expect(village(now).most.since.by[hill]!.hands).toBe(2);
});

test('a village from before that was told apart knows which habit had done more than it can have since it was written', () => {
  const old = JSON.parse(readFileSync(new URL('./saves/v17-pastime-2.json', import.meta.url), 'utf8')) as { life: Life };
  const was = village(old.life);
  const life = saved('v17-pastime-2');
  const s = village(life);
  expect([old.life.pastimes.hamlet!.v, life.pastimes.hamlet!.v]).toEqual([17, hamlet.v]);
  expect(s).toMatchObject({ day: was.day, undo: null, looked: 0, most: { n: was.most.n, low: { n: folk(was), day: was.most.day } } });
  const said = shrunk(s, habit(life));
  expect(said).toMatch(/hat your habits said before you rewrote them took \w+ of them from the Field/);
  expect(said).toMatch(/“Put the \w+.*” took one of them from the Field/);
  expect(said).not.toContain('cradle');
  expect(village(days(life, 30)).day).toBe(was.day + 30);
});

test('that they are getting fewer is said for as long as they are, with what would help most, and not after that', () => {
  const life = town([...of('field', 1), ...of('hill', 4), ...of('school', 4)]);
  const s = village(life);
  expect(wanes(s)).toBeUndefined();
  Object.assign(s.most, { n: 15, day: s.day - 12, low: { n: 9, day: s.day - 1 } });
  // Six have gone in twelve days, and there are five more to go until somebody comes by every day.
  expect(wanes(s)).toBe(10);
  const help = helps(s, 700)!;
  expect(help).toMatchObject({ to: 'field', over: true });
  expect(help.who.length).toBeGreaterThan(1);
  expect(sayWanes(s, 700)).toMatch(/^Nine of them, and there were fifteen\. Why\? (Two|Three) more in the Field would help most\.$/);
  // Where somebody is named for it there is no room for the reason as well.
  expect(sayWanes(s, 700, true)).toMatch(/^Nine of them, and there were fifteen\. (Two|Three) more in the Field would help most\.$/);
  expect(hamlet.fares!.counted!.people!.wanes!(s)).toBe(true);
  // Each press sends one, until a bowl is over for a child.
  let now = life;
  for (let i = 0; i < 5; i++) {
    const [send] = sends(village(now), 700);
    if (!send) break;
    now = deed(now, send.key, send.args);
  }
  expect(table(village(now)).full).toBeGreaterThan(9);
  expect(sends(village(now), 700)).toEqual([]);
  // One more of them than there were, and they are not getting fewer.
  expect(wanes({ ...s, most: { ...s.most, low: { n: 8, day: s.day - 1 } } })).toBeUndefined();
  // Nobody has gone for a while, so it is over, and that there were more of them is only what was.
  const later = { ...s, day: s.day + 9 };
  expect(wanes(later)).toBeUndefined();
  // And of a few it is not said that they are going to be a few.
  expect(wanes({ ...s, people: s.people.slice(0, 4) })).toBeUndefined();
});

test('what they have been told, and live by, can be tried without', () => {
  const s = village(town(of('field', 5)));
  expect(hamlet.chosen!(s)).toEqual([]);
  s.hunger.why = 'mouths';
  Object.assign(s.without, { who: 'all', hand: true });
  const [why, thin] = hamlet.chosen!(s);
  expect([why!.say, thin!.say]).toEqual(['what you told them, that there were too many of them', 'what you told them, that everybody goes without a little']);
  why!.without(s);
  expect(hamlet.chosen!(s).map((x) => x.key)).toEqual(['thin']);
  thin!.without(s);
  expect(hamlet.chosen!(s)).toEqual([]);
  // What a habit has said is the habit's.
  Object.assign(s.without, { who: 'all', hand: false });
  expect(hamlet.chosen!(s)).toEqual([]);
});

test('whoever has waited is there until somebody has had the page before them, and for some days after they have shown what it was', () => {
  const life = town([...of('field', 5), ...of('wood', 3)]);
  const s = village(life);
  Object.assign(s, { waits: 'letters', holder: 1000, looked: 0 });
  Object.assign(s.people[0]!, { trait: 'why', born: s.day - 60, till: s.day - 25 });
  let now = life;
  for (let i = 0; i < 3; i++) {
    // Somebody else is seen to meanwhile.
    now = day(deed(now, 'put', { who: `p${1002 + i}`, to: 'hill' }));
    expect(village(now)).toMatchObject({ waits: 'letters', holder: 1000 });
  }
  now = deed(now, 'see');
  expect(village(now).waits).toBe('');
  for (let i = 0; i < 4; i++) {
    now = day(now);
    expect(one(now, 1000), `day ${i + 1}`).toBeDefined();
  }
  expect(one(days(now, 3), 1000)).toBeUndefined();
});

test('whom a hand has put somewhere can be put back as they were, also from the Edge, until the day after', () => {
  const life = town([...of('field', 5), ...of('wood', 5)]);
  Object.assign(village(life).people[1]!, { lesson: 7, asked: 2, trait: 'stubborn' });
  for (const to of ['edge', 'school'] as const) {
    const was = structuredClone(one(life, 1001));
    const sent = deed(life, 'put', { who: 'p1001', to });
    expect(one(sent, 1001).at).toBe(to);
    expect(undoing(village(sent))?.id).toBe(1001);
    const back = deed(day(sent), 'undo', { who: 'p1001' });
    expect(one(back, 1001)).toMatchObject({ at: 'field', since: was.since, moved: 0, kept: was.kept, held: was.held });
    expect('sent' in one(back, 1001)).toBe(false);
    expect(one(deed(sent, 'undo', { who: 'p1001' }), 1001)).toEqual(was);
    expect(undoing(village(days(sent, 2)))).toBeUndefined();
  }
  expect(whyNot(village(life), one(life, 1001), 'field')).toBe('N1 stood at the Field already.');
});

test('a habit leaves whoever a hand has put somewhere where they are, or it is said why not', () => {
  const life = having(town([...of('field', 5), ...of('wood', 3), 'hill']), put('cough', '@it', 'field'));
  let now = deed(life, 'put', { who: 'p1001', to: 'hill' });
  expect(one(now, 1001).held).toBe(village(now).day + HELD);
  const s = village(now);
  s.cough = 0;
  Object.assign(one(now, 1001), { had: -99 });
  const told = (l: Life) => l.lately.filter((t) => t.kind === 'torn');
  for (let i = 0; i < 60 && one(now, 1001)?.at === 'hill'; i++) {
    Object.assign(village(now), { cough: 0 });
    now = day(now);
    if (one(now, 1001)) one(now, 1001).held = Math.max(one(now, 1001).held, village(now).day + 2);
  }
  expect(one(now, 1001).at).toBe('field');
  expect(told(now).at(-1)!.d).toMatchObject({ who: 'N1', from: 'the Hill', to: 'the Field', ill: 1 });
});

test('that every bowl is filled is not said of today where there is nothing in the barn', () => {
  const s = village(town([...of('field', 3), ...of('wood', 4)]));
  // Somebody waters it, so that the soil stays as it is.
  s.bucket.at = 'field';
  expect(laid(s)[0]).toMatch(/^As they stand now every bowl is filled, year in, year out, and \w+ (is|are) over\. That is when/);
  s.grain = 0;
  expect(laid(s)[0]).toMatch(/^There is no grain today\. As they stand now every bowl is filled once they have brought in a year’s, and \w+ (is|are) over\.$/);
  // Nor where the soil is going.
  Object.assign(s, { bucket: { ...s.bucket, at: '' }, soil: 1000 });
  expect(laid(s)[0]).toMatch(/ would be filled for seven of them, once they have brought in a year’s\. Next year it is /);
});

test('what is drawn in the snow is drawn in the snow', () => {
  const [say] = hamlet.tales['remembers-3-snow']!.say;
  expect([say!({ who: 'Oda' }), say!({ who: 'Oda', dry: 1 })]).toEqual(['Oda has drawn you, in the snow, with a stick. It is mostly a hand.', 'Oda has drawn you, in the dust, with a stick. It is mostly a hand.']);
});

test('a habit that has just been written for it hears of whoever has less than a week left already', () => {
  const life = town([...of('field', 6), ...of('wood', 2)], 3, { customs: ['lantern', 'reckoning'] });
  village(life).people[2]!.till = village(life).day + 6;
  const now = having({ ...life, now: life.now }, put('ending', '@it', 'school'));
  expect(one(days(now, 2), 1002).at).toBe('school');
});

test('a feast says what it is good for, and whether there is anything for it to be good for', () => {
  const life = town([...of('field', 6), ...of('wood', 2)]);
  const costs = (l: Life) => hamlet.deeds.feast!.costs!(village(l), {}, game.look(l, 'hamlet'));
  expect(costs(life)).toBe('20 sacks, and nobody has a grudge now');
  Object.assign(village(life).people[0]!, { hate: 1001 });
  expect(costs(life)).toBe('20 sacks, and ends every grudge');
  expect(questions(village(life), undefined, 700, 0)).toEqual([]);
});
