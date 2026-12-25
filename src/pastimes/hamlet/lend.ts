import type { Args, Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { asked } from './bucket.ts';
import { crafts, find, givesMore, grown, kin, listens, midway, nobody, who as pick, promised, putsOff, saved, span, whoCan, WHO, type Hamlet, type Person } from './rules.ts';
import { ALONE, from, has, is, tell, when } from './tongue.ts';
import { canLend, canOffer, type Queue } from './turn.ts';

/**
 * Somebody who has not long left can have some more days, and those are somebody else's: nobody here has any to spare that nobody would have lived. Whose they are is what there is to decide, and what comes of it is told on
 * the day on which that one dies of it.
 */
export interface Loan {
  /** Who has them, and whose they were. */
  who: number;
  of: number;
  /** By name, since either may be dead when it is told of the other. */
  name: string;
  from: string;
  /** The day on which whoever has them would have died, and whether that has been told. */
  due: number;
  said?: true;
}
/** So many days are handed over: as long as it takes to teach somebody something. */
export const DAYS = 12;
/** Whoever has more than so many left needs nobody else’s, and whoever gives any keeps at least so many. */
const [SOON, KEEPS] = [11, 6];
/** Whoever only waits by now, for somebody to be back or to have learnt something, has so many before them each morning. */
const WAITS = 18;
/** What it takes to talk somebody into it, for one of their own and for anybody else. */
export const [KIN, OTHER] = [25, 40] as const;
/** So many of these are remembered. */
const FEW = 6;

/** Whether somebody still has half of the days that they were given: nobody is given any twice running. */
const supplied = (s: Hamlet, p: Person): boolean => s.loans.some((x) => x.who === p.id && s.day < x.due + DAYS / 2);
/** Whether somebody has not long left, or only waits by now, and can be talked to about it. */
export const waning = (s: Hamlet, p: Person): boolean => s.asks.ever && grown(s, p) && listens(s, p) && p.till - s.day <= (p.due === null ? SOON : WAITS);
/** Whether they go home together, or are of one family. */
const own = (p: Person, q: Person): boolean => p.love === q.id || kin(p, q);
export const asksFor = (p: Person, q: Person): number => (own(p, q) ? KIN : OTHER);
/** Why somebody would not give theirs. Completes “because …”. */
function keeps(s: Hamlet, p: Person, q: Person): string | undefined {
  const name = midway(q);
  if (q === p) return `${name} could not give themselves any`;
  if (q.trait === 'goat') return 'the goat keeps its days to itself';
  if (!listens(s, q) || !grown(s, q)) return q.name === s.soul ? `${name} has none that they could say for certain were theirs` : `${name} was ${grown(s, q) ? 'not there' : 'too small to be asked for that'}`;
  if (q.hate === p.id || p.hate === q.id) return `${name} and ${midway(p)} could not stand each other`;
  return q.due !== null || q.till - s.day < DAYS + KEEPS ? `${name} had none to spare` : undefined;
}
/** Those who would, up to three of them: first one of their own, then somebody who knows nothing, then whoever has most left. */
export const givers = (s: Hamlet, p: Person): Person[] => (!canLend(s) || supplied(s, p) ? [] : would(s, p));
function would(s: Hamlet, p: Person): Person[] {
  const all = s.people.filter((q) => keeps(s, p, q) === undefined).sort((a, b) => b.till - a.till || a.id - b.id);
  return [...new Set([all.find((q) => own(p, q)), all.find((q) => !own(p, q) && q.knows === 0), ...all])].filter((q) => q !== undefined).slice(0, 3);
}
/** Whoever has a child or somebody at home does not forget whose doing it was. */
export const minds = (s: Hamlet, q: Person, p: Person): Person | undefined => (s.bucket.whose === 'nobody' ? undefined : s.people.find((x) => x !== p && x.love === q.id && x.hate === 0 && p.hate === 0 && p.love !== x.id));

/** Whoever dies too early for having given some, or has died on days that were somebody else's: asked while they are still among the living. */
export function repaid(s: Hamlet, p: Person): { kind: string; d: Record<string, string | number> } | undefined {
  const gave = s.loans.find((x) => x.of === p.id);
  if (gave) {
    const who = find(s, gave.who);
    const foe = who && minds(s, p, who);
    if (who && foe) [who.hate, foe.hate] = [foe.id, who.id];
    return { kind: 'days-gave', d: { who: p.name, to: gave.name, ...(who && { alive: 1 }), ...(foe && { foe: foe.name }) } };
  }
  // Of several it is the last ones that they have been living on.
  const had = s.loans.findLast((x) => x.who === p.id);
  return had && { kind: 'days-had', d: { who: p.name, of: had.from, ...(find(s, had.of) && { alive: 1 }) } };
}
/** The day on which somebody would have died, and gets up. To whoever has not been there it is not told days later as if it were today. */
export function borrowed(s: Hamlet, ctx: Ctx) {
  if (ctx.now - ctx.here > ALONE) return;
  for (const x of s.loans) if (!x.said && s.day >= x.due) {
    x.said = true;
    if (s.day === x.due && find(s, x.who)) tell(s, ctx, 'days-on', 12, { who: x.name, of: x.from, ...(find(s, x.of) && { alive: 1 }) });
  }
}

/** Somebody says aloud that days could be handed on, once there is somebody whom that is about. */
export function thinksOfDays(s: Hamlet, ctx: Ctx, { comes }: Queue): void {
  if (!s.asks.ever || canLend(s) || ctx.now - ctx.here > ALONE || s.choice !== '' || s.waits !== '' || asked(s)) return;
  const pairs = s.people.filter((p) => waning(s, p)).flatMap((p) => { const [q] = would(s, p); return q ? [{ p, q }] : []; });
  const [it] = pairs.sort((a, b) => b.p.till - a.p.till);
  if (it) comes('days', () => { tell(s, ctx, 'days-thought', 12, { who: it.p.name, of: it.q.name }); });
}

const both = (s: Hamlet, { who = '', of = '' }: Args, ctx: Ctx) => ({ p: pick(s, who, ctx), q: pick(s, of, ctx) });
/** What is put by for the word of whoever this is about is for them as well. */
const enough = (s: Hamlet, n: number, ctx: Ctx): boolean => ctx.ennui >= n + (ctx.habit === 0 ? 0 : saved(s, ctx).n);
const fits = (s: Hamlet, slot: string, one: Person | undefined, ctx: Ctx): string[] => (one ? [...Object.keys(WHO).filter((k) => WHO[k]!.pick(s, ctx) === one).map((k) => `${slot}=${k}`), `${slot}=@is-${one.trait}`] : []);
/** Why it is not their time yet, or not to be talked about. */
const early = (s: Hamlet, p: Person): string => (p.trait === 'goat' ? 'the goat was not to be talked to about that' : p.name === s.soul ? `${midway(p)} would be back in any case` : !listens(s, p) ? `${midway(p)} was not there` : `${midway(p)} had weeks yet`);

export const lendDeeds: Readonly<Record<string, DeedSpec<Hamlet>>> = {
  lend: {
    say: 'give {who} twelve days of {of}', chore: 'handing days about', answers: 'last', about: ['purse', 'left'], needs: (s, ctx) => canLend(s) && ctx.ennui >= KIN,
    comes: () => ['days-on', 'days-gave', 'days-had'],
    called: ({ who = '' }) => `give ${WHO[who]?.say ?? 'somebody'} some of somebody’s days`,
    starts: (): Args => ({ who: '@it', of: '@heir' }),
    slots: [
      { name: 'who', options: (s, forHabit) => (forHabit ? whoCan(s) : canLend(s) ? s.people.filter((p) => waning(s, p) && !supplied(s, p)).map((p) => ({ value: `p${p.id}`, say: p.name })) : []) },
      { name: 'of', options: (s, forHabit) => (forHabit ? whoCan(s) : canLend(s) ? s.people.filter((q) => q.till - s.day >= DAYS + KEEPS).map((q) => ({ value: `p${q.id}`, say: q.name })) : []) },
    ],
    fits: (s, args, ctx) => { const { p, q } = both(s, args, ctx); return [...fits(s, 'who', p, ctx), ...fits(s, 'of', q, ctx)]; },
    costs: (s, args, ctx) => { const { p, q } = both(s, args, ctx); return p && q && p !== q ? `${asksFor(p, q)} ennui` : `${KIN} to ${OTHER} ennui, the least where they are of one family or go home together`; },
    can(s, args, ctx) {
      // A hand that nobody told to has nobody to talk into anything. Whether there is enough at all is asked before anybody is looked for: it is asked after everything that happens here.
      if (!canLend(s) || ctx.habit < 0 || ctx.ennui < KIN) return false;
      const { p, q } = both(s, args, ctx);
      return !!p && !!q && waning(s, p) && !supplied(s, p) && keeps(s, p, q) === undefined && enough(s, asksFor(p, q), ctx);
    },
    because(s, args, ctx) {
      if (!canLend(s)) return 'nobody had begun to count their days yet';
      const { p, q } = both(s, args, ctx);
      if (!p) return nobody(s, args.who ?? '', ctx);
      if (!waning(s, p)) return early(s, p);
      if (supplied(s, p)) return `${midway(p)} still had most of the last ones`;
      if (!q) return nobody(s, args.of ?? '', ctx);
      const n = asksFor(p, q);
      return keeps(s, p, q) ?? (ctx.habit !== 0 && ctx.ennui >= n ? `what there was had been put by for ${saved(s, ctx).say}` : `it takes ${n} ennui to talk ${midway(q)} into it, and there was less than that`);
    },
    touches: (s, args, ctx) => { const { p, q } = both(s, args, ctx); return p && q ? [{ what: `p${p.id}`, say: `gave them twelve of ${midway(q)}’s days` }, { what: `p${q.id}`, say: `took twelve of their days, for ${midway(p)}` }] : []; },
    act(s, args, ctx) {
      const { p, q } = both(s, args, ctx) as { p: Person; q: Person };
      ctx.spend(asksFor(p, q), `to talk ${q.name} into twelve days for ${p.name}`);
      if (ctx.habit === 0) s.hand = ctx.now;
      // Whoever only waits by now begins to live again, and what they live counts.
      putsOff(p, s.day + 1);
      const due = p.till;
      givesMore(s, p, DAYS);
      q.till -= DAYS;
      s.loans = [...s.loans, { who: p.id, of: q.id, name: p.name, from: q.name, due }].slice(-FEW);
      ctx.first('rule', 'days');
      ctx.first('sense', 'left');
      tell(s, ctx, 'days', 11, { who: p.name, of: q.name, temper: q.trait, ...(q.love === p.id && { love: 1 }), ...(q.parents.includes(p.id) && { child: 1 }) });
      return true;
    },
  },
  offer: {
    say: 'offer {who} your word', chore: 'offering your word', answers: 'last', light: true, needs: canOffer,
    called: ({ who = '' }) => `offer ${WHO[who]?.say ?? 'somebody'} your word`,
    starts: (): Args => ({ who: '@it' }),
    slots: [{ name: 'who', options: (s, forHabit) => (forHabit ? whoCan(s) : canOffer(s) && s.word.who === 0 ? s.people.filter((p) => waning(s, p)).map((p) => ({ value: `p${p.id}`, say: p.name })) : []) }],
    costs: (s, { who = '' }, ctx) => { const p = pick(s, who, ctx); return `${p ? `about ${span(p)} ennui` : 'one ennui for each day that they had'}, later`; },
    can: (s, { who = '' }, ctx) => { if (!canOffer(s) || s.word.who !== 0 || doubted(s) || ctx.habit < 0) return false; const p = pick(s, who, ctx); return !!p && waning(s, p); },
    because(s, { who = '' }, ctx) {
      if (!canOffer(s)) return 'nobody had asked for it yet';
      if (s.word.who !== 0) return promised(s) ? `${midway(promised(s)!)} had your word, and there is only the one` : 'somebody was waiting for your word already';
      if (doubted(s)) return 'nobody would have believed it, after the last time';
      const p = pick(s, who, ctx);
      return p ? early(s, p) : nobody(s, who, ctx);
    },
    touches: (s, { who = '' }, ctx) => { const p = pick(s, who, ctx); return p ? [{ what: `p${p.id}`, say: 'gave them your word' }] : []; },
    act(s, { who = '' }, ctx) {
      const p = pick(s, who, ctx)!;
      if (ctx.habit === 0) s.hand = ctx.now;
      Object.assign(s.word, { who: p.id, given: true, till: 0, more: 0 });
      ctx.first('rule', 'word');
      tell(s, ctx, 'word-offered', 10, { who: p.name, temper: p.trait, ...(crafts(p.knows).length > 2 && { wise: 1 }) });
      return true;
    },
  },
};
/** So long after a word that was taken back or not kept nobody believes the next one. After one that was kept nobody only asks for a while. */
const FORGIVES = 12;
const doubted = (s: Hamlet): boolean => s.word.till - s.day > FORGIVES;

export const lendTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  'days-thought': { stays: (s) => s.people.some((p) => givers(s, p).length > 0 && waning(s, p)), say: [(d) => `${d.who} has not long left. ${d.of} has said over supper that they had more days than they knew what to do with. It was only a manner of speaking. Nobody has gone on eating, and they have all looked up at you.`] },
  days: { many: 'days that changed hands', say: [
    (d) => `Twelve of ${d.of}’s days are ${d.who}’s now. They have shaken hands on it, and since then each of them has been very polite about the weather.`,
    (d) => `You have talked to ${d.of} for a long time. ${d.who} has twelve days more now, and somebody has asked where they are from. ${d.of} looked at the ceiling.`,
    (d) => `${d.of} has brought them over to ${d.who} by hand, twelve of them. Nobody saw anything. ${d.of} walked back with their arms held as if they were still full.`,
    has('child', (d) => `${d.of} has given ${d.who} twelve days. “You gave me all of mine,” said ${d.of}. ${d.who} has said that this was different, and could not say how.`),
    has('love', (d) => `Twelve days, from ${d.of} to ${d.who}. They have worked out at supper that it comes to the same for the two of them. It does not. Neither of them has said so.`),
    is('temper', 'thrifty', (d) => `${d.of} has given ${d.who} twelve days, and has picked them out beforehand. It is said that they are mostly the ones on which it will rain.`),
    is('temper', 'counts', (d) => `${d.of} has taken twelve off the end, and written down the new end, and gone over it once more. Then ${d.of} has given them to ${d.who}, and asked for a receipt.`),
    is('temper', 'afraid', (d) => `${d.who} can have twelve, says ${d.of}, but only with the nights. ${d.of} had never wanted those.`),
    is('temper', 'hungry', (d) => `${d.of} has given ${d.who} twelve days, without the breakfasts.`),
    is('temper', 'gentle', (d) => `${d.of} has given ${d.who} twelve days, and has aired them first.`),
    is('temper', 'sings', (d) => `${d.of} has given ${d.who} twelve days, and a tune that goes with them. ${d.who} would have managed without the tune.`),
    is('temper', 'why', (d) => `“Why me,” asked ${d.of}, and then, “Why twelve,” and then, for a long time, nothing. ${d.who} has them now.`),
    is('temper', 'tells', (d) => `${d.of} has given ${d.who} twelve days, and nobody is to know. ${d.who} has been congratulated by nine people.`),
    is('temper', 'restless', (d) => `${d.of} has let ${d.who} have twelve days, standing up. They would only have been spent on walking about.`),
    is('temper', 'stubborn', (d) => `${d.of} would not be talked into it. Then ${d.of} has given ${d.who} twelve days, and would like it noted that nobody had asked.`),
  ] },
  'days-on': { many: 'people who lived on somebody else’s days', stays: (s) => s.loans.length > 0, so: (s, { who }) => s.loans.some((x) => x.name === who && s.day >= x.due && s.day - x.due < 3), say: [
    (d) => `${d.who} would have died today. ${d.who} has got up instead, and has gone about on tiptoe since, as one does in somebody else’s house.`,
    has('alive', (d) => `${d.who} would have died today. ${d.who} has got up instead, and has asked ${d.of} what one does on a day like this one, since it is ${d.of}’s.`),
    (d) => `Today would have been the day, for ${d.who}. It is one of ${d.of}’s, and ${d.who} has been wearing a hat all morning, so as not to be mistaken for its owner.`,
    has('alive', (d) => `The first of ${d.of}’s days, and ${d.who} has it. It has been handled with great care. In the evening it was handed back, folded, and ${d.of} has said that it does not work like that.`),
    when((d) => !d.alive, (d) => `${d.who} would have died today, and has one of ${d.of}’s days in its place. There is nobody any more to give it back to, and ${d.who} has asked twice.`),
    from(3, (d) => `${d.who} is still here. Somebody has looked it up, and it is all in order: this is ${d.of}’s Tuesday.`),
  ] },
  'days-gave': { many: 'people who died some days early', say: [
    (d) => `${d.who} has died, twelve days too early. Everybody knows where those are.${d.alive ? ` ${d.to} has not come to the door all day.` : ` ${d.to} has used them up long ago.`}`,
    (d) => `${d.who} lay down this morning, and there was still a list on the table, of twelve things. ${d.alive ? `${d.to} has taken the list home.` : `Nobody has ever told ${d.to} about the list, and now there is nobody to tell.`}`,
    has('alive', (d) => `They have buried ${d.who}, twelve days early. ${d.to} stood at the back, and has left before anybody could say that it was not their fault.`),
    has('foe', (d) => `${d.who} has died, twelve days early, and ${d.foe} has counted along. ${d.foe} knows who had them. ${d.foe} and ${d.to} will not be standing side by side again.`),
    has('foe', (d) => `“Twelve,” says ${d.foe}, at the grave of ${d.who}, and looks at ${d.to}. It is the only thing that ${d.foe} has said, and everybody has understood it.`),
  ] },
  'days-had': { many: 'people who died on somebody else’s day', say: [
    (d) => `${d.who} has died, at the end of a day that was ${d.of}’s, and had swept it before leaving.`,
    (d) => `The twelve days are over, and so is ${d.who}. ${d.alive ? `${d.of} has asked whether there were any over.` : `${d.of} would have liked to know what became of them.`}`,
    has('alive', (d) => `${d.who} has died. “They were good days,” ${d.who} had said to ${d.of}, the evening before. “You would have liked them.”`),
  ] },
  'word-offered': { many: 'people who had your word', say: [
    (d) => `You have offered ${d.who} your word, and nobody had asked for it. ${d.who} has looked behind them, to see whom you meant.`,
    (d) => `“About me?” says ${d.who}. “All of it?” Since then ${d.who} has begun to live a little more slowly, so that you can keep up.`,
    has('wise', (d) => `${d.who} has your word. ${d.who} knows a good many things, and had wondered whether anybody was going to be polite enough to notice.`),
    is('temper', 'stubborn', (d) => `${d.who} has your word, and had not asked for it, and wants that to go in.`),
    is('temper', 'tells', (d) => `You have offered ${d.who} your word, that somebody will be told. ${d.who} has told them already, but says that one more time cannot hurt.`),
    is('temper', 'why', (d) => `“Why,” says ${d.who}. You have said that somebody will be told about them, when it is over, and that this is all there is to it. ${d.who} has not asked anything since. It is a record.`),
  ] },
};
