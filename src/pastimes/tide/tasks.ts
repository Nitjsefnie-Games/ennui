import type { TaskSpec } from '../../core/types.ts';
import type { Tide } from './rules.ts';

/** The sea comes in for some 370 of a thousand, and goes out for as long. By a match as it turns alone the light is there for 200 to 300 of those; whoever strikes another each time that it is dark needs a hundred of them, and has it lit as the sea goes out as well. */
const [IN, OUT, MATCHES] = [300, 300, 40];
const sea = (v: 'in' | 'out') => ({ p: 'tide', key: 'sea', op: 'is', v }) as const;
const candle = (v: 'lit' | 'out') => ({ p: 'ember', key: 'lit', op: 'is', v }) as const;

/** Nights that those on the shore ask for. */
export const tasks: Readonly<Record<string, TaskSpec<Tide>>> = {
  /** Whatever lights it has to know which way the sea goes, and that is said only twice in a tide. In between somebody has to remember it. */
  boats: {
    asks: (s, done, ctx) => (!ctx.folded && ['', 'same'].includes(s.off.how) && (ctx.world<Readonly<Record<string, number>>>('had', {})['ember.box'] ?? 0) > 0 && ctx.world<readonly string[]>('left', []).includes('chalk') && done < 1 ? { n: 0 } : undefined),
    called: () => 'a night with a light for the boats',
    say: () => 'There are boats out there. They come in with the sea, by any light that there is, and they have found out about yours. So far that is well. But they also see it when the sea goes out, and then they turn round and come in once more, over the sand. There are two in the reeds. They would like a light while the sea comes in, and none while it goes out.',
    needs: () => [
      { say: `the sea coming in and a light, for ${IN / 10} of a hundred hours at least`, of: 'time', so: [sea('in'), candle('lit')], least: IN },
      { say: `the sea going out and no light, for ${OUT / 10} of a hundred hours at least`, of: 'time', so: [sea('out'), candle('out')], least: OUT },
      { say: `matches, ${MATCHES} at most`, of: 'deed', name: 'ember.light', most: MATCHES },
    ],
    well: () => 'They all came in with the sea, one behind the other, and when it went out nobody turned round. In the morning there was a fish before your door, with a note. It says that they had always thought that it was the sea who saw to the light.',
    amiss: [
      (_, came) => `The sea came in and there was a light for ${Math.round(came / 10)} of a hundred hours. The rest of the boats have come in by ear. One of them is in the School.`,
      (_, came) => `When the sea went out it was dark for ${Math.round(came / 10)} of a hundred hours. For all the others there was a light, and they have followed it home most faithfully, across the sand, on foot, with the boat.`,
      (_, came) => `They have come in, and gone out, and all was as it should be, but for the light, which was struck ${came} times. They have taken it for a message, and have been writing it down. It is very long, and says nothing but “yes”.`,
    ],
    stays: () => ({ p: 'tide', say: 'Down by the sea lies a boat that nobody has asked for. Your light is painted on its side, rather well, and below it the word “approximately”.' }),
  },
};
