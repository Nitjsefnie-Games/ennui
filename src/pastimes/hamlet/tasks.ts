import type { TaskSpec } from '../../core/types.ts';
import type { Hamlet } from './rules.ts';

/** Shares of a night, of a thousand. Over two saves a village comes to some 400 by the habits that it has, to 700 with one more that fills the Watch, to 830 with two that see to it together, and to 920 at best. */
const [STOOL, FED] = [[800, 900], 800] as const;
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
  },
  /** What the village sends is too much or too little, and only whoever looks at the dish knows which. */
  dish: {
    asks: (s, done, ctx) => (s.open.includes('chandlery') && ctx.world('ending', undefined) !== undefined && puts(ctx.habits) >= 2 && done < 1 ? {} : undefined),
    called: () => 'a night on their own tallow',
    say: () => 'They have heard at the Chandlery that you feed it yourself, behind their backs, out of habit. They are not offended. They would only like one night in which nobody up there puts anything into the dish, and it burns all the same.',
    needs: () => [
      { say: 'times that a habit feeds it, none', of: 'deed', name: 'ember.feed', most: 0 },
      { say: `a candle that burns, for ${FED / 10} of a hundred hours at least`, of: 'time', so: [{ p: 'ember', key: 'lit', op: 'is', v: 'lit' }], least: FED },
    ],
    well: () => 'It has burnt all night on what they make at the Chandlery. They have come out one by one to look up at it, and to say that they could smell which part was theirs.',
    amiss: [
      (_, came) => `Your habit has fed it all the same, ${came === 1 ? 'once' : `${came} times`}. At the Chandlery they have heard the spoon.`,
      (_, came) => `It burnt for ${Math.round(came / 10)} of a hundred hours on what they had sent up. For the rest they stood in the dark outside the Chandlery, and each of them had thought that it was somebody else’s turn.`,
    ],
  },
};
