import { expect, test } from 'vitest';
import { Met } from '../src/ui/offers.ts';

const [thanks, digging, heaping, wick] = [{ key: 'thanks', p: '' }, { key: 'dig', p: 'tide' }, { key: 'heap', p: 'tide' }, { key: 'trim', p: 'ember' }];
const MINUTE = 60_000;

test('what is offered last is the newest, wherever it stands among the others', () => {
  const met = new Met();
  expect(met.sort([digging, thanks], 'tide', 0)).toEqual([thanks, digging]);
  expect(met.sort([digging, heaping, thanks], 'tide', 1000)).toEqual([heaping, thanks, digging]);
});

test('an offer is heard of once, and again only after it has been gone for a while', () => {
  const met = new Met();
  const heard = (all: typeof thanks[], shown: string, now: number) => met.untold(met.sort(all, shown, now));
  expect(heard([digging, thanks], 'tide', 0)).toEqual([thanks, digging]);
  expect(heard([digging, thanks], 'tide', 1000)).toEqual([]);
  // Ennui is spent and earned again.
  expect(heard([thanks], 'tide', 2000)).toEqual([]);
  expect(heard([digging, thanks], 'tide', 3000)).toEqual([]);
  // Another page has been open for long.
  expect(heard([wick, thanks], 'ember', 4000)).toEqual([wick]);
  expect(heard([digging, thanks], 'tide', 10 * MINUTE)).toEqual([]);
  expect(heard([digging], 'tide', 11 * MINUTE)).toEqual([]);
  expect(heard([digging], 'tide', 13 * MINUTE)).toEqual([]);
  expect(heard([digging, thanks], 'tide', 13 * MINUTE)).toEqual([thanks]);
});
