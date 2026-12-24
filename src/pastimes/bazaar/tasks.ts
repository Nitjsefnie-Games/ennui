import type { TaskSpec } from '../../core/types.ts';
import { GOODS, type Kind } from './goods.ts';
import type { Bazaar } from './rules.ts';

/** What a wedding takes, all of it on the table at the same time, the first time that somebody asks and the next. Each comes by now and then, and whatever gives away the one gives away the others as well. */
const WEDDING: readonly (readonly Kind[])[] = [['ring', 'flowers'], ['ring', 'flowers', 'cake']];
const lies = (kind: Kind, op: 'atLeast' | 'under') => ({ p: 'bazaar', key: `n-${kind}`, op, v: 1 }) as const;

/** Nights that somebody on the road asks for. */
export const tasks: Readonly<Record<string, TaskSpec<Bazaar>>> = {
  /** Whoever gives nothing away gets nothing, and there are five places. What lies there and is not wanted has to go, so each thing on the table has to be known by its name. */
  wedding: {
    asks: (s, done, ctx) => (WEDDING[done]?.every((x) => s.met.includes(x)) && !s.table.some((x) => x?.kind === 'ring') && ctx.habits.some((h) => h.on && h.dos.some((d) => d.p === 'bazaar' && d.key === 'swap')) ? { n: done } : undefined),
    called: ({ n }) => (n ? 'a wedding with a cake by the morning' : 'a wedding on the table by the morning'),
    say: ({ n }) => (n
      ? 'It is the sister. She was at the wedding, and she has seen the ring and the flowers, and that there was nothing to eat. Hers is in the morning. She would like what they had, and a cake, and that everybody sees the cake.'
      : 'Two people from the hills are getting married in the morning, and have told everybody but each other’s mothers. They have come to you because you have a table. They need a ring and flowers, both at once, and they need them not to be asked for back.'),
    needs: ({ n }) => [
      { say: 'no ring yet, as you go', of: 'evening', so: lies('ring', 'under') },
      ...WEDDING[Number(n)]!.map((x) => ({ say: `${GOODS[x].say} when you are back`, of: 'morning' as const, so: lies(x, 'atLeast') })),
    ],
    well: ({ n }) => (n
      ? 'The cake stood there in the morning, between the ring and the flowers, and everybody has seen it. She has cut it herself. A habit of yours has tried to swap the second slice for a hen.'
      : 'They stood before your table in the morning, and there it all lay. She has said yes, and he has said yes, and a habit of yours has tried to give the flowers to the vicar. Somebody was quick enough.'),
    amiss: [
      () => 'There was a ring on the table before you had gone, and they would not have one that a hand has put there. It has to have come by itself, they say, or it is only jewellery.',
      () => 'They stood before your table in the morning, and there was no ring. He has offered her a coin with a hole in it. She is thinking about it.',
      () => 'There was a ring in the morning, and no flowers. She has carried a cheese down the road, tied up with a string, and everybody has said how nice it smells.',
      () => 'There was a ring in the morning, and there were flowers, and no cake. The mothers have had nothing to put in their mouths, and so they have talked.',
    ],
    stays: (times) => ({ p: 'bazaar', say: times > 1 ? 'Under the table two names have been scratched into the wood, and beside them two more, and round all four of them a cake.' : 'Under the table two names have been scratched into the wood, with something round them that is a heart, or a cheese.' }),
  },
};
