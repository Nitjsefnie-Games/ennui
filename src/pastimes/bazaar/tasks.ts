import { hours, limit, MEASURED, share } from '../../core/tasks.ts';
import type { TaleData, TaskSpec } from '../../core/types.ts';
import { GOODS, type Kind } from './goods.ts';
import type { Bazaar } from './rules.ts';

/** What a wedding takes, all of it on the table at the same time, the first time that somebody asks and the next. Each comes by now and then, and whatever gives away the one gives away the others as well. */
const WEDDING: readonly (readonly Kind[])[] = [['ring', 'flowers'], ['ring', 'flowers', 'cake']];
/**
 * For how much of a night nothing lies there twice, of a thousand, and how many may leave empty-handed, of some 210 who come. With whatever they will take for everybody it is so on one night of six, and with that for whenever nothing goes any more on one of three.
 * A night that was asked for before habits could hear of that has none of it in `n`, and keeps the limits that it had then (`limit`).
 */
const drawnBy = (d: TaleData): readonly [once: number, letDown: number] => (d.n ? [700, 100] : [limit(d, [600, 700]), limit(d, [110, 90])]);
const lies = (kind: Kind, op: 'atLeast' | 'under') => ({ p: 'bazaar', key: `n-${kind}`, op, v: 1 }) as const;

/** Nights that somebody on the road asks for. */
export const tasks: Readonly<Record<string, TaskSpec<Bazaar>>> = {
  /**
   * Whoever gives nothing away gets nothing, and there are five places. What lies there and is not wanted has to go: each thing by its name, or on the road as soon as nothing goes any more. The one with a cake is asked for as long as the
   * page has not folded: after that there are a sixth as many deals in a night, and nobody brought the three together on more than one of three.
   */
  wedding: {
    times: 2,
    asks: (s, done, ctx) => ((done === 0 || !ctx.folded) && WEDDING[done]?.every((x) => s.met.includes(x)) && s.past.voice !== undefined && !s.table.some((x) => x?.kind === 'ring') && ctx.habits.some((h) => h.on && h.dos.some((d) => d.p === 'bazaar' && d.key === 'swap')) ? { n: done } : undefined),
    called: ({ n }) => (n ? 'a wedding with a cake by the morning' : 'a wedding on the table by the morning'),
    say: ({ n }) => (n
      ? 'It is the sister. She was at the wedding, and she has seen the ring and the flowers, and that there was nothing to eat. Hers is in the morning. She would like what they had, and a cake, and that everybody sees the cake.'
      : 'Two people from the hills are getting married in the morning, and have told everybody but each other’s mothers. They have come to you because you have a table. They need a ring and flowers, both at once, and they need them not to be asked for back.'),
    needs: ({ n }) => [
      { say: 'no ring yet, as you go', of: 'evening', so: lies('ring', 'under') },
      ...WEDDING[Number(n)]!.map((x) => ({ say: `${GOODS[x].say} in the morning`, of: 'morning' as const, so: lies(x, 'atLeast') })),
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
  /** Whoever swaps with everybody has five hens, and whoever swaps nothing has five things and nobody who is glad. Each has its number, and one falls as the other rises. */
  drawn: {
    asks: (s, _, ctx) => (!ctx.folded && s.past.rumour !== undefined && ctx.habits.some((h) => h.on && h.dos.some((d) => d.p === 'bazaar' && d.key === 'swap')) ? { n: 1, ...MEASURED } : undefined),
    called: () => 'a night on which nothing lies on the table twice',
    say: () => 'Somebody draws tables. They have come a long way for yours, and have a new pencil, and tonight they have drawn four hens. It is a good drawing. It is not what they had meant by a table. They would like one of everything. They would also like people who go away pleased, for the background.',
    needs: (d) => [
      { say: `nothing there twice, ${hours(drawnBy(d)[0])}`, of: 'time', so: [{ p: 'bazaar', key: 'twice', op: 'under', v: 1 }], least: drawnBy(d)[0] },
      { say: `people let down, ${drawnBy(d)[1]} at most`, of: 'tale', name: 'bazaar.left', most: drawnBy(d)[1] },
    ],
    well: () => 'The drawing is finished. Everything is on it, once, and round it stand people who are pleased. One of them has your nose. They say that this is always so with the background.',
    amiss: [
      (_, came) => `Nothing lay there twice for ${share(came)} of a hundred hours. In the others it did, and they had to draw it. They have got very good at eggs.`,
      (_, came) => `${came} people have come by, asked for something, and gone home with what they had brought. They are all in the drawing. Seen from behind.`,
    ],
    stays: () => ({ p: 'bazaar', say: 'On the back of the sign for the road hangs a drawing of your table, with one of everything on it. In one corner there is a thumb. It is not yours.' }),
  },
};
