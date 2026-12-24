import type { Ctx, TaleData, TaleSpec, Tick } from '../../core/types.ts';
import { from, has, hears, yes } from '../tongue.ts';
import { CARRIED, GOODS, type Kind } from './goods.ts';
import type { Bazaar, Thing } from './rules.ts';
import { canReturn, isOpen, onTheRoad, type Snatch } from './snatch.ts';
import { tell } from './tongue.ts';

/**
 * What habits have given away that a hand had got. Where that is while they look elsewhere, whoever has the best of it waits for them at the bend, and the table asks them about it as soon as they are back (`Snatch`). A night is
 * the habits': nobody waits, and it is only said. The Chronicle can say of the last few where each of them went.
 */
export interface Lost {
  kind: Kind;
  who: string;
  /** The habit, by its number, and when it did that. */
  by: number;
  at: Tick;
  /** What it is told with. */
  d: TaleData;
}
const REMEMBERED = 8;
/** Seconds for which somebody waits at the bend. */
const WAITS = 600;

/** How many things have to come of one another before there is one like this, beginning with what people carry. */
const STEPS = (() => {
  const all = new Map<Kind, number>([...Object.values(CARRIED).flat(), 'goat' as const, 'mud' as const, 'coin' as const, 'smell' as const].map((k) => [k, 0]));
  // What is found later is a step further on, and is gone through in the same turn.
  for (const [k, n] of all) { const next = GOODS[k].then?.[0]; if (next && !all.has(next)) all.set(next, n + 1); }
  return all;
})();
/** What nothing leads to, such as a cow, is worth more than all of these. */
const worth = (kind: Kind): number => STEPS.get(kind) ?? 9;
/** What takes so many steps is no everyday thing. */
export const isLarge = (kind: Kind): boolean => worth(kind) >= 2;
/** The best of all these, the first of several that are as good. */
export const bestOf = <T extends Pick<Lost, 'kind'>>(all: readonly T[]): T | undefined => all.reduce<T | undefined>((a, b) => (a && worth(a.kind) >= worth(b.kind) ? a : b), undefined);

/** Whether it was a hand's. A cow is, whoever has fetched it. */
export const isTheirs = ({ kind, gift }: Thing): boolean => !!gift || !STEPS.has(kind);
const list = (all: readonly Kind[]) => all.map((k) => GOODS[k].say).join(' and ');

/** A habit has given this away. Nobody has to be told twice of what they see. */
export function gives(s: Bazaar, ctx: Ctx, thing: Thing, by: Pick<Snatch, 'who' | 'id' | 'paid'>): void {
  if (!isTheirs(thing)) return;
  const { kind } = thing;
  const d: TaleData = { who: by.who, what: GOODS[kind].say, ...(by.paid.length > 0 && { paid: list(by.paid) }) };
  if (!s.eyes) {
    const there = hears(ctx);
    const was = s.snatch?.elsewhere ? s.snatch : undefined;
    // What can still be had back is asked about before what cannot any more, however good that was.
    const over = there && !!was && !(isHeldUp(s, was.id, ctx.now) && canReturn(s)) && s.due.some((d) => d.id === by.id);
    if (!was || over || worth(kind) > worth(was.kind)) s.snatch = {
      kind, ...by, by: ctx.habit, why: 'hand', got: s.signs.got, at: s.n, said: s.snatch?.said ?? {}, open: true, elsewhere: there ? 'there' : 'gone', when: ctx.now, since: was?.since ?? s.away.at, ...(there && { till: ctx.now + WAITS }),
    };
    // By now it has occurred to anybody that a hand can be laid on things.
    s.past.hold ??= s.seen;
    ctx.first('rule', 'hold');
    ctx.first('failure', 'gone-away');
    const large = isLarge(kind);
    tell(s, ctx, 'gone-away', there ? (large ? 12 : 3) : large ? 9 : 2, { ...d, ...yes({ waits: canReturn(s) && s.snatch!.when === ctx.now && s.snatch!.kind === kind }) }, 'comes');
  }
  s.lost = [...s.lost, { kind, who: by.who, by: ctx.habit, at: ctx.now, d }].slice(-REMEMBERED);
}
/** What else has gone since somebody last looked, beside what the table asks about, the best of it first. */
export const goneAsWell = ({ snatch, lost }: Bazaar): Lost[] => (snatch?.since === undefined ? [] : lost.filter((x) => x.at >= snatch.since! && !(x.at === snatch.when && x.kind === snatch.kind)).sort((a, b) => worth(b.kind) - worth(a.kind)));
/** Somebody looks at the table again: from now on they have as long to answer as if it had only just gone. */
export function seesAgain(s: Bazaar, beats: number): void {
  const { snatch } = s;
  if (!snatch?.elsewhere) return;
  snatch.at = s.n;
  delete snatch.elsewhere;
  delete snatch.till;
  const on = onTheRoad(s);
  if (on && snatch.open) on.at = Math.max(on.at, s.n + beats);
}
/** Whether this one waits at the bend until somebody looks at the table. */
export const isHeldUp = ({ snatch }: Bazaar, id: number, now: Tick): boolean => !!snatch?.open && snatch.id === id && snatch.till !== undefined && now < snatch.till;
/** Where what they gave for it lies: no habit has that for as long as they wait at the bend, nor once somebody is back and is asked about it. A night is not held up by it. */
export function pledged(s: Bazaar): number[] {
  const { snatch } = s;
  if (!snatch || snatch.since === undefined || !isOpen(s) || (snatch.elsewhere && !(snatch.till !== undefined && (s.last ?? 0) < snatch.till)) || !onTheRoad(s)) return [];
  return snatch.paid.flatMap((k) => { const i = s.table.findIndex((t) => t?.kind === k && !t.mine); return i < 0 ? [] : [i]; });
}
/** For how many seconds something large can be had back that has gone while they look elsewhere. */
export const returnable = (s: Bazaar, now: Tick): number | undefined => (s.snatch?.till !== undefined && s.snatch.till > now && isLarge(s.snatch.kind) && canReturn(s) ? s.snatch.till - now : undefined);

const cap = (x: unknown) => String(x).replace(/^./, (c) => c.toUpperCase());
const [have, it] = [(d: TaleData) => (d.what === 'flowers' ? 'have' : 'has'), (d: TaleData) => (d.what === 'flowers' ? 'them' : 'it')];
/** The page puts the name there where it says it aloud, and the view where it can be read again. */
const by = (d: TaleData) => d.by ?? 'a habit of yours';
const paid = (d: TaleData) => (d.paid ? `, for ${d.paid}` : '');
/** Those of the words for it that are as true afterwards. Whoever reads of several one after the other reads each in others. */
export const ALWAYS_SO = [2, 3, 4] as const;
const canHave = (s: Bazaar, d: TaleData): boolean => GOODS[s.snatch!.kind].say === d.what && canReturn(s);
export const lostTales: Readonly<Record<string, TaleSpec<Bazaar>>> = {
  'gone-away': {
    many: 'things of yours that a habit gave away',
    // As soon as they look at the table it is said there, with what can be done about it.
    so: (s, d) => s.snatch?.elsewhere !== undefined && (!d.waits || canHave(s, d)),
    // For as long as whoever has it can be seen from the table there is something to be done about it.
    help: (s, d) => (s.snatch?.elsewhere && canHave(s, d) ? '' : undefined),
    say: [
      has('waits', (d) => `${cap(by(d))} has given ${d.what} to ${d.who}${paid(d)}, while you were looking at something else. They have got as far as the bend, and are walking very slowly.`),
      has('waits', (d) => `${cap(by(d))} has given away ${d.what}, and nobody had asked you. ${d.who} is standing at the bend with ${it(d)}, and would like to know whether that was meant${d.paid ? `. ${cap(d.paid)} came for it` : ''}.`),
      (d) => `${cap(by(d))} has given ${d.what} to ${d.who}${paid(d)}. Nobody had told it that you had got ${it(d)} yourself.`,
      (d) => `${cap(d.what)} ${have(d)} moved, and ${d.what === 'flowers' ? 'live' : 'lives'} with ${d.who} now. ${cap(by(d))} has seen to that, and ${d.paid ? `has put ${d.paid} where ${it(d)} had been` : 'has been told that they will pay for it one day'}.`,
      (d) => `${cap(by(d))} has parted with ${d.what}. It was yours, and ${d.who} said please${d.paid ? `, and had ${d.paid}` : ''}.`,
      from(3, (d) => `${cap(d.who)} went by, and ${by(d)} has let them have ${d.what}${paid(d)}. It has got into the way of thinking that what is yours is on the table.`),
    ],
  },
};
