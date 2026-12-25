import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import { shortBy } from '../src/core/tasks.ts';
import type { Habit, HabitDraft, IfCard, Life, Need } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { byWorth, needsOf, SLATE, specOf, TASKS, tasksOf, withSlate, type Tasks } from '../src/twists/tasks.ts';
import { twists } from '../src/twists/index.ts';
import { sayPast } from '../src/ui/decided.ts';
import { leaving, nightAhead } from '../src/ui/odds.ts';
import type { Session } from '../src/ui/session.ts';
import { fromElsewhere, othersOn, sayAsWell, sayOthers, sayUnmoved } from '../src/ui/shared.ts';
import { atHome, lackingIn, lackOwedTo, owedTo, sayHome } from '../src/ui/home.ts';
import { eight, isOfUse, Nights, othersThan } from '../src/ui/tasks.ts';
import { sayStood, sayTakenBack, tryNight, whatDecided, withAsked, type Tried } from '../src/ui/trial.ts';
import { Watch } from '../src/ui/watched.ts';
import { sayNearer, stepsFrom } from '../src/ui/tries.ts';

/** What the page knows of a night that is tried, and does not keep to itself: who else changes what the cards go by, what decided it, how trouble got past a habit, and what has become of a promise. */

afterEach(() => { vi.unstubAllGlobals(); });
const game = createGame(pastimes, twists, rooms);
const load = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const whole = <T>(all: Generator<unknown, T>): T => { for (;;) { const { done, value } = all.next(); if (done) return value as T; } };
const card = (p: string, when: string, dos: readonly string[], ...ifs: IfCard[]): HabitDraft => ({ name: `${when} ${dos.join(' and ')}`, when: { p, key: when }, ifs, dos: dos.map((x) => { const [at, key, long] = x.split('.') as [string, string, string?]; const args: Record<string, string> = long ? { long } : {}; return { p: at, key, args }; }) });
const candle = (when: string, key: string, ...ifs: IfCard[]) => card('ember', when, [`ember.${key}`], ...ifs);
const everybody = [candle('dark', 'light'), candle('smoke', 'trim'), candle('low', 'feed'), candle('draught', 'shield'), candle('door', 'shield')];
const as = (all: readonly HabitDraft[], from = 900): Habit[] => all.map((x, i) => fresh(x, from + i, 0));
const NIGHT = 8 * 3600;
const base = load('v19-pastime-2');
const TWELVE = { p: 'ember', key: 'box', d: { n: 12 } };
const STARS = { p: 'hamlet', key: 'stars', d: { n: 0 } };
function evening(habits: readonly Habit[], task: typeof TWELVE = TWELVE): Life {
  const life = game.step({ ...base, habits: [...habits] }, { do: 'pass', to: base.now + 60, here: true, at: 'ember' });
  return { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...life.pastimes[TASKS]!, s: { ...tasksOf(life)!, now: { ...task, at: life.now, nights: 0, taken: true }, gifts: ['chalk', 'egg'], tally: null, was: null } } } };
}
const withTasks = (life: Life, some: Partial<Tasks>): Life => ({ ...life, pastimes: { ...life.pastimes, [TASKS]: { ...life.pastimes[TASKS]!, s: { ...tasksOf(life)!, ...some } } } });
/** Two nights with these habits, and what there is to say of the `i`th thing that was asked for. */
function nights(habits: readonly Habit[], task: typeof TWELVE = TWELVE): { life: Life; tried: Tried[]; say(i: number, of?: readonly Tried[]): ReturnType<typeof whatDecided> } {
  const life = leaving(game, evening(habits, task), 'ember');
  const tried = [1, 2].map((i) => whole(tryNight(game, { life: withChances(life, i) }, habits, NIGHT)));
  const names = { ...life, habits: [...habits] };
  return { life: names, tried, say: (i, of = tried) => whatDecided(game, names, needsOf(game.pastimes, tasksOf(life)!.now!), of, i, (k, n, told) => specOf(game.pastimes, task)!.amiss[k]!(task.d, n, told)) };
}

const marks = (op: 'atLeast' | 'under', v: number): IfCard => ({ p: TASKS, key: 'marks', op, v });
test('the slate names every habit that changes what its cards go by, wherever that one is, and finds it by what it did', () => {
  const slate = as([card('ember', 'dark', [`${TASKS}.turn.10800`, `${TASKS}.mark`], marks('under', 1)), candle('dark', 'light', { p: TASKS, key: 'egg', op: 'is', v: 'still' })], SLATE);
  const wipes = fresh(card('hamlet', 'snow', [`${TASKS}.wipe`]), 40, 0);
  const own = [...as(everybody.slice(1)), wipes];
  const { life, tried } = nights([...own, ...slate], STARS);
  const { some, none } = othersOn(tried, life.habits, ['ember']);
  expect(some.map((x) => [x.x.id, x.what.key])).toEqual([[40, 'marks']]);
  expect(none.map((x) => x.key)).toEqual(['egg']);
  expect(sayOthers(game, life, some)).toMatch(/^The number of marks on the door frame: “.+” \(\d+ a night\) changes that as well\.$/);
  // Over the cards of one that has nothing to do with the marks nobody is told of them.
  expect(sayAsWell(game, life, slate[0], tried, life.habits)).toContain('marks');
  expect(sayAsWell(game, life, slate[1], tried, life.habits)).toBe('');
  expect(othersOn(nights([...own.map((x) => ({ ...x, on: x !== wipes })), ...slate], STARS).tried, life.habits, ['ember']).some).toEqual([]);
});

test('where the trouble of a night comes from another place, whoever brings it about there is named, and nobody else', () => {
  const life = load('v20-asked-for-and-lent');
  const tried = [1, 2].map((i) => whole(tryNight(game, { life: withChances(life, i) }, life.habits, NIGHT)));
  const [only, ...more] = fromElsewhere(game, tried, life.habits);
  expect([only!.p, only!.say, more]).toEqual(['hamlet', 'It is made at the Chandlery, by whoever stands there.', []]);
  // The one that did the most of it stands first, and has nothing to do with the candle by its cards.
  const [first, second] = only!.all;
  expect(first!.x.dos).toMatchObject([{ p: 'hamlet', key: 'put' }]);
  expect(first!.n).toBeGreaterThan(second!.n);
  // Where no trouble came with it nobody has a hand in any.
  expect(fromElsewhere(game, tried.map(({ watched }) => ({ watched: { ...watched, came: new Set<string>() } })), life.habits)).toEqual([]);
});
test('that no other habit changes something is not said of what another one is there to do something about, whatever came of it on these few nights', () => {
  const [stale, egg] = [{ p: 'ember', key: 'stale' }, { p: TASKS, key: 'egg' }];
  const life = evening(as([candle('door', 'shield')]), STARS);
  expect(sayUnmoved(game, life, [stale])).toBe('');
  expect(sayUnmoved(game, life, [stale, egg])).toMatch(/^No other habit changes [^,]*egg timer[^,]*\.$/);
  expect(sayUnmoved(game, { ...life, habits: [] }, [stale])).toBe('No other habit changes the air in your hand.');
});
test('whoever turns an egg timer that is running changes it, although it runs before and after that', () => {
  const slate = as([candle('dark', 'light', { p: TASKS, key: 'egg', op: 'is', v: 'still' }), card('ember', 'dark', [`${TASKS}.turn.3600`], { p: TASKS, key: 'egg', op: 'is', v: 'still' })], SLATE);
  const again = fresh(card('ember', 'smoke', [`${TASKS}.turn.10800`]), 41, 0);
  const { tried, life } = nights([...as(everybody.slice(1)), again, ...slate], STARS);
  expect(othersOn(tried, life.habits, ['ember']).some.map((x) => x.x.id)).toEqual([41]);
});

const calm: IfCard = { p: 'ember', key: 'force', op: 'under', v: 2 };
test('that it was dark in the morning is told by what put it out last, and by what held back whoever would have lit it', () => {
  const { tried, say } = nights(as([candle('dark', 'light', calm), ...everybody.slice(1, 3)]));
  const dark = tried.filter((x) => !x.came[1]!.ok);
  expect(dark.length).toBeGreaterThan(0);
  const said = say(1, [dark[0]!])!.say;
  expect(said).toMatch(/^A light in the morning: it was so until .+ before the end\. Then .+\./);
  const last = dark[0]!.watched.gaps[1]!.at(-1)!;
  expect(last).toMatchObject({ last: true });
  if (last.asked.get(900)) expect(said).toContain('“if the draught is under a gust” held it back');
  else expect(said).toMatch(/Nothing has called “.+” since\./);
});
test('what never began is not said to have come to an end', () => {
  const { say } = nights(as(everybody.slice(1)), STARS);
  expect(say(1)!.say).not.toContain('came to an end');
});

test('trouble that a habit is there for says how it got past: a card, or something that nobody waits for', () => {
  const stale: IfCard = { p: 'ember', key: 'stale', op: 'atLeast', v: 10 };
  const held = nights(as(everybody.with(3, candle('draught', 'shield', stale)).slice(0, 4))).say(0)!;
  expect(held.say).toContain('Times that a draught put it out');
  expect(held.past).toMatchObject({ h: 903 });
  expect(held.past!.say).toContain('“if the air in your hand is at least 10 breaths old” held it back');
  const other = nights(as(everybody.toSpliced(3, 1))).say(0)!;
  expect(other.past!.say).toMatch(/is there for that, and waits for “a slow draught is at the door”\. .+ it was “a draught is coming”, and nobody waits for that\./);
  // Whoever waits for it and does something elsewhere is somebody who waits for it.
  const away = card('ember', 'draught', []);
  away.dos = [{ p: 'hamlet', key: 'put', args: { who: '@idle', to: 'wood' } }];
  expect(nights(as([...everybody.toSpliced(3, 1), away])).say(0)!.past!.say).toContain('of those who wait for that nobody does anything about it in the Ember');
  // By itself that one is not there for it.
  expect(nights(as([...everybody.slice(0, 3), away])).say(0)!.past!.say).toMatch(/^Nobody is there for that/);
  expect(nights(as(everybody.slice(0, 3))).say(0)!.past!.say).toMatch(/^Nobody is there for that\. It comes with “.+”\.$/);
});
test('no sentence breaks off where a deed could not be done, also of a habit that helps from another place', () => {
  const sends = card('ember', 'brim', []);
  sends.dos = [{ p: 'hamlet', key: 'put', args: { who: '@from-chandlery', to: 'edge' } }];
  const { tried, life } = nights(as([...everybody, sends]));
  const held = tried.flatMap((x) => [...x.watched.past.values()].flat()).map((x) => x.of).filter((x) => x.how === 'held' && x.card > 0 && x.h === 905);
  for (const x of held) expect(x).toMatchObject({ say: expect.stringMatching(/./) });
  const none: Tried = { ...tried[0]!, watched: { ...tried[0]!.watched, past: new Map([['ember.drowned', [{ n: 9, of: { how: 'held', h: 905, card: 1 }, after: [] }]]]) } };
  expect(sayPast({ game, life, habits: life.habits }, 'ember', 'drowned', [none])!.say).toMatch(/Each time it could not be done\.$/);
});
test('the slate names whoever turns the timer that it waits for, and nobody for what that has nothing to do with', () => {
  const slate = as([card(TASKS, 'rings', ['ember.light']), card('ember', 'dark', [`${TASKS}.turn.1200`], { p: TASKS, key: 'egg', op: 'is', v: 'still' })], SLATE);
  const [turns, marks_] = [fresh(card('ember', 'smoke', [`${TASKS}.turn.10800`]), 41, 0), fresh(card('ember', 'low', [`${TASKS}.mark`]), 42, 0)];
  const alone = nights([...as(everybody.slice(1)), turns, marks_, slate[0]!, { ...slate[1]!, id: 43 }], STARS);
  expect(othersOn(alone.tried, alone.life.habits, []).some.map((x) => [x.x.id, x.what.key])).toEqual(expect.arrayContaining([[41, 'egg']]));
  expect(othersOn(alone.tried, alone.life.habits, []).some.filter((x) => x.what.key === 'marks')).toEqual([]);
});
test('whoever is called last and does something elsewhere is not blamed for what a hand has done', () => {
  const elsewhere = card('ember', 'draught', ['hamlet.put']);
  elsewhere.dos = [{ p: 'hamlet', key: 'put', args: { who: '@idle', to: 'wood' } }];
  const { say } = nights(as([...everybody, elsewhere]));
  const { say: said, past } = say(0)!;
  expect(said).toContain('Times that a hand was too careful');
  expect(past!.h).toBe(903);
});
test('two habits that do the same are both named, with how often each does it', () => {
  const { say } = nights(as([candle('dark', 'light', calm), ...everybody.slice(1, 3), card('hamlet', 'dark', ['ember.light'])]));
  expect(say(0)!.say).toMatch(/Matches: \d+ a night by “.+”, \d+ by “.+”/);
});

test('of so many habits at most the one that does least is named, and what counts every second time never comes to an end', () => {
  const odd = [
    { say: 'habits that touch it, one at most', of: 'hands', p: 'ember', most: 1 },
    { say: 'dark, every second time, for 99 of a hundred hours', of: 'time', so: [{ p: 'ember', key: 'lit', op: 'is', v: 'out' }], least: 990, every: 2 },
  ] as const satisfies readonly Need[];
  const with_ = createGame(pastimes.map((p) => (p.id === 'ember' ? { ...p, tasks: { ...p.tasks, box: { ...p.tasks!.box!, needs: () => odd } } } : p)), twists, rooms);
  const life = leaving(game, evening(as(everybody.slice(0, 3))), 'ember');
  const tried = [whole(tryNight(with_, { life }, life.habits, NIGHT))];
  expect(tried[0]!.came[0]).toMatchObject({ n: 3, ok: false });
  expect(whatDecided(with_, life, odd, tried, 0)!.say).toMatch(/^“.+” does the least of them, .+ a night\.$/);
  expect(tried[0]!.watched.gaps[1]).toEqual([]);
  expect(whatDecided(with_, life, odd, tried, 1)!.say).not.toContain('came to an end');
});

/** The least of a document that a sheet can be drawn on. */
class Part {
  readonly tag: string;
  kids: (Part | string)[] = [];
  readonly dataset: Record<string, string> = {};
  readonly classList = { toggle() {}, add() {}, remove() {}, contains: () => false };
  up: Part | undefined;
  root = false;
  constructor(tag: string) { this.tag = tag; }
  setAttribute() {}
  readonly hears: Record<string, () => void> = {};
  addEventListener(what: string, hears: () => void) { this.hears[what] = hears; }
  /** Everything of this kind that is in it. */
  all(tag: string): Part[] { return this.kids.flatMap((x) => (typeof x === 'string' ? [] : [...(x.tag === tag ? [x] : []), ...x.all(tag)])); }
  append(...all: (Part | string)[]) { for (const x of all) { if (x instanceof Part) { x.remove(); x.up = this; } this.kids.push(x); } }
  after(x: Part) { x.up = this.up; this.up?.kids.splice(this.up.kids.indexOf(this) + 1, 0, x); }
  remove() { if (this.up) this.up.kids = this.up.kids.filter((x) => x !== this); this.up = undefined; }
  replaceChildren(...all: (Part | string)[]) { for (const x of this.kids) if (x instanceof Part) x.up = undefined; this.kids = []; this.append(...all); }
  querySelector() { return undefined; }
  get firstElementChild() { return this.kids.find((x) => x instanceof Part); }
  get parentElement() { return this.up; }
  get isConnected(): boolean { return this.root || !!this.up?.isConnected; }
  get textContent(): string { return this.kids.map((x) => (typeof x === 'string' ? x : x.textContent)).join(' '); }
  set textContent(x: string) { this.kids = [x]; }
}
test('the sheet is drawn to its end with the habit on the slate that trouble got past, and leads to whoever else has a hand in it', () => {
  const frames: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
  vi.stubGlobal('document', { createElement: (tag: string) => new Part(tag) });
  for (const name of ['MutationObserver', 'ResizeObserver']) vi.stubGlobal(name, class { observe() {} });
  // The player's own slates, one after the other: on some of them stands the hand that waits for another draught.
  const root = new Part('main');
  root.root = true;
  const saved = load('v21-asked-for-and-tried');
  const page = pageOf(saved);
  const deed = (key: string, args: Record<string, string> = {}) => { const { life } = page; page.life = game.step(life, { do: 'deed', p: TASKS, key, args }); return page.life !== life; };
  // On the eleventh of them the hint had been followed, and three times as many matches had come of it.
  const { tries } = tasksOf(saved)!;
  expect(tries[10]!.say).toBe('With “Cup a hand round it, when a draught is coming”');
  page.life = withTasks(saved, { tries: tries.toSpliced(10, 1) });
  const sheet = new Nights({ game, session: page, shown: () => 'ember', open: (_: string, body: unknown) => root.replaceChildren(body as Part), close() {}, describe: () => '', deed, edit() {}, done() {} } as unknown as ConstructorParameters<typeof Nights>[0]);
  for (const at of ['1', '9']) {
    expect(deed('back', { at })).toBe(true);
    sheet.show();
    while (frames.length > 0) frames.shift()!();
    expect(root.textContent).toContain('is there for that');
    expect(root.textContent).toMatch(/Who else changes what these go by|No other habit changes/);
    expect(root.textContent).toMatch(/“ *.+” +\d+ times a night/);
  }
  expect(tasksOf(page.life)!.now!.vain).toBeUndefined();
  // Whoever has followed it and had worse nights for it is not given it again, also once that try is forgotten.
  page.life = saved;
  expect(deed('back', { at: '9' })).toBe(true);
  const look = () => { sheet.show(); while (frames.length > 0) frames.shift()!(); return root.textContent; };
  expect(look()).not.toContain('is there for that');
  expect(tasksOf(page.life)!.now!.vain).toEqual(['ember ember.draught']);
  page.life = withTasks(page.life, { tries: tasksOf(page.life)!.tries.toSpliced(10, 1) });
  expect(look()).not.toContain('is there for that');
});

/** The sheet of a night that is asked for, drawn to its end each time. */
function sheetOf(life: Life) {
  const frames: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
  vi.stubGlobal('document', { createElement: (tag: string) => new Part(tag) });
  for (const name of ['MutationObserver', 'ResizeObserver']) vi.stubGlobal(name, class { observe() {} });
  const root = new Part('main');
  root.root = true;
  const page = pageOf(life);
  const deed = (key: string, args: Record<string, string> = {}) => { const old = page.life; page.life = game.step(old, { do: 'deed', p: TASKS, key, args }); return page.life !== old; };
  const sheet = new Nights({ game, session: page, shown: () => 'ember', open: (_: string, body: unknown) => root.replaceChildren(body as Part), where: () => ({ at: 0 }), putBack() {}, close() {}, describe: () => '', deed, edit() {}, done() {} } as unknown as ConstructorParameters<typeof Nights>[0]);
  return {
    page,
    look: () => { sheet.show(); while (frames.length > 0) frames.shift()!(); return root.textContent.replace(/\s+/g, ' '); },
    matches: () => root.all('td').slice(0, 4).map((x) => Number.parseInt(x.textContent, 10)),
  };
}
const [CAREFUL, SAME] = [{ drafts: [candle('draught', 'shield', { p: 'ember', key: 'stale', op: 'under', v: 2 })], struck: [903] }, { drafts: [candle('draught', 'shield')], struck: [903] }];
test('there is one answer to whether it will do tonight, and the four nights above it are among those that it is about', () => {
  // It is lent, and would do on none of the nights of tonight by now.
  const life = withTasks(evening(as(everybody)), { slate: { ...SAME, lent: true } });
  const { page, look, matches } = sheetOf(life);
  const said = look();
  const eve = withAsked(game, leaving(game, life, 'ember'), tasksOf(life)!.now!, tasksOf(life)!.gifts);
  const tonight = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => whole(tryNight(game, eight(eve)[i - 1]!, withSlate(life.habits, SAME, life.now), nightAhead(page))).came[0]!);
  expect(tonight.every((x) => !x.ok)).toBe(true);
  expect(said.match(/\d of \d nights would do/g)).toEqual(['0 of 8 nights would do']);
  expect(matches()).toEqual(tonight.slice(0, 4).map((x) => x.n));
  // Before anything is lent the four are all that there is to go by.
  expect(sheetOf(withTasks(life, { slate: SAME })).look().match(/\d of \d nights would do/g)).toEqual(['0 of 4 nights would do']);
});
test('whoever comes back to the sheet reads which try is on, how it stands, and what has become of it since they read that last', () => {
  const life = evening(as(everybody));
  const { page, look } = sheetOf(withTasks(life, { slate: CAREFUL }));
  const first = look();
  expect(first).toMatch(/Try 1\. With “.+”.*Tonight: [78] of 8 nights would do\./);
  expect(first).not.toContain(' ago it was ');
  expect(tasksOf(page.life)!.slate).toMatchObject({ lent: true, no: 1 });
  // The same once more is no news.
  expect(look()).not.toContain(' ago it was ');
  page.life = { ...page.life, now: page.life.now + 120, habits: page.life.habits.map((x) => (x.id === 902 ? { ...x, on: false } : x)) };
  expect(look()).toMatch(/Try 1\. .*Tonight: \d of 8 nights would do\. .*2 minutes ago it was [78] of 8: “.+” rests since\./);
  // The evening goes on: the four are of the new one, whatever they had been when it was solved.
  page.life = game.step(page.life, { do: 'pass', to: page.life.now + 1500, here: true, at: 'ember' });
  expect(look()).toMatch(/Four of tonight’s eight.*Tonight: \d of 8 nights would do\./);
});

test('what has become of a try that does not do yet is said as well, and on a page that has been opened anew by the number that was read last', () => {
  const life = evening(as(everybody));
  const { page, look } = sheetOf(withTasks(life, { slate: CAREFUL }));
  look();
  expect(tasksOf(page.life)!.tries[0]!.told).toMatchObject({ of: 8 });
  // Nobody knows on that page which habits there were, and so nothing is said of them.
  const later = { ...page.life, now: page.life.now + 1200 };
  const read = (n: number, of: number) => withTasks(later, { tries: tasksOf(later)!.tries.map((x) => ({ ...x, told: { n, of, at: page.life.now } })) });
  expect(sheetOf(read(3, 8)).look()).toMatch(/Tonight: [78] of 8 nights would do\. .*20 minutes ago it was 3 of 8\./);
  const { tries } = tasksOf(sheetOf(withTasks(life, { slate: SAME })).page.life)!;
  expect(tries).toEqual([]);
  const same = sheetOf(withTasks(life, { slate: SAME }));
  expect(same.look()).not.toContain(' ago it was ');
  same.page.life = withTasks({ ...same.page.life, now: same.page.life.now + 1200 }, { tries: tasksOf(same.page.life)!.tries.map((x) => ({ ...x, told: { n: 2, of: 4, at: same.page.life.now } })) });
  expect(sheetOf(same.page.life).look()).toMatch(/0 of 4 nights would do\. 20 minutes ago it was 2 of 4\./);
  // A night later it is another evening, and what was read before that says nothing of it. A save from before that was kept has none.
  expect(tasksOf(load('v21-asked-for-and-tried'))!.tries.every((x) => x.told === undefined)).toBe(true);
  const back = game.step(game.step(game.step(page.life, { do: 'leave' }), { do: 'pass', to: page.life.now + NIGHT }), { do: 'return' });
  expect(tasksOf(back)!.tries.every((x) => x.told === undefined)).toBe(true);
});
test('where the habits that there are do it with nothing on the slate, the answer is of tonight as well', () => {
  const habits = as(everybody.with(3, CAREFUL.drafts[0]!));
  const { page, look } = sheetOf(evening(habits));
  expect(look()).toMatch(/Tonight: [78] of 8 nights would do\./);
  page.life = game.step(page.life, { do: 'pass', to: page.life.now + 1500, here: true, at: 'ember' });
  expect(look()).toMatch(/Tonight: \d of 8 nights would do\./);
});
test('what a home will be without is laid to the one thing on the slate without which it would not be', () => {
  const nights = (n: number) => Array.from({ length: 4 }, () => ({ lacked: new Map(n > 0 ? [['hamlet.wood', { n, say: 'There is no wood.' }]] : []), looks: 480 }) as unknown as Tried);
  const slate = { drafts: [candle('dark', 'light')], struck: [900, 901] };
  const live = function* ({ struck }: { struck: readonly number[] }) { yield; return nights(struck.includes(901) ? 96 : 0); };
  const lacking = lackingIn(nights(0), nights(96));
  expect(whole(lackOwedTo(slate, lacking, nights(0), live))).toEqual({ id: 901 });
  const none = { odds: { better: 0, by: 0, changes: [] }, lost: [] } as const;
  expect(sayHome(game, none, undefined, [...lacking, { key: 'hamlet.grain', say: 'There is no grain.', now: 9, was: 0 }])).toBe('At home: “There is no wood.” So it will be for 20 of a hundred hours, and for none without it. “There is no grain.” For 9, and for none without it.');
});

test('what a night costs at home is said before somebody agrees to it, with whose place nobody takes, and of a slate that does no harm it is said beside what it is no worse', () => {
  const send = card('hamlet', 'grown', []);
  send.dos = [{ p: 'hamlet', key: 'put', args: { who: '@idle', to: '@missed' } }];
  const [struck, idle] = as([send, candle('fox', 'trim')], 950) as [Habit, Habit];
  const life = evening([...as(everybody), struck, idle]);
  const page = pageOf(life);
  const without = (...ids: number[]) => whole(atHome(game, page, NIGHT, life.habits, withSlate(life.habits, { drafts: [], struck: ids }, life.now)));
  const cost = without(950, 951);
  expect(cost.lost.length).toBeGreaterThan(0);
  expect(sayHome(game, cost)).toMatch(/^At home it costs this: .+ without it.*\.$/);
  expect(whole(owedTo(game, page, NIGHT, { drafts: [], struck: [951, 950] }, cost))).toEqual({ id: 950 });
  // What is missing there with it and without it stands on the same sheet, so that it costs nothing would be said beside a trouble by its name.
  expect(sayHome(game, without(951))).toBe('At home it is no worse than without it.');
  expect(sayHome(game, without(951), 'as you had it')).toBe('At home it is no worse than as you had it.');
});
test('what will be missing at home is said in the words of the place, for how long, and only where that comes of the slate', () => {
  const nights = (...n: number[]) => n.map((x) => ({ lacked: new Map(x > 0 ? [['hamlet.wood', { n: x, say: 'There is no wood.' }]] : []), looks: 480 }) as unknown as Tried);
  const lacking = lackingIn(nights(0, 0, 24, 0), nights(96, 48, 96, 48));
  expect(lacking).toEqual([{ key: 'hamlet.wood', say: 'There is no wood.', now: 15, was: 1 }]);
  const none = { odds: { better: 0, by: 0, changes: [] }, lost: [{ say: 'more places standing empty', good: false }] } as const;
  expect(sayHome(game, none, undefined, lacking)).toBe('At home: “There is no wood.” So it will be for 15 of a hundred hours, and for 1 without it.');
  expect(lackingIn(nights(96, 48, 96, 48), nights(96, 48, 96, 48))).toEqual([]);
  expect(lackingIn(nights(0, 0, 0, 0), nights(96, 96, 0, 0))).toEqual([]);
  // Any night that is tried knows it.
  const { lacked, looks } = whole(tryNight(game, { life: evening([]) }, [], NIGHT));
  expect(looks).toBe(NIGHT / 60);
  expect([...lacked.values()].every((x) => x.n > 0 && x.n <= looks && x.say.endsWith('.'))).toBe(true);
});
test('what was left is of use where something is counted or goes by turns, and nowhere else', () => {
  const of = (p: string, key: string, d: Record<string, string | number>) => { const needs = specOf(game.pastimes, { p, key })!.needs(d); return (['chalk', 'egg'] as const).filter((x) => isOfUse(x, needs)); };
  expect(of('ember', 'box', { n: 12 })).toEqual(['chalk']);
  expect(of('ember', 'thirteen', { n: 13 })).toEqual(['chalk']);
  expect(of('hamlet', 'stars', { n: 0 })).toEqual(['chalk', 'egg']);
  expect(of('hamlet', 'stool', { n: 800 })).toEqual([]);
});

const needs = needsOf(game.pastimes, { ...TWELVE, at: 0, nights: 0 });
const night = (n: number, lit = 1) => [{ n, ok: n <= 12 }, { n: lit, ok: lit === 1 }];
const row = (...n: number[]) => n.map((x) => night(x));
test('what has been gained is noticed at each large step, and not where there was next to nothing to gain', () => {
  const began = row(75, 54, 73, 75);
  expect(shortBy(needs, night(24, 0))).toBe(2);
  expect([row(70, 60, 75, 74), row(34, 30, 41, 36), row(18, 21, 21, 26), row(14, 14, 11, 14), row(12, 11, 11, 10)].map((x) => stepsFrom(began, x, needs))).toEqual([0, 1, 2, 3, 0]);
  expect(stepsFrom(row(14, 13, 13, 12), row(13, 12, 12, 12), needs)).toBe(0);
  expect(sayNearer(2, began, row(18, 21, 21, 26), needs)).toMatch(/ Matches: 18, 21, 21 and 26, and 75, 54, 73 and 75 at first\.$/);
});

test('a save from before anybody took note of how it began knows it by the first that was tried', () => {
  const life = load('v21-asked-for-and-tried');
  const { now, tries } = tasksOf(life)!;
  expect(now!.began).toEqual(tries.find((x) => x.came.length > 0)!.came);
  expect(now!.step).toBeUndefined();
  const told = game.step(life, { do: 'deed', p: TASKS, key: 'nearer', args: { n: '2' } });
  expect(tasksOf(told)!.now!.step).toBe(2);
  // Each step is told of once.
  expect(game.step(told, { do: 'deed', p: TASKS, key: 'nearer', args: { n: '1' } })).toBe(told);
  // Whoever asks for something else and comes back has not begun anew.
  const back = game.step(game.step(told, { do: 'deed', p: TASKS, key: 'give', args: {} }), { do: 'deed', p: TASKS, key: 'resume', args: { at: '0' } });
  expect(tasksOf(back)!.now).toMatchObject({ step: 2, began: now!.began });
});

const pageOf = (life: Life) => ({ life, evening: {}, wish: undefined, page: 'ember', night: () => undefined }) as unknown as Session;
test('whoever suggests a habit that spoils the night somebody works at says so, and says nothing of any other', () => {
  const careful = as(everybody.with(3, candle('draught', 'shield', { p: 'ember', key: 'stale', op: 'under', v: 2 })));
  const life = evening(careful);
  const page_ = new Nights({ game, session: pageOf(life) } as unknown as ConstructorParameters<typeof Nights>[0]);
  expect(whole(page_.spoils([...careful, fresh(candle('draught', 'shield'), 950, 0)]))).toMatch(/^It is bad for a night on twelve matches, which you are working at\. Matches, twelve at most: \d+, \d+, \d+ and \d+ with it, and \d+, \d+, \d+ and \d+ without it\.$/);
  expect(whole(page_.spoils([...careful, fresh(candle('dark', 'light'), 951, 0)]))).toBe('');
  expect(whole(page_.spoils(careful))).toBe('');
});
test('what somebody was told of tonight is taken back once a habit is another one, on the same nights and with the reason', () => {
  const all = (...good: boolean[]) => good.map((ok) => ({ came: night(ok ? 9 : 14) }) as unknown as Tried);
  expect(sayTakenBack('a night on twelve matches', needs, all(true, true, true, true), all(true, false, false, true), '“Strike a match” rests since'))
    .toBe('A night on twelve matches, tonight: 2 of 4 nights would do, and not 4: “Strike a match” rests since. Matches, twelve at most: 14.');
  const frames: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
  const habits = as(everybody.with(3, candle('draught', 'shield', { p: 'ember', key: 'stale', op: 'under', v: 2 })));
  const life = evening(habits);
  const page = pageOf(life);
  page.life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...life.pastimes[TASKS]!, s: { ...tasksOf(life)!, slate: { drafts: [habits[3]!], struck: [903], lent: true } } } } };
  const page_ = new Nights({ game, session: page, deed: () => true } as unknown as ConstructorParameters<typeof Nights>[0]);
  const look = () => { page_.watch(() => true); while (frames.length > 0) frames.shift()!(); };
  look();
  page.life = game.step(page.life, { do: 'pass', to: page.life.now + 1300, here: true, at: 'ember' });
  look();
  expect(page_.news).toMatch(/, tonight: \d of 8 nights would do/);
  page_.told();
  page.life = { ...page.life, habits: page.life.habits.map((x) => (x.id === 902 ? { ...x, on: false } : x)) };
  look();
  expect(page_.news).toMatch(/They are not any more: “.+” rests since\.$/);
  page_.told();
  look();
  expect(page_.news).toBe('');
});
test('where the four nights still do and tonight has become another matter, it is said how many of the same nights would do now', () => {
  const frames: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
  const good = as(everybody.with(3, candle('draught', 'shield', { p: 'ember', key: 'stale', op: 'under', v: 2 })));
  // An evening on which that is so of some of the eight: on others it is all or none.
  const life = withChances(evening(good), 1);
  const page = pageOf({ ...life, pastimes: { ...life.pastimes, [TASKS]: { ...life.pastimes[TASKS]!, s: { ...tasksOf(life)!, slate: { drafts: [good[3]!], struck: [903], lent: true } } } } });
  const page_ = new Nights({ game, session: page, deed: () => true } as unknown as ConstructorParameters<typeof Nights>[0]);
  const look = () => { page_.watch(() => true); while (frames.length > 0) frames.shift()!(); };
  look();
  page.life = game.step(page.life, { do: 'pass', to: page.life.now + 1300, here: true, at: 'ember' });
  look();
  page_.told();
  // A habit that changes nothing has taken nothing back.
  page.life = { ...page.life, habits: [...page.life.habits, fresh(card('hamlet', 'snow', [`${TASKS}.wipe`]), 960, 0)] };
  look();
  look();
  expect(page_.news).toBe('');
  const snips = card('ember', 'draught', ['ember.trim', 'ember.trim'], { p: 'ember', key: 'wax', op: 'atLeast', v: 600 }, { p: 'ember', key: 'wick', op: 'atLeast', v: 700 });
  page.life = { ...page.life, habits: [...page.life.habits, fresh(snips, 961, 0)] };
  look();
  look();
  expect(page_.news).toMatch(/, tonight: \d of 8 nights would do, and not \d: “.+” is there as well since\. Matches, twelve at most: \d+/);
  page_.told();
  look();
  expect(page_.news).toBe('');
});

test('of a morning on which something was not there it is said what was, and of any other need nothing', () => {
  const morning = { say: 'a ring when you are back', of: 'morning', so: { p: 'bazaar', key: 'n-ring', op: 'atLeast', v: 1 } } as const;
  const last = {} as Life;
  const say = (ok: boolean, need: Need = morning) => sayStood(need, { came: [{ n: 0, ok }], last }, 0, 'by then', () => 'On the table: four rings. Oda brings a hen.');
  expect(say(false)).toBe(' How it stood by then: “On the table: four rings.”');
  expect(say(true)).toBe('');
  expect(say(false, { say: 'matches', of: 'tale', name: 'ember.lit', most: 3 })).toBe('');
});

test('what is told as often while it goes on being light has not put it out, and what is told whenever it goes dark has', () => {
  const needs = needsOf(game.pastimes, { ...TWELVE, at: 0, nights: 0 });
  const i = needs.findIndex((x) => x.of === 'morning');
  /** It is light, then so at each look, with a tale before each. */
  const cause = (...lit: boolean[]) => {
    const watch = new Watch(game, needs, ['ember'], []);
    const at = (is: boolean): Life => ({ ...base, pastimes: { ...base.pastimes, ember: { ...base.pastimes.ember!, s: { ...base.pastimes.ember!.s as object, lit: is } } } });
    watch.look(at(true));
    for (const is of lit) {
      watch.tale({ at: base.now, p: 'ember', kind: 'blown', d: {}, way: 0, w: 1, h: 0, card: 0 });
      watch.look(at(is));
    }
    return watch.ends().gaps[i]![0]!.tale?.kind;
  };
  expect(cause(false)).toBe('blown');
  expect(cause(true, true, false)).toBeUndefined();
});
test('an attempt of long ago that would do it tonight is named in the evening, once, and never one that would not', () => {
  const frames: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
  const life = evening(as(everybody));
  // Both did it on some nights of another evening, and the one that did it on more of them does not any more.
  const does = { drafts: [candle('draught', 'shield', { p: 'ember', key: 'stale', op: 'under', v: 2 })], struck: [903], say: 'With the better hand', no: 3, came: [night(9), night(14), night(14), night(14)] };
  const fails = { drafts: [candle('draught', 'shield')], struck: [903], say: 'With the same hand', no: 7, came: [night(9), night(9), night(9), night(9)] };
  const told = (tries: Tasks['tries'], ago: number) => {
    const page = pageOf(withTasks(life, { tries }));
    const deed = (key: string, args: Record<string, string> = {}) => { const { life } = page; page.life = game.step(life, { do: 'deed', p: TASKS, key, args }); return page.life !== life; };
    const page_ = new Nights({ game, session: page, deed } as unknown as ConstructorParameters<typeof Nights>[0]);
    page.life = game.step(page.life, { do: 'pass', to: page.life.now + 300, here: true, at: 'ember' });
    page.life = { ...page.life, past: [{ ...page.life.story, from: 0, to: page.life.now - ago }] as unknown as Life['past'] };
    const look = () => { page_.watch(() => true); while (frames.length > 0) frames.shift()!(); return page_.news; };
    const [first] = [look(), page_.told()];
    // Whoever goes there finds it as the one that did it.
    if (first) expect(byWorth(tasksOf(page.life)!.tries, needs)[0]).toMatchObject({ no: 3, ok: true });
    return [first, look()];
  };
  expect(told([does, fails], 300)).toEqual(['A night on twelve matches: try 3 would do tonight, on 8 of 8 nights.', '']);
  expect(told([fails], 300)).toEqual(['', '']);
  // In the first minutes there is a morning to be read, and what did it this evening they know.
  expect(told([does], 60)).toEqual(['', '']);
  expect(told([{ ...does, ok: true }], 300)).toEqual(['', '']);
});

test('the nights of tonight begin at any time at which somebody may go, and the first few of them are as far apart as all are', () => {
  const later = eight(evening([])).map((x) => x.later!);
  expect([Math.min(...later), Math.max(...later), new Set(later).size]).toEqual([0, 600, 8]);
  expect(Math.max(...later.slice(0, 4)) - Math.min(...later.slice(0, 4))).toBeGreaterThan(500);
});
test('what had to be so as somebody left is so on all nights that theirs is held against, whatever comes to the table before those begin', () => {
  const task = { p: 'bazaar', key: 'wedding', d: { n: 0 }, at: 0, nights: 0 };
  const life = evening([]);
  const i = needsOf(game.pastimes, task).findIndex((x) => x.of === 'evening');
  const table = (life.pastimes.bazaar!.s as { table: (null | { kind: string; since: number })[] }).table;
  const left = (kind: string): Life => ({ ...life, pastimes: { ...life.pastimes, bazaar: { ...life.pastimes.bazaar!, s: { ...life.pastimes.bazaar!.s as object, table: table.map((_, k) => (k === 0 ? { kind, since: 0 } : null)) } } } });
  const dusk = (kind: string) => othersThan(game, left(kind), task).map((x) => tasksOf(x.life)!.now!.dusk![i]);
  expect(i).toBeGreaterThanOrEqual(0);
  expect([dusk('wool'), dusk('ring')]).toEqual([Array(8).fill(true), Array(8).fill(false)]);
});

test('whoever has read that tonight is as good as sure hears once that it is not so any more, with no habit changed, and also on a page that has been opened anew', () => {
  const frames: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
  const life = evening(as(everybody));
  const it = { ...CAREFUL, say: 'With the better hand', no: 1, came: [night(9), night(9), night(9), night(9)], ok: true as const, told: { n: 8, of: 8, at: life.now } };
  const page = pageOf(withTasks(life, { tries: [it], slate: { ...CAREFUL, lent: true, no: 1 } }));
  const deed = (key: string, args: Record<string, string> = {}) => { const old = page.life; page.life = game.step(old, { do: 'deed', p: TASKS, key, args }); return page.life !== old; };
  const page_ = new Nights({ game, session: page, deed } as unknown as ConstructorParameters<typeof Nights>[0]);
  const look = (after: number) => {
    page.life = game.step(page.life, { do: 'pass', to: page.life.now + after, here: true, at: 'ember' });
    for (let i = 0; i < 2; i++) { page_.watch(() => true); while (frames.length > 0) frames.shift()!(); }
    const { news } = page_;
    page_.told();
    return news;
  };
  expect([look(1), look(130)]).toEqual(['', '']);
  // Nobody can spoil an evening at will, so what is asked for is something else from here on: a night without the hand that all of this goes by.
  page.life = withTasks(page.life, { now: { ...tasksOf(page.life)!.now!, key: 'hand', d: { n: 160 } }, tally: null, was: null });
  expect(look(30)).toBe('');
  expect(look(40)).toMatch(/, tonight: 0 of 8 nights would do\. 3 minutes ago it was 8 of 8\.$/);
  expect(tasksOf(page.life)!.tries[0]!.told).toMatchObject({ n: 0, of: 8 });
  expect(look(130)).toBe('');
});
test('where the slate that is lent would not do on every one of eight nights, an attempt that would is named beside that', () => {
  const frames: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
  const does = { drafts: [candle('draught', 'shield', { p: 'ember', key: 'stale', op: 'under', v: 2 })], struck: [903], say: 'With the better hand', no: 3, came: [night(9), night(14), night(14), night(14)] };
  const lent = (slate: Tasks['slate']) => {
    const page = pageOf(withTasks(evening(as(everybody)), { tries: [does], slate }));
    const page_ = new Nights({ game, session: page, deed: () => true } as unknown as ConstructorParameters<typeof Nights>[0]);
    const look = () => { page_.watch(() => true); while (frames.length > 0) frames.shift()!(); return page_.news; };
    look();
    page.life = game.step(page.life, { do: 'pass', to: page.life.now + 1300, here: true, at: 'ember' });
    look();
    return look();
  };
  expect(lent({ drafts: [candle('draught', 'shield')], struck: [903], lent: true })).toMatch(/, tonight: \d of 8 nights would do\. .+ Try 3 would do tonight, on [78] of 8 nights\.$/);
  expect(lent({ drafts: does.drafts, struck: does.struck, lent: true })).not.toContain('Try 3');
});
