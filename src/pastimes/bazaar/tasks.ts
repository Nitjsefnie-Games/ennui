import type { TaskSpec } from '../../core/types.ts';
import { GOODS, type Kind } from './goods.ts';
import type { Bazaar } from './rules.ts';

/** What a wedding takes, all of it on the table at the same time. Each comes by now and then, and whatever gives away the one gives away the others as well. */
const WEDDING: readonly Kind[] = ['ring', 'cake', 'flowers'];
const SAY = WEDDING.map((x) => GOODS[x].say);
const lies = (kind: Kind, op: 'atLeast' | 'under') => ({ p: 'bazaar', key: `n-${kind}`, op, v: 1 }) as const;

/** Nights that somebody on the road asks for. */
export const tasks: Readonly<Record<string, TaskSpec<Bazaar>>> = {
  /** Whoever gives nothing away gets nothing, and there are five places. What lies there and is not wanted has to go, so each thing on the table has to be known by its name. */
  wedding: {
    asks: (s, done, ctx) => (done < 1 && WEDDING.every((x) => s.met.includes(x)) && !s.table.some((x) => x?.kind === 'ring') && ctx.habits.some((h) => h.on && h.dos.some((d) => d.p === 'bazaar' && d.key === 'swap')) ? {} : undefined),
    called: () => 'a wedding on the table by the morning',
    say: () => 'Two people from the hills are getting married in the morning, and have told everybody but each other’s mothers. They have come to you because you have a table. They need a ring, a cake and flowers, all at once, and they need them not to be asked for back.',
    needs: () => [
      { say: 'no ring yet, as you go', of: 'evening', so: lies('ring', 'under') },
      ...WEDDING.map((x, i) => ({ say: `${SAY[i]!} when you are back`, of: 'morning' as const, so: lies(x, 'atLeast') })),
    ],
    well: () => 'They stood before your table in the morning, and there it all lay. She has said yes, and he has said yes, and a habit of yours has tried to give the cake to the vicar. Somebody was quick enough.',
    amiss: [
      () => 'There was a ring on the table before you had gone, and they would not have one that a hand has put there. It has to have come by itself, they say, or it is only jewellery.',
      () => 'They stood before your table in the morning, and there was no ring. He has offered her a coin with a hole in it. She is thinking about it.',
      () => 'There was a ring in the morning, and no cake. The mothers have met, and have had nothing to put in their mouths, and so they have talked.',
      () => 'There was nearly everything in the morning. She has carried a cheese down the road, tied up with a string, and everybody has said how nice it smells.',
    ],
  },
};
