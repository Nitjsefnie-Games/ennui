import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Tale, TaleData } from '../src/core/types.ts';
import { CRAFT_SAY, crafts, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { asksItself } from '../src/pastimes/tongue.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { isOver } from '../src/ui/large.ts';

/** What waits to be said can stop being so. Of every tale there is it is known here whether it says such a thing, and then it has to be asked again. */

const game = createGame(pastimes, twists, rooms);
/** What can be over before its turn comes, by the words for it: what only one of them knows or nobody, whoever asks or sits there, a cough, a sky that is out, whoever goes without, what is not there. */
const PASSING: readonly RegExp[] = [
  /[Nn]obody (alive |else )*knows ‹what›|‹who› is the (only one left|last) who|Only ‹who› (knows|can)|was the last who|nobody but ‹who› who knew|Nobody else knows/,
  /would like to (hear about|know what ‹of›)|wants to hear the rest|says ‹who›, to nobody, and waits|have asked why/,
  /has sat down at ‹at›|is sitting (down )?at ‹at›|(candle|sky|light) is out(?! there)|There is no \S+ any more/i,
  /[Tt]he snow has gone|The winter is over|It is ‹who›’s day|would have died today/,
  /has a cat on it now|The cat lies on|would be needed/,
  /goes? without(,| from now| again)|who goes without|is to go without|has (a|the) cough|keeps looking over at ‹at›/,
];
/** These only sound like it: the words are about something that is over in any case, or they are said over the thing itself. */
const FIGURE = ['ember.soot', 'hamlet.fasted-habit', 'hamlet.torn', 'statute.way-why-cough'];

test('whatever says something that can be over by the time it is said is asked whether it is', () => {
  const all: TaleData = new Proxy({ nth: 9 }, { get: (d, key) => (key === 'nth' ? d.nth : `‹${String(key)}›`) });
  const without: string[] = [];
  const met = PASSING.map(() => 0);
  for (const spec of game.pastimes.values()) for (const [kind, { say, stays, help, so }] of Object.entries(spec.tales)) {
    const said = say.map((x) => x(all)).join(' ');
    PASSING.forEach((x, i) => {
      if (!x.test(said)) return;
      met[i]! += 1;
      if (!asksItself({ stays, so, help }) && !FIGURE.includes(`${spec.id}.${kind}`)) without.push(`${spec.id}.${kind}: ${x.exec(said)![0]}`);
    });
  }
  expect(without.join("\n")).toBe("");
  expect(Math.min(...met)).toBeGreaterThan(1);
});

const village = (life: { pastimes: Record<string, { s: unknown }> }) => life.pastimes.hamlet!.s as Hamlet;
const who = (s: Hamlet, name: unknown) => s.people.find((p) => p.name === name);
const knows = (s: Hamlet, what: unknown) => s.people.filter((p) => crafts(p.knows).some((c) => String(what).includes(CRAFT_SAY[c])));
/** The same found out from the words themselves. */
const CLAIMS: readonly [says: RegExp, so: (s: Hamlet, d: Tale['d']) => boolean][] = [
  [/Nobody alive knows|There was nobody but|With \S+ went|knew .*, and nobody else did/, (s, d) => knows(s, d.what).length === 0],
  [/Only \S+ knows|is the only one left who knows|is the last who/, (s, d) => !!who(s, d.who)],
  [/has a cough/, (s, d) => who(s, d.who)!.ill > s.day],
  [/The sky is out|has gone dark/, (s) => s.dark > 0],
  [/has sat down at|is sitting at/, (s, d) => who(s, d.who)!.sulks],
  [/would like to hear about/, (s, d) => who(s, d.who)!.id === s.asks.who],
  [/keeps looking over at/, (s, d) => who(s, d.who)!.at !== who(s, d.who)!.wish],
];

test('in a village that goes on, what waits is said for as long as it is so, and not once it is over', () => {
  const [met, over, told] = [new Set<RegExp>(), new Set<string>(), new Map<string, { n: number; so: number }>()];
  for (const name of ['v5-second-life', 'v7-pastime-2', 'v9-pastime-2', 'v10-pastime-2']) {
    let { life } = read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes);
    let waiting: Tale[] = [];
    for (let i = 0; i < 270; i++) {
      const was = life.now;
      life = game.step(life, { do: 'pass', to: was + 20, here: true, at: 'hamlet' });
      const s = village(life);
      const news = life.lately.filter((t) => t.at > was && t.p === 'hamlet');
      for (const t of news) if (game.pastimes.get('hamlet')!.tales[t.kind]!.so) {
        const x = told.get(t.kind) ?? { n: 0, so: 0 };
        told.set(t.kind, { n: x.n + 1, so: x.so + Number(!isOver(t, game.pastimes.get('hamlet')!, s)) });
      }
      // It may wait for three minutes.
      waiting = [...waiting.filter((t) => t.at > life.now - 180), ...news];
      for (const t of waiting) {
        if (isOver(t, game.pastimes.get('hamlet')!, s)) { over.add(t.kind); continue; }
        const text = sayTale(t, game.pastimes);
        for (const [says, so] of CLAIMS) if (says.test(text)) {
          met.add(says);
          expect(so(s, t.d), `${name}, day ${s.day}: ${text}`).toBe(true);
        }
      }
    }
  }
  expect(met.size).toBeGreaterThanOrEqual(CLAIMS.length - 1);
  expect(over.size).toBeGreaterThan(5);
  // A condition that is never met would keep it from ever being said. What a habit sees to in the same moment is over by then.
  for (const [kind, { n, so }] of told) if (n > 3) expect(so, kind).toBeGreaterThan(0);
});

/** What is asked on a page, and what its place is like while that is open and once it has been settled. */
const ASKED: readonly [p: string, kinds: readonly string[], open: object, settled: object][] = [
  ['tide', ['order', 'shod'], { march: { asks: true } }, { march: { asks: false } }],
  ['skirmish', ['twin-asks-late', 'twin-asks-now'], { twin: { asks: true } }, { twin: { asks: false } }],
  ['bazaar', ['over-asks-old', 'over-asks-mirror'], { over: { asks: true } }, { over: { asks: false } }],
  ['bazaar', ['sits-voice', 'sits-book-again', 'sits-jar3'], { sitters: ['voice', 'book', 'jar3'].map((key) => ({ key })) }, { sitters: [] }],
  ['bazaar', ['nap', 'nap-again'], { nap: { over: '' } }, { nap: null }],
  ['bazaar', ['sale-first'], { sale: { round: 0 } }, { sale: null }],
  ['bazaar', ['sign', 'sign-again'], { signs: { aim: '', offer: ['leaves'] } }, { signs: { aim: 'leaves', offer: ['leaves'] } }],
  ['cipher', ['room', 'room-again'], { cut: { open: 9 }, own: null }, { cut: { open: 9 }, own: {} }],
  ['cipher', ['want-name'], { coined: { want: { w: 'name' } } }, { coined: { want: null } }],
  ['ember', ['end', 'end-again'], { end: { open: 9 }, kind: '' }, { end: { open: 9 }, kind: 'bees' }],
  ['statute', ['keeps', 'keeps-again'], { keep: { open: 9 }, how: '' }, { keep: { open: 9 }, how: 'names' }],
  ['hamlet', ['bucket', 'bucket-again'], { bucket: { open: 9, whose: '' } }, { bucket: { open: 9, whose: 'yours' } }],
  ['hamlet', ['cradle-made'], { day: 20, cradle: { who: 0 } }, { day: 20, cradle: { who: 7 } }],
];
test('what asks for something is not said any more once that has been settled', () => {
  for (const [p, kinds, open, settled] of ASKED) for (const kind of kinds)
    expect([open, settled].map((s) => isOver({ kind, d: {} }, game.pastimes.get(p)!, s)), `${p}.${kind}`).toEqual([false, true]);
});
