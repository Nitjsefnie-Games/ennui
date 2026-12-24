import { nightsHad } from '../../core/tasks.ts';
import type { TaleData, TaskSpec } from '../../core/types.ts';
import type { Ember } from './rules.ts';

/** Matches in the box. The second time it is about what else lies in the drawer, and that is asked for under a number of its own. */
const [BOX, DRAWER] = [12, 4];
/** Cuts and spoons of tallow. A wick that is never cut eats twice as much: whoever cuts at every bit of smoke makes 125 cuts, whoever never does takes 170 to 210 spoons, and by a card that waits until it is long it comes to 80 and 115 to 155. */
const [CUTS, SPOONS] = [90, 165];
const again = (d: TaleData) => Number(d.n) !== BOX;
const PLACE = { p: 'ember' } as const;
const lit = { ...PLACE, key: 'lit', op: 'is', v: 'lit' } as const;
/** Strokes of a clock. One each winter are ten of a night, or sixteen where nothing has folded yet, and one every twenty minutes 23. A card that asks for the marks on the door frame can say ten, twelve or fifteen, and not thirteen, so it takes two that share them. */
const STRIKES = 13;
/** Thieves with a place at the wick, and dogs no larger than a thumb. By a card for each that asks nothing it is 5 to 15 and 7 to 16, since every other time the dish is too empty and the flame too tall; by whoever sees to that first 20 to 26 and 16 to 23. */
const [SUPPERS, THUMBS] = [15, 14];
/** Matches of a night without a hand. Without anything in its place a plain candle takes 185 to 200, with a moth in the door or a night made for the fox 150 to 175, and with both 115 to 150. One of beeswax lies down for most draughts, and takes 105 to 145, 65 to 115 and 45 to 85. The other two kinds mind it too little, or too much, for there to be anything to find out. */
const BARE = { '': 150, same: 150, bees: 75 } as const;
const bare = (s: Ember): number | undefined => (BARE as Partial<Record<Ember['kind'], number>>)[s.kind];
const often = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

/** Nights that those on the wall ask for. */
export const tasks: Readonly<Record<string, TaskSpec<Ember>>> = {
  /** It goes dark some ninety times a night by the habits that everybody has, and all but a dozen of those are the doing of the hand that is to keep it lit. */
  box: {
    asks: (s, done, ctx) => (ctx.folded && s.kind === '' && done < 2 && ctx.habits.some((h) => h.on && h.dos.some((d) => d.p === 'ember' && d.key === 'shield')) ? { n: done ? DRAWER : BOX } : undefined),
    called: (d) => (again(d) ? 'a night on what there is in the drawer' : 'a night on twelve matches'),
    say: (d) => (again(d)
      ? 'It is about the matches again. They were very pleased, and somebody has asked what else there is in that drawer. There are the scissors. Each time they snap, everybody on the wall ducks. And there is the tallow, and that was somebody. So it is twelve matches as before, and not so much snapping, and not so much of whoever it was.'
      : 'They have looked into your box, those on the wall. There are twelve matches in it, and whoever made them has been dead for some time. They would like it to be light when they get up. They have not said how, only that they can count to twelve.'),
    needs: (d) => [
      { say: 'matches, twelve at most', of: 'deed', name: 'ember.light', most: BOX },
      { say: 'a light when you are back', of: 'morning', so: lit },
      ...(again(d) ? [
        { say: `cuts with the scissors, ${CUTS} at most`, of: 'deed' as const, name: 'ember.trim', most: CUTS },
        { say: `times that it is fed, ${SPOONS} at most`, of: 'deed' as const, name: 'ember.feed', most: SPOONS },
      ] : []),
    ],
    well: (d) => (again(d)
      ? 'It was light when they got up, and hardly anybody had ducked. They have put everything back into the drawer, in the right order, and have shut it, and have opened it once more, to look.'
      : 'It was light when they got up, and there was something left in the box. Somebody on the wall has counted it twice, and then held up twelve fingers, for the others at the back.'),
    amiss: [
      (_, came) => `They had said twelve matches. After the twelfth they began to burn the box, and then the drawer. ${came} times it was light again, and nobody down there has closed an eye.`,
      () => 'Nobody has wasted a single match. It was dark when they got up, and they have admired how full the box is, by feel.',
      (_, came) => `Snap, went the scissors, ${came} times, and each time they have all ducked. In the morning they came out of their doors bent over, and have stayed like that, to be on the safe side.`,
      (_, came) => `It was wonderfully quiet, and the wick has grown up to the ceiling, and has eaten for two. ${came} spoons of tallow. They have asked who that was, all of it.`,
    ],
    stays: (times) => ({ p: 'ember', say: times > 1 ? 'There is a drawer below the sill, with a box of matches in it, and scissors, and a spoon. On the wall somebody opens it now and then, and shuts it again, for the sound.' : 'On the sill lies a box with matches in it that were not needed. Nobody on the wall has ever touched it. They only count it, in the evening.' }),
  },
  /** The only thing that puts it out by the habits’ own doing and by nobody else’s are the scissors, so there can be exactly so many, and something has to count them. */
  thirteen: {
    asks: (_, done, ctx) => (ctx.folded && nightsHad(ctx) >= 2 && ctx.world<readonly string[]>('left', []).includes('chalk') && done < 1 ? { n: STRIKES } : undefined),
    called: () => 'a night on which it strikes thirteen',
    say: () => 'They have no clock down there. They have you: when the candle goes out it has struck, and when it is light again they say how late it is. Now one of them has heard of a clock that struck thirteen, and that nothing was the same after that. They would like to see. Only the scissors count. A draught has no idea what time it is.',
    needs: () => [
      { say: 'times that scissors put it out, thirteen, and not one more', of: 'tale', name: 'ember.snipped', least: STRIKES, most: STRIKES },
      { say: 'light for 80 of a hundred hours at least', of: 'time', so: [lit], least: 800 },
      { say: 'a light when you are back', of: 'morning', so: lit },
    ],
    well: () => 'It has struck thirteen. They have all stood in the street in their nightshirts and waited for whatever comes after that. It was breakfast.',
    amiss: [
      (_, n) => (n === 0 ? 'It has not struck once. They have sat up all night with their hats on, and nobody knows how late it is.'
        : n === STRIKES - 1 ? 'It has struck twelve. Everybody has waited for one more, and so has whoever counts, who has looked for the number on the door frame and has not found it.'
        : n < STRIKES ? `It has struck ${n}. That is a time like any other, and they have gone to bed by it.` : `It has struck ${n}. At thirteen they held their breath. At fourteen somebody said that it only had a cough, and after that nobody has kept count, on either side of the wall.`),
      (_, n) => `It struck thirteen, and took its time over each. It was light for ${Math.round(n / 10)} of a hundred hours, and nobody can say of the others whether that was the clock.`,
      () => 'It has struck thirteen, and the last of them is not over yet. They are standing in the street in the dark, and would like to know whether this is it.',
    ],
    stays: () => ({ p: 'ember', say: 'Over a door on the wall somebody has painted a clock. It has thirteen hours on it and no hands, since for that they have you.' }),
  },
  /** Whoever comes to the light is somebody to be got rid of, and here they are not. A thief wants more in the dish than there mostly is, and the small dog a lower flame. */
  guests: {
    asks: (s, done, ctx) => (ctx.folded && nightsHad(ctx) >= 4 && 'thief' in s.guests.ends && 'fox' in s.guests.ends && done < 1 ? { n: 0 } : undefined),
    called: () => 'a night on which you have company',
    say: () => 'It is about those who come to your candle at night. Down there they have made a list of what becomes of them here. The thief is taken out by its ear. The fox is shown a dog as tall as three houses. They would like you to have them in for once, as other people do: a place at the wick for every thief, and for the fox the small dog. It is so fond of that one.',
    needs: () => [
      { say: `thieves with a place at the wick, ${SUPPERS} at least`, of: 'tale', name: 'ember.joined', least: SUPPERS },
      { say: `dogs that are too small for the fox, ${THUMBS} at least`, of: 'tale', name: 'ember.thumb', least: THUMBS },
      { say: 'a light when you are back', of: 'morning', so: lit },
    ],
    well: () => 'They have all been. The thieves have eaten, and have given light for it. The fox has sat before the small dog, and neither of them has said a word all evening. There is a feather on the sill. It is meant kindly.',
    amiss: [
      (_, n) => n === 0 ? 'Nobody has been asked to supper. They have all gone again, and one or two of them by the ear.' : `${n} of the thieves have had their supper. The others had to go again, or there was not enough in the dish for two, and then they have taken all of it, and the light as well.`,
      (_, n) => `The fox has seen the small dog ${n === 0 ? 'not once' : often(n)}. ${n === 0 ? 'It has asked after it at the door, and there was nobody, or there was something with teeth.' : 'All the other times it has waited for it, and the flame was so tall that something else came round the corner, or nobody had a hand free.'}`,
      () => 'They have all been, and in the morning it was dark. One of them must have put it out on the way home, so as not to wake you.',
    ],
    stays: () => ({ p: 'ember', say: 'On the wall the fox has a chair of its own by now, at the end, where it is darkest. Nobody else sits down on it. The hens say that it is only polite.' }),
  },
  /** What everybody’s first habit does is what is not wanted, and the moth and the fox are good for something: each keeps the doors shut for a while. */
  hand: {
    asks: (s, done, ctx) => { const n = bare(s); return ctx.folded && n !== undefined && nightsHad(ctx) >= 6 && 'moth' in s.guests.ends && 'fox' in s.guests.ends && done < 1 && ctx.habits.some((h) => h.on && h.dos.some((d) => d.p === 'ember' && d.key === 'shield')) ? { n } : undefined; },
    called: () => 'a night without your hand',
    say: () => 'It is about your hand. On the wall it is as large as the village. It comes a hundred times in a night, and each time they hold on to something. They know that it means well. They would like to be without it for one night. As for the draughts, they have asked whether you do not know anybody who could stand in the door.',
    needs: ({ n }) => [
      { say: 'times that a hand is held round it, none', of: 'deed', name: 'ember.shield', most: 0 },
      { say: `matches, ${n} at most`, of: 'deed', name: 'ember.light', most: Number(n) },
      { say: 'a light when you are back', of: 'morning', so: lit },
    ],
    well: () => 'No hand has come. For the first half of the night they looked up now and then. Later on somebody has waved, to see whether it was still there. It was only dark up there, and quite friendly.',
    amiss: [
      (_, n) => `It came ${often(n)}. They had just let go of everything.`,
      (_, n) => `No hand has come, and everything else has. It took ${n} matches. In the end they have all held up their own, side by side, and that was nearly as large as yours, and it was as if you had never been away.`,
      () => 'No hand has come, and in the morning it was dark. One of them has gone along the wall, feeling for yours.',
    ],
    stays: () => ({ p: 'ember', say: 'Behind the houses somebody has drawn round a hand, in chalk, as high as the roofs, so as not to forget how large it is. There is room in it for a bench.' }),
  },
};
