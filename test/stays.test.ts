import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { but } from '../src/core/habits.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { DoCard, HabitDraft, IfCard, Life, Tale } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { heldBy, sayStay, taken, wantsSewing } from '../src/pastimes/hamlet/button.ts';
import { hamlet, type Hamlet, type Person } from '../src/pastimes/hamlet/rules.ts';
import { portrait } from '../src/pastimes/hamlet/view.ts';
import { whose } from '../src/pastimes/hamlet/whose.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** Whoever has a button off the coat stays where a hand has put them, and so does whoever has it after them: no habit takes them away, but one that is about whoever has a button. */

const game = createGame(pastimes, twists, rooms);
const village = (l: Life) => l.pastimes.hamlet!.s as Hamlet;
const saved = (name: string): string => readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
const does = (life: Life, key: string, args: Record<string, string> = {}): Life => game.step(life, { do: 'deed', p: 'hamlet', key, args });
/** A village with nothing to answer, in which the coat has hung there, and in which nobody dies or is hungry before long. */
function town(so: (s: Hamlet) => void = () => {}): Life {
  const life = structuredClone(read(saved('v27-pastime-2'), game.pastimes).life);
  Object.assign(life, { habits: [], ennui: 0 });
  const s = village(life);
  Object.assign(s, { waits: '', choice: '', word: { who: 0, given: false, till: 99_999 }, grain: 1200, fuel: 1200 });
  for (const p of s.people) Object.assign(p, { till: s.day + 60, due: null, hurt: 0, ill: 0, sulks: false, hate: 0, moved: 0, ...(p.trait === 'stubborn' && { trait: 'counts' }) });
  so(s);
  return life;
}
const [card, whether] = [(key: string, args: Record<string, string> = {}): DoCard => ({ p: 'hamlet', key, args }), (key: string, op: IfCard['op'], v: string): IfCard => ({ p: 'hamlet', key, op, v })];
const habit = (when: string, dos: DoCard[], ifs: IfCard[] = []): HabitDraft => ({ name: '', when: { p: 'hamlet', key: when }, ifs, dos });
const having = (l: Life, ...drafts: HabitDraft[]): Life => ({ ...l, habits: drafts.map((x, i) => fresh(x, i + 1, l.now)), nextHabit: drafts.length + 1 });
const adult = (l: Life, fits: (p: Person) => boolean = () => true): Person => village(l).people.find((p) => p.trait !== 'goat' && p.name !== village(l).soul && p.at !== '' && p.at !== 'edge' && village(l).day - p.born > 8 && fits(p))!;
const by = (l: Life, id: number): Person => village(l).people.find((p) => p.id === id)!;
/** Put at the School by hand, with a button. */
const sewn = (l: Life, p: Person, to = 'school'): Life => does(does(l, 'put', { who: `p${p.id}`, to }), 'button', { who: `p${p.id}` });
/** One day after the other, with somebody there. */
function days(l: Life, n: number, look: (s: Hamlet) => void = () => {}, tale: (t: Tale) => void = () => {}): Life {
  for (let i = 0; i < n * 2; i++) { l = game.step(l, { do: 'pass', to: l.now + 10, here: true, at: 'hamlet' }, { call() {}, tale }); look(village(l)); }
  return l;
}
const night = (l: Life): Life => game.step(game.step(game.step(l, { do: 'leave' }), { do: 'pass', to: l.now + 8 * 3600 }), { do: 'return' });
/** Whether a habit with this card could take them away today. */
const takes = (l: Life, p: Person, args: Record<string, string>, ifs: IfCard[] = []): boolean => {
  const one = having(l, habit('wish', [card('put', args)], ifs));
  return hamlet.deeds.put!.can(village(one), args, but(game.look(one, 'hamlet'), { habit: 1, subject: `p${p.id}` }));
};
/** Habits that take somebody from the School on every day. */
const TUG = [habit('bowl', [card('put', { who: '@from-school', to: 'field' })]), habit('wish', [card('put', { who: '@it', to: '@wish' })]), habit('cough', [card('put', { who: '@it', to: 'hill' })]), habit('quarrel', [card('put', { who: '@it', to: 'wood' })])];

test('for twenty days no habit moves whoever has a button from where a hand has put them, and without it one does', () => {
  const start = town();
  const p = adult(start, (x) => x.at !== 'school');
  const went = (l: Life): boolean => { let gone = false; days(having(l, ...TUG), 20, (s) => { gone ||= s.people.some((x) => x.id === p.id && x.at !== 'school'); }); return gone; };
  expect(went(does(start, 'put', { who: `p${p.id}`, to: 'school' }))).toBe(true);
  expect(went(sewn(start, p))).toBe(false);
});

test('not even a cough or somebody whom they cannot stand gets them away from there', () => {
  const start = town();
  const p = adult(start, (x) => x.at !== 'school');
  for (const wrong of ['ill', 'hate'] as const) for (const given of [true, false]) {
    const l = structuredClone(given ? sewn(start, p) : does(start, 'put', { who: `p${p.id}`, to: 'school' }));
    const other = adult(l, (x) => x.id !== p.id);
    other.at = 'school';
    by(l, p.id)[wrong] = wrong === 'ill' ? village(l).day + 5 : other.id;
    expect(takes(l, p, { who: '@it', to: 'wood' }), `${wrong} ${given}`).toBe(!given);
  }
});

test('a habit that is about whoever has a button takes them away once the days of the hand are over, and there they stay', () => {
  const start = town();
  const p = adult(start, (x) => x.at !== 'school');
  const l = structuredClone(sewn(start, p));
  // Nobody else is there whom a habit could take from there.
  for (const x of village(l).people) if (x.id !== p.id && x.at === 'school') x.at = 'field';
  const mine = [{ who: '@button', to: 'hill' }, { who: '@it', to: 'hill' }] as const;
  const asks = whether('button', 'is', 'yes');
  expect([takes(l, p, mine[0]), takes(l, p, mine[1], [asks])]).toEqual([false, false]);
  by(l, p.id).held = 0;
  expect([takes(l, p, mine[0]), takes(l, p, mine[1], [asks]), takes(l, p, mine[1], [whether('button', 'isNot', 'no')])]).toEqual([true, true, true]);
  expect([takes(l, p, mine[1]), takes(l, p, mine[1], [whether('button', 'is', 'no')]), takes(l, p, { who: '@from-school', to: 'hill' })]).toEqual([false, false, false]);
  const moved = days(having(l, habit('bowl', [card('put', mine[0])]), habit('wish', [card('put', { who: '@from-hill', to: 'wood' })])), 6);
  expect(by(moved, p.id)).toMatchObject({ at: 'hill', stay: 'hill', kept: false });
});

test('why a habit has not moved them names the button', () => {
  const l = structuredClone(sewn(town(), adult(town(), (x) => x.at !== 'school')));
  const p = village(l).people.find((x) => x.button !== null)!;
  p.held = 0;
  const ctx = but(game.look(l, 'hamlet'), { habit: 1, subject: `p${p.id}` });
  expect(hamlet.deeds.put!.because!(village(l), { who: '@it', to: 'wood' }, ctx)).toBe(`${p.name} had a button off the coat, and no habit took them from the School`);
});

test('after a night whoever has the button stands where the hand had put the first of them', () => {
  for (const chance of [1, 2, 3]) {
    const start = town((s) => { for (const p of s.people) p.till = s.day + 9 + (p.id % 20); });
    const p = adult(start, (x) => x.at !== 'school');
    const l = night(having(withChances(sewn(start, p), chance), ...TUG));
    const now = village(l).people.find((x) => x.button === p.name || x.id === p.id)!;
    expect(now.id).not.toBe(p.id);
    expect(now.stay).toBe('school');
    // A child goes there once it is old enough.
    const later = days(l, now.at === 'school' ? 1 : 8);
    expect(by(later, now.id)?.at ?? 'school').toBe('school');
  }
});

test('a child that has it goes there as soon as it is old enough, and it is said of it before and after', () => {
  const start = town();
  const p = adult(start, (x) => x.at !== 'watch');
  const l = structuredClone(sewn(start, p, 'watch'));
  const s = village(l);
  const child = s.people.find((x) => x.id !== p.id && x.trait !== 'goat' && x.name !== s.soul)!;
  Object.assign(child, { born: s.day - 3, till: s.day + 40, at: '', button: p.name, stay: 'watch', kept: false, held: 0 });
  Object.assign(by(l, p.id), { button: null, stay: null });
  expect(sayStay(s, child, false)).toBe('Goes to the Watch as soon as they are old enough, since that is where one stands with that button.');
  const said: string[] = [];
  const later = days(l, 10, () => {}, (t) => { if (t.kind === 'button-stands') said.push(sayTale(t, game.pastimes)); });
  expect(by(later, child.id)).toMatchObject({ at: 'watch', went: 'button', by: 0 });
  expect(said).toHaveLength(1);
  expect(said[0]).toContain(child.name);
  expect(sayStay(village(later), by(later, child.id), false)).toBe('They stay here for the button, and no habit moves them.');
  expect(whose(village(later), `p${child.id}`)!.say).toBe('One stands at the Watch with that button, and so they went there. No habit had sent them.');
});

test('who has a button says what it does for them, and says it otherwise where a habit is about whoever has one', () => {
  const start = town();
  const p = adult(start, (x) => x.at !== 'school' && !x.kept);
  const given = does(start, 'button', { who: `p${p.id}` });
  const says = (l: Life, about = false) => portrait(village(l), by(l, p.id), true, undefined, about)[1].map((x) => x.says);
  expect(by(given, p.id).stay).toBe(null);
  expect(says(given)).toContain('Wherever you put them, no habit moves them for as long as they have it.');
  const put = does(given, 'put', { who: `p${p.id}`, to: 'school' });
  expect(says(put)).toContain('You put them here yourself, and no habit moves them for as long as they have the button.');
  expect(says(put, true)).toContain('You put them here yourself, and no habit but one about whoever has a button moves them for as long as they have the button.');
  // Asked back, it is only the days of the hand that keep them there.
  const back = does(put, 'unbutton', { who: `p${p.id}` });
  expect([by(back, p.id).stay, says(back).join(' ')]).toEqual([null, expect.stringContaining('for days yet no habit moves them')]);
  // What a finger has done by mistake is taken back with where they stay.
  expect(by(does(put, 'undo', { who: `p${p.id}` }), p.id)).toMatchObject({ at: p.at, stay: null, button: '' });
});

test('whoever stands there for a button does not ask for another place, and does not sit down over it', () => {
  const start = town();
  const p = adult(start, (x) => x.at !== 'school');
  const l = structuredClone(sewn(start, p));
  by(l, p.id).wish = 'wood';
  days(l, 40, (s) => { const x = s.people.find((y) => y.id === p.id)!; expect([x.asked, x.sulks]).toEqual([0, false]); });
});

test('the one who comes back still gets to where they have asked to be', () => {
  const l = structuredClone(town());
  const s = village(l);
  const soul = s.people.find((x) => x.name === s.soul)!;
  Object.assign(soul, { at: 'field', wish: 'wood', button: '', stay: 'field', kept: true, held: 0 });
  Object.assign(s.memory, { asking: true, lives: 1 });
  expect([takes(l, soul, { who: '@it', to: '@wish' }), takes(l, soul, { who: '@it', to: 'hill' })]).toEqual([true, false]);
});

test('the habit for whoever has a button keeps them also where no hand has put them', () => {
  const start = town();
  const p = adult(start, (x) => x.at !== 'school' && !x.kept);
  const l = does(start, 'button', { who: `p${p.id}` });
  expect(takes(l, p, { who: '@it', to: 'school' })).toBe(true);
  const kept = days(having(l, habit('bowl', [card('keep')])), 3);
  const it = by(kept, p.id);
  expect(it.stay).toBe(it.at);
  // From then on it is so without the habit as well, for longer than the eight days.
  const later = structuredClone(kept);
  by(later, p.id).held = 0;
  expect(takes(later, p, { who: '@it', to: 'school' })).toBe(false);
  expect(sayStay(village(later), by(later, p.id), false)).toBe('They stay here for the button, and no habit moves them.');
});

test('that habit does not keep whoever has the button now from going where one stands with it', () => {
  const l = structuredClone(having(town(), habit('bowl', [card('keep')])));
  const p = adult(l, (x) => x.at !== 'watch');
  Object.assign(p, { button: 'Quill', stay: 'watch', kept: false, held: 0 });
  expect(hamlet.deeds.keep!.can(village(l), {}, but(game.look(l, 'hamlet'), { habit: 1 }))).toBe(false);
  expect(by(days(l, 2), p.id).at).toBe('watch');
});

test('whoever will not be moved again is promised nothing, and a hand that is taken back leaves no hold behind', () => {
  const start = town();
  const p = adult(start, (x) => x.at !== 'school' && x.at !== 'watch' && !x.kept);
  const given = structuredClone(does(start, 'button', { who: `p${p.id}` }));
  Object.assign(by(given, p.id), { trait: 'stubborn', moved: 1 });
  expect(sayStay(village(given), by(given, p.id), false)).toBe('');
  const back = [['put', { to: 'school' }], ['unbutton', {}], ['undo', {}]] as const;
  const l = back.reduce((x, [key, args]) => does(x, key, { who: `p${p.id}`, ...args }), sewn(start, p, 'watch'));
  expect(by(l, p.id)).toMatchObject({ at: 'watch', button: null, stay: null });
});

test('in a save from before this whoever has a button stays where a hand has put them or the habit that was had for it has kept them, and that goes on', () => {
  const text = saved('v28-pastime-2');
  const old = (JSON.parse(text) as { life: Life }).life;
  expect(old.pastimes.hamlet!.v).toBe(28);
  const was = (old.pastimes.hamlet!.s as Hamlet).people.filter((p) => p.button !== null);
  const { life } = read(text, game.pastimes);
  expect(was).toHaveLength(3);
  expect(was.map((p) => by(life, p.id).stay)).toEqual(was.map((p) => p.at));
  expect(was.map((p) => p.kept).sort()).toEqual([false, false, true]);
  expect(village(life).sewing).toBe(null);
  for (const p of was) Object.assign(by(life, p.id), { till: village(life).day + 60 });
  const l = days(life, 20);
  expect(l.habits.find((h) => h.name === 'kept')!.done).toBeGreaterThan(old.habits.find((h) => h.name === 'kept')!.done);
  for (const p of was) expect(by(l, p.id)).toMatchObject({ at: p.at, stay: p.at });
});

/** Somebody put at the School by hand whom a habit has just taken from there. */
function lost(): { l: Life; p: Person } {
  const start = town();
  const p = adult(start, (x) => x.at !== 'school');
  let l = structuredClone(does(start, 'put', { who: `p${p.id}`, to: 'school' }));
  for (const x of village(l).people) if (x.id === p.id) x.held = 0; else if (x.at === 'school') x.at = 'field';
  l = having(l, habit('bowl', [card('put', { who: '@from-school', to: 'wood' })]));
  for (let i = 0; i < 5 && !village(l).sewing; i++) l = days(l, 1);
  return { l: { ...l, habits: [] }, p };
}
const seen = (l: Life): Life => does(l, 'offered', { who: `p${village(l).sewing!.who}` });

test('it is offered to whoever has just lost somebody to a habit, and not where it would be of no use', () => {
  const { l, p } = lost();
  const it = taken(village(l))!;
  expect([it.p.id, it.from, it.p.at]).toEqual([p.id, 'school', 'wood']);
  const offered = (so: (s: Hamlet, x: Person) => void): boolean => { const x = structuredClone(l); so(village(x), by(x, p.id)); return !!taken(village(x)); };
  // Not to somebody who has a button, nor where the eight days of a hand are all that they have, nor once something else has moved them.
  expect([offered(() => {}), offered((_, x) => { x.button = ''; }), offered((s, x) => { x.till = s.day + 8; }), offered((_, x) => { x.by = 0; })]).toEqual([true, false, false, false]);
  // Before the coat has hung there nobody takes note of it.
  const plain = structuredClone(l);
  Object.assign(village(plain), { sewing: null, coat: null });
  wantsSewing(village(plain), by(plain, p.id), 'field', 0);
  expect(village(plain).sewing).toBe(null);
});

test('it waits until it has been read, and then it is news for a day', () => {
  const { l } = lost();
  const after = (from: Life, n: number): boolean => { const x = structuredClone(from); village(x).day += n; return !!taken(village(x)); };
  expect([after(l, 5), after(l, 9)]).toEqual([true, false]);
  const late = structuredClone(l);
  village(late).day += 5;
  expect([after(seen(late), 1), after(seen(late), 2)]).toEqual([true, false]);
});

test('whoever has read it twice and let it be is not asked again, until they have given a button away', () => {
  let { l } = lost();
  const asked: boolean[] = [];
  const again = () => {
    l = structuredClone(l);
    const s = village(l);
    s.day += 3;
    const x = adult(l, (y) => y.id !== s.sewing?.who && y.at !== 'field' && y.button === null);
    x.till = s.day + 60;
    wantsSewing(s, x, 'field', 0);
    Object.assign(x, { at: 'field', since: s.day, by: 1, kept: false });
  };
  for (let i = 0; i < 4; i++) { asked.push(!!taken(village(l))); if (asked[i]) l = seen(l); again(); }
  expect(asked).toEqual([true, true, false, false]);
  // Whoever puts them back by hand has not let it be.
  const { l: other, p } = lost();
  expect(village(does(seen(other), 'put', { who: `p${p.id}`, to: 'school' })).sewing).toBe(null);
  l = does(l, 'button', { who: `p${adult(l, (x) => x.button === null).id}` });
  expect(village(l).sewing).toBe(null);
  again();
  expect(taken(village(l))).toBeDefined();
});

test('what is behind a lack can be a button, and it is said by its name', () => {
  const start = town();
  const p = adult(start, (x) => x.at !== 'watch');
  const l = sewn(start, p, 'watch');
  const [x] = hamlet.chosen!(village(l));
  expect([x!.say, x!.does, x!.at]).toEqual([`the button that you gave ${p.name}`, `It keeps ${p.name} at the Watch, whatever your other habits say.`, `p${p.id}`]);
  const without = structuredClone(village(l));
  x!.without(without);
  expect(heldBy(without)).toEqual([]);
  const other = adult(l, (y) => y.id !== p.id && y.at !== 'hill');
  const [both] = hamlet.chosen!(village(sewn(l, other, 'hill')));
  expect(both!.say).toMatch(/^what the buttons on .* and .* do$/);
  expect(both!.does).toContain('at the Hill');
});
