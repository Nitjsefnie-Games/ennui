import type { Ctx, TaleSpec } from '../../core/types.ts';
import { ending, nearing } from './end.ts';
import type { Ember } from './rules.ts';
import { hears } from '../tongue.ts';

/**
 * What they put up on the wall, in the hour before anybody thinks of watching a candle burn down. It is to be seen long before anything is said of it, and nobody says what it is.
 * It is a candle. They have understood sooner than whoever sits here that this one is going to end.
 */

/** From how far on, of a thousand, each stage of it stands there. */
const STAGES = [
  160, // 1: a stake, and a string
  260, // 2: a heap, and somebody who carries more to it
  360, // 3: something round, as tall as a door, and a ladder
  520, // 4: as tall as the roofs
  700, // 5: taller, with two ladders and planks round it
  880, // 6: something thin sticks out of the top
  950, // 7: the ladders are gone, and they stand round it
] as const;
export const FINISHED = 7;
/** They have brought chairs, and it is not the thing they have put up that they look at. */
export const CHAIRS = 8;
/** Theirs is burning as well. */
export const BURNS = 9;

/** How far they are with it: 0 while there is nothing. */
export function stage(s: Ember): number {
  if (s.kind !== '') return BURNS;
  if (!s.met.people) return 0;
  if (ending(s)) return CHAIRS;
  const far = nearing(s);
  let n = 0;
  while (n < STAGES.length && far >= STAGES[n]!) n++;
  return n;
}
/** How tall it is, of a thousand. */
export const height = (s: Ember): number => (stage(s) >= 6 ? 1000 : Math.max(0, Math.min(1000, Math.floor(((nearing(s) - STAGES[1]) * 1000) / (STAGES[5] - STAGES[1])))));

/** What somebody hears who asks them what it is going to be, by how far they are. Nobody down there lies, and nobody says it. */
const ASKED: readonly string[] = [
  '“A stake,” they say. That is what it is, too.',
  '“It is going to be round,” somebody says, and is trodden on by somebody else.',
  '“It is for later,” says whoever is on the ladder. “For when you are not there,” says whoever holds the ladder. They have both been told to be quiet.',
  '“It is to be as tall as yours,” they say, “only so that we can reach it.” That is what the ladder is for.',
  'They ask back how tall you are, just roughly. Somebody writes it down, and calls it up the ladder.',
  '“How does one light something like that?” they ask. “In general,” they say.',
  'They say that it is finished, and that there is no hurry at all. All of them have said that, one after the other.',
  '“You will see,” they say, and move their chairs so that you have room to look.',
  '“It is a candle,” they say. They would have told you, if you had asked them who would light it.',
];
export const askedOf = (s: Ember): string => ASKED[stage(s) - 1] ?? '';

/** What is said of it, once it has been there to be seen for a while: from what stage on, and what it is worth. */
const LINES = [['works-stake', 2], ['works-ladder', 4], ['works-tall', 5], ['works-done', 7]] as const;
/** Seconds of company after the pouring before theirs is spoken of. */
const LATER = 150;
export function speaks(s: Ember, ctx: Ctx): void {
  if (!ctx.folded || !hears(ctx)) return;
  if (s.kind !== '') {
    if (s.end.sat >= LATER && s.end.sat < 2 * LATER && ctx.first('rule', 'theirs')) ctx.tell(ctx.again > 0 ? 'theirs-again' : 'theirs', 10);
    return;
  }
  const at = stage(s);
  // One of them at a time. Whoever has not been here for long hears only of how it is by now.
  const next = LINES.findLastIndex(([, from]) => at >= from);
  if (next < s.works) return;
  // Of what they have hardly begun nobody hears who is looking elsewhere.
  if (next < 2 && !ctx.looked) return;
  s.works = next + 1;
  // Whoever has seen one of those knows what it is, and so do they.
  ctx.tell(`${LINES[next]![0]}${ctx.again > 0 ? '-again' : ''}`, 9);
}

export const workTales: Readonly<Record<string, TaleSpec<Ember>>> = {
  'works-stake': { say: [() => 'On the wall they have put a stake into the ground, between two roofs, and stand round it. One of them is holding a string. When you look, they look at something else.'] },
  'works-ladder': { say: [() => 'What they are putting up on the wall is taller than they are by now. Somebody is on the ladder, and somebody holds the ladder who would rather be up there.'] },
  'works-tall': { say: [() => 'They have put up something on the wall that is taller than all of the roofs, and nobody lives in it. They go on with it whenever the light is good, and talk quietly.'] },
  'works-done': { say: [() => 'The ladders are gone from the wall. It stands there, whatever it is, and seems to be finished, and nobody does anything with it. Now and then one of them looks up at you, and then at your candle.'] },
  'works-stake-again': { say: [() => 'They have begun already. The stake is in the ground, and somebody is pacing out how far one has to stand away from it. You have not even been bored yet.'] },
  'works-ladder-again': { say: [() => 'They are quicker with it than the last ones. Somebody on the ladder has a drawing of it, and in the corner of the drawing there is a very small you.'] },
  'works-tall-again': { say: [() => 'It is taller than the roofs again. They no longer talk quietly when you look. They nod, like people who are working for the same firm.'] },
  'works-done-again': { say: [() => 'They have finished theirs, and have put the ladders away. They look at yours, and then at how much of it there is left, and are too polite to say a number.'] },
  'theirs-again': { say: [() => 'They have lit theirs at yours. Nobody was surprised, and somebody has cried all the same.'] },
  theirs: { say: [() => 'So that is what it was. They have lit theirs at yours. It had been standing there all the time, and nobody had liked to ask how much longer you would be.'] },
};
