import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh, VERSION } from '../src/core/game.ts';
import { boredom, felt, idle, tedium } from '../src/core/habits.ts';
import { reserved } from '../src/core/lives.ts';
import { read, write } from '../src/core/save.ts';
import type { HabitDraft, Life, Spent } from '../src/core/types.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import { price, tellable, type Dead, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { news, plenty, sayFelt, sayLike } from '../src/ui/ennui.ts';
import { inOne, sayTook, tookSince } from '../src/ui/took.ts';

/** How much ennui a hand can make, what habits may use of it, and what is said of that. */

const game = createGame(pastimes, twists, rooms);
const text = (name: string) => readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
const saved = (name: string): Life => read(text(name), game.pastimes).life;
const pass = (life: Life, seconds: number, at = 'ember'): Life => game.step(life, { do: 'pass', to: life.now + seconds, here: true, at });
const away = (life: Life, seconds: number): Life => game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + seconds }), { do: 'return' });
const press = (life: Life, key: string): Life => game.step(life, { do: 'deed', p: 'ember', key });

/** Two buttons of the candle pressed in turn, two a second: what each press gave. */
function inTurn(life: Life, times: number): { life: Life; gains: number[] } {
  const gains: number[] = [];
  for (let i = 0; i < times; i++) {
    const was = i % 2 === 0 ? pass(life, 1) : life;
    life = press(was, i % 2 === 0 ? 'trim' : 'feed');
    gains.push(life.ennui - was.ennui);
  }
  return { life, gains };
}
const sum = (all: readonly number[]) => all.reduce((a, b) => a + b, 0);

test('two buttons pressed in turn soon give nothing, in the evening and after a night, and a night does not pay for anything large', () => {
  for (const life of [away(saved('v5-second-life'), 60), away(saved('v5-second-life'), 8 * 3600)]) {
    const { gains, life: now } = inTurn(life, 40);
    // A habit puts right what is spoilt by it, and that is worth something twice and no more.
    expect(sum(gains)).toBeGreaterThanOrEqual(5);
    expect(sum(gains)).toBeLessThan(40);
    // What is left after that comes of what they have never met before.
    expect(sum(gains.slice(8))).toBeLessThanOrEqual(now.wonder - life.wonder);
    expect(gains.slice(8).filter((n) => n === 0).length).toBeGreaterThan(20);
  }
});

test('whichever buttons are pressed, wherever they are, there is no more in them than that', () => {
  for (const name of ['v5-second-life', 'v11-pastimes-3-and-6', 'v12-pastime-7', 'v4-finished', 'v11-pastime-8']) {
    const start = saved(name);
    for (const p of start.deal.filter((id) => start.pastimes[id])) {
      let life = pass(start, 1, p);
      const least = life.ennui;
      const mine = (l: Life) => game.offers(l, (q, key) => { const deed = game.pastimes.get(q)!.deeds[key]!; return q === p && !deed.light && !deed.handOnly; });
      // Every deed there, one after the other, each time in another way, in a moment in which nothing asks for any of them.
      life = { ...life, heard: [] };
      for (let i = 0; i < 40; i++) {
        const all = mine(life);
        const keys = [...new Set(all.map((o) => o.key))];
        const some = all.filter((o) => o.key === keys[i % keys.length]);
        if (some.length > 0) life = game.step(life, { do: 'deed', ...some[(i * 7) % some.length]! });
      }
      expect(life.ennui - least, `${name} ${p}`).toBeLessThanOrEqual(20 + Object.keys(life.firsts).length - Object.keys(start.firsts).length);
    }
  }
});

test('what has been asked for bores as it did, however little there is left in anything else', () => {
  const tired: Life = { ...saved('v5-second-life'), tired: { 'mind.unasked': 20, 'ember.trim': 4 }, rested: {}, habits: [], heard: [] };
  expect(idle(tired)).toBe(0);
  expect(press(tired, 'trim').ennui).toBe(tired.ennui);
  expect(sayFelt(tired, 'ember', 'trim', { answers: 'smoke' })).toBe('nobody asked');
  const asked: Life = { ...tired, heard: [{ at: tired.now, key: 'ember.smoke', subject: '' }] };
  const once = press(asked, 'trim');
  expect(sayFelt(asked, 'ember', 'trim', { answers: 'smoke' })).toBe('must you');
  expect(once.ennui - asked.ennui).toBe(tedium(felt(once, 'ember.trim')));
  // It was asked for once.
  expect(press(once, 'trim').ennui).toBe(once.ennui);
  // Nor is it asked for by something that a hand has just brought about itself.
  const own: Life = { ...asked, heard: asked.heard.map((x) => ({ ...x, own: true as const })) };
  expect(press(own, 'trim').ennui).toBe(own.ennui);
});

test('of several who have come forward each has asked, whoever is seen to first', () => {
  const village = saved('v12-purse');
  const [a, b] = (village.pastimes.hamlet!.s as Hamlet).people.filter((p) => p.trait !== 'goat' && game.offers(village, (_, key) => key === 'put').some((o) => o.args.who === `p${p.id}`));
  const put = (life: Life, who: string): Life => { const { args } = game.offers(life, (p, key) => p === 'hamlet' && key === 'put').find((o) => o.args.who === who)!; return game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args }); };
  const asked = [a!, b!].map((p) => ({ at: village.now, key: 'hamlet.grown', subject: `p${p.id}` }));
  const start: Life = { ...village, habits: [], watched: {}, rested: {}, tired: { 'mind.unasked': 20, 'hamlet.put': 4 }, heard: asked, ennui: 0 };
  const one = put(start, `p${a!.id}`);
  expect(one.ennui).toBe(4);
  const later = pass({ ...one, heard: asked }, 0, 'hamlet');
  const two = put(later, `p${b!.id}`);
  expect(two.ennui - later.ennui).toBe(5);
  // And nobody has twice.
  expect(put({ ...two, heard: asked, tired: { ...two.tired, 'mind.unasked': 20 } }, `p${a!.id}`).ennui).toBe(two.ennui);
});

test('something new brings a little back, and an hour away all of it', () => {
  const { life } = inTurn({ ...saved('v5-second-life'), habits: [] }, 40);
  const { 'mind.unasked': had = 0 } = life.tired;
  expect(had).toBeGreaterThan(15);
  expect(idle(away(life, 3600))).toBe(20);
  const { firsts, wonder } = life;
  const { 'deed:ember.trim': _, ...others } = firsts;
  const { 'deed:ember.trim': __, ...known } = life.known;
  const met = press({ ...life, firsts: others, known, wonder: wonder - 1, ennui: 0 }, 'trim');
  expect(idle(met) + met.ennui).toBeGreaterThan(idle(life));
  // What was met in another life is not new to anybody.
  const again = press({ ...life, firsts: others, known: { ...known, 'deed:ember.trim': true }, wonder: wonder - 1, ennui: 0 }, 'trim');
  expect(idle(again) + again.ennui).toBe(idle(life));
});

/** A village in which somebody can be told about, and a habit that does it as soon as somebody is to be told where to go. */
function telling(ennui: number): { life: Life; cost: number } {
  const life = structuredClone({ ...saved('v12-purse'), ennui, spent: [], learnt: {} });
  const s = life.pastimes.hamlet!.s as Hamlet;
  const [a] = s.people.filter((p) => p.trait !== 'goat' && p.name !== s.soul);
  s.asks.ever = true;
  Object.assign(a!, { at: 'field', born: s.day - 15, till: s.day + 15, trait: 'counts', heard: [] });
  s.dead = [{ id: 902, name: 'Ulf', days: 21, trait: 'sings' } as unknown as Dead, ...s.dead];
  const draft: HabitDraft = { name: 'Tell them', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'tell', args: { who: `p${a!.id}`, of: 'p902' } }] };
  return { life: { ...life, habits: [fresh(draft, life.nextHabit, life.now)], nextHabit: life.nextHabit + 1 }, cost: price(s, tellable(s)[0]!) };
}
/** Whether the habit could do it now, and what is in its way. */
function could(life: Life): string {
  const ctx = Object.create(game.look(life, 'hamlet'), { habit: { value: life.habits[0]!.id } }) as ReturnType<typeof game.look>;
  const [{ tell }, s, { args }] = [game.pastimes.get('hamlet')!.deeds as { tell: NonNullable<ReturnType<typeof game.pastimes.get>>['deeds'][string] }, life.pastimes.hamlet!.s, life.habits[0]!.dos[0]!];
  return tell.can(s, args, ctx) ? 'yes' : tell.because!(s, args, ctx);
}

test('no habit uses any ennui once the player has said so, and they may again when that is taken back', () => {
  const { life, cost } = telling(100);
  expect(could(life)).toBe('yes');
  const shut = game.step(life, { do: 'shut', on: true });
  expect(could(shut)).toBe('what there was had been put by for yourself');
  expect(shut.ennui).toBe(100);
  expect(could(game.step(shut, { do: 'shut', on: false }))).toBe('yes');
  expect(could({ ...life, ennui: cost - 1 })).toMatch(/less than that$/);
});

test('no habit uses any ennui in the first minutes after a night, before anybody has read what there is, and all of them do after that', () => {
  const { life, cost } = telling(200);
  const back = away({ ...life, habits: [] }, 8 * 3600);
  const now = (after: number): string => { const l = after > 0 ? pass(back, after) : back; return could({ ...l, ennui: 200, habits: life.habits, pastimes: { ...l.pastimes, hamlet: life.pastimes.hamlet! } }); };
  expect(cost).toBeLessThan(100);
  expect([now(0), now(6), now(120)]).toEqual(Array(3).fill('what there was had been put by for yourself'));
  expect(now(200)).toBe('yes');
  // Whoever has only looked away for a moment has nothing to read, and nobody is kept from anything by leaving.
  expect(could({ ...away({ ...life, habits: [] }, 90), ennui: 200, habits: life.habits, pastimes: life.pastimes })).toBe('yes');
  const gone = game.step(game.step({ ...life, habits: [] }, { do: 'leave' }), { do: 'pass', to: life.now + 20 });
  expect(could({ ...gone, ennui: 200, habits: life.habits, pastimes: life.pastimes })).toBe('yes');
});

test('whoever is in the middle of learning a life by heart has the next go kept for them', () => {
  const { life, cost } = telling(100);
  const later: Life = { ...life, no: 2 };
  expect(reserved(later)).toBe(0);
  const begun: Life = { ...later, learnt: { ember: { n: 1, at: 1 } } };
  expect(reserved(begun)).toBe(50);
  expect(could({ ...begun, ennui: 50 + cost })).toBe('yes');
  expect(could({ ...begun, ennui: 49 + cost })).toBe('what there was had been put by for yourself');
  // Nor is anybody early in a first life, who does not know that anything is kept.
  expect(reserved({ ...begun, no: 1, deal: [...begun.deal, 'tide'] })).toBe(0);
  // With a fourth thing to keep they are not in the middle of anything.
  expect(reserved({ ...later, learnt: { ember: { n: 4, at: 1 } } })).toBe(0);
});

test('a save from before anybody could keep ennui from habits is read, and habits go on using it', () => {
  const old = JSON.parse(text('v12-purse')) as { life: Life };
  expect(old.life.v).toBe(12);
  expect(old.life).not.toHaveProperty('shut');
  const life = saved('v12-purse');
  expect([life.v, life.shut, life.ennui, idle(life)]).toEqual([VERSION, false, old.life.ennui, 20]);
  const shut = game.step(life, { do: 'shut', on: true });
  expect(read(write({ wall: 0, life: shut }), game.pastimes).life.shut).toBe(true);
});

test('what habits took is told by whose doing it was, with all that was paid for in one go as one thing', () => {
  const { life } = telling(100);
  const [h] = life.habits;
  const by = (n: number, what: string, id = h!.id, at = h!.made): Spent => ({ at, n, what, by: id });
  const told = by(21, 'to tell Osk about Ulf');
  const sits = [by(1, 'to go on sitting', 77, 9), by(2, 'to go on sitting', 77, 9), by(3, 'to go on sitting', 77, 9)];
  expect(sayTook(game, life, [told])).toEqual({ text: '“Tell them” took 21 ennui to tell Osk about Ulf.', of: h });
  expect(sayTook(game, life, [told, by(9, 'to tell Nell about Ulf')]).text).toBe('“Tell them” took 30 ennui, the last of it to tell Nell about Ulf.');
  expect(sayTook(game, life, [told, ...sits]).text).toBe('Your habits took 27 ennui: “Tell them” 21, a habit since forgotten 6.');
  expect(inOne([told, ...sits])).toEqual([by(6, 'to go on sitting', 77, 9), told]);
  const spent = [told, by(8, 'to hear it', 0, 6), ...sits];
  expect(tookSince({ spent }, told)).toEqual(sits);
  expect(tookSince({ spent }, spent.at(-1))).toEqual([]);
  // More has been used up since than is remembered.
  expect(tookSince({ spent }, by(1, 'long ago', 3, 1))).toHaveLength(4);
});

test('what ennui is is said once as soon as there is any, and then once each what it could be for', () => {
  const life: Life = pass({ ...saved('v5-second-life'), ennui: 154, learnt: {} }, 1);
  const says = (ennui: number, said: Record<string, number>, of = life) => plenty(game, { life: { ...of, ennui }, said })?.keys[0];
  expect(says(2, {})).toBeUndefined();
  expect(says(3, {})).toBe('ennui');
  expect(says(39, { ennui: 1 })).toBeUndefined();
  expect(says(40, { ennui: 1 })).toBe('heart');
  // Then there is something large that nobody has spoken of yet, one at a time.
  const [soon] = [says(154, { ennui: 1, heart: 1 })!];
  expect(soon).toMatch(/^soon /);
  expect(says(154, { ennui: 1, heart: 1, [soon]: 1 })).toBeUndefined();
  expect(says(45, { ennui: 1 }, { ...life, learnt: { ember: { n: 1, at: 1 } } })).toBe(soon);
});

test('whoever has some to spare hears once of each large thing that there is to want, also where it takes more than that, and not while they have put something by', () => {
  const life: Life = structuredClone({ ...saved('v12-pastime-7'), ennui: 40 });
  const s = life.pastimes.ember!.s as Ember;
  Object.assign(s.post, { open: s.said.company, read: false, put: false });
  const said = Object.fromEntries(['ennui', 'heart', ...news(game, { life, said: {} }).filter((x) => x !== 'want ember.letter')].map((x) => [x, 1]));
  const told = plenty(game, { life, said })!;
  expect(told.keys).toEqual(['want ember.letter']);
  expect(told.text).toContain('90');
  // It stands there while some of it is spent, so it says nothing of how much there was.
  const learns: Life = saved('v25-second-morning');
  const heard = Object.fromEntries(['ennui', ...news(game, { life: learns, said: {} })].map((x) => [x, 1]));
  for (const [of, about, already] of [[life, 'want ember.letter', said], [learns, 'heart', heard], [life, 'ennui', {}]] as const) {
    const [some, more] = [77, 78].map((ennui) => plenty(game, { life: { ...of, ennui }, said: already }));
    expect(some!.keys).toEqual([about]);
    expect(some!.text).toBe(more!.text);
  }
  expect(plenty(game, { life: { ...life, ennui: 39 }, said })).toBeUndefined();
  expect(plenty(game, { life, said: { ...said, 'want ember.letter': 1 } })).toBeUndefined();
  s.post.put = true;
  expect(plenty(game, { life, said })).toBeUndefined();
});

test('with several pages to choose from one page gives only so much at one go, and all of it again after some minutes', () => {
  const life: Life = { ...saved('v12-pastime-7'), habits: [], tired: { 'ember.trim': 5 }, rested: {}, ennui: 0 };
  expect(life.deal.filter((p) => life.pastimes[p]).length).toBeGreaterThanOrEqual(3);
  const gives = (l: Life, p: string) => boredom(l, 7, true, p);
  const asked = (l: Life): Life => press({ ...l, heard: [{ at: l.now, key: 'ember.smoke', subject: '' }], tired: { ...l.tired, 'ember.trim': 5 }, watched: {} }, 'trim');
  const later = [asked(life)];
  for (let i = 0; i < 8; i++) later.push(asked(later.at(-1)!));
  expect(gives(life, 'ember')).toBe(tedium(7));
  expect(gives(later.at(-1)!, 'ember')).toBe(0);
  expect(sayFelt(later.at(-1)!, 'ember', 'trim', { answers: 'smoke' })).toBe('enough of all this');
  expect(gives(later.at(-1)!, 'hamlet')).toBe(tedium(7));
  expect(gives({ ...later.at(-1)!, now: life.now + 600 }, 'ember')).toBe(tedium(7));
  // Where there are only two there is nowhere else to go.
  expect(gives({ ...later.at(-1)!, deal: ['ember', 'hamlet'] }, 'ember')).toBe(tedium(7));
});

test('whoever is about to learn a moment by heart reads whether its like comes again, and where nobody knows that yet, so', () => {
  expect(sayLike(1)).toBe('The like of it has happened once in this life. Nobody knows yet whether it comes again.');
  expect(sayLike(1, [0, 0, 0, 0])).toMatch(/^The like of it has happened once in this life, and never on nights like this one: /);
  expect(sayLike(3, [0, 2, 0, 1])).toBe('The like of it has happened 3 times in this life, and on 2 of 4 nights like this one.');
  expect(sayLike(2, [3, 5, 4, 4])).toBe('The like of it has happened twice in this life, and about 4 times on a night like this one.');
});
