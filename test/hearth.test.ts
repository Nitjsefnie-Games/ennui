import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft, Life } from '../src/core/types.ts';
import { breadIn, folk, hamlet, HELD, kinOut, POST, whyNot, YEAR, type Hamlet, type Person, type Place } from '../src/pastimes/hamlet/rules.ts';
import { goesOn } from '../src/pastimes/hamlet/flow.ts';
import { questions } from '../src/pastimes/hamlet/questions.ts';
import { remedies } from '../src/pastimes/hamlet/short.ts';
import { noSince, shrunk } from '../src/pastimes/hamlet/since.ts';
import { laid, table } from '../src/pastimes/hamlet/table.ts';
import { undoing } from '../src/pastimes/hamlet/undo.ts';
import { broke } from '../src/pastimes/hamlet/vow.ts';
import { befell } from '../src/pastimes/hamlet/moved.ts';
import { plight, sayPlight, weighsPlight } from '../src/pastimes/hamlet/plight.ts';
import { eases, helps, sayBowls, sends, wanes } from '../src/pastimes/hamlet/wanes.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { liveOthers, mindedOf } from '../src/ui/odds.ts';
import { sayVerdict, settled, toDo, type Verdict } from '../src/ui/verdict.ts';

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
  // Somebody can go and ask others who are getting fewer, and there is bread to be made: both are there to be pressed.
  expect(helps(s, 700).map((x) => x.to)).toEqual(['edge', 'field']);
  expect(sends(s, 700).map((x) => x.args.to)).toEqual(['edge', 'field']);
  s.kin = s.day;
  const [help] = helps(s, 700);
  expect(help!.to).toBe('field');
  expect(help!.full).toBeGreaterThan(9);
  expect(help!.who.length).toBeGreaterThan(1);
  expect(sayBowls(s, 700)).toMatch(/^One digs, and three of nine bowls are filled\. With (two|three) more in the Field it would be all of them, and \w+ over\.$/);
  // A black soil is not called worn, whatever becomes of it.
  expect(sayBowls({ ...s, soil: 1000 }, 700)).not.toContain('worn');
  weighsPlight(s, 700, true);
  expect(sayPlight(s)).toMatch(/^Nine of them, and there were fifteen\. (There is no bread for a child|Bread for a child is rare): (two|three) more should dig\.$/);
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
  // And whoever has pressed it reads at once that it is done.
  expect(plight(village(now))).toMatchObject({ done: true });
  // One more of them than there were, and they are not getting fewer.
  expect(wanes({ ...s, most: { ...s.most, low: { n: 8, day: s.day - 1 } } })).toBeUndefined();
  // Nobody has gone for a while, so it is over, and that there were more of them is only what was.
  const later = { ...s, day: s.day + 9 };
  expect(wanes(later)).toBeUndefined();
  // And of a few it is not said that they are going to be a few.
  expect(wanes({ ...s, people: s.people.slice(0, 4) })).toBeUndefined();
});

test('what a hand can do about what is lacking is told elsewhere by the answers that the page itself has', () => {
  // They are getting fewer, and the bowls say whom to send. The Field has nothing to add to that.
  const life = town([...of('field', 1), ...of('hill', 4), ...of('school', 4)]);
  Object.assign(village(life).most, { n: 15, day: village(life).day - 12, low: { n: 9, day: village(life).day - 1 } });
  const of_ = (life: Life, at: string) => hamlet.fares!.eases!(village(life), at, game.look(life, 'hamlet'));
  const said = ({ key, args, say, guess }: { key: string; args: object; say: string; guess: string }) => ({ key, args, say, guess });
  expect(of_(life, 'field').map(said)).toEqual(sends(village(life), 700).map(said));
  // The barn is empty, and there are as many of them as ever: then it is what the Field answers, but for who goes without, which is asked there.
  const bare = town([...of('field', 1), ...of('hill', 4), ...of('school', 4)], 3, { grain: 0 });
  const there = remedies(village(bare), 'field', 700, 0);
  expect(there.map((x) => x.key)).toEqual(['put', 'without', 'without']);
  const [ease, ...others] = eases(village(bare), 'field', 700, 0);
  expect([said(ease!), others]).toEqual([said(there[0]!), []]);
  // It can be done, and then it is so.
  const now = deed(bare, ease!.key, ease!.args);
  const sent = village(now).people.find((p) => `p${p.id}` === ease!.args.who)!;
  expect([sent.at, ease!.done]).toEqual(['field', `${sent.name} has gone to the Field.`]);
  // Where nothing is lacking there is nothing to be done.
  expect(of_(town([...of('field', 7), ...of('hill', 2)]), 'field')).toEqual([]);
});

test('whoever goes to the Edge from a village that was larger comes back with all who are left of another one, once a year', () => {
  const small = (over: Partial<Hamlet> = {}) => { const life = town([...of('field', 3), ...of('hill', 4)], 3, { way: POST, ...over }); const s = village(life); Object.assign(s.most, { n: 12, day: s.day - 12, low: { n: 7, day: s.day - 1 } }); return life; };
  const sent = (life: Life) => { const { key, args } = sends(village(life), 700).find((x) => x.args.to === 'edge')!; return deed(life, key, args); };
  // A save from before this has no day on which that was last so.
  expect(village(saved('v22-pastime-2')).kin).toBeNull();
  let life = sent(small());
  Object.assign(village(life), { plight: { why: 'out', day: village(life).day, pairs: [], next: village(life).next } });
  expect(sayPlight(village(life))).toMatch(/N\d has gone to ask, and is back in four days\.$/);
  // While they are out nobody else is asked to go.
  expect(sends(village(life), 700).map((x) => x.args.to)).not.toContain('edge');
  const were = new Set(village(life).people.map((p) => p.id));
  life = days(life, 5);
  const told = life.lately.find((t) => t.kind === 'kin')!;
  const names = Object.values(told.d);
  const three = village(life).people.filter((p) => !were.has(p.id) && names.includes(p.name));
  expect(three).toHaveLength(3);
  const [a, b, child] = three as [Person, Person, Person];
  expect([a.love, b.love, child.parents]).toEqual([b.id, a.id, [a.id, b.id]]);
  // Of those there are not any more so soon, and somebody who went again would bring one, as ever.
  expect(kinOut({ ...village(life), most: { ...village(life).most, n: 20 } })).toBe(false);
  expect(kinOut({ ...village(life), day: village(life).day + YEAR, most: { ...village(life).most, n: 20 } })).toBe(true);
  // Whoever has set out for them brings them, also where there are more of them by then.
  let more = sent(small());
  Object.assign(village(more).most, { n: 8 });
  more = days(more, 5);
  expect(more.lately.some((t) => t.kind === 'kin')).toBe(true);
  // They wait at the post, and nobody has been as far as that.
  expect(kinOut(village(small({ way: 1 })))).toBe(false);
  // A village that has not been larger has no beds for them.
  expect(kinOut(village(town([...of('field', 7)])))).toBe(false);
});

test('where nothing more can be done about the bread it is said until when it takes, and no bread is promised out of what the winter needs', () => {
  const full = town([...of('field', 7), 'wood'], 1, { grain: 20, kin: YEAR * 9 });
  const s = village(full);
  Object.assign(s.most, { n: 16, day: s.day - 30, low: { n: 8, day: s.day - 20 } });
  s.people[0]!.love = s.people[1]!.id;
  const in_ = breadIn(s)!;
  expect(in_).toBeGreaterThan(0);
  s.plight = { why: 'bread', day: s.day, pairs: [], next: s.next, done: true };
  expect(sayPlight(s)).toMatch(/Enough of them dig now, and there is bread for a child in .+\.$/);
  // Where the soil wears out both numbers are said, and which of them is which.
  const worn = village(town([...of('field', 7), ...of('hill', 8)], 3, { soil: 820, kin: YEAR * 9 }));
  Object.assign(worn.most, { n: 20, day: worn.day - 30, low: { n: 15, day: worn.day - 20 } });
  expect(sayBowls(worn, 700)).toMatch(/^Seven dig, and .* next year \w+.*, since the soil wears out\. With /);
  // Behind the press the bowls are said once, and in one sentence.
  expect(sayBowls(village(town([...of('field', 4), 'wood'])), 700)).toMatch(/^Now every bowl is filled, and \w+ are over\.$/);
  // In autumn there is something in the barn, and it is not over.
  const autumn = village(town([...of('hill', 8)], 14, { grain: 300 }));
  expect(breadIn(autumn)).not.toBe(0);
  // And nobody is said to have bread for a child and only nobody to have one with.
  Object.assign(autumn.most, { n: 16, day: autumn.day - 30, low: { n: 8, day: autumn.day - 20 } });
  weighsPlight(autumn, 700, true);
  expect(autumn.plight!.why).toBe('bread');
});

test('what a hand can only do once a habit can go on with, and that is offered where none does', () => {
  const life = town([...of('field', 1), ...of('hill', 5), ...of('school', 3)]);
  const met = { ...life, firsts: { ...life.firsts, 'signal:hamlet.bowl': 1 } };
  const draft = goesOn(met, 700)!;
  expect(draft.when.key).toBe('bowl');
  expect(draft.dos.map((x) => x.args)).toEqual([{ who: '@spare', to: 'field' }]);
  // It sends whom the page would name for a hand.
  const sent = village(days(having(met, draft), 3)).people.filter((p) => p.at === 'field').map((p) => `p${p.id}`);
  Object.assign(village(met).most, { n: 15 });
  expect(sent).toContain(sends(village(met), 700).find((x) => x.args.to === 'field')!.args.who);
  expect(goesOn(having(met, draft), 700)).toBeUndefined();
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
    expect(one(back, 1001).sent).toBeNull();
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

test('whoever is lost to a habit is counted before anybody has met that, and the habit is not said to make no difference', () => {
  const life = having(town([...of('field', 6), ...of('wood', 5)], 3, { left: 9, way: 9, story: 400, customs: ['lantern', 'post'] }), put('grown', '@it', '@missed'), { name: 'wood', when: { p: 'hamlet', key: 'post' }, ifs: [], dos: [{ p: 'hamlet', key: 'leave-wood', args: {} }] });
  delete life.firsts['tale:hamlet.taken'];
  const [was, now] = [{ life, habits: life.habits.slice(0, 1) }, { life, habits: life.habits }];
  for (const _ of liveOthers(game, 8 * 3600, [was, now])) { /* four nights with it and four without */ }
  const minded = mindedOf(game, life, 8 * 3600, was, now);
  const lost = minded.find((x) => x.of === 'hamlet.taken')!;
  expect(lost).toMatchObject({ good: false, loss: true, often: { was: 0 } });
  expect(lost.often!.now).toBeGreaterThan(0);
  const v: Verdict = { odds: { better: 0, by: 0, changes: [] }, minded: [lost], idle: false, word: 'leave' };
  const say = (x: Verdict) => sayVerdict(game, life, life.habits[0]!, settled(x));
  expect(say(v)).toMatch(new RegExp(`^Rewrite it, or let it rest\\. People taken along with the rest: ${lost.often!.now} a night with it, and none without it\\.$`));
  expect(say({ ...v, tired: { at: 0, p: 'hamlet', kind: 'leave-same', d: {}, w: 5, h: 1, card: 1 }, tiredly: 18 })).toContain('Things left twice running, and nothing given for them: 18 a night.');
  // Where there is good to be said of it all the same, that has its price.
  expect(say({ ...v, odds: { better: 1, by: 80, changes: [] } })).toMatch(/^Keep it\. .* It has its price\. People taken along with the rest: /);
  expect(say({ ...v, minded: [], acts: { asked: 8, did: 8, nights: 4, idle: 0, calling: 4 } })).toBe('It does something twice a night.');
  // Whoever is told of another way to write it reads for whom that is, and it comes before whatever is only worse by a number.
  const change: Verdict = { ...v, word: 'change', by: 80, way: { at: 1, draft: put('grown', '@it', 'field') } };
  expect(say(change)).toMatch(/^Change .* People taken along with the rest: /);
  const [other, mine] = life.habits as [Habit, Habit];
  expect(toDo(life.habits, (x) => (x === mine ? change : { ...v, minded: [], word: 'rest', odds: { better: -1, by: -300, changes: [] } }))).toEqual([mine, other]);
});

test('a village that stays small says what keeps it so today, and what can be done is there to be pressed', () => {
  const small = (life: Life, n = 16): Hamlet => { const s = village(life); Object.assign(s.most, { n, day: s.day - 30, low: { n: folk(s), day: s.day - 20 } }); return s; };
  // Nobody has gone for a while, and there is no bread for anybody to come.
  const hungry = town([...of('field', 1), ...of('hill', 8)], 3, { grain: 60 });
  weighsPlight(village(hungry), 700, true);
  expect(village(hungry).plight).toBeNull();
  const s = small(hungry);
  weighsPlight(s, 700, true);
  expect([wanes(s), s.plight!.why]).toEqual([undefined, 'bread']);
  expect(sends(s, 700)[0]).toMatchObject({ key: 'put', args: { to: 'field' } });
  // There is bread, and those who would take to each other never meet.
  let apart = town([...of('field', 6), 'wood']);
  small(apart).people.at(-1)!.trait = 'sings';
  weighsPlight(village(apart), 700, true);
  expect(village(apart).plight!.why).toBe('apart');
  const send = sends(village(apart), 700).find((x) => x.key === 'put');
  expect(send!.args.to).toMatch(/^@by-p\d+$/);
  apart = deed(apart, send!.key, send!.args);
  for (let i = 0; i < 12 && !village(apart).plight?.done; i++) apart = day(apart);
  expect(village(apart).people.some((p) => p.love !== 0)).toBe(true);
  // Then it is said what has come of it.
  expect(sayPlight(village(apart))).toMatch(/(Two more of them go home together now|Since then .+ born.*)\.$/);
});

test('who has been moved by the hand itself is not said to have been moved by a habit', () => {
  const s = village(town([...of('field', 2), 'wood']));
  const [a, , c] = s.people as [Person, Person, Person];
  s.just = { day: s.day, moved: [{ who: c.name, to: 'wood', from: 'field' }], died: [] };
  c.by = 7;
  const says = () => befell(s, false).map((x) => x.says).join(' ');
  expect(says()).toMatch(/a habit has moved them to the Wood/);
  c.by = -2;
  expect(says()).toMatch(/^You had put N2 at the Field\. Then your hand did that once more/);
  s.just.moved = [{ who: c.name, to: 'wood' }];
  expect(says()).not.toMatch(/habit/);
  // Whoever is where a hand has put them since is where the hand has put them.
  s.just.moved = [{ who: a.name, to: 'field', from: 'wood' }];
  Object.assign(a, { kept: true, by: 0 });
  expect(says()).toBe('');
});

test('what broke a winter is said as it is by now, once whoever was missed is back', () => {
  const s = village(town([...of('field', 2), 'wood'], 20));
  const p = s.people[0]!;
  s.vow = { ...s.vow, holds: false, why: `${p.name} is not at the Field any more` };
  const so = () => hamlet.tales.broke!.so!(s, { why: `${p.name} is not at the Field any more`, kind: 'left', who: p.name, at: 'the Field' });
  expect([broke(s), so()]).toEqual([`${p.name} was not at the Field for a while`, false]);
  p.at = 'wood';
  expect([broke(s), so()]).toEqual([`${p.name} is not at the Field any more`, true]);
});

test('whoever is old already goes to the bench as it is put there, and nobody misses it for a day of hunger', () => {
  const life = town([...of('wood', 4)], 3, { bench: { made: 1, at: '' } });
  life.ennui = 14;
  const [old, soon] = village(life).people as [Person, Person];
  old.till = village(life).day + 3;
  const sat = deed(life, 'bench', { to: 'field' });
  expect(village(sat).people.map((p) => p.at)).toEqual(['field', 'wood', 'wood', 'wood']);
  // From ten days left to eight, in one night with thin soup.
  one(sat, soon.id).till = village(sat).day + 9;
  one(sat, soon.id).since = village(sat).day - 5;
  expect(one(day(sat), soon.id).at).toBe('field');
});
