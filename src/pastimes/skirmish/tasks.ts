import { share } from '../../core/tasks.ts';
import type { TaskSpec } from '../../core/types.ts';
import type { Skirmish } from './rules.ts';

/** For how long it has to be light all the same, of a thousand: with some twelve visits a night, five minutes of dark for each come to 875. */
const LIGHT = 800;
const candle = { p: 'ember', key: 'lit', op: 'is', v: 'lit' } as const;
/** So many of the last visits have to have gone wrong. Whoever keeps nearly everybody out has no use for this. */
const LOST = 2;

/** Nights that those who stand there for the candle ask for. */
export const tasks: Readonly<Record<string, TaskSpec<Skirmish>>> = {
  /** They can be kept out, and that takes a line-up for each of them. Or there is nothing to blow out when they get there: scissors put out what is cut short already, and everybody’s own habit lights it again within the same second. */
  first: {
    // In pastimes 6 and 7 there are others who blow it out, and nobody there says beforehand that they will.
    asks: (s, _, ctx) => (!ctx.folded && s.recent.filter((held) => !held).length >= LOST && ctx.world('order', -1) < 0 && ctx.world<unknown>('tongue', null) === null ? { n: 0 } : undefined),
    called: () => 'a night on which nobody blows it out for you',
    say: () => 'It is not that they get in, say yours. One gets used to that. It is how pleased they are when they have blown it out. They would like them to come all that way, just once, and get past everybody, and fall over the chair, and take a deep breath. And then they would like to see their faces.',
    needs: () => [
      { say: 'times that a visitor blows it out, none', of: 'tale', name: 'ember.visited', most: 0 },
      { say: `light for ${LIGHT / 10} of a hundred hours at least`, of: 'time', so: [candle], least: LIGHT },
      { say: 'a light when you are back', of: 'morning', so: candle },
    ],
    well: () => 'Nobody has blown it out. Somebody came close to it more than once, with a great deal of breath, and has had to take it home again. Yours have not laughed. They have only asked whether there was anything else.',
    amiss: [
      (_, came) => `Somebody got through ${came === 1 ? 'once' : `${came} times`}, and ${came === 1 ? 'there it was, burning' : 'each time there it was, burning'}. They were very pleased, and one of them has bowed.`,
      (_, came) => `Nobody could blow it out, as there was nothing to blow out. It was light for ${share(came)} of a hundred hours. In the others they have all been sitting there together, yours and theirs, and nobody knew who was who.`,
      () => 'Nobody has blown it out. In the morning it was dark all the same, and now each of them says that it was not them, and for once that is true.',
    ],
    stays: () => ({ p: 'skirmish', say: 'Beside the candle lies the chair that somebody fell over that night, just before there was nothing to blow out. Nobody picks it up. Whoever comes in walks round it, and nods.' }),
  },
};
