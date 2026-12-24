import type { TaleData, TaskSpec } from '../../core/types.ts';
import type { Ember } from './rules.ts';

/** Matches in the box. The second time it is about what else lies in the drawer, and that is asked for under a number of its own. */
const [BOX, DRAWER] = [12, 4];
/** Cuts and spoons of tallow. A wick that is never cut eats twice as much: whoever cuts at every bit of smoke makes 125 cuts, whoever never does takes 170 to 210 spoons, and by a card that waits until it is long it comes to 80 and 115 to 155. */
const [CUTS, SPOONS] = [90, 165];
const again = (d: TaleData) => Number(d.n) !== BOX;
const PLACE = { p: 'ember' } as const;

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
      { say: 'a light when you are back', of: 'morning', so: { ...PLACE, key: 'lit', op: 'is', v: 'lit' } },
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
};
