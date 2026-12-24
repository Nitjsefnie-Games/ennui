import { share } from '../../core/tasks.ts';
import type { TaskSpec } from '../../core/types.ts';
import type { Tide } from './rules.ts';

/** The sea comes in for some 370 of a thousand, and goes out for as long. By a match as it turns alone the light is there for 200 to 300 of those; whoever strikes another each time that it is dark needs a hundred of them, and has it lit as the sea goes out as well. */
const [IN, OUT, MATCHES] = [300, 300, 40];
/** The next time they stay ashore for the winter, a quarter of the time, and it is to be dark then whichever way the sea goes. What there is of the sea without snow is three quarters of the rest. */
const [IN_AGAIN, OUT_AGAIN, ICE] = [220, 220, 200];
const snows = (op: 'is' | 'isNot') => ({ p: 'hamlet', key: 'season', op, v: 'winter' }) as const;
const sea = (v: 'in' | 'out') => ({ p: 'tide', key: 'sea', op: 'is', v }) as const;
const candle = (v: 'lit' | 'out') => ({ p: 'ember', key: 'lit', op: 'is', v }) as const;

/** Nights that those on the shore ask for. */
export const tasks: Readonly<Record<string, TaskSpec<Tide>>> = {
  /** Whatever lights it has to know which way the sea goes, and that is said only twice in a tide. In between somebody has to remember it. */
  boats: {
    times: 2,
    asks: (s, done, ctx) => (!ctx.folded && (!done || ctx.world<unknown>('winter', undefined) !== undefined) && ['', 'same'].includes(s.off.how) && (ctx.world<Readonly<Record<string, number>>>('had', {})['ember.box'] ?? 0) > 0 && ctx.world<readonly string[]>('left', []).includes('chalk') ? { n: done } : undefined),
    called: ({ n }) => (n ? 'a night with a light for the boats, and none for them in winter' : 'a night with a light for the boats'),
    say: ({ n }) => (n
      ? 'It was a good night for the boats. It was so good that they have come in winter as well, when there is nothing to be had out there but ice, only because there was a light. They have stood on the shore and stamped their feet, and have asked what there was. So they would like it as before, a light as the sea comes in, and none as it goes out. But when there is snow they would like it dark, whatever the sea does. Then they can stay in bed and be sorry.'
      : 'There are boats out there. They come in with the sea, by any light that there is, and they have found out about yours. So far that is well. But they also see it when the sea goes out, and then they turn round and come in once more, over the sand. There are two in the reeds. They would like a light while the sea comes in, and none while it goes out.'),
    needs: ({ n }) => (n ? [
      { say: `no snow, the sea coming in, and a light, for ${IN_AGAIN / 10} at least of 28 hours in a hundred`, of: 'time', so: [snows('isNot'), sea('in'), candle('lit')], least: IN_AGAIN },
      { say: `no snow, the sea going out, and no light, for ${OUT_AGAIN / 10} at least of 28 hours in a hundred`, of: 'time', so: [snows('isNot'), sea('out'), candle('out')], least: OUT_AGAIN },
      { say: `snow, and no light, for ${ICE / 10} at least of 25 hours in a hundred`, of: 'time', so: [snows('is'), candle('out')], least: ICE },
    ] : [
      { say: `the sea coming in and a light, for ${IN / 10} of a hundred hours at least`, of: 'time', so: [sea('in'), candle('lit')], least: IN },
      { say: `the sea going out and no light, for ${OUT / 10} of a hundred hours at least`, of: 'time', so: [sea('out'), candle('out')], least: OUT },
      { say: `matches, ${MATCHES} at most`, of: 'deed', name: 'ember.light', most: MATCHES },
    ]),
    well: ({ n }) => (n
      ? 'All year they came in with the light, and went out without it, and when the snow came it was dark, and nobody came at all. In the morning there was a fish before your door, from the autumn. It is well meant, and it has kept.'
      : 'They all came in with the sea, one behind the other, and when it went out nobody turned round. In the morning there was a fish before your door, with a note. It says that they had always thought that it was the sea who saw to the light.'),
    amiss: [
      (_, came) => `The sea came in and there was a light for ${share(came)} of a hundred hours. The rest of the boats have come in by ear. One of them is in the School.`,
      (_, came) => `When the sea went out it was dark for ${share(came)} of a hundred hours. For all the others there was a light, and they have followed it home most faithfully, across the sand, on foot, with the boat.`,
      ({ n }, came) => (n ? `It snowed, and it was dark for ${share(came)} of a hundred hours. In the rest of the snow there was a light, and they have come, all of them, with their gloves on, and have asked whether anything was the matter.` : `They have come in, and gone out, and all was as it should be, but for the light, which was struck ${came} times. They have taken it for a message, and have been writing it down. It is very long, and says nothing but “yes”.`),
    ],
    stays: (times) => ({ p: 'tide', say: times > 1 ? 'Down by the sea lies a boat that nobody has asked for, with your light on its side, and the word “approximately”. Somebody has laid a blanket over the light, so that it can sleep in winter.' : 'Down by the sea lies a boat that nobody has asked for. Your light is painted on its side, rather well, and below it the word “approximately”.' }),
  },
};
