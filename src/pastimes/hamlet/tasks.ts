import type { TaskSpec } from '../../core/types.ts';
import type { Hamlet } from './rules.ts';

/** Shares of a night, of a thousand. Over two saves a village comes to some 400 by the habits that it has, to 700 with one more that fills the Watch, to 830 with two that see to it together, and to 920 at best. */
const STOOL = [800, 900] as const;
const at = (key: string, op: 'atLeast' | 'under', v: number) => ({ p: 'hamlet', key, op, v }) as const;
const puts = (habits: readonly { on: boolean; dos: readonly { p: string; key: string }[] }[]) => habits.filter((h) => h.on && h.dos.some((d) => d.p === 'hamlet' && d.key === 'put')).length;

/** Nights that the village asks for. */
export const tasks: Readonly<Record<string, TaskSpec<Hamlet>>> = {
  /** One habit that fills the Watch when it is empty fills it twice over, and one that empties it empties it altogether. Everybody else’s habits send people there as well. */
  stool: {
    asks: (s, done, ctx) => (s.open.includes('watch') && puts(ctx.habits) >= 2 && done < STOOL.length ? { n: STOOL[done]! } : undefined),
    called: ({ n }) => (Number(n) > STOOL[0] ? 'a night with one of them at the Watch, and hardly ever two' : 'a night with one of them at the Watch'),
    say: ({ n }) => (Number(n) > STOOL[0]
      ? 'The one with the stool has been back. It was a good night. There were hours in it, though, and they have them written down. They would like it again without those.'
      : 'There is one stool at the Watch. When nobody sits on it, everybody lies awake and listens. When there are two, one of them stands, and they talk, and everybody lies awake and listens to that. They would like a night with one.'),
    needs: ({ n }) => [{ say: `one of them at the Watch, and no more, for ${Math.round(Number(n) / 10)} of a hundred hours at least`, of: 'time', so: [at('at-watch', 'atLeast', 1), at('at-watch', 'under', 2)], least: Number(n) }],
    well: () => 'There was somebody on the stool at the Watch, and nobody beside it. The village has slept so well that two of them were late for their own funeral.',
    amiss: [(_, came) => `The stool was right for ${Math.round(came / 10)} of a hundred hours. In the others there was nobody on it, or somebody on somebody. They have discussed it, at the Watch, all of them.`],
    stays: () => ({ p: 'hamlet', say: 'There is a notch in the stool at the Watch, for the night on which nobody sat beside it. It is the only thing there that has ever been watched.' }),
  },
};
