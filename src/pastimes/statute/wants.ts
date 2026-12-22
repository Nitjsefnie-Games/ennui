import type { Kind } from './words.ts';

/** What people are after, and how far each way of getting it is out of theirs. */
export type Want = Readonly<Record<Kind, Readonly<Record<string, number>>>> & {
  /** Nobody is the worse for it. */
  nice?: true;
  /** Completes “Bram …”. */
  say: string;
  /** What becomes of them when they cannot have it. `X` is their name. */
  without: string;
  /** They are no grown person themselves. Whoever is stays with one want for good. */
  self?: 'child' | 'goat';
};

/** Whoever means no good can send somebody, and has something to say for themselves. */
const SENT = { grown: 0, two: 28, child: 33, asleep: 38, goat: 45 };
const EXCUSED = { none: 0, claim: 22, cough: 25, askit: 27, sleep: 33, asked: 56 };
const around = (at: string): Record<string, number> => Object.fromEntries(['day', 'dusk', 'night', 'dawn'].map((t) => [t, t === at ? 0 : 15]));

export const WANTS: Readonly<Record<string, Want>> = {
  bird: {
    say: 'wants somebody else’s supper', without: 'X would have asked for a goose, politely. The board does not care how.',
    who: SENT, why: EXCUSED, when: around('dusk'), thing: { goose: 0, duck: 12, hen: 18, egg: 25 },
    act: { take: 0, borrow: 8, lead: 14, find: 20, swap: 27, win: 35, mind: 43, save: 52 },
  },
  pie: {
    say: 'has smelt a pie, and it is not theirs', without: 'X stood before the pie with a clean spoon and a good question, and was sent home.',
    who: SENT, why: EXCUSED, when: around('day'), thing: { pie: 0, cake: 11, cheese: 16, soup: 21 },
    act: { eat: 0, taste: 7, finish: 13, take: 18, judge: 25, borrow: 31, drink: 40, find: 45 },
  },
  noise: {
    say: 'cannot sleep, and wants to hear that somebody else is awake', without: 'X would have settled for a little noise by day. That is forbidden as well.',
    who: SENT, why: { none: 0, cough: 28, claim: 30 }, when: { night: 0, dusk: 11, dawn: 17, day: 58 }, thing: { bell: 0, pan: 10, door: 15 },
    act: { ring: 0, knock: 8, sing: 13, drop: 21, practise: 29, talk: 37 },
  },
  seat: {
    say: 'likes other people’s chairs', without: 'X would have been content with a bench. There is a law about benches, by now.',
    who: SENT, why: EXCUSED, when: around('day'), thing: { chair: 0, bed: 12, bench: 58 },
    act: { sit: 0, lie: 8, lean: 13, fall: 19, stand: 26, borrow: 32, mind: 41 },
  },
  letter: {
    say: 'would like to know what is in other people’s letters', without: 'X asked whether they might read it, and could not be told, because that is reading it out.',
    who: SENT, why: EXCUSED, when: around('day'), thing: { letter: 0, diary: 12 },
    act: { read: 0, glance: 8, hold: 14, copy: 21, borrow: 27, recite: 33, find: 39 },
  },
  well: {
    say: 'washes twice a week, and the well is nearest', without: 'X may not wash. It has begun to be noticed.',
    who: SENT, why: { none: 0, cough: 26, claim: 27, askit: 30 }, when: around('day'), thing: { well: 0, soup: 34, trough: 48, river: 56 },
    act: { wash: 0, fall: 9, wade: 15, stand: 22, hide: 29 },
  },
  dark: {
    say: 'cannot sleep while there is a light on', without: 'X asked for a little less light. X is awake, and will tell you about it.',
    who: SENT, why: EXCUSED, when: around('night'), thing: { candle: 0 },
    act: { blow: 0, sneeze: 9, talk: 17, hat: 24, borrow: 32, mind: 42 },
  },
  window: {
    say: 'wants to know what other people are having', without: 'X wanted to ask whether the window might be looked through. That would have been an answer already.',
    who: SENT, why: EXCUSED, when: around('dusk'), thing: { window: 0, keyhole: 10, curtain: 17 },
    act: { look: 0, clean: 8, lean: 13, draw: 19, knock: 26, stand: 30 },
  },
  fence: {
    say: 'has a very small field, and a neighbour with a larger one', without: 'X wanted to buy a yard of field. Money, it seems, is no way to move a fence.',
    who: SENT, why: EXCUSED, when: around('dawn'), thing: { fence: 0, hedge: 11, gate: 18 },
    act: { move: 0, straighten: 7, mend: 13, lean: 20, paint: 26, borrow: 32, mind: 38 },
  },
  secret: {
    say: 'knows something about somebody', without: 'X may tell nobody, not even the one it is about, who has begun to look worried.',
    who: SENT, why: EXCUSED, when: around('day'), thing: { secret: 0, diary: 22 },
    act: { tell: 0, whisper: 7, hint: 13, deny: 18, sing: 25, recite: 31, find: 40 },
  },
  kid: {
    self: 'child', say: 'is seven, and has been told that laws are for grown people', without: 'X said please. It took all of X’s courage, and it is not on the board.',
    who: { child: 0, two: 17, goat: 27, asleep: 36 }, why: { none: 0, claim: 15, askit: 21, cough: 24, asked: 50 }, when: around('day'), thing: { cake: 0, pie: 9, cheese: 15, egg: 20 },
    act: { eat: 0, taste: 7, take: 12, drop: 19, find: 24, save: 30, judge: 37 },
  },
  goat: {
    self: 'goat', say: 'is a goat', without: 'X would have been content with a stone. X stands before the board, and has begun on the frame.',
    who: { goat: 0, two: 22, asleep: 34 }, why: { none: 0, cough: 19, claim: 30 }, when: around('day'), thing: { letter: 0, cheese: 8, curtain: 14, candle: 21, stone: 52 },
    act: { eat: 0, taste: 6, finish: 11, read: 18, lean: 25, stand: 31, fall: 37 },
  },

  own: {
    nice: true, say: 'brings their own goose in at dusk', without: 'X stands outside with a goose. It is X’s own goose. It is raining on both of them.',
    who: { grown: 0, child: 24 }, why: { own: 0 }, when: { dusk: 0, night: 14, day: 20 }, thing: { goose: 0 }, act: { take: 0, lead: 6, mind: 26 },
  },
  school: {
    nice: true, say: 'rings the children in to school', without: 'Nobody was rung in to school. The children are still out there, and there seem to be more of them.',
    who: { grown: 0, child: 20 }, why: { none: 0 }, when: { day: 0 }, thing: { bell: 0, pan: 24 }, act: { ring: 0, knock: 14 },
  },
  baby: {
    nice: true, say: 'sings the baby to sleep', without: 'The baby was not sung to. Everybody heard it not being sung to.',
    who: { grown: 0, two: 26 }, why: { none: 0 }, when: { night: 0, dusk: 14 }, thing: { cradle: 0 }, act: { sing: 0, talk: 16 },
  },
  granny: {
    nice: true, say: 'sends a child with an egg to somebody ill', without: 'Somebody ill has been waiting all day for an egg. A child has been standing in the road all day with one.',
    who: { child: 0, grown: 18 }, why: { ill: 0 }, when: { day: 0, dusk: 20 }, thing: { egg: 0, soup: 16 }, act: { take: 0, borrow: 22 },
  },
  nap: {
    nice: true, say: 'lies down on the bench after lunch', without: 'X is not allowed to lie down. X has been awake since Tuesday, on a bench.',
    who: { grown: 0 }, why: { none: 0 }, when: { day: 0, dusk: 18 }, thing: { bench: 0, stone: 24 }, act: { lie: 0, sit: 12, lean: 22 },
  },
  cook: {
    nice: true, say: 'tastes their own soup', without: 'X may not taste the soup. Everybody else had to. There was a great deal of salt in it.',
    who: { grown: 0, child: 24 }, why: { own: 0 }, when: { day: 0, dusk: 16 }, thing: { soup: 0, pie: 22 }, act: { taste: 0, eat: 9, drink: 18 },
  },
  mend: {
    nice: true, say: 'borrows a ladder, and asks first', without: 'X asked for the ladder and was given it, and may not have it. The roof has been told to wait.',
    who: { grown: 0, two: 22 }, why: { asked: 0 }, when: { day: 0, dusk: 18 }, thing: { ladder: 0, chair: 26 }, act: { borrow: 0, take: 10 },
  },
  post: {
    nice: true, say: 'carries letters to whoever they are for', without: 'The letters have not gone out. X has read the law to each of them, to be fair.',
    who: { grown: 0, child: 20 }, why: { asked: 0 }, when: { day: 0, dawn: 14 }, thing: { letter: 0 }, act: { take: 0, hold: 26 },
  },
  lost: {
    nice: true, say: 'has been asked to look for a lost hen', without: 'X knows exactly where the lost hen is. X may not find it.',
    who: { grown: 0, child: 20 }, why: { asked: 0 }, when: { day: 0, dusk: 12 }, thing: { hen: 0 }, act: { find: 0, lead: 10, take: 14 },
  },
  bath: {
    nice: true, say: 'washes a child in the trough on Saturdays', without: 'The child has not been washed. The child has no complaints.',
    who: { child: 0, grown: 16 }, why: { none: 0 }, when: { day: 0, dusk: 16 }, thing: { trough: 0, river: 26 }, act: { wash: 0, stand: 20 },
  },
  bed: {
    nice: true, say: 'goes to bed, in their own bed', without: 'X stood beside the bed all night, reading the law, in the hope that it would say something else.',
    who: { grown: 0 }, why: { own: 0 }, when: { night: 0, dusk: 16 }, thing: { bed: 0, chair: 24 }, act: { lie: 0, sit: 14, fall: 24 },
  },
  wick: {
    nice: true, say: 'blows out their own candle before going to sleep', without: 'X may not put out the candle beside the bed. X lay looking at it until it was morning, and then it was hard to tell.',
    who: { grown: 0, child: 22 }, why: { own: 0 }, when: { night: 0 }, thing: { candle: 0 }, act: { blow: 0, hat: 22 },
  },
  view: {
    nice: true, say: 'looks through their own window, to see whether it is raining', without: 'X does not know whether it is raining. X has gone out to look, and is wet, and still may not say so.',
    who: { grown: 0 }, why: { own: 0 }, when: { dawn: 0, dusk: 14, day: 18 }, thing: { window: 0, curtain: 20 }, act: { look: 0, clean: 12 },
  },
  hedge: {
    nice: true, say: 'cuts their own hedge', without: 'The hedge has not been cut. It has reached the door, and knocks when there is wind.',
    who: { grown: 0, child: 22 }, why: { own: 0 }, when: { day: 0, dawn: 14 }, thing: { hedge: 0, fence: 22 }, act: { cut: 0, straighten: 10, paint: 24 },
  },
  confess: {
    nice: true, say: 'has a secret, and would like to be rid of it', without: 'X has a secret, and it is X’s own, and nobody is allowed to hear it. Everybody has begun to ask.',
    who: { grown: 0, two: 24 }, why: { own: 0 }, when: { night: 0, dusk: 12 }, thing: { secret: 0 }, act: { tell: 0, whisper: 9, sing: 26 },
  },
  notes: {
    nice: true, say: 'reads their own diary, to see how it ends', without: 'X has forgotten how yesterday was, and is not allowed to look it up.',
    who: { grown: 0 }, why: { own: 0 }, when: { night: 0, dusk: 12 }, thing: { diary: 0 }, act: { read: 0, glance: 14 },
  },
};
