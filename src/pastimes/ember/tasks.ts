import type { TaskSpec } from '../../core/types.ts';
import type { Ember } from './rules.ts';

/** Matches in the box, each time that somebody asks. */
const BOX = [12, 4] as const;
const SAY: Readonly<Record<number, string>> = { 12: 'twelve', 4: 'four' };
const PLACE = { p: 'ember' } as const;

/** Nights that those on the wall ask for. */
export const tasks: Readonly<Record<string, TaskSpec<Ember>>> = {
  /** It goes dark some ninety times a night by the habits that everybody has, and all but a dozen of those are the doing of the hand that is to keep it lit. */
  box: {
    asks: (s, done, ctx) => (ctx.folded && s.kind === '' && done < BOX.length && ctx.habits.some((h) => h.on && h.dos.some((d) => d.p === 'ember' && d.key === 'shield')) ? { n: BOX[done]! } : undefined),
    called: ({ n }) => `a night on ${SAY[Number(n)]} matches`,
    say: ({ n }) => (n === BOX[0]
      ? 'They have looked into your box, those on the wall. There are twelve matches in it, and whoever made them has been dead for some time. They would like it to be light when they get up. They have not said how, only that they can count to twelve.'
      : 'It is about the matches again. There are four, and one of those is bent. They were very pleased the last time, and have told everybody, and now everybody would like it to be light in the morning.'),
    needs: ({ n }) => [
      { say: `matches, ${SAY[Number(n)]} at most`, of: 'deed', name: 'ember.light', most: Number(n) },
      { say: 'a light when you are back', of: 'morning', so: { ...PLACE, key: 'lit', op: 'is', v: 'lit' } },
    ],
    well: ({ n }) => `It was light when they got up, and there was something left in the box. Somebody on the wall has counted it twice, and then held up ${SAY[Number(n)]} fingers, for the others at the back.`,
    amiss: [
      ({ n }, came) => `They had said ${SAY[Number(n)]} matches. After the ${SAY[Number(n)]}th they began to burn the box, and then the drawer. ${came} times it was light again, and nobody down there has closed an eye.`.replace('twelveth', 'twelfth'),
      () => 'Nobody has wasted a single match. It was dark when they got up, and they have admired how full the box is, by feel.',
    ],
    stays: () => ({ p: 'ember', say: 'On the sill lies a box with matches in it that were not needed. Nobody on the wall has ever touched it. They only count it, in the evening.' }),
  },
};
