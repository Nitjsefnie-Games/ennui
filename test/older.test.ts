import { expect, test } from 'vitest';
import type { Tale } from '../src/core/types.ts';
import type { Line } from '../src/twists/telling.ts';
import { sayOver } from '../src/ui/left.ts';
import { bestOf } from '../src/ui/older.ts';
import { sayCost } from '../src/ui/tasks.ts';
import { sentencesOf } from '../src/ui/words.ts';

/** What has been read, or is long over, takes a line. */

const line = (p: string, kind: string, w: number): Line => ({ t: { at: 0, p, kind, d: {}, w, h: 0, card: 0 } satisfies Tale, n: 1 });
const places = new Map([['ember', { tales: { out: { bad: true } } }], ['hamlet', { tales: {} }]]) as unknown as Parameters<typeof bestOf>[0];

test('an old story goes by its best line, and no two of them by the same as long as there is another', () => {
  const [feast, song, out] = [line('hamlet', 'feast', 5), line('ember', 'song', 3), line('ember', 'out', 14)];
  // What went wrong is not what somebody would read again, however much it weighed, unless there is nothing else.
  expect(bestOf(places, [[out, feast], [song, feast], [out], [feast], []])).toEqual([feast, song, out, feast, undefined]);
});

test('a story that has been read is its first sentence, and nothing that somebody says in it ends that', () => {
  expect(sentencesOf('It struck 1.5 times. “Is it late?” said Moss. “Yes.” Nobody moved.')).toEqual(['It struck 1.5 times.', '“Is it late?” said Moss.', '“Yes.”', 'Nobody moved.']);
  expect(sentencesOf('Moss said: “It is late. We go.” Nobody moved.')).toEqual(['Moss said: “It is late. We go.”', 'Nobody moved.']);
  expect(sentencesOf('No end')).toEqual(['No end']);
});

test('what a night took is one line, whatever is known of it', () => {
  expect(sayCost({ habits: 35, cards: 80 }, 15)).toBe('35 habits, 80 cards, and 15 ennui for it.');
  expect(sayCost({ habits: 1, cards: 3 })).toBe('One habit, 3 cards.');
  expect(sayCost(undefined, 15)).toBe('15 ennui for it.');
  expect(sayCost(undefined)).toBe('');
});

test('that nothing waits any more is said once for all places of which it is so', () => {
  expect(sayOver('Nobody is here.', 5, false, true)).toBe('Nobody is here. Nothing waits to be found here, nor on 5 other pages.');
  expect(sayOver('Nobody is here.', 0, false, false)).toBe('Nobody is here.');
  expect(sayOver('Nobody is here.', 5, true, false)).toBe('Nobody waits here, either.');
  // What a night has left there is told by itself then.
  expect(sayOver('Nobody is here.', 5, true, true)).toBe('');
});
