import type { Ctx, TaleData, TaleSpec } from '../../core/types.ts';
import { around, works } from './guests.ts';
import type { Ember } from './rules.ts';
import { byHand, from, has, once } from '../tongue.ts';
import { notes } from './tongue.ts';

/** What the everyday things are told in. Whoever sits beside it for the first time hears those without an occasion. */

/** Beats of burning that are next to none, and that are a great many. */
const HARDLY = 6;
const LONG = 110;
/** What else is so at the moment at which something happens to the flame. */
export function occasion(s: Ember, ctx: Ctx): TaleData | undefined {
  if (!notes(ctx)) return undefined;
  const g = s.guests;
  const all: Record<string, boolean> = {
    habit: ctx.habit > 0, hand: byHand(s.said, ctx), away: g.busy > 0, tired: s.shield === 0 && s.stale >= 4, late: s.lit && s.steady >= LONG, soon: s.lit && s.steady <= HARDLY, robbed: g.who === 'thief',
  };
  return { ...around(s), ...Object.fromEntries(Object.entries(all).flatMap(([key, x]) => (x ? [[key, 1]] : []))) };
}

export const everyday: Readonly<Record<string, TaleSpec<Ember>>> = {
  blown: {
    bad: true, many: 'times that a draught put it out',
    say: [
      () => 'The draught put the candle out. It did not even slow down.',
      () => 'Out. The draught has been doing this longer than you have, which is saying something.',
      () => 'A draught came through and took the flame with it.',
      () => 'The flame went out sideways, like somebody leaving a party.',
      () => 'One draught, one candle. It was over before either had said its name.',
      has('away', () => 'While your hand was at the door with a moth in it, a draught came in and put out the candle. The moth has seen all of it.'),
      has('tired', () => 'You had held your hand round it for as long as one can. The draught had waited until just after that.'),
      has('soon', () => 'It had been burning for a few breaths. The draught must have stood outside the whole time, with its hand on the door.'),
      has('late', () => 'It had burnt for so long that you had both stopped counting. The draught had not.'),
      has('slow', () => 'You heard that one on the stairs, and thought of something else for a moment. The candle is out.'),
      has('two', () => 'It has blown out both of them at one go, so that neither has to hear it from the other.'),
    ],
  },
  ajar: { many: 'draughts by a door that the fox left open', say: [
    () => 'Nobody on the wall has shut the door since the fox. The next draught is taking a run at it.',
    () => 'There is still a door open down there. The draught has told a larger one.',
  ] },
  snipped: {
    bad: true, many: 'times that the wick was cut to nothing',
    say: [
      () => 'You trimmed the wick to nothing. Very tidy. Very dark.',
      () => 'There was not much wick, and then there was none.',
      () => 'The black end has been cut off, and so has the other end, and what there was between them.',
      has('habit', () => 'Your habit has cut the wick down to where it begins. It had been told to trim, and nobody had told it when to stop.'),
      has('soon', () => 'The match was still warm, and the wick has been cut already. It is dark again, but very neat.'),
      once(from(4, () => 'Shorter is not the same as better. You have now looked into that several times.')),
      has('windows', () => 'All of them had just put a light in the window. You have cut off yours.'),
    ],
  },
  drowned: {
    bad: true, many: 'times that it drowned in tallow',
    say: [
      () => 'Too much tallow. The flame drowned in its supper.',
      () => 'You can, it turns out, be too kind to a candle.',
      () => 'One more spoonful, and the light went under, and went on burning for a moment down there.',
      has('hand', () => 'It had not asked for any more. You have been told that about yourself, by people who meant it well.'),
      has('habit', () => 'Your habit has fed it until it stopped asking.'),
      has('robbed', () => 'You have filled up the dish while a thief was in it. There is no thief any more, and no light.'),
    ],
  },
  smothered: {
    bad: true, many: 'times that a hand was too careful',
    say: [
      () => 'You held your hand round it so carefully that it ran out of air.',
      () => 'Protected to death. It happens to the best of them.',
      () => 'There was no draught in there. There was nothing else in there, either.',
      has('habit', () => 'Your habit held its hand round the flame, and then did so again. It is very thorough. It is very dark.'),
    ],
  },
  starved: {
    bad: true, many: 'times that there was no tallow left',
    say: [
      () => 'It burnt the last of the tallow and then itself.',
      () => 'No tallow, no candle. You did see it coming.',
      () => 'For a while the wick went on burning with nothing under it, out of habit.',
      has('robbed', () => 'A thief had been at the tallow, and nobody had looked how much of it there was. There is none.'),
    ],
  },
  visited: { bad: true, many: 'visitors who blew it out', say: [
    () => 'Somebody came in, blew out the candle and left again. They had wiped their feet.',
    () => 'The candle was put out by somebody who was not from here.',
    () => 'It has been blown out, and nothing else has been touched. They only ever come for that.',
    () => 'Somebody has been here. The candle is out, the chair is warm, and the door has been shut very quietly.',
    has('held', () => 'The door was shut fast, against the draught. Whoever has blown out the candle came in by it all the same.'),
  ] },
  brim: { many: 'dishes full to the brim', say: [
    () => 'The dish is brimming, and none of it is your tallow.',
    () => 'They have sent more tallow. It is kindly meant, and stands a little higher than the rim.',
    () => 'The tallow trembles when anybody goes past it. Nobody had better go past it.',
  ] },
  night: { many: 'times that it was dark for a while', say: [
    () => 'It is very dark. Something near the wall stops moving a moment after you do.',
    () => 'In the dark the chair is not where it was.',
    () => 'You could strike a match. You could also go on listening to who else is breathing here.',
    works(1, 6, () => 'It is dark. On the wall they go on hammering for a moment, and then somebody cries out, and then nobody does.'),
  ] },
  nothing: { many: 'matches over an empty dish', say: [
    () => 'You struck a match over an empty dish. It was a nice match.',
    () => 'The match burns down to your fingers. There is nothing in the dish that would want it.',
    () => 'For the length of a match you can see quite clearly that there is no tallow.',
  ] },
  lit: { many: 'matches', say: [
    () => 'Light again.',
    () => 'The match takes. So does the wick.',
    () => 'The first thing that you see is your own hand, with a match in it.',
    () => 'The wall comes back first, and then the room.',
    () => 'One match, and everything is where it was. It had never been anywhere.',
    works(2, 6, () => 'It is light. On the wall they pick up their tools where they had let them fall.'),
  ] },
  weathered: { many: 'draughts that it stood up to', say: [
    () => 'The flame lay flat, thought about it, and stood up again.',
    () => 'It leant over so far that it could see the dish, and came back up.',
    () => 'The draught went through it, and it closed up again behind it.',
    () => 'It ducked. The draught has gone on to somebody else.',
  ] },
};
