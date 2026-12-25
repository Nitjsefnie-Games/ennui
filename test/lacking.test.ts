import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Tale } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { bazaarView } from '../src/pastimes/bazaar/view.ts';
import { hamletView } from '../src/pastimes/hamlet/view.ts';
import type { Telling } from '../src/pastimes/tongue.ts';
import { rooms } from '../src/rooms.ts';
import { rowsIn } from '../src/twists/telling.ts';
import { twists } from '../src/twists/index.ts';

/** A tale is kept for as long as the life is, and does not know what its words have come to ask for since. */

const game = createGame(pastimes, twists, rooms);
const NOBODY_KNOWS = /undefined|NaN|\bnull\b/i;
const saves = new URL('./saves/', import.meta.url);

/** Every tale that is anywhere in it, also in what is written down as text. */
function* talesIn(x: unknown): Generator<Tale> {
  if (typeof x === 'string' && /^[[{]"/.test(x)) x = JSON.parse(x);
  if (typeof x !== 'object' || x === null) return;
  const { kind, p, d, called, did, n, t } = x as Record<string, unknown>;
  if (typeof kind === 'string' && typeof p === 'string' && d) yield x as Tale;
  else if (called && did && n && t) for (const rows of rowsIn(x as Parameters<typeof rowsIn>[0]).values()) yield* rows.map((r) => r.t);
  else for (const y of Object.values(x)) yield* talesIn(y);
}
/** It as it is told, and in every other telling that is as true of it. */
const inAllWords = (t: Tale): string[] => [t, ...(game.pastimes.get(t.p)!.tales[t.kind]?.say ?? []).flatMap((x: Telling, way) => (!x.fits || x.fits(t.d, { nth: 99, since: 99, here: true }) ? [{ ...t, way }] : []))].map((x) => sayTale(x, game.pastimes));

test.each(readdirSync(saves))('nothing that is kept in %s says that somebody does not know something', (name) => {
  const save = read(readFileSync(new URL(name, saves), 'utf8'), game.pastimes);
  const all = [...talesIn(save), ...[hamletView, bazaarView].flatMap((view, i) => (save.life.pastimes[['hamlet', 'bazaar'][i]!] ? view.kept!(save.life) as Tale[] : []))];
  expect([...new Set(all.flatMap((t) => inAllWords(t).filter((x) => NOBODY_KNOWS.test(x)).map((x) => `${t.p}.${t.kind}: ${x}`)))]).toEqual([]);
});

const say = (p: string, kind: string, way: number, d: Tale['d']) => sayTale({ at: 1000, p, kind, way, d, w: 9, h: 0, card: 0 }, game.pastimes);
/** As they were found in lives that have been going on for longer than their words. */
test.each([
  ['skirmish', 'named', 4, { night: 'the night a boot kept you awake', banner: 'an onion' }],
  ['skirmish', 'rush-some', 0, {}],
  ['hamlet', 'thins', 1, { n: 'four', soil: 'fair', nth: 3 }],
  ['hamlet', 'cradle', 7, { who: 'Yarrow', temper: 'afraid', nth: 1 }],
  ['hamlet', 'told-life', 0, { who: 'Zeb', of: 'Yarrow', trait: 'is afraid of the dark', whom: '556', nth: 1 }],
  ['hamlet', 'died', 28, { who: 'Lorn', days: 24, at: 'the Wood', trait: 'told everyone everything', early: 1, temper: 'tells', place: 'wood', winter: 1, up: 1, widow: 'Edda', moved: 1, here: 1, nth: 355 }],
] as const)('%s.%s of an older build has words that it knows all of', (p, kind, way, d) => {
  expect(say(p, kind, way, d)).toMatch(/\w/);
  expect(say(p, kind, way, d)).not.toMatch(NOBODY_KNOWS);
});
test('it is not told in words that belong to another evening, but says itself what it can', () => {
  // The cradle was not full, or that would have been written down.
  expect(say('hamlet', 'cradle', 7, { who: 'Yarrow', nth: 1 })).not.toContain('room for');
  expect(say('hamlet', 'cradle', 7, { who: 'Yarrow', nth: 1, full: 'forty' })).toContain('There are forty of them');
});
