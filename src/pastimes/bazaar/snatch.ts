import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { has } from '../tongue.ts';
import { GOODS, type Kind, type Quality } from './goods.ts';
import { turns, type Bazaar, type Sitter, type Thing } from './rules.ts';
import { check, isLike, pathOf, sortOf, steps } from './signs.ts';
import { ASKED, tell } from './tongue.ts';

/**
 * A habit has given away what a hand had been after, before somebody's eyes. The page says so where they are looking, once for each thing that they are after, and they can have it back
 * for as long as whoever has it is still on the road, or have the next one kept for them.
 */
export interface Snatch {
  kind: Kind;
  who: string;
  /** The one who has it, for as long as they are on their way, and what they put down for it. */
  id: number;
  paid: Kind[];
  /** What the hand was after: a thing it had only just got, what somebody sits there for, or the sentence over the table, and whether what comes of the thing counts for that as well, or it has cost all the people in a row that there were (`row`). */
  why: 'hand' | 'step' | 'like' | 'sits' | 'row';
  sitter?: string;
  /** How far the line in pencil had got before that. */
  got: number;
  /** The beat, and for each thing that a hand was after the beat at which it was last said: of the same nobody hears again so soon. */
  at: number;
  said: Record<string, number>;
  open: boolean;
}
/** Beats for which it can be answered, and for which whoever has it waits at the bend, those for which a hand has only just got something, and those until the same is said again. */
const STANDS = 10;
const LATELY = 45;
const AGAIN = 300;

/** Whether giving this away ends the row of people that the sentence in pencil has counted. Whoever has hardly begun has lost nothing. */
const endsRow = (s: Bazaar, kind: Kind): boolean => { const { aim, wet, got } = s.signs; return !wet && sortOf(aim) === 'for' && got > 1 && !isLike(s, kind, aim.split('-')[1] as Quality); };
/** Whether what is gone has ended one, and the same sentence stands there still. */
const hasEnded = ({ snatch, signs }: Bazaar): boolean => sortOf(signs.aim) === 'for' && snatch!.said[signs.aim] === snatch!.at;
/** What a hand was after with that thing, as the table was a moment ago. */
function after(s: Bazaar, { kind, gift, since }: Thing, loser: Sitter | undefined): { why: Snatch['why']; key: string } | undefined {
  const { aim, wet } = s.signs;
  if (gift && s.n - since < LATELY) return { why: 'hand', key: 'hand' };
  if (loser) return { why: 'sits', key: 'sits' };
  if (aim === '' || wet) return undefined;
  if (sortOf(aim) === 'is') return isLike(s, kind, aim.split('-')[1] as Quality) ? { why: 'like', key: aim } : undefined;
  if (sortOf(aim) === 'for') return endsRow(s, kind) ? { why: 'row', key: aim } : undefined;
  if (sortOf(aim) !== 'becomes') return undefined;
  const at = pathOf(aim).indexOf(kind);
  return at >= 0 && steps(s)[at] === false ? { why: 'step', key: aim } : undefined;
}
/** A habit has given this away, and somebody is looking. */
export function snatched(s: Bazaar, ctx: Ctx, thing: Thing, by: Pick<Snatch, 'who' | 'id' | 'paid'>, loser: Sitter | undefined) {
  const it = after(s, thing, loser);
  const said = Object.fromEntries(Object.entries(s.snatch?.said ?? {}).filter(([, at]) => s.n - at < AGAIN));
  // A row that is gone is said each time: it takes a while until there is one again.
  if (!it || isOpen(s) || (it.why !== 'row' && it.key in said)) return;
  s.snatch = { kind: thing.kind, ...by, why: it.why, ...(it.why === 'sits' && { sitter: loser!.name }), got: s.signs.got, at: s.n, said: { ...said, [it.key]: s.n, ...(endsRow(s, thing.kind) && { [s.signs.aim]: s.n }) }, open: true };
  const on = onTheRoad(s);
  if (on) on.at = Math.max(on.at, s.n + STANDS);
  // By now it has occurred to anybody that a hand can be laid on things.
  s.past.hold ??= s.seen;
  ctx.first('rule', 'hold');
}
export const isOpen = ({ snatch, n }: Bazaar): boolean => !!snatch?.open && n - snatch.at < STANDS;
/** Whoever has it, where they are going to come back because of it. */
const onTheRoad = ({ snatch, due }: Bazaar) => due.find((d) => d.id === snatch!.id && (d.because === snatch!.kind || d.owes === snatch!.kind));
/** Somebody has said what is to become of it, and nobody has to wait at the bend any more. */
function settles(s: Bazaar) {
  s.snatch!.open = false;
  const on = onTheRoad(s);
  if (on && on.at === s.snatch!.at + STANDS) on.at = Math.min(on.at, s.n + 3);
}
/** Whether they are still on the road with it, and what they gave for it lies there still. */
export function canReturn(s: Bazaar): boolean {
  if (!isOpen(s)) return false;
  const { paid } = s.snatch!;
  return !!onTheRoad(s) && (paid.length > 0 ? paid.every((k) => s.table.some((t) => t?.kind === k && !t.mine)) : s.table.includes(null));
}
/** What is said of it: what has gone, to whom, which the page says with the name of the habit where it knows that, and what there is to be known of it. */
export function sayTaken(s: Bazaar): [gone: string, how: string, then: string] {
  const { kind, who, paid, why, sitter } = s.snatch!;
  const [{ say }, on] = [GOODS[kind], onTheRoad(s)];
  // Of all the things there are only these are several.
  const [is, it] = kind === 'flowers' ? ['are', 'them'] : ['is', 'it'];
  const then = s.known.includes(kind) ? turns(s, kind) : undefined;
  const back = canReturn(s);
  const so = { hand: `You had only just got ${it}.`, like: 'It was to help make it true over the table.', sits: `${sitter} had been waiting for that.`,
    step: on?.because === kind ? `They will be back with ${then ? GOODS[then[0]].say : 'whatever comes of it'}, and that counts for what stands over the table.` : 'It was the next step for what stands over the table.',
    row: '' }[why];
  const row = !hasEnded(s) ? '' : back ? 'If you have it back the painter will not have seen it.' : 'The painter has seen it.';
  const wait = back ? 'For half a minute they wait at the bend, to see whether that was all right.' : 'There is no having it back, and for half a minute you can say that the next one is yours.';
  return [`${say.replace(/^./, (c) => c.toUpperCase())} ${is} gone.`, `A habit has given ${it} to ${who.replace(/^The /, 'the ')}${paid.length > 0 ? `, for ${paid.map((k) => GOODS[k].say).join(' and ')}` : ''}.`, [so, row, wait].filter(Boolean).join(' ')];
}
const slot = (open: (s: Bazaar) => boolean) => [{ name: 'what', options: (s: Bazaar) => (open(s) ? [{ value: s.snatch!.kind, say: GOODS[s.snatch!.kind].say }] : []) }];
/** `ready` tells whoever sits there that something has changed. */
export const snatchDeeds = (ready: (s: Bazaar, ctx: Ctx) => void): Readonly<Record<string, DeedSpec<Bazaar>>> => ({
  recall: {
    say: 'have {what} back', handOnly: true, light: true, slots: slot(canReturn),
    can: (s, { what }) => canReturn(s) && s.snatch!.kind === what,
    because: () => 'they were too far away with it by then',
    act(s, _, ctx) {
      const { id, paid, kind, who, got } = s.snatch!;
      const ended = hasEnded(s);
      s.snatch!.open = false;
      s.due = s.due.filter((d) => d.id !== id);
      let place = s.table.indexOf(null);
      for (const k of paid) { place = s.table.findIndex((t) => t?.kind === k && !t.mine); s.table[place] = null; }
      // A hand is on it from now on, or the next habit would have it.
      s.table[place] = { kind, since: s.n, mine: true };
      // Whoever has given it back has not been given anything.
      if (!ended && s.signs.got === got + 1 && ['leaves', 'for'].includes(sortOf(s.signs.aim))) s.signs.got -= 1;
      // Those that were counted before it are counted again, with whoever has come since.
      if (ended) s.signs.got += got;
      s.asked = '';
      tell(s, ctx, 'recalled', ASKED, { who, what: GOODS[kind].say, ...(paid.length > 0 && { paid: GOODS[paid[0]!].say }) });
      if (ended) check(s, ctx);
      ready(s, ctx);
      return true;
    },
  },
  keepnext: {
    say: 'hold a hand out for {what}', handOnly: true, light: true, slots: slot(isOpen),
    can: (s, { what }) => isOpen(s) && s.snatch!.kind === what,
    because: () => 'nobody was asking any more',
    act(s, { what }) {
      settles(s);
      s.spare = what as Kind;
      return true;
    },
  },
  letgo: {
    say: 'let them have {what}', handOnly: true, light: true, slots: [{ name: 'what', options: (s) => (isOpen(s) ? [s.snatch!.kind] : s.spare ? [s.spare] : []).map((value) => ({ value, say: GOODS[value].say })) }],
    can: (s, { what }) => (isOpen(s) ? s.snatch!.kind : s.spare) === what,
    because: () => 'nobody was asking any more',
    act(s) {
      // Once nobody asks any more it is the hand that waits for the next one which is taken back.
      if (isOpen(s)) settles(s);
      else s.spare = '';
      return true;
    },
  },
});
/** Something is put on the table: if a hand has been waiting for one of these, it is on it already. */
export function spared(s: Bazaar, ctx: Ctx, place: number) {
  const t = s.table[place];
  if (!t || t.kind !== s.spare) return;
  s.spare = '';
  t.mine = true;
  tell(s, ctx, 'spared', 6, { what: GOODS[t.kind].say });
}
export const snatchTales: Readonly<Record<string, TaleSpec<Bazaar>>> = {
  recalled: { many: 'things that you had back', say: [
    (d) => `${d.who} had not got past the bend, and has come back with ${d.what}. They hand it over like somebody who has read the wrong name on a coat.`,
    has('paid', (d) => `You have ${d.what} back, and ${d.who} has ${d.paid}. Nobody has lost anything, and the two of you look at each other as if somebody had.`),
    (d) => `“That was a mistake,” you say, and ${d.who} says that it had not felt like one. They have put back ${d.what}, and your hand is on it.`,
  ] },
  spared: { many: 'things that a hand was on before anybody else’s', say: [
    (d) => `Your hand is on ${d.what}, and was there before any habit had seen anything.`,
    (d) => `Your hand has lain there and waited. It has got hold of ${d.what}.`,
    (d) => `One of your habits has reached for ${d.what}, and has touched your fingers. It has said that it was only looking.`,
  ] },
};
