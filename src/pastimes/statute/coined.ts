import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { learn, type Statute } from './rules.ts';
import type { Which } from './sides.ts';
import { speak } from './tongue.ts';
import { ACTS, COINED, keyOf, kindOf, sayAtom, sayWord } from './words.ts';

/**
 * Whoever has got what they wanted has a word of their own, which nobody else on the street would think of: it means a number of things from the first day. They tell it to whoever asks, and that takes ennui. It is as good
 * for the next two who want something of each other as it is in their way.
 */
const OF: Readonly<Record<string, string>> = {
  'night.a': 'when:late', 'night.b': 'thing:loud', 'asking.a': 'why:well', 'asking.b': 'thing:wet', 'sending.a': 'thing:food', 'sending.b': 'act:pry',
  'memory.a': 'thing:paper', 'memory.b': 'act:breathe', 'board.a': 'thing:edge', 'board.b': 'who:any', 'table.a': 'thing:feather', 'table.b': 'act:settle',
};
/** What the first of them takes, and how much more each after it. */
const [FIRST, MORE] = [40, 15];
export const wordPrice = (s: Statute): number => FIRST + MORE * s.words.filter((a) => a in COINED).length;
export interface Coin { key: string; who: string; atom: string }
/** Whoever has a word that you have not been told, for as long as they have what they wanted. */
export const coins = (s: Statute): Coin[] => ((s.end > 0 && s.end < 9) || s.last.still ? [] : Object.entries(s.sides.ends).flatMap(([key, e]) => (['a', 'b'] as const).flatMap((x: Which): Coin[] => {
  const atom = OF[`${key}.${x}`]!;
  return (e.how === x || e.how === 'both') && !s.words.includes(atom) && (kindOf(atom) !== 'why' || s.can.why) && (kindOf(atom) !== 'when' || s.can.when) ? [{ key: `${key}.${x}`, who: e[x], atom }] : [];
})));
/** The word as it stands in a line, and all that it means there. */
export const sayCoin = (atom: string): string => (kindOf(atom) === 'act' ? ACTS[keyOf(atom)]!.s : sayWord(atom));
export const meansOf = (atom: string): string[] => COINED[atom]!.map(sayAtom);

export const coinDeeds = (hold: (s: Statute, ctx: Ctx) => void): Readonly<Record<string, DeedSpec<Statute>>> => ({
  coin: {
    say: 'have {whose} told to you', handOnly: true, light: true,
    costs: (s) => `${wordPrice(s)} ennui`,
    slots: [{ name: 'whose', options: (s) => coins(s).map(({ key, who }) => ({ value: key, say: `${who}’s own word` })) }],
    can: (s, { whose }, ctx) => ctx.ennui >= wordPrice(s) && coins(s).some((c) => c.key === whose),
    act(s, { whose }, ctx) {
      const { who, atom } = coins(s).find((c) => c.key === whose)!;
      ctx.spend(wordPrice(s), `to be told ${who}’s own word`);
      learn(s, atom);
      hold(s, ctx);
      ctx.first('rule', `word-${keyOf(atom)}`);
      speak(s, ctx, 'coined', 10, { who, word: sayCoin(atom) });
      return true;
    },
  },
});
export const coinTales: Readonly<Record<string, TaleSpec<Statute>>> = {
  coined: { many: 'words that somebody had made for themselves', say: [
    (d) => `${d.who} has looked up and down the street, and has said it into your ear: “${d.word}”. It is said to have been in the family.`,
    (d) => `“${d.word},” says ${d.who}, and then, more quietly, that you are to be careful with it. It has never been let out before.`,
    (d) => `${d.who} has written it down for you, and has then eaten the paper. It was “${d.word}”. One can write it on a board, if one has nothing against people.`,
    (d) => `It took ${d.who} most of the evening to get to it. “${d.word}.” Everybody who was there has gone home to look for what they own of that.`,
  ] },
};
