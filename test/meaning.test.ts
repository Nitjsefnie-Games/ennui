import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { meaningOf } from '../src/ui/meaning.ts';

/** What a card can ask about can be understood where it is chosen. */

const game = createGame(pastimes, twists, rooms);
const { life } = read(readFileSync(new URL('./saves/v19-pastime-2.json', import.meta.url), 'utf8'), game.pastimes);
const say = (p: string, key: string) => { const { now, means } = meaningOf(game, life, { p, key, op: 'atLeast', v: 0 }); return `${now} ${means}`.trim(); };

test('what counts in something of its own says what that is, and what it is now', () => {
  for (const p of pastimes) for (const [key, x] of Object.entries(p.senses)) if (x.steps?.some((v) => x.show?.(v).includes('breath'))) expect(x.means, `${p.id}.${key}`).toMatch(/A breath is/);
  expect(say('ember', 'calm')).toMatch(/^Now: .+\. .+neither you nor a habit/);
  expect(say('ember', 'wick')).toMatch(/^Now: .+\.$/);
});
test('what is about somebody has no moment before the habit is called', () => {
  expect(say('hamlet', 'wish')).toBe('Whether they stand where they would like to stand.');
  expect(say('hamlet', 'left')).toBe('');
});
test('asking changes nothing, and what is asked can be asked of every place that is open', () => {
  const before = JSON.stringify(life);
  for (const [p, { senses }] of game.pastimes) if (life.pastimes[p]) for (const key of Object.keys(senses)) expect(say(p, key)).not.toMatch(/undefined|NaN|\.\./);
  expect(JSON.stringify(life)).toBe(before);
});
