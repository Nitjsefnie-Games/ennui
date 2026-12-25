import type { Ctx, Life } from '../../core/types.ts';
// Whatever comes asks this file for its turn, so this one asks nothing of them.
import type { Hamlet, Trait } from './rules.ts';

/** All that is new here at some time and wants something of a hand: a price, an answer, or somebody to be sent. What cannot wait for long comes first, and what comes on no day of its own comes last. */
const ORDER = ['word', 'cradle', 'evenings', 'edge', 'back', 'left', 'coat', 'bucket', 'days', 'bench', 'goat', 'odd', 'pleas'] as const;
export type What = (typeof ORDER)[number];

/** What came last of all that, and when, by `company`. A save from before anybody wrote that down has none, and nothing in it waits for anything. */
export interface Turn {
  what: What;
  at: number;
  /** Since when each has been due and has had to wait. */
  due: Partial<Record<What, number>>;
  /** Whether anybody has thought of giving somebody some of their days yet, and of asking for the player’s word: neither can be done before that. */
  days: boolean;
  word: boolean;
}

/** Whether a hand has done something about it since. */
const TOUCHED: Readonly<Record<What, (s: Hamlet) => boolean>> = {
  word: (s) => s.word.who === 0 || s.word.given,
  cradle: (s) => s.cradle.who !== 0,
  evenings: (s) => s.dead.some((d) => d.told !== undefined),
  back: (s) => !s.memory.asking,
  left: (s) => !s.thing,
  edge: (s) => s.way > 0 || s.people.some((p) => p.at === 'edge'),
  coat: (s) => s.coat?.is !== 'hangs',
  bucket: (s) => s.bucket.put || s.bucket.told > 0,
  pleas: (s) => s.pleas?.is !== 'open',
  days: (s) => s.loans.length > 0,
  bench: (s) => s.bench.at !== '',
  goat: (s) => s.people.some((p) => p.trait === 'goat' && p.at !== ''),
  odd: (s) => s.choice === '',
};
/** Seconds of company that it has to itself: for as long as nobody has touched it, and in any case. */
const [ITS_OWN, TRIED] = [120, 60];
/** What has been due for so many only waits until the last one can have been tried. */
const OVERDUE = 120;
/** After so many without anything new what comes on a day of its own comes so many days sooner. */
const [LONG, SOONER] = [180, 14];

/** Whether the last of it is still to be looked at. */
export const isFresh = (s: Hamlet, overdue = false): boolean => !!s.turn && s.company - s.turn.at < (overdue || TOUCHED[s.turn.what](s) ? TRIED : ITS_OWN);
export function comesNow(s: Hamlet, what: What): void {
  // Whoever has sat up with somebody before any of this was written down can do both already.
  s.turn = { due: {}, days: s.asks.ever, word: s.asks.ever, ...s.turn, what, at: s.company };
  delete s.turn.due[what];
  if (what === 'days' || what === 'word') s.turn[what] = true;
}
export const canLend = (s: Hamlet): boolean => s.asks.ever && (s.turn?.days ?? true);
export const canOffer = (s: Hamlet): boolean => s.asks.ever && (s.turn?.word ?? true);
/** Nobody goes without yet, since they wait to be told who. */
const waitsForBread = ({ day, without: { who, hand, till } }: Hamlet): boolean => who === '' && !hand && till > day;
/** Whether somebody is there at this very moment. The first day of a night is no part of the evening before it. */
export const isThere = (ctx: Ctx): boolean => ctx.here >= ctx.now;
/** How many days sooner than on its own something comes today. */
export const sooner = (s: Hamlet, ctx: Ctx): number => (isThere(ctx) && s.turn && s.company - s.turn.at >= LONG ? SOONER : 0);

/** All that would come on one day. */
export interface Queue {
  /** This is due. With `must` it is today or not for a long time, and it waits for nothing. */
  comes(what: What, go: () => void, must?: boolean): void;
  /** This would be due, and something else is in the way today: it goes on waiting from the day on which it first was. */
  due(what: What): void;
  /** The day is over: of all that was due the first comes, if there is room for it, and the rest is due again tomorrow. */
  over(): void;
}
/** One thing at a time. A night holds nothing back: with nobody there everything comes when it is due. */
export function queue(s: Hamlet, ctx: Ctx): Queue {
  if (!isThere(ctx)) return { comes(what, go) { comesNow(s, what); go(); }, due() {}, over() {} };
  const due: { what: What; go: () => void; must: boolean }[] = [];
  return {
    comes: (what, go, must = false) => { due.push({ what, go, must }); },
    due(what) { if (s.turn && s.turn.due[what] === undefined) s.turn.due = { ...s.turn.due, [what]: s.company }; },
    over() {
      if (due.length === 0) return;
      const since = (x: { what: What }) => s.turn?.due[x.what] ?? s.company;
      const late = (x: { what: What }) => s.company - since(x) >= OVERDUE;
      due.sort((a, b) => Number(b.must) - Number(a.must) || Number(late(b)) - Number(late(a)) || (late(a) ? since(a) - since(b) : 0) || ORDER.indexOf(a.what) - ORDER.indexOf(b.what));
      const [{ what, go, must }] = due as [(typeof due)[number]];
      // Who goes without has to be said before anything else is asked.
      if (!must && (isFresh(s, late({ what })) || waitsForBread(s) || ctx.world('opened', false))) {
        if (s.turn) s.turn.due = { ...s.turn.due, ...Object.fromEntries(due.map((x) => [x.what, since(x)])) };
        return;
      }
      comesNow(s, what);
      go();
    },
  };
}

/** What the page has to begin, by what is told as soon as somebody has begun with it: that it is on offer is written down long before anybody has seen it. */
const TEMPERS: readonly Trait[] = ['looks', 'thrifty', 'counts', 'afraid', 'hungry', 'gentle', 'sings', 'why', 'tells', 'restless', 'stubborn'];
const TELLS = {
  days: ['days'], cradle: ['cradle'], post: ['leave-grain', 'leave-wood', 'leave-goat'], bucket: ['bucket-put', 'bucket-heard', 'bucket-heard-again'], coat: ['coat-mend', 'coat-teach', 'coat-stay', 'coat-hand', 'coat-look'],
  evenings: TEMPERS.map((x) => `told-${x}`), pleas: ['plea-stay', 'plea-learn', 'plea-child', 'plea-peace'], ears: TEMPERS.map((x) => `ear-${x}`), bench: ['bench-sat'], day: ['day-named'],
} as const satisfies Record<string, readonly string[]>;
export type Begins = keyof typeof TELLS;
/** Whether nobody has ever done it, in this life or in another: then it is not put behind anything that can wait. */
export const isNew = ({ firsts, known }: Pick<Life, 'firsts' | 'known'>, what: Begins): boolean => !TELLS[what].some((x) => `tale:hamlet.${x}` in firsts || `tale:hamlet.${x}` in known);
