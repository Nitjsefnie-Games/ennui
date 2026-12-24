import type { Ctx, SenseSpec, TaleData, Tick } from '../../core/types.ts';
import type { Gifts } from '../gifts.ts';
import type { Coin } from './coined.ts';
import type { Cipher } from './rules.ts';
import { partsOf, sayIt } from './tongue.ts';

/** Which of the words made of two were heard last, for habits that go on from there, and for the nights that are asked for about them. */
export interface Heard { w: Coin; at: Tick }
/** Seconds after such a word before another one is heard: whoever says three in one breath has said the first of them. */
const BREATH = 240;
/** As many as the longest thing takes that anybody asks for. */
const KEPT = 6;

/** The night that is asked for here, if that is one of this pastime's. */
const wished = (ctx: Ctx): Gifts['asked'] | undefined => {
  const x = ctx.world<Gifts['asked']>('asked', null);
  return x?.p === 'cipher' ? x : undefined;
};
/** The words that whoever has asked for a night has named. */
export const wordsFor = (ctx: Ctx): Coin[] => { const { words } = wished(ctx)?.d ?? {}; return words ? (String(words).split(' ') as Coin[]) : []; };

/** Whether what has just been heard is the end of it, `all` being the last words, the oldest first. */
const ENDS: Readonly<Record<string, (all: readonly Coin[], d: TaleData) => boolean>> = {
  /** The story to its end, or with two ends, and then each of them after the other. */
  story(all, { words }) {
    const [a, b, ...ends] = String(words).split(' ');
    const now = ends.indexOf(all.at(-1)!);
    const told = now < 0 ? [] : ends.length === 1 ? [a, b, ends[now]] : [a, b, ends[1 - now], a, b, ends[now]];
    return told.length > 0 && all.slice(-told.length).join(' ') === told.join(' ');
  },
  /** So many, each of them another, and each begins with the sign with which the one before it ends. */
  ring(all, { n }) {
    const some = all.slice(-Number(n));
    return new Set(some).size === Number(n) && some.every((w, i) => i === 0 || partsOf(some[i - 1]!)[1] === partsOf(w)[0]);
  },
};

/** What is only counted, for whoever has asked for a night and would like to know why it was none: of a night about certain words those alone. */
function count(ctx: Ctx, kind: 'word-heard' | 'word-drowned' | 'word-nobody', w: Coin): void {
  const wish = wished(ctx);
  if (wish && (wish.d.words === undefined || wordsFor(ctx).includes(w))) ctx.tell(kind, 0, undefined, undefined, { way: 0, quiet: true });
}
/** Somebody has said a word for which it takes somebody, and there was nobody to do it. */
export const falls = (ctx: Ctx, w: Coin): void => count(ctx, 'word-nobody', w);

/** Somebody has said such a word, and it has come to pass. */
export function hears(s: Cipher, ctx: Ctx, w: Coin): void {
  const [last] = s.heard;
  if (last && ctx.now - last.at < BREATH) {
    if (ctx.now === last.at && w !== last.w) count(ctx, 'word-drowned', w);
    return;
  }
  s.heard = [{ w, at: ctx.now }, ...s.heard].slice(0, KEPT);
  ctx.first('sense', 'word');
  count(ctx, 'word-heard', w);
  const wish = wished(ctx);
  if (wish && ENDS[wish.key]?.(s.heard.map((x) => x.w).reverse(), wish.d)) ctx.tell('heard', 0, undefined, undefined, { way: 0, quiet: true });
}

/** All that somebody has found, the newest first: that is what they are about to use. */
export const found = (s: Cipher): Coin[] => s.coined.tried.toReversed();
const say = (w: Coin): string => `“${sayIt(w)}”`;
export const lastWord: SenseSpec<Cipher> = {
  say: 'the last word that was heard', means: 'It is about the words that are made of two signs. Whoever listens needs four minutes for each, and does not hear what is said sooner.',
  read: (s) => s.heard[0]?.w ?? 'none', show: (v) => (v === 'none' ? 'none' : say(v as Coin)),
  options: (s) => [...found(s).map((w) => ({ value: w, say: say(w) })), { value: 'none', say: 'none' }],
};
