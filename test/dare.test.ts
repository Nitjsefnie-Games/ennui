import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { retold, statute, type Statute } from '../src/pastimes/statute/rules.ts';
import { again, challenges, guesses, NEED, needs, noDares, ROWS, saysOf, seesTo, stakeOf } from '../src/pastimes/statute/dare.ts';
import type { Law, Person } from '../src/pastimes/statute/law.ts';
import { advice, sayStep } from '../src/pastimes/statute/near.ts';
import { due, goal, happens, missing, RUSH, wishOf } from '../src/pastimes/statute/sides.ts';
import { QUARRELS } from '../src/pastimes/statute/stories.ts';
import { WANTS } from '../src/pastimes/statute/wants.ts';
import { kindOf } from '../src/pastimes/statute/words.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { took } from './speed.ts';

const game = createGame([{ ...statute, later: false } as unknown as Pastime]);
const of = (life: Life) => life.pastimes.statute!.s as Statute;
const text = readFileSync(new URL('./saves/v13-pastime-6.json', import.meta.url), 'utf8');
const saved = read(text, game.pastimes).life;
const deed = (life: Life, key: string, args: Args = {}) => { const next = game.step(life, { do: 'deed', p: 'statute', key, args }); expect(next, key).not.toBe(life); return next; };
const pass = (life: Life, seconds: number, here = true) => game.step(life, { do: 'pass', to: life.now + seconds, ...(here && { here }) });
/** The same life with something else on its board, on a day on which nobody waits for an answer. */
function staged(change: (s: Statute) => void, from = saved): Life {
  const life = structuredClone(from);
  const s = of(life);
  Object.assign(s, { petition: null, reader: 'here', unread: false, due: 99999, told: 0, hand: -99, news: s.time, end: 0 });
  change(s);
  return life;
}
const morning = (life: Life) => pass(deed(staged(() => {}, life), 'morning'), 9);
const law = (id: number, act: string, thing: string): Law => ({ id, must: false, who: 'who:grown', act: `act:${act}`, thing: `thing:${thing}`, when: '', why: '', by: 'you', made: 0, used: 9999 });
/** Four people, each with another manner: what they come by after something has worked, and after it has not. */
const MANNERS = [...Array(40).keys()].map((n) => `Ann${n}`).reduce((all, who) => all.set([again(who, true), again(who, false)].join(), all.get([again(who, true), again(who, false)].join()) ?? who), new Map<string, string>());
/** Somebody has said that they will be on other people's chairs, and it is about the only line there is. */
const dared = (who = MANNERS.get('true,false')!, by: 'act' | 'thing' | 'who' = 'act', worked = true): Life => staged((s) => {
  s.sides.open = null;
  s.sides.next = 99999;
  for (const p of s.cast) delete p.for;
  Object.assign(s, { laws: [law(70, 'sit', 'chair')], amends: [], customs: [], street: [], wish: [], nextLaw: 71 });
  const p = s.cast.find((q) => !q.want.startsWith('g') && q.want !== 'kid')!;
  Object.assign(p, { name: who, want: 'seat', trait: 'none', wit: 7, dares: true });
  s.dares = { ...noDares(), open: { who, line: 70, rule: 'who:grown act:sit thing:chair when:day why:none', by, worked, on: false, day: s.day, plan: '', had: '', marks: '', said: 0, at: 0, last: '', did: '' } };
  s.last = { n: s.day, cast: s.cast.map((q) => ({ ...q })), dark: false, shy: false, keen: false, still: false };
});
const say = (life: Life, atom: string): Life => { const g = guesses(of(life)).find((x) => x.atom === atom)!; return deed(life, 'count', { what: g.atom, as: g.word }); };
/** What somebody would say who goes by what the other one is like, by how they came the last time and by whether it worked, all of which the page says. */
function read_(life: Life): string {
  const { who, by, worked } = of(life).dares.open!;
  const all = guesses(of(life));
  const at = ROWS.indexOf(by) + (again(who, worked) ? 0 : 1);
  return ROWS.map((_, i) => ROWS[(at + i) % ROWS.length]!).flatMap((k) => all.find((x) => kindOf(x.atom) === k)?.atom ?? [])[0]!;
}

test('whoever listens to what somebody is like knows what they will come with, and wins every morning', () => {
  expect(MANNERS.size).toBe(4);
  expect(new Set([...MANNERS.values()].map((who) => saysOf(who).replaceAll(who, ''))).size).toBe(4);
  for (const who of MANNERS.values()) for (const by of ['act', 'thing', 'who'] as const) for (const worked of [true, false]) {
    let life = deed(dared(who, by, worked), 'dare', { what: 'yes' });
    for (let i = 0; i < NEED - 1; i++) {
      life = morning(say(life, read_(life)));
      expect(of(life).dares.open?.marks, `${who} ${by} ${worked}`).toBe('0'.repeat(i + 1));
    }
    life = say(life, read_(life));
    expect(of(life).dares, `${who} ${by} ${worked}`).toMatchObject({ open: null, owes: [who] });
  }
});

test('whoever only ever forbids what was done yesterday loses, and nobody minds it any more', () => {
  for (const who of MANNERS.values()) {
    let life = deed(dared(who), 'dare', { what: 'yes' });
    const marks: string[] = [];
    let last = '';
    while (of(life).dares.open) {
      life = morning(life);
      const d = of(life).dares.open;
      if (!d) break;
      marks.push(d.marks);
      last = d.last;
      if (d.had && d.marks.endsWith('1')) life = game.step(life, { do: 'deed', p: 'statute', key: 'count', args: { what: d.had, as: of(life).laws[0]![kindOf(d.had)] } });
    }
    expect(marks.at(-1), who).toBe('1'.repeat(NEED - 1));
    expect(last).not.toBe('');
    expect(of(life).dares.owes).toEqual([]);
    expect(of(life).customs).toHaveLength(1);
    expect(of(life).dares.done).toMatchObject({ won: false, came: 'custom', act: of(life).customs[0]!.act });
  }
});

test('a word is said about the morning that comes, and after a second one they come with whatever is left', () => {
  const life = deed(dared(), 'dare', { what: 'yes' });
  const right = read_(life);
  expect(of(morning(say(life, right))).dares.open).toMatchObject({ marks: '0', worked: false });
  const wrong = guesses(of(life)).find((x) => x.atom !== right)!.atom;
  expect(of(morning(say(life, wrong))).dares.open).toMatchObject({ marks: '1', worked: true });
  expect(of(morning(say(pass(say(life, wrong), 1), right))).dares.open).toMatchObject({ marks: '1' });
});

test('nobody comes with the same thing on two days running, and what was forbidden stays so', () => {
  for (const who of MANNERS.values()) {
    let life = deed(dared(who), 'dare', { what: 'yes' });
    const had: string[] = [];
    for (let i = 0; i < 2; i++) { life = morning(life); had.push(of(life).dares.open!.had); }
    expect(had[0]).not.toBe('');
    expect(had[1]).not.toBe(had[0]);
    expect(guesses(of(say(life, guesses(of(life))[0]!.atom))).map((x) => x.atom)).not.toContain(guesses(of(life))[0]!.atom);
  }
});

test('nobody tries anything while nobody is there, and whoever has had no answer goes home', () => {
  const life = deed(dared(), 'dare', { what: 'yes' });
  expect(of(pass(life, 20 * 3600, false)).dares.open).toMatchObject({ marks: '', on: true });
  let asks = dared();
  for (let i = 0; i < 5; i++) asks = morning(asks);
  expect(of(asks).dares.open).toBeNull();
  expect(of(deed(dared(), 'dare', { what: 'no' })).dares.open).toBeNull();
  // Without its line it is about nothing.
  expect(of(morning(staged((s) => { s.laws = [law(71, 'eat', 'pie')]; }, life))).dares.open).toBeNull();
});

test('somebody only says so where they could come by more than one kind of word, on a board as they mostly are', () => {
  const tell = { first: () => true, tell: () => {}, signal: () => {}, now: 0, here: 0, habit: 0, again: 0 };
  let n = 0;
  for (let i = 0; i < 12; i++) {
    const s = of(staged((x) => { x.sides.open = null; for (const p of x.cast) delete p.for; }));
    if (challenges(s, { ...tell, roll: (salt: number, m: number) => (salt * 7 + i) % m } as never, ['bird', 'pie', 'noise'], (p: Person, want: string) => { p.want = want; })) n += 1;
    if (s.dares.open) expect(new Set(guesses(s).map((x) => kindOf(x.atom))).size).toBeGreaterThan(1);
  }
  expect(n).toBe(12);
});

test('nobody thinks of sending a child any more once that has gone out of use, and does again on a board where it has not', () => {
  // Two at once have been thought of already.
  const sends = (street: string[]) => guesses({ ...of(staged((s) => { s.amends = [{ atom: 'who:two', word: 'who:grown', on: true, at: 0 }]; }, dared())), street }).some((e) => e.atom === 'who:child');
  expect([[], ['sending.a'], ['sending.b'], []].map(sends)).toEqual([true, false, true, true]);
});

test('it does not take long to find out whether anybody has something to dare you with', () => {
  const whole = createGame(pastimes, twists, rooms);
  const s = of(read(readFileSync(new URL('./saves/v20-pastimes-2-6-and-8.json', import.meta.url), 'utf8'), whole.pastimes).life);
  const tell = { first: () => true, tell: () => {}, signal: () => {}, now: 0, here: 0, habit: 0, again: 0 };
  const after = Object.keys(WANTS).filter((w) => !WANTS[w]!.nice && !WANTS[w]!.self);
  const search = (i: number) => {
    Object.assign(s, { counts: 1, dares: noDares() });
    challenges(s, { ...tell, roll: (salt: number, m: number) => (salt * 7 + i) % m } as never, after, () => {});
  };
  expect(took('twelve such mornings', 60, () => { for (let i = 0; i < 12; i++) search(i); })).toBeLessThan(60);
});

test('the one whose side you have not taken gets there in the end, and a word too many brings that nearer', () => {
  const start = staged((s) => { Object.assign(s.sides.open!, { a: { ...s.sides.open!.a, step: 0 }, b: { ...s.sides.open!.b, step: 0 }, mine: 'a', rush: 0, said: 0, at: 0 }); s.laws = [law(70, 'take', 'goose')]; s.amends = []; });
  const until = (from: Life) => { let life = from; let n = 0; while (of(life).sides.open?.b.step === 0 && n < 20) { life = morning(life); n += 1; } return n; };
  const plain = until(start);
  expect(plain).toBeLessThanOrEqual(RUSH);
  const words = of(start).words.filter((a) => a.startsWith('thing:') && a !== 'thing:goose').slice(0, 3);
  let busy = start;
  for (const what of words) busy = pass(deed(busy, 'count', { what, as: 'thing:goose' }), 1);
  expect(until(busy)).toBe(plain - 2);
});

test('a favour is done on the next morning, whatever a line says, and once for the same two', () => {
  const start = staged((s) => { Object.assign(s.sides.open!, { mine: 'a', a: { ...s.sides.open!.a, step: 0 }, rush: 0 }); s.dares.owes = ['Osk', 'Wen']; const { act, thing } = goal(s, 'a')!; s.laws = [{ ...law(70, 'take', 'goose'), act, thing }]; });
  expect(missing(of(start), 'a')!.laws.length + missing(of(start), 'a')!.sooner.length).toBeGreaterThan(0);
  expect(retold(of(start)).some((o) => happens(o, wishOf(of(start).sides.open!, 'a')))).toBe(false);
  const asked = deed(start, 'favour');
  expect(of(asked).dares.owes).toEqual(['Wen']);
  expect(game.step(asked, { do: 'deed', p: 'statute', key: 'favour' })).toBe(asked);
  expect(of(morning(asked)).sides.open!.a.step).toBe(1);
});

test('a board from before anybody dared anybody goes on as it was', () => {
  const was = (JSON.parse(text) as { life: Life }).life.pastimes.statute!.s as Statute;
  expect(of(saved)).toMatchObject({ laws: was.laws, amends: was.amends, day: was.day, dares: noDares(), sides: { open: { rush: 0, said: 0 } } });
});

test('what has been answered is not asked again while the answer stands, nor is the opposite of what was granted', () => {
  let life = saved;
  const what: string[] = [];
  let days = 0;
  for (let i = 0; i < 160; i++) {
    const s = of(life);
    if (s.petition) {
      life = deed(s.petition.seen ? life : deed(life, 'hear'), what.length % 2 ? 'grant' : 'refuse');
      const { what: said } = of(life).asked.at(-1)!;
      expect(what.slice(-11).map((x) => x.replace(' is not ', ' is '))).not.toContain(said.replace(' is not ', ' is '));
      what.push(said);
    }
    for (const key of ['hire', 'heed']) life = game.step(life, { do: 'deed', p: 'statute', key });
    const next = game.step(life, { do: 'deed', p: 'statute', key: 'morning' });
    days += Number(next !== life);
    life = pass(next, 9);
  }
  expect(what.length).toBeGreaterThan(3);
  expect(days / what.length).toBeGreaterThan(7);
});

test('what a habit writes on the board is told with its name', () => {
  const start = staged((s) => { s.sides.open = null; s.sides.next = 99999; s.dares.next = 99999; s.laws = [{ ...law(70, 'take', 'goose') }]; s.amends = []; });
  const life = game.step({ ...start, ennui: 900, wonder: 2000 }, { do: 'write', habit: { name: 'Tidy', when: { p: 'statute', key: 'round' }, ifs: [], dos: [{ p: 'statute', key: 'count', args: { what: '@it', as: '@word' } }] } });
  let next = life;
  for (let i = 0; i < 8 && !next.lately.some((t) => t.kind === 'clerk'); i++) next = pass(deed(staged(() => {}, next), 'morning'), 25);
  const told = next.lately.filter((t) => t.kind === 'clerk');
  expect(told.length).toBeGreaterThan(0);
  for (const t of told) for (const say of statute.tales.clerk!.say) expect(say({ ...t.d, nth: 20 })).toContain('Tidy');
});

test('whoever has said that they will get past a line does not simply ask', () => {
  const start = staged((s) => { s.street = ['asking.a']; s.sides.ends = { asking: { how: 'a', a: 'Oda', b: 'Bram', n: 1 } }; s.words = [...new Set([...s.words, 'why:asked'])]; s.laws = [{ ...law(70, 'sit', 'chair'), why: 'why:asked' }]; }, dared());
  let life = deed(start, 'dare', { what: 'yes' });
  expect(guesses(of(life)).map((x) => x.atom)).not.toContain('why:asked');
  life = morning(say(life, read_(life)));
  expect(of(life).dares.open).toMatchObject({ marks: '0' });
});

test('where nobody will ever wait for a favour again, whoever has lost means no harm any more', () => {
  const start = staged((s) => { s.sides.ends = Object.fromEntries(Object.keys(QUARRELS).map((key) => [key, { how: 'both' as const, a: 'Oda', b: 'Bram', n: 1 }])); }, dared());
  let life = deed(start, 'dare', { what: 'yes' });
  const { who } = of(life).dares.open!;
  while (of(life).dares.open) life = morning(say(life, read_(life)));
  expect(of(life).dares.owes).toEqual([]);
  expect(WANTS[of(life).cast.find((p) => p.name === who)!.want]!.nice).toBe(true);
});

const racing = (more: (s: Statute) => void = () => {}) => staged((s) => { Object.assign(s.sides.open!, { a: { ...s.sides.open!.a, step: 0 }, b: { ...s.sides.open!.b, step: 0 }, mine: 'a', rush: 0, said: 0, at: 0 }); s.laws = [law(70, 'take', 'goose')]; s.amends = []; more(s); });

test('the other one has the next of it on the morning that was said', () => {
  for (const rush of [0, RUSH - 3, RUSH - 2, RUSH - 1]) {
    let life = racing((s) => { s.sides.open!.rush = rush; });
    const said = due(of(life).sides.open!);
    for (let n = 1; n <= said; n++) {
      expect(of(life).sides.open!.b.step, `${rush}: ${n}`).toBe(0);
      life = morning(life);
    }
    expect(of(life).sides.open!.b.step, `${rush}`).toBe(1);
  }
});

test('a petition that is granted because nobody has said anything is no word of the player', () => {
  const start = racing((s) => { s.petition = { by: s.cast[0]!.name, day: s.day - 9, seen: true, edit: { do: 'count', atom: 'thing:duck', word: 'thing:goose', on: true } }; s.sides.open!.said = 1; });
  const next = pass(deed(start, 'morning'), 9);
  expect(of(next).petition).toBeNull();
  expect(of(next).asked.at(-1)).toMatchObject({ how: 'granted' });
  expect(of(next).sides.open).toMatchObject({ rush: 1, tried: [] });
});

test('nothing is offered twice, and what is said to shut it out does', () => {
  for (const x of ['a', 'b'] as const) {
    let life = racing((s) => { s.sides.open!.mine = x; });
    for (let i = 0; i < 15 && of(life).sides.open; i++) {
      const { fresh, wrong } = advice(of(life), x);
      const all = [...fresh, ...wrong].map((y) => sayStep(of(life), y));
      expect(new Set(all).size, all.join('; ')).toBe(all.length);
      for (const y of wrong.filter((z) => z.is === 'shuts')) expect(y.left.laws.length).toBeGreaterThan(0);
      life = morning(life);
    }
  }
});

test('nobody is asked to do a favour for themselves', () => {
  const life = racing((s) => { s.dares.owes = [s.sides.open!.a.who]; });
  expect(game.step(life, { do: 'deed', p: 'statute', key: 'favour' })).toBe(life);
  const two = racing((s) => { s.dares.owes = [s.sides.open!.a.who, 'Thane']; });
  expect(of(deed(two, 'favour'))).toMatchObject({ sides: { open: { help: { who: 'Thane' } } }, dares: { owes: [of(two).sides.open!.a.who] } });
});

test('what somebody has got past with is told as it was, whatever has been said since', () => {
  let life = morning(deed(dared(), 'dare', { what: 'yes' }));
  const { did } = of(life).dares.open!;
  expect(did).not.toBe('');
  life = say(life, guesses(of(life))[0]!.atom);
  expect(of(life).dares.open!.did).toBe(did);
});

test('whoever has nothing left to try gives up, and nobody waits for mornings without anything to say', () => {
  let life = dared();
  while (guesses(of(life)).length > 1) life = pass(say(life, guesses(of(life))[0]!.atom), 1);
  while (guesses(of(life)).length === 1 && guesses(of(say(life, guesses(of(life))[0]!.atom))).length === 1) life = pass(say(life, guesses(of(life))[0]!.atom), 1);
  life = deed(life, 'dare', { what: 'yes' });
  const { who } = of(life).dares.open!;
  life = say(life, guesses(of(life))[0]!.atom);
  expect(of(life).dares).toMatchObject({ open: null, owes: [who], large: [] });
});

test('the last word that it takes says on the spot that it is won, and how it stood is there until it is let be morning', () => {
  let life = deed(dared(), 'dare', { what: 'yes' });
  const { who } = of(life).dares.open!;
  life = morning(say(life, read_(life)));
  life = morning(life);
  life = morning(say(life, read_(life)));
  expect(of(life).dares).toMatchObject({ open: { marks: '010' }, done: null });
  // One that does not stop them is not the last.
  expect(of(say(life, guesses(of(life)).find((x) => x.atom !== read_(life))!.atom)).dares).toMatchObject({ open: { marks: '010' }, done: null, owes: [] });
  life = say(life, read_(life));
  expect(of(life).dares).toMatchObject({ open: null, owes: [who], done: { who, won: true, came: 'favour', marks: '0100' } });
  expect(life.lately.some((t) => t.kind === 'dare-won')).toBe(true);
  expect(of(pass(life, 5)).dares.done).not.toBeNull();
  expect(of(morning(life)).dares).toMatchObject({ open: null, done: null });
  // Where nobody but habits lets it be morning it has been there for some days, and then goes by itself.
  const alone = staged((s) => { s.dares.next = s.sides.next = 99999; }, life);
  let days = alone;
  while (of(days).day < of(alone).day + 2) days = pass(days, 9);
  expect(of(days).dares.done).not.toBeNull();
  while (of(days).day < of(alone).day + 4) days = pass(days, 9);
  expect(of(days).dares.done).toBeNull();
});

test('somebody who was trying to get past a line in an older save goes on trying, with the mornings that they had', () => {
  const old = readFileSync(new URL('./saves/v22-pastime-6.json', import.meta.url), 'utf8');
  const was = ((JSON.parse(old) as { life: Life }).life.pastimes.statute!.s as Statute).dares.open!;
  let life = read(old, game.pastimes).life;
  expect(of(life).dares.open).toMatchObject({ who: was.who, line: was.line, marks: was.marks, did: was.did, on: true });
  expect(guesses(of(life)).length).toBeGreaterThan(1);
  life = morning(life);
  expect((of(life).dares.open ?? of(life).dares.done)!.marks).toHaveLength(was.marks.length + 1);
});

test('a bet from an older save is settled as it was made, and however one is lost nobody counts the mornings wrong', () => {
  const file = JSON.parse(readFileSync(new URL('./saves/v22-pastime-6.json', import.meta.url), 'utf8')) as { life: Life };
  (file.life.pastimes.statute!.s as Statute).dares.open!.stake = 25;
  let life = read(JSON.stringify(file), game.pastimes).life;
  expect(needs(of(life).dares.open!)).toBe(NEED);
  life = morning(life);
  expect(of(life).dares.open).toMatchObject({ marks: '11', stake: 25 });
  for (const say of statute.tales['dare-lost']!.say) expect(say({ who: 'Ibb', act: 'talking', stake: 25 })).not.toMatch(/third|three/);
});

test('with ennui on it a bet is worth a large favour, which sits between two people once both have got something', () => {
  const life = { ...dared(), ennui: 100 };
  const n = stakeOf(of(life));
  expect(deed(life, 'dare', { what: 'dear' }).ennui).toBe(100 - n);
  expect(game.step({ ...life, ennui: n - 1 }, { do: 'deed', p: 'statute', key: 'dare', args: { what: 'dear' } }).ennui).toBe(n - 1);
  const bet = deed(life, 'dare', { what: 'dear' });
  const { who, line } = of(bet).dares.open!;
  // They need fewer mornings for it than whoever has put it there.
  expect([needs(of(bet).dares.open!), needs(of(bet).dares.open!, false), needs(of(life).dares.open!)]).toEqual([NEED - 1, NEED, NEED]);
  expect(of(morning(morning(bet))).dares).toMatchObject({ open: null, done: { won: false, stake: n } });
  // Nobody can take the line away that it is about.
  expect(game.step(staged((s) => { s.room = 3; }, bet), { do: 'deed', p: 'statute', key: 'strike', args: { law: `L${line}` } }).pastimes.statute!.s).toMatchObject({ laws: [{ id: line }] });
  // Two of the mornings are won already, and this is the third.
  const last = staged((s) => { s.dares.open!.marks = '00'; }, bet);
  const won = morning(say(last, read_(last)));
  expect(of(won).dares).toMatchObject({ open: null, owes: [], large: [who] });
  const between = (a: number, b: number) => staged((s) => { Object.assign(s, { sides: structuredClone(of(saved).sides) }); Object.assign(s.sides.open!, { a: { who: 'Ada', step: a }, b: { who: 'Ben', step: b }, mine: 'a' }); }, won);
  expect(game.step(between(1, 0), { do: 'deed', p: 'statute', key: 'seat' }).ennui).toBe(won.ennui);
  expect(of(game.step(between(1, 0), { do: 'deed', p: 'statute', key: 'seat' })).sides.open).not.toBeNull();
  const sat = deed(between(1, 1), 'seat');
  expect(of(sat).sides).toMatchObject({ open: null, ends: { [of(saved).sides.open!.key]: { how: 'both' } } });
  expect(of(sat).dares.large).toEqual([]);
  expect(sat.ennui).toBe(won.ennui);
});

test('as a favour somebody is taken out of the street for some days, and whoever has listened to them has caught it', () => {
  const start = staged((s) => { s.sides.open = null; s.sides.next = s.dares.next = 99999; for (const p of s.cast) { delete p.for; delete p.dares; } Object.assign(s.cast[1]!, { want: 'bird', wit: 40 }); s.last.cast = s.cast.map((p) => ({ ...p })); s.dares.owes = [s.cast[0]!.name]; s.cast[0]!.want = 'own'; for (const p of s.cast.slice(2)) if (p.want === 'bird') p.want = 'cook'; });
  const [ower, bold] = [of(start).cast[0]!.name, of(start).cast[1]!.name];
  expect(seesTo(of(start), 0)).toBeUndefined();
  expect(seesTo(of(start), 1)).toBe(ower);
  let life = deed(start, 'see', { whom: 'p1' });
  expect(of(life).dares.owes).toEqual([]);
  const there: boolean[] = [];
  for (let i = 0; i < 7; i++) { life = morning(life); there.push(of(life).last.cast.some((p) => p.name === bold)); }
  // They are in the street on the day on which it is said that they are back.
  expect(there).toEqual([false, false, false, false, false, true, true]);
  // Nobody of the two who want something of each other is taken home.
  const both = staged((s) => { s.sides = structuredClone(of(saved).sides); Object.assign(s.sides.open!, { a: { who: bold, step: 0 } }); }, start);
  expect(seesTo(of(both), 1)).toBeUndefined();
  expect(WANTS[of(life).cast.find((p) => p.name === bold)!.want]!.nice).toBe(true);
  expect(of(life).cast.find((p) => p.name === ower)!.want).toBe('bird');
});

test('whoever owes a favour asks after it, where there is somebody to be seen to', () => {
  const start = staged((s) => { s.sides.open = null; s.sides.next = s.dares.next = 99999; for (const p of s.cast) { delete p.for; delete p.dares; } Object.assign(s.cast[1]!, { want: 'bird', wit: 40 }); s.laws = [law(70, 'sit', 'chair')]; s.dares.owes = [s.cast[0]!.name]; });
  const next = morning(morning(start));
  expect(next.lately.filter((t) => t.kind === 'favour-back')).toHaveLength(1);
});

test('ennui that was on a line does not go with it without a word', () => {
  const over = (stake: boolean) => morning(staged((s) => { Object.assign(s.dares.open!, { on: true, ...(stake && { stake: 25 }) }); s.laws = [law(71, 'eat', 'pie')]; }, dared()));
  const told = (life: Life) => life.lately.findLast((t) => t.kind === 'dare-off')!;
  expect(of(over(true)).dares.open).toBeNull();
  expect(told(over(true))).toMatchObject({ d: { stake: 25 } });
  expect(statute.tales['dare-off']!.say[told(over(true)).way!]!(told(over(true)).d)).toContain('25 ennui');
  expect(told(over(false)).d.stake).toBeUndefined();
});

test('whoever has been taken home does nobody a favour meanwhile', () => {
  // Every day it is another one's turn, so each of them would have it once.
  for (let k = 0; k < 8; k++) {
    const life = staged((s) => {
      s.day += k;
      const left = s.cast.filter((p) => !p.for && !WANTS[p.want]!.self && p.name !== s.sides.open!.a.who && p.name !== s.sides.open!.b.who);
      expect(left.length).toBeGreaterThan(1);
      s.dares.minds = [{ name: left[0]!.name, who: left[1]!.name, want: left[0]!.want, day: s.day + 9 }];
      Object.assign(s.sides.open!, { mine: 'a', rush: RUSH - 1 });
      delete s.sides.open!.help;
    });
    const { help } = of(morning(life)).sides.open!;
    if (help) expect(of(life).dares.minds.map((m) => m.name)).not.toContain(help.who);
    else expect.fail('nobody has been asked');
  }
});
