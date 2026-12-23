import { expect, test } from 'vitest';
import { cutOff } from '../src/ui/beyond.ts';

const box = (top: number, bottom: number) => ({ top, bottom });
const view = box(100, 200);
const cut = (...boxes: ReturnType<typeof box>[]) => cutOff(view, boxes, boxes);

test('what fits is all there is', () => {
  expect(cut(box(100, 150), box(155, 204))).toEqual({ above: 0, below: 0, foot: 0 });
});
test('what is cut through is counted, and gives up the foot from where it begins', () => {
  expect(cut(box(60, 99), box(100, 150), box(160, 210), box(220, 260))).toEqual({ above: 1, below: 2, foot: 40 });
});
test('one that is taller than the window keeps what can be seen of it', () => {
  expect(cut(box(100, 300))).toEqual({ above: 0, below: 1, foot: 0 });
  expect(cut(box(40, 300))).toEqual({ above: 1, below: 1, foot: 0 });
});
test('one that is taller than the window and begins a little below its top is seen all the same', () => {
  expect(cut(box(108, 249), box(255, 300))).toEqual({ above: 0, below: 2, foot: 0 });
  expect(cut(box(40, 99), box(108, 249))).toEqual({ above: 1, below: 1, foot: 0 });
});
test('what may be cut through is counted all the same', () => {
  expect(cutOff(view, [box(150, 260)], [box(150, 170), box(180, 230)])).toEqual({ above: 0, below: 1, foot: 20 });
});
