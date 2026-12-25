import { cardsHeld, mind } from '../../core/habits.ts';
import type { Ctx, DeedSpec, HabitDraft, Life, TaleSpec } from '../../core/types.ts';
import { ahead, BREATH, folk, goatAt, hands, isAble, madeOf, RICH, season, soilGoes, soilSay, spelt, THIN, turns, WORN, YEAR, type Hamlet } from './rules.ts';
import type { Remedy } from './short.ts';
import { later } from './table.ts';
import { from, has, tell } from './tongue.ts';
import { took } from './vow.ts';

/**
 * The one thing to know about the soil: it does not mind how many of them dig, it minds that there is never a day on which nobody does. On such a day it gets back as much as eight who dig take out of it in five. It can
 * have one because all of them are somewhere else, because it is too holy, or because somebody has said so, and then those who are there stay there and have nothing to do. The sooner that is said the shorter it takes:
 * one day where it has only just begun to give less, and three once it is grey. Whoever gets the same days off by the same words year after year likes the chairs better every time, and sits for longer than it takes.
 */
export interface Fallow {
  /** The first day on which they dig again. */
  till: number;
  /** Which habit sees to it, or 0, and whether it was a hand that said so the last time. */
  by: number;
  hand: boolean;
  /** How many days running somebody has been digging. */
  run: number;
  /** Whether they went without over it. */
  bare: boolean;
  /** For how many days it was to lie the last time. */
  long: number;
  /** The day on which the habits were last told that the soil goes: as long as none of them has done anything about it they are told again. */
  told: number;
  /** Since which day the habit has said it in the words that it has now, when those were written, and how many days longer than it takes they sat the last time. */
  since: number;
  made: number;
  over: number;
}
export const noFallow = (): Fallow => ({ till: 0, by: 0, hand: false, run: 0, bare: false, long: 0, told: 0, since: 0, made: 0, over: 0 });
/** Days of a year on which there is snow. */
const SNOWS = 6;
/** It is black from here on, and there is nothing to be had by it. */
const BLACK = 900;
/** For how many days nobody digs from a day on on which the soil is like that: until it is black, or the snow comes. */
export const lasts = (soil: number, day: number, over = 0): number => Math.min(Math.ceil((BLACK - soil) / BREATH) + over, YEAR - SNOWS - 1 - (day % YEAR));
/** After so many years of the same words they sit for one day longer, and for so many at most: a night is ten years, and three days ninety. */
const [FOND, SITS] = [12, 3];
export const lingers = (s: Hamlet): number => (s.fallow.by > 0 ? Math.min(SITS, Math.floor((s.day - s.fallow.since) / (FOND * YEAR))) : 0);
/** Whether nobody digs on that day, because somebody has said so. */
export const lies = (s: Hamlet, day = s.day + 1): boolean => day < s.fallow.till;
/** Whether a habit sees to it, and the soil is not going to wear out. */
export const kept = (s: Hamlet): boolean => s.fallow.by > 0;

const digging = (s: Hamlet): number => s.people.filter((p) => p.at === 'field' && isAble(s, p)).length;
/** Whether they could be told so today: there is something to be had by it, somebody to stop, and no snow to do it for them. */
const could = (s: Hamlet): boolean => s.soil < BLACK && s.bucket.at !== 'field' && !lies(s) && digging(s) > 0 && season(s.day) !== 3 && season(s.day + 1) !== 3;
/** How long it is to be: until it is black, or for a day, whatever it is like by then. */
type Long = 'black' | 'day';
const LONG: Readonly<Record<Long, string>> = { black: 'until it is black', day: 'for a day' };
const daysFor = (s: Hamlet, long: string | undefined, over = 0): number => (long === 'day' ? Math.min(1 + over, lasts(s.soil, s.day, over)) : lasts(s.soil, s.day, over));
const resting = (s: Hamlet, how: Long): Hamlet => ({ ...s, fallow: { ...s.fallow, till: s.day + daysFor(s, how) + 1 } });
/** What they would have brought in meanwhile, in sacks. */
const harvest = (s: Hamlet, long?: string): number => Math.round((daysFor(s, long) * hands(s, s.day + 1).farmers * 40 * s.soil) / 100_000);
/** Whether the page has it to be pressed: also where it is not what helps most, since that is for a hand to try. */
export const offers = (s: Hamlet): boolean => could(s) && soilGoes(s).six < 0;
/** What is against it today: somebody would go without over it, or it would cost more than it brings in over a year. */
function against(s: Hamlet, light: number, how: Long): 'bread' | 'late' | undefined {
  const [as, so, till] = [ahead(s, light), ahead(resting(s, how), light), s.day + daysFor(s, how) + 1];
  // What there is in a month fills no bowl in these days.
  const soon = (all: readonly number[]) => all.filter((day) => day <= till).length;
  return so.bare.length > as.bare.length || soon(so.bare) > soon(as.bare) ? 'bread' : so.crop <= as.crop ? 'late' : undefined;
}
/** How long is best where it is what helps most today: until it is black, or for a day where there is bread for no more than that. Nothing where the soil does not go, or there is something against both. */
const advised = (s: Hamlet, light: number): Long | undefined => (s.soil >= THIN || !offers(s) ? undefined : (['black', 'day'] as const).slice(0, lasts(s.soil, s.day) > 1 ? 2 : 1).find((how) => against(s, light, how) === undefined));
export const helpsToLie = (s: Hamlet, light = 700): boolean => advised(s, light) !== undefined;
/** How many bowls are filled if it has its day whenever it begins to give less, by words that nobody has got used to. */
export const withRests = (s: Hamlet, light?: number): number => later({ ...s, fallow: { ...s.fallow, by: 1, since: s.day } }, light).full;

const sacks = (n: number): string => (n === 1 ? 'one sack' : `${n} sacks`);
const inDays = (n: number): string => (n === 1 ? 'a day' : `${spelt(n)} days`);
/** The one thing to press for it. */
export function lieDown(s: Hamlet, light = 700, how: Long = advised(s, light) ?? 'black'): Remedy {
  const [long, less, there] = [inDays(daysFor(s, how)), sacks(harvest(s, how)), Math.floor(s.grain / 10)];
  const bare = against(s, light, how) === 'bread' ? ' Somebody would go without over it.' : '';
  return { key: 'lie', args: { long: how }, say: `let the Field lie ${LONG[how]}`, guess: `Nobody digs for ${long}${how === 'day' ? ', and it is not black by then' : ''}. That is ${less} less, and there ${there === 1 ? 'is' : 'are'} ${there}.${bare}`, cost: `${long.replace(/^./, (x) => x.toUpperCase())}, and ${less} less.${bare}` };
}
/** Both of them, where it takes longer than a day: all at once, or a little now. */
export const lieDowns = (s: Hamlet, light: number): Remedy[] => (['black', 'day'] as const).slice(0, lasts(s.soil, s.day) > 1 ? 2 : 1).map((how) => lieDown(s, light, how));
/** For how long it still lies. */
export const restLeft = (s: Hamlet): string => inDays(Math.max(1, s.fallow.till - s.day - 1));

/** So many of those who dig there it would bear for ever, with a day off in six where the Field is holy. */
function bears(s: Hamlet, holy: boolean): number {
  const [n, { farmers }] = [digging(s), hands(s, 1)];
  let many = n;
  while (many > 0 && 5 * turns(s, false, Math.floor((farmers * many) / n)) + turns(s, false, holy ? 0 : Math.floor((farmers * many) / n)) < 0) many -= 1;
  return many;
}
/** Which way the soil is going, what makes it, and which of it matters more today: how many dig, or that they never stop. */
export function sayField(s: Hamlet, light = 700): string {
  const [is, { dug, day, six }, n] = [`The soil is ${soilSay(s.soil)}`, soilGoes(s), digging(s)];
  if (season(s.day) === 3) return `${is}, and ${s.soil >= RICH ? 'asleep' : 'getting its breath back'} under the snow.${six < 0 ? ' In spring they will be back in it, day after day.' : ''}`;
  if (lies(s) && s.soil >= BLACK && s.fallow.over > 0) return `${is}, and nobody has got up. They have had that habit for so long that they take ${inDays(s.fallow.over)} longer over it.`;
  if (lies(s)) return `${is}, and has ${restLeft(s)} to itself. Nobody digs, and it makes the most of that.`;
  if (six > 0 && s.soil < RICH) return `${is}, and getting better. ${!dug ? 'Nobody is digging there, and it is making the most of that.' : day < 0 ? 'It is the day on which it is too holy to dig that does it.' : 'They take less out by day than comes back overnight.'}`;
  if (six >= 0) return s.soil >= RICH ? `${is}, and could not be better. It is given all the rest that it needs.` : `${is}, and stays that way. What comes back overnight is what they take out by day.`;
  if (kept(s) && s.soil >= THIN) return `${is}. ${n === 1 ? 'One digs' : `${spelt(n).replace(/^./, (x) => x.toUpperCase())} dig`}, and it bears that, since it has a day to itself whenever it begins to give less.${lingers(s) > 0 ? ` They know those words by heart, and sit for ${inDays(lingers(s))} longer than it takes.` : ''}`;
  const worse = `${is}, and ${s.soil <= WORN ? 'has nothing left to wear out' : 'getting worse'}.`;
  const holy = six !== 6 * day;
  const many = bears(s, holy);
  if (s.soil >= THIN) return `${worse} It would bear ${many < 1 ? 'nobody' : spelt(many)} for ever, and ${spelt(n)} for a while.`;
  const run = `${worse}${s.fallow.run > 1 ? ` Somebody has been digging for ${spelt(s.fallow.run)} days running.` : ''}`;
  const none = holy ? 'a day with none besides the holy one' : 'a day with none';
  // Of the two it is one that comes first today, and where it is hands nobody is told that it is not.
  const how = advised(s, light);
  if (how) return `${run} It is not more hands that it wants, but ${none}${how === 'day' ? ', and there is bread for one now' : ''}.`;
  switch (offers(s) ? against(s, light, 'black') : 'late') {
    case 'bread': return `${run} It wants ${none}, and that has to wait: ${season(s.day) === 2 ? 'the winter wants every sack' : 'today there is no bread for one'}.`;
    default: return `${run} It wants ${none}, and ${season(s.day) === 2 ? 'the snow will see to that' : 'today that would cost more than it brings'}.`;
  }
}

/** What a habit begins with that goes on with it, for whoever has done it by hand and seen what comes of it: with bread enough for a day or two. */
export function goesOnLying(life: Life): HabitDraft | undefined {
  const s = life.pastimes.hamlet!.s as Hamlet;
  if (!('rule:hamlet.lain' in life.firsts) || !('signal:hamlet.thins' in life.firsts) || s.soil >= THIN || life.habits.some((h) => h.on && h.dos.some((d) => d.p === 'hamlet' && d.key === 'lie')) || mind(life) - cardsHeld(life) < 3) return undefined;
  return { name: 'A new habit', when: { p: 'hamlet', key: 'thins' }, ifs: [{ p: 'hamlet', key: 'grain', op: 'atLeast', v: Math.min(800, Math.ceil((s.people.length * 2) / 10) * 100) }], dos: [{ p: 'hamlet', key: 'lie', args: { long: 'black' } }] };
}

/** Whether a habit that waits for that has taken somebody out of there since it was last told. Where one lets it lie that one is to have its turn all the same. */
export const seenTo = (s: Hamlet, ctx: Ctx): boolean => !ctx.habits.some((h) => h.on && h.when.p === 'hamlet' && h.when.key === 'thins' && h.dos.some((d) => d.key === 'lie')) && s.people.some((p) => p.leftBy > 0 && p.at !== 'field' && p.dugTill >= s.fallow.told && ctx.habits.some((h) => h.id === p.leftBy && h.when.p === 'hamlet' && h.when.key === 'thins'));
/** One more day of it, or one more day without. */
export function fallows(s: Hamlet, ctx: Ctx, dug: boolean, starving: boolean): void {
  const { fallow } = s;
  fallow.run = dug ? fallow.run + 1 : 0;
  // One that is not there any more, sleeps or says something else by now sees to nothing.
  if (fallow.by > 0 && !ctx.habits.some((h) => h.id === fallow.by && h.on && h.dos.some((d) => d.key === 'lie'))) fallow.by = 0;
  if (!lies(s, s.day)) return;
  if (starving) fallow.bare = true;
  if (lies(s)) return;
  // It has been so once, and from then on it is known.
  ctx.first('rule', 'lain');
  if (fallow.bare) ctx.first('failure', 'lain');
  if (fallow.over > 0) {
    ctx.first('failure', 'sits');
    tell(s, ctx, 'sits', 11, { soil: soilSay(s.soil), over: inDays(fallow.over), ...(fallow.over > 1 && { long: 1 }) }, fallow.by);
    return;
  }
  tell(s, ctx, 'lain', 9, { soil: soilSay(s.soil), days: inDays(fallow.long), ...(fallow.bare && { bare: 1 }) }, fallow.hand || fallow.by === 0 ? undefined : fallow.by);
}

export const fallowDeeds: Readonly<Record<string, DeedSpec<Hamlet>>> = {
  lie: {
    say: 'let the Field lie {long}', answers: 'thins', about: ['soil', 'grain'],
    chore: 'telling them to leave the Field alone',
    slots: [{ name: 'long', options: () => Object.entries(LONG).map(([value, say]) => ({ value, say })) }],
    starts: () => ({ long: 'black' }),
    called: ({ long }) => `let the Field lie ${LONG[long as Long] ?? LONG.black}`,
    costs: (s, { long }) => `what the Field brings in meanwhile${could(s) ? `: ${sacks(harvest(s, long))} in ${inDays(daysFor(s, long))} as it is now` : ''}`,
    comes: () => ['lain'],
    needs: (s) => s.soil < BLACK,
    can: could,
    because: (s) => (s.soil >= BLACK ? 'the soil was black' : s.bucket.at === 'field' ? 'somebody watered it with your bucket' : lies(s) ? 'it was lying already' : digging(s) === 0 ? 'nobody was digging' : 'the snow was going to see to that'),
    touches: (_, { long }) => [{ what: 'field', say: `let it lie ${long === 'day' ? 'for a day' : 'until it was black'}` }],
    act(s, { long: how }, ctx) {
      if (ctx.habit === 0) s.hand = ctx.now;
      const n = digging(s);
      // Whoever weighs that against the sacks can put it on a card.
      ctx.first('sense', 'grain');
      const made = madeOf(ctx);
      // Other words are new to them, and so is somebody who comes to say it.
      if (ctx.habit <= 0 || ctx.habit !== s.fallow.by || made !== s.fallow.made) Object.assign(s.fallow, { since: s.day, made: ctx.habit > 0 ? made : s.fallow.made });
      if (ctx.habit > 0) s.fallow.by = ctx.habit;
      const long = daysFor(s, how, ctx.habit > 0 ? lingers(s) : 0);
      // The snow gets them up in any case.
      const over = long - daysFor(s, how);
      s.fallow = { ...s.fallow, till: s.day + long + 1, hand: ctx.habit === 0, bare: false, long, over };
      took(s, 'the Field has been left alone');
      tell(s, ctx, 'lies', 9, { n: spelt(n), days: inDays(long), ...(n > 1 && { many: 1 }), ...(goatAt(s) === 'field' && { goat: 1 }), ...(ctx.habit > 0 && { habit: 1 }), ...(s.grain < folk(s) * 10 * long && { short: 1 }) });
      return true;
    },
  },
};

const cap = (x: unknown): string => String(x).replace(/^./, (y) => y.toUpperCase());
export const fallowTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  lies: { so: (s) => lies(s), many: 'times that the Field was let lie', say: [
    () => 'Nobody digs today. Somebody has brought a chair to the edge of the Field. By the evening there are five chairs, and an opinion about rain.',
    has('many', (d) => `The Field lies. ${cap(d.n)} of them stand at the edge of it with their hands behind their backs, and watch it do nothing.`),
    (d) => `They have been told to leave the Field alone for ${d.days}, and have asked what they are to do meanwhile. Nobody had thought of that.`,
    has('goat', () => 'Nobody is in the Field but the goat. It has been told, and says that it is not digging. It is eating.'),
    has('habit', () => 'The Field has a day off, out of habit. They have taken it like the weather, and are lying down in it.'),
    has('short', () => 'Nobody digs today. They have looked at the Field, and then into the barn, and then at each other.'),
    from(3, () => 'The Field lies again. Everybody knows by now where their chair is.'),
  ] },
  sits: { many: 'times that nobody got up from the chairs', better: 'fewer', say: [
    (d) => `The Field has been ${d.soil} for ${d.over}, and nobody has got up. The chairs have cushions by now.`,
    (d) => `It has been said so often, in the same words, that they do not hear any more where it stops. They have sat at the edge of the Field for ${d.over} longer than it took.`,
    has('long', () => 'There is a table between the chairs now, and somebody has asked for soup. The Field stands there, black, and waits to be dug.'),
    from(3, (d) => `They have been told the same thing for longer than anybody can remember, and have sat ${d.over} longer over it. They would get up at once if somebody said it otherwise. It would be a change.`),
  ] },
  // Whoever reads it is to find it so.
  lain: { so: (s, d) => soilSay(s.soil) === d.soil, many: 'times that the Field came back', say: [
    (d) => `${cap(d.days)} of nobody, and the Field is ${d.soil}. They would like to know how nobody does it.`,
    (d) => `They have gone back into the Field, and it is ${d.soil}. It had never been that there were too many of them. It was that there was never nobody.`,
    (d) => `The Field is ${d.soil} again, and has let them in. Some of them have wiped their boots first.`,
    has('bare', (d) => `The Field is ${d.soil} again. They could all see that very well from where they sat, with their empty bowls.`),
    from(3, (d) => `${cap(d.days)}, and the Field is ${d.soil}. Somebody has asked whether it would work with people.`),
  ] },
};
