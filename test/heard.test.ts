import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life, Tale } from '../src/core/types.ts';
import { FINDINGS, PLACE_SAY, TRAIT_SAY, WISH, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { hamletView } from '../src/pastimes/hamlet/view.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { howNow, tell } from '../src/twists/telling.ts';
import { twists } from '../src/twists/index.ts';

/** What somebody hears of pastime 2, and how often in the same words. */

const game = createGame(pastimes, twists, rooms);
const saved = (name: string) => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;

/** The sentence without the names in it: whoever hears it again of somebody else has heard it. */
const sentence = (t: Tale) => `${t.kind} ${sayTale({ ...t, d: Object.fromEntries(Object.entries(t.d).map(([k, v]) => [k, typeof v === 'string' && !['ta', 'tb'].includes(k) ? `‹${k}›` : v])) }, game.pastimes)}`.replace(/\d+/g, '#');

interface Heard { company: number; at: number; tale: Tale }
/** All that the page may say aloud while somebody watches for so long, and what the sheet of a morning says. */
class Ear {
  company = 0;
  all: Heard[] = [];
  watch(life: Life, seconds: number, each: (life: Life, t: Tale) => void = () => {}): Life {
    for (const to = life.now + seconds; life.now < to;) {
      const next = game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
      this.company += 20;
      for (const tale of next.lately.filter((t) => t.at > life.now && t.p === 'hamlet')) {
        each(next, tale);
        if (howNow(game.pastimes, next, tale).say) this.all.push({ company: this.company, at: tale.at, tale });
      }
      life = next;
    }
    return life;
  }
  night(life: Life): Life {
    life = game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 8 * 3600 }), { do: 'return' });
    for (const { t, n, short } of tell(game.pastimes, life, life.past.at(-1)!).lines) if (t.p === 'hamlet' && !(short && n > 1)) this.all.push({ company: this.company, at: life.now, tale: t });
    return life;
  }
}

test.each(['v5-second-life', 'v9-pastime-2', 'v10-pastime-2'])('nobody hears a sentence twice within an hour of being there, nor in the morning what was said in the evening (%s)', (name) => {
  const ear = new Ear();
  let life = ear.night(ear.watch(saved(name), 4500));
  life = ear.night(ear.watch(life, 600));
  ear.watch(life, 600);
  const last = new Map<string, Heard>();
  const again: string[] = [];
  for (const x of ear.all) {
    const key = sentence(x.tale);
    const old = last.get(key);
    if (old && old.at !== x.at && x.company - old.company < 3600) again.push(`${old.company} and ${x.company}: ${key}`);
    last.set(key, x);
  }
  expect(again).toEqual([]);
  // It is not for want of anything to say.
  expect(ear.all.length).toBeGreaterThan(150);
}, 30_000);

const where = (s: Hamlet, name: unknown) => s.people.find((p) => p.name === name);
/** What must be so where a tale says this. */
const SO: readonly [says: RegExp, so: (s: Hamlet, d: Tale['d'], before: Hamlet) => boolean][] = [
  // Somebody else may have died on the same day.
  [/has laid two places for supper/, (s, d, before) => !!(where(s, d.widow) ?? where(before, d.widow))],
  [/had one thing left to say to them/, (s, d, before) => !!(where(s, d.foe) ?? where(before, d.foe))],
  [/already had the nose/, (s, d, before) => !!(where(s, d.kid) ?? where(before, d.kid))],
  [/They had not put the spades away yet/, (s) => s.just.died.length > 1],
  [/to themselves, and has died there/, (s, d) => !s.people.some((p) => PLACE_SAY[p.at as 'field'] === d.at && p.since < s.day)],
  [/died in the Field, at the end of a row/, (s) => s.day % 24 < 18],
  [/There is a \S+ on the Hill already|one of the stones on the Hill/, (s, d) => s.dead.some((x) => x.name === d.who)],
  [/Snow at/, (s) => s.day % 24 >= 18],
  [/neither of them was born when it began/, (s, d) => s.bucket.past[0]!.year * 24 < Math.min(where(s, d.a)?.born ?? 1e9, where(s, d.b)?.born ?? 1e9)],
  [/is not at /, (s, d) => PLACE_SAY[where(s, d.foe)?.at as 'field'] !== d.at],
  [/It has nothing to do with/, (s, d) => !!where(s, d.love)],
  // A habit may have moved somebody since.
  [/everything twice/, (s, d) => where(s, d.pupil)?.at === where(s, d.who)?.at || [d.pupil, d.who].some((x) => where(s, x)?.since === s.day)],
  [/nobody else is at/, (s, d) => s.people.every((p) => p.name === d.who || PLACE_SAY[p.at as 'field'] !== d.at || p.since === s.day)],
  // Of whoever died at their work there is something to say about that work.
  [/at the end of a row|the tree that was next|standing up\. It was noticed|in the middle of a word|waiting to be told what to do/, (_, d, before) => { const p = where(before, d.who); return !p || (p.ill <= before.day + 1 && p.hurt <= before.day + 1 && !p.sulks) || p.ill === before.day + 1; }],
  [/The candle that was being dipped/, (s) => s.people.some((p) => p.knows & 1)],
  [/There are things in the Field|on the Watch, and sings about it|the first of their questions that you could answer|is going to the Shrine/, (s, d) => where(s, d.who)?.wish === WISH[d.temper as 'why'] || where(s, d.who)?.since === s.day],
  [/with the sky out/, (s) => s.dark > 0],
  [/They go home together/, (s, d) => where(s, d.a)?.love === where(s, d.b)?.id],
  [/has gone through the barn, and has found nothing/, (_, __, before) => before.grain < 200],
  [/They have each lit their own/, (s) => s.customs.includes('lantern')],
  [/From the Watch somebody calls out/, (s) => s.people.some((p) => p.at === 'watch')],
  [/They have put \S+ somewhere on the Hill/, (s) => s.open.includes('hill')],
  [/has taught their own child/, (s, d) => !!where(s, d.who)?.parents.includes(where(s, d.from)?.id ?? -1)],
  [/They have brought the goat in/, (s) => s.people.some((p) => p.trait === 'goat')],
  [/The others at .* are all for it/, (s, d) => s.people.some((p) => PLACE_SAY[p.at as 'field'] === d.from && p.name !== d.who) || s.people.some((p) => p.since === s.day)],
];

test('whatever is told in words for one occasion is told on that occasion', () => {
  const met = new Set<RegExp>();
  for (const name of ['v5-second-life', 'v7-pastime-2', 'v9-pastime-2', 'v10-pastime-2']) {
    let before = village(saved(name));
    new Ear().watch(saved(name), 5400, (life, t) => {
      const [s, text] = [village(life), sayTale(t, game.pastimes)];
      expect(text, `${t.kind} ${JSON.stringify(t.d)}`).toMatch(/^[^@]{8,}$/);
      expect(text, t.kind).not.toMatch(/undefined|NaN/);
      // Whoever is said to be like somebody is.
      if (t.d.temper !== undefined && t.d.trait !== undefined && ['wish', 'stranger', 'grown'].includes(t.kind)) expect(TRAIT_SAY[t.d.temper as 'why']).toBe(t.d.trait);
      for (const [says, so] of SO) if (says.test(text)) {
        met.add(says);
        expect(so(s, t.d, before), `${name}, day ${s.day}: ${text}`).toBe(true);
      }
      before = s;
    });
  }
  expect(met.size).toBeGreaterThan(SO.length / 2);
}, 30_000);

test('whoever tells about several of the dead in one evening does not hear twice who was listening, and has an answer each time', () => {
  let life: Life = { ...structuredClone(saved('v10-pastime-2')), habits: [], ennui: 9999 };
  const s = village(life);
  const [foe, ...others] = s.people.filter((p) => p.trait !== 'goat' && p.name !== s.soul && s.day - p.born > 5);
  Object.assign(s.asks, { ever: true });
  const said: string[] = [];
  for (let i = 0; i < 5; i++) {
    const [v, who] = [village(life), others[i % others.length]!];
    Object.assign(foe!, { love: 0 });
    v.dead = [{ id: 9000 + i, name: 'Osk', at: 'field', trait: 'sings', days: 20, love: 0, hate: foe!.id }];
    for (const p of v.people) Object.assign(p, { hate: 0, ...(p.id === who.id && { trait: 'counts', love: 0 }) });
    const next = game.step(life, { do: 'deed', p: 'hamlet', key: 'tell', args: { who: `p${who.id}`, of: `p${9000 + i}` } });
    const now = next.lately.filter((t) => !life.lately.includes(t) && howNow(game.pastimes, next, t).say);
    expect(now.map((t) => t.kind)).toContain('told-sings');
    said.push(...now.filter((t) => t.kind === 'told-hate').map(sentence));
    life = structuredClone(next);
  }
  expect(said.length).toBeGreaterThan(1);
  expect(new Set(said).size).toBe(said.length);
});

test('a joke for one time in a life is told once', () => {
  const life = structuredClone(saved('v10-pastime-2'));
  Object.assign(village(life).bucket, { open: 1, whose: 'yours' });
  const ear = new Ear();
  let now: Life = life;
  for (let i = 0; i < 5; i++) {
    now = ear.watch(now, 4000);
    // Nobody is on speaking terms for long.
    for (const p of village(now).people) Object.assign(p, { hate: 0, love: 0 });
  }
  const said = ear.all.map((x) => sayTale(x.tale, game.pastimes)).filter((x) => /Nobody has mentioned a bucket/.test(x));
  expect(said).toHaveLength(1);
}, 30_000);

test('what was told of those whom a hand has put somewhere is read again in the words in which it was told', () => {
  let life: Life = { ...saved('v10-pastime-2'), habits: [] };
  const told: Tale[] = [];
  village(life).yours = [];
  for (let i = 0; i < 80; i++) {
    for (const p of village(life).people) if (p.at === '') life = game.step(life, { do: 'deed', p: 'hamlet', key: 'put', args: { who: `p${p.id}`, to: 'field' } });
    life = new Ear().watch(life, 40, (_, t) => told.push(t));
  }
  const kept = hamletView.kept!(life);
  expect(kept.some((x) => x.way !== undefined)).toBe(true);
  for (const x of kept) expect(told.filter((t) => t.at === x.at && t.kind === x.kind).map((t) => sayTale(t, game.pastimes))).toContain(sayTale({ ...x, w: 0, h: 0, card: 0 }, game.pastimes));
});

test('whoever comes back is told who has waited for them, and with what', () => {
  let life = game.step(saved('v10-pastime-2'), { do: 'pass', to: saved('v10-pastime-2').now + 11 * 3600 });
  const told: Tale[] = [];
  life = new Ear().watch(life, 40, (_, t) => told.push(t));
  const [tale] = told.filter((t) => t.kind === 'waited');
  expect(tale).toBeDefined();
  expect(Number(tale!.d.days)).toBeGreaterThan(45);
  expect(where(village(life), tale!.d.who)).toBeDefined();
});

test('a village from before anybody remembered what had been said goes on, and what was told in it is as true as it was', () => {
  const text = readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8');
  const old = JSON.parse(text).life;
  expect(old.pastimes.hamlet.v).toBe(10);
  expect(old.pastimes.hamlet.s).not.toHaveProperty('told');
  const { life } = read(text, game.pastimes);
  expect(village(life)).toMatchObject({ company: 0, told: {}, gone: {} });
  for (const t of life.lately) {
    expect(t).toEqual(old.lately.find((x: Tale) => x.at === t.at && x.kind === t.kind));
    // Nothing that is only so on some occasions is said of it afterwards.
    if (t.p === 'hamlet') expect(sayTale(t, game.pastimes)).not.toMatch(/undefined/);
  }
  // Whoever was at a stone goes on with it, and reads what is most missed.
  const later = new Ear().watch(life, 20);
  const reader = village(later).people.find((p) => p.at === 'hill' && p.stone);
  expect(reader?.stone).toBe(FINDINGS.find((f) => village(later).lost.includes(f.craft))!.craft);
});
