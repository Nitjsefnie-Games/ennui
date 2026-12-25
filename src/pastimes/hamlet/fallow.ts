import { cardsHeld, mind } from '../../core/habits.ts';
import type { Ctx, DeedSpec, HabitDraft, Life, TaleSpec } from '../../core/types.ts';
import { ahead, folk, goatAt, hands, isAble, RICH, season, soilGoes, soilSay, spelt, THIN, WORN, YEAR, type Hamlet } from './rules.ts';
import type { Remedy } from './short.ts';
import { later } from './table.ts';
import { from, has, tell } from './tongue.ts';

/**
 * The one thing to know about the soil: it does not mind how many of them dig, it minds that there is never a day on which nobody does. On such a day it gets back as much as four who dig take out of it in twelve. It
 * can have one because all of them are somewhere else, because it is too holy, or because somebody has said so, and then those who are there stay there and have nothing to do.
 */
export interface Fallow {
  /** The first day on which they dig again. */
  till: number;
  /** Which habit said so the last time, and 0 for a hand. */
  by: number;
  /** How many days running somebody has been digging. */
  run: number;
  /** Whether they went without over it. */
  bare: boolean;
}
export const noFallow = (): Fallow => ({ till: 0, by: 0, run: 0, bare: false });
/** For so many days it is left alone. With three of them there would be less in the barn by the end of the year: it is black after two. */
export const LIES = 2;
/** From here on there is nothing to be had by it. */
const GOOD = 900;
/** Whether nobody digs on that day, because somebody has said so. */
export const lies = (s: Hamlet, day = s.day + 1): boolean => day < s.fallow.till;
/** Whether a habit sees to it, and the soil is not going to wear out. */
export const kept = (s: Hamlet): boolean => s.fallow.by > 0 && s.day - s.fallow.till < YEAR;

const digging = (s: Hamlet): number => s.people.filter((p) => p.at === 'field' && isAble(s, p)).length;
/** Whether they could be told so today: there is something to be had by it, somebody to stop, and no snow to do it for them. */
const could = (s: Hamlet): boolean => s.soil < GOOD && s.bucket.at !== 'field' && !lies(s) && digging(s) > 0 && season(s.day + 1) !== 3 && season(s.day + LIES) !== 3;
const resting = (s: Hamlet): Hamlet => ({ ...s, fallow: { ...s.fallow, till: s.day + LIES + 1 } });
/** What they would have brought in meanwhile, in sacks. */
const harvest = (s: Hamlet): number => Math.round((LIES * hands(s, s.day + 1).farmers * 40 * s.soil) / 100_000);
/** Whether the page has it to be pressed: also where it is not what helps most, since that is for a hand to try. */
export const offers = (s: Hamlet): boolean => could(s) && soilGoes(s).six < 0;
/** Whether it is what helps most today: the soil goes, more of it comes in over a year with those two days than without, and nobody goes without over them. */
export function helpsToLie(s: Hamlet, light = 700): boolean {
  if (s.soil >= THIN || !could(s) || soilGoes(s).six >= 0) return false;
  const [as, so] = [ahead(s, light), ahead(resting(s), light)];
  return so.bare <= as.bare && so.came > as.came;
}
/** How many bowls are filled if it has its two days whenever it begins to give less. */
export const withRests = (s: Hamlet, light?: number): number => later({ ...s, fallow: { ...s.fallow, by: Math.max(1, s.fallow.by), till: Math.max(s.fallow.till, s.day) } }, light).full;

const sacks = (n: number): string => (n === 1 ? 'one sack' : `${n} sacks`);
/** The one thing to press for it. */
export const lieDown = (s: Hamlet): Remedy => ({ key: 'lie', args: {}, say: 'let the Field lie for two days',
  guess: `Nobody digs, and it gets back what it has lost. That is ${sacks(harvest(s))} less, and there ${Math.floor(s.grain / 10) === 1 ? 'is' : 'are'} ${Math.floor(s.grain / 10)}.`, cost: `${sacks(harvest(s))} less, of ${Math.floor(s.grain / 10)}.`.replace(/^./, (x) => x.toUpperCase()) });

/** For how long it still lies. */
export const restLeft = (s: Hamlet): string => (s.fallow.till - s.day > LIES ? 'two days' : 'a day');

/** So many of those who dig there it would bear on every day. */
function bears(s: Hamlet): number {
  const { farmers } = hands(s, 1);
  return Math.floor((30 * digging(s)) / Math.max(1, farmers));
}
/** Which way the soil is going, what makes it, and which of it matters more today: how many dig, or that they never stop. */
export function sayField(s: Hamlet, light = 700): string {
  const [is, { dug, day, six }, n] = [`The soil is ${soilSay(s.soil)}`, soilGoes(s), digging(s)];
  if (season(s.day) === 3) return `${is}, and ${s.soil >= RICH ? 'asleep' : 'getting its breath back'} under the snow.${six < 0 ? ' In spring they will be back in it, day after day.' : ''}`;
  if (lies(s)) return `${is}, and has ${restLeft(s)} to itself. Nobody digs, and it makes the most of that.`;
  if (six > 0 && s.soil < RICH) return `${is}, and getting better. ${!dug ? 'Nobody is digging there, and it is making the most of that.' : day < 0 ? 'It is the day on which it is too holy to dig that does it.' : 'They take less out by day than comes back overnight.'}`;
  if (six >= 0) return s.soil >= RICH ? `${is}, and could not be better. It is given all the rest that it needs.` : `${is}, and stays that way. What comes back overnight is what they take out by day.`;
  if (kept(s)) return `${is}. ${n === 1 ? 'One digs' : `${spelt(n).replace(/^./, (x) => x.toUpperCase())} dig`}, and it bears that, since it has two days to itself whenever it begins to give less.`;
  const run = s.fallow.run > 1 ? `Somebody has been digging for ${spelt(s.fallow.run)} days running` : 'Somebody digs on every day';
  const many = bears(s);
  const why = `${is}, and ${s.soil <= WORN ? 'has nothing left to wear out' : 'getting worse'}. ${run}.`;
  if (s.soil >= THIN) return `${why} It would bear ${many < 1 ? 'nobody' : spelt(many)} for ever, and ${spelt(n)} for a while.`;
  return `${why} ${helpsToLie(s, light) ? 'It is not more hands that it wants now, but a day with none.' : could(s) ? 'It wants a day with none, and today there is no bread for that.' : 'It wants a day with none, and will have some when the snow comes.'}`;
}

/** What a habit begins with that goes on with it, for whoever has done it by hand and seen what comes of it: with bread enough for two days. */
export function goesOnLying(life: Life): HabitDraft | undefined {
  const s = life.pastimes.hamlet!.s as Hamlet;
  if (!('rule:hamlet.lain' in life.firsts) || s.soil >= THIN || life.habits.some((h) => h.on && h.dos.some((d) => d.p === 'hamlet' && d.key === 'lie')) || mind(life) - cardsHeld(life) < 3) return undefined;
  return { name: 'A new habit', when: { p: 'hamlet', key: 'thins' }, ifs: [{ p: 'hamlet', key: 'grain', op: 'atLeast', v: Math.min(800, Math.ceil((s.people.length * LIES) / 10) * 100) }], dos: [{ p: 'hamlet', key: 'lie', args: {} }] };
}

/** One more day of it, or one more day without. */
export function fallows(s: Hamlet, ctx: Ctx, dug: boolean, starving: boolean): void {
  const { fallow } = s;
  fallow.run = dug ? fallow.run + 1 : 0;
  if (!lies(s, s.day)) return;
  if (starving) fallow.bare = true;
  if (lies(s)) return;
  // It has been so once, and from then on it is known.
  ctx.first('rule', 'lain');
  if (fallow.bare) ctx.first('failure', 'lain');
  tell(s, ctx, 'lain', 9, { soil: soilSay(s.soil), ...(fallow.bare && { bare: 1 }) }, fallow.by || undefined);
}

export const fallowDeeds: Readonly<Record<string, DeedSpec<Hamlet>>> = {
  lie: {
    say: 'let the Field lie for two days', answers: 'thins', about: ['soil', 'grain'],
    chore: 'telling them to leave the Field alone',
    costs: (s) => `what two days in the Field bring in${digging(s) > 0 && season(s.day) !== 3 ? `, ${sacks(harvest(s))} as it is now` : ''}`,
    comes: () => ['lain'],
    needs: (s) => s.soil < GOOD,
    can: could,
    because: (s) => (s.soil >= GOOD ? 'the soil was black' : s.bucket.at === 'field' ? 'somebody watered it with your bucket' : lies(s) ? 'it was lying already' : digging(s) === 0 ? 'nobody was digging' : 'the snow was going to see to that'),
    touches: () => [{ what: 'field', say: 'let it lie for two days' }],
    act(s, _, ctx) {
      if (ctx.habit === 0) s.hand = ctx.now;
      const n = digging(s);
      s.fallow = { ...s.fallow, till: s.day + LIES + 1, by: Math.max(0, ctx.habit), bare: false };
      tell(s, ctx, 'lies', 9, { n: spelt(n), ...(n > 1 && { many: 1 }), ...(goatAt(s) === 'field' && { goat: 1 }), ...(ctx.habit > 0 && { habit: 1 }), ...(s.grain < folk(s) * 10 * LIES && { short: 1 }) });
      return true;
    },
  },
};

const cap = (x: unknown): string => String(x).replace(/^./, (y) => y.toUpperCase());
export const fallowTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  lies: { so: (s) => lies(s), many: 'times that the Field was let lie', say: [
    () => 'Nobody digs today. Somebody has brought a chair to the edge of the Field. By the evening there are five chairs, and an opinion about rain.',
    has('many', (d) => `The Field lies. ${cap(d.n)} of them stand at the edge of it with their hands behind their backs, and watch it do nothing.`),
    () => 'They have been told to leave the Field alone for two days, and have asked what they are to do meanwhile. Nobody had thought of that.',
    has('goat', () => 'Nobody is in the Field but the goat. It has been told, and says that it is not digging. It is eating.'),
    has('habit', () => 'The Field has two days off, out of habit. They have taken it like the weather, and are lying down in it.'),
    has('short', () => 'Nobody digs for two days. They have looked at the Field, and then into the barn, and then at each other.'),
    from(3, () => 'The Field lies again. Everybody knows by now where their chair is.'),
  ] },
  lain: { many: 'times that the Field came back', say: [
    (d) => `Two days of nobody, and the Field is ${d.soil}. They would like to know how nobody does it.`,
    (d) => `They have gone back into the Field, and it is ${d.soil}. It had never been that there were too many of them. It was that there was never nobody.`,
    (d) => `The Field is ${d.soil} again, and has let them in. Some of them have wiped their boots first.`,
    has('bare', (d) => `The Field is ${d.soil} again. They could all see that very well from where they sat, with their empty bowls.`),
    from(3, (d) => `Two days, and the Field is ${d.soil}. Somebody has asked whether it would work with people.`),
  ] },
};
