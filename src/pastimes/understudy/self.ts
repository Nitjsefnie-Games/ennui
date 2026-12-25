import type { Ctx, Habit, SenseSpec, Tick } from '../../core/types.ts';

/** What a card can ask about the habit that it is on: they have asked the player's cards that, next door, and whoever has thought something out there may take one of those questions home. */

/** When each habit that asks about it last did something, and how often it had by then: a habit remembers only the last few times that it was called. */
export type Lately = Readonly<Record<number, { done: number; at: Tick }>>;
interface Has { lately?: Lately }

const mine = (ctx: Ctx): Habit | undefined => ctx.habits.find((h) => h.id === ctx.habit);
/** What is read where no habit asks. It is about whichever will, like whoever a habit is called about, and so has no moment and no number. */
const nobody = (ctx: Ctx): string => ctx.subject && '';
/** The times that it was asked before this one, the latest first. Whoever was told to leave it be was not asked. */
const before = (h: Habit) => h.calls.slice(0, -1).reverse().filter((c) => c.by === undefined && !c.asked);

/** How often in a row it has said no. */
function noes(ctx: Ctx): number | string {
  const h = mine(ctx);
  if (!h) return nobody(ctx);
  const all = before(h);
  const yes = all.findIndex((c) => c.card === 0 || c.card > h.ifs.length);
  return yes < 0 ? all.length : yes;
}
/** Minutes since it last did something. */
function since(s: Has, ctx: Ctx): number | string {
  const h = mine(ctx);
  if (!h) return nobody(ctx);
  const last = s.lately?.[h.id];
  // What it has done since that was last written down was a moment ago.
  if (last && last.done !== h.done) return 0;
  const at = Math.max(before(h).find((c) => c.card === 0)?.at ?? h.made, last?.at ?? 0);
  return Math.floor((ctx.now - at) / 60);
}
/** Whether the one that was asked about the same right before it has done anything about it. */
function next(ctx: Ctx): string {
  const h = mine(ctx);
  if (!h) return nobody(ctx);
  const other = ctx.habits.slice(0, ctx.habits.indexOf(h)).findLast((x) => x.on && x.when.p === h.when.p && x.when.key === h.when.key);
  const last = other?.calls.at(-1);
  return last && last.at === ctx.now && last.card === 0 && last.by === undefined ? 'something' : 'nothing';
}

const often = (n: number): string => (n === 0 ? 'never' : n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
export const selfSenses = {
  noes: { say: 'how often it has said no', means: 'How often in a row this habit has said no by now, whichever card did. Once it says yes it begins again.', read: (_, ctx) => noes(ctx), steps: [1, 2, 3, 4], show: (v) => often(Number(v)) },
  since: { say: 'the time since it last did anything', means: 'Of this habit itself, whatever the others have done meanwhile.', read: since, steps: [2, 5, 15, 60, 180], show: (v) => (Number(v) >= 60 ? `${Math.floor(Number(v) / 60)} hour${Number(v) < 120 ? '' : 's'}` : `${v} minute${v === 1 ? '' : 's'}`) },
  next: { say: 'what the one before it did', means: 'The habit that waits for the same, and is asked right before this one.', read: (_, ctx) => next(ctx), options: () => [{ value: 'nothing', say: 'nothing' }, { value: 'something', say: 'something' }] },
} satisfies Readonly<Record<string, SenseSpec<Has>>>;
export type Question = keyof typeof selfSenses;
export const QUESTIONS = Object.keys(selfSenses) as Question[];
/** How they ask it, and what it is good for at home. */
export const ASKED: Readonly<Record<Question, readonly [ask: string, use: string]>> = {
  noes: ['“How often have you said no by now?”', 'So a habit can do something every other time only, or every fifth.'],
  since: ['“When did you last do anything?”', 'So a habit can do something once in five minutes at most, or once an hour.'],
  next: ['“And the one before you, what has that one done?”', 'So a habit can do something only where the one before it has done nothing.'],
};
/** So many questions may still be chosen, and which have been. */
export interface Brought { owed: number; had: Question[] }
export const left = (b: Brought | undefined): Question[] => QUESTIONS.filter((q) => !b?.had.includes(q));
/** A hand has thought something out, and there is a question for it, as long as there are any. */
export const earns = (b: Brought = { owed: 0, had: [] }): Brought => ({ ...b, owed: Math.min(b.owed + 1, left(b).length) });

/** Writes down when each habit that asks about it has last done anything. */
export function writesDown(s: Has, ctx: Ctx): void {
  const ask = ctx.habits.filter((h) => h.on && h.ifs.some((c) => c.p === 'understudy' && c.key === 'since'));
  if (ask.length === 0) {
    if (s.lately) delete s.lately;
    return;
  }
  s.lately = Object.fromEntries(ask.map((h) => { const was = s.lately?.[h.id]; return [h.id, was?.done === h.done ? was : { done: h.done, at: was ? ctx.now : h.calls.findLast((c) => c.card === 0)?.at ?? h.made }]; }));
}
