import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { has } from '../tongue.ts';
import { GOODS, type Kind, type Quality } from './goods.ts';
import type { Bazaar, Sitter, Thing } from './rules.ts';
import { isLike, pathOf, sortOf, steps } from './signs.ts';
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
  /** What the hand was after: a thing it had only just got, what somebody sits there for, or the sentence over the table, and whether what comes of the thing counts for that as well. */
  why: 'hand' | 'step' | 'like' | 'sits';
  sitter?: string;
  /** The beat, and what it was said for: of the same thing nobody hears again so soon. */
  at: number;
  key: string;
  open: boolean;
}
/** Beats for which it can be answered, those for which a hand has only just got something, and those until the same is said again. */
const STANDS = 15;
const LATELY = 45;
const AGAIN = 300;

/** What a hand was after with that thing, as the table was a moment ago. */
function after(s: Bazaar, { kind, gift, since }: Thing, loser: Sitter | undefined): Pick<Snatch, 'why' | 'key'> | undefined {
  const { aim, wet } = s.signs;
  if (gift && s.n - since < LATELY) return { why: 'hand', key: 'hand' };
  if (loser) return { why: 'sits', key: 'sits' };
  if (aim === '' || wet) return undefined;
  if (sortOf(aim) === 'is') return isLike(s, kind, aim.split('-')[1] as Quality) ? { why: 'like', key: aim } : undefined;
  if (sortOf(aim) !== 'becomes') return undefined;
  const at = pathOf(aim).indexOf(kind);
  return at >= 0 && steps(s)[at] === false ? { why: 'step', key: aim } : undefined;
}
/** A habit has given this away, and somebody is looking. */
export function snatched(s: Bazaar, ctx: Ctx, thing: Thing, by: Pick<Snatch, 'who' | 'id' | 'paid'>, loser: Sitter | undefined) {
  const it = after(s, thing, loser);
  const was = s.snatch;
  if (!it || (was && (isOpen(s) || (was.key === it.key && s.n - was.at < AGAIN)))) return;
  s.snatch = { kind: thing.kind, ...by, ...it, ...(it.why === 'sits' && { sitter: loser!.name }), at: s.n, open: true };
  // By now it has occurred to anybody that a hand can be laid on things.
  s.past.hold ??= s.seen;
  ctx.first('rule', 'hold');
}
export const isOpen = ({ snatch, n }: Bazaar): boolean => !!snatch?.open && n - snatch.at < STANDS;
/** Whether they are still on the road with it, and what they gave for it lies there still. */
export function canReturn(s: Bazaar): boolean {
  if (!isOpen(s)) return false;
  const { id, paid, kind } = s.snatch!;
  return s.due.some((d) => d.id === id && (d.because === kind || d.owes === kind)) && (paid.length > 0 ? paid.every((k) => s.table.some((t) => t?.kind === k && !t.mine)) : s.table.includes(null));
}
const slot = (open: (s: Bazaar) => boolean) => [{ name: 'what', options: (s: Bazaar) => (open(s) ? [{ value: s.snatch!.kind, say: GOODS[s.snatch!.kind].say }] : []) }];
/** `ready` tells whoever sits there that something has changed. */
export const snatchDeeds = (ready: (s: Bazaar, ctx: Ctx) => void): Readonly<Record<string, DeedSpec<Bazaar>>> => ({
  recall: {
    say: 'have {what} back', handOnly: true, light: true, slots: slot(canReturn),
    can: (s, { what }) => canReturn(s) && s.snatch!.kind === what,
    because: () => 'they were too far away with it by then',
    act(s, _, ctx) {
      const { id, paid, kind, who } = s.snatch!;
      s.snatch!.open = false;
      s.due = s.due.filter((d) => d.id !== id);
      let place = s.table.indexOf(null);
      for (const k of paid) { place = s.table.findIndex((t) => t?.kind === k && !t.mine); s.table[place] = null; }
      // A hand is on it from now on, or the next habit would have it.
      s.table[place] = { kind, since: s.n, mine: true };
      const sort = sortOf(s.signs.aim);
      if ((sort === 'leaves' || sort === 'for') && s.signs.got > 0) s.signs.got -= 1;
      s.asked = '';
      tell(s, ctx, 'recalled', ASKED, { who, what: GOODS[kind].say, ...(paid.length > 0 && { paid: GOODS[paid[0]!].say }) });
      ready(s, ctx);
      return true;
    },
  },
  keepnext: {
    say: 'hold a hand out for {what}', handOnly: true, light: true, slots: slot(isOpen),
    can: (s, { what }) => isOpen(s) && s.snatch!.kind === what,
    because: () => 'nobody was asking any more',
    act(s, { what }) {
      s.snatch!.open = false;
      s.spare = what as Kind;
      return true;
    },
  },
  letgo: {
    say: 'let them have {what}', handOnly: true, light: true, slots: slot(isOpen),
    can: (s, { what }) => isOpen(s) && s.snatch!.kind === what,
    because: () => 'nobody was asking any more',
    act: (s) => ((s.snatch!.open = false), true),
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
    (d) => `There is ${d.what} on the table, and your hand was on it before any habit had seen it.`,
    (d) => `Your hand has lain there and waited. Now there is ${d.what} under it.`,
    (d) => `One of your habits has reached for ${d.what}, and has touched your fingers. It has said that it was only looking.`,
  ] },
};
