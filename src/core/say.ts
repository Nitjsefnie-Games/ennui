import { OPS } from './habits.ts';
import type { DoCard, IfCard, Life, Pastime, WhenCard } from './types.ts';

/** The words of a card are those of the pastime that it is about. */
interface Known {
  readonly pastimes: ReadonlyMap<string, Pastime>;
}

/** What a signal or a sense is called: in the words of this `life`, where it has any of its own. */
export function sayWord({ pastimes }: Known, kind: 'signals' | 'senses', c: WhenCard, life?: Pick<Life, 'pastimes'>): string | undefined {
  const spec = pastimes.get(c.p)?.[kind][c.key];
  const s = life?.pastimes[c.p]?.s;
  return (s === undefined ? undefined : spec?.now?.(s)) ?? spec?.say;
}

export const sayWhen = (game: Known, c: WhenCard, life?: Life): string =>
  `When ${sayWord(game, 'signals', c, life) ?? 'something forgotten happens'}`;

/** What stands for something that nobody has chosen yet. */
const GAP = '…';
export function sayValue(game: Known, c: IfCard): string {
  const sense = game.pastimes.get(c.p)?.senses[c.key];
  return (sense?.show?.(c.v) ?? String(c.v)) || GAP;
}

/** What a card saw, which may lie between the values it can be held against, where the words are only for those. */
export function saySeen(game: Known, c: IfCard): string {
  const { steps, show } = game.pastimes.get(c.p)?.senses[c.key] ?? {};
  if (!steps || !show || typeof c.v !== 'number' || show(c.v) !== String(c.v)) return sayValue(game, c);
  const step = steps.findLast((x) => x <= Number(c.v));
  return step === undefined ? `not even ${show(steps[0]!)}` : show(step);
}

export const sayIf = (game: Known, c: IfCard, life?: Life): string =>
  `if ${sayWord(game, 'senses', c, life) ?? 'something forgotten'} ${OPS[c.op]} ${sayValue(game, c)}`;

/** What a deed is called by itself, which it knows also for a choice that is not among those there are. */
function sayCalled(game: Known, c: DoCard, state: unknown): string | undefined {
  const called = game.pastimes.get(c.p)?.deeds[c.key]?.called?.(c.args, state);
  // It was not made for what no card has ever said.
  return called && !/undefined|@/.test(called) ? called.charAt(0).toLowerCase() + called.slice(1) : undefined;
}

/** The same without what stands around this choice on its card: “at the Hill, to read when winter comes”. */
function calledAlone(game: Known, c: DoCard, name: string, state: unknown): string | undefined {
  const [called, deed] = [sayCalled(game, c, state), game.pastimes.get(c.p)?.deeds[c.key]];
  if (!called || !deed) return called;
  const words = (text: string) => text.replace(/\{(\w+)\}/g, (all, other: string) => (state !== undefined && deed.slots?.find((s) => s.name === other)?.options(state, true).find((o) => o.value === c.args[other])?.say) || all);
  const [before = '', after = ''] = deed.say.split(`{${name}}`).map(words);
  // Not every deed is called by all that stands on its card, so each side goes by itself.
  const from = called.startsWith(before) ? before.length : 0;
  const mine = called.slice(from, called.endsWith(after) && after.length < called.length - from ? called.length - after.length : undefined);
  return mine || called;
}

/** One choice on a card, in words, also when it is not among those there are. `state` is undefined where the pastime has not opened. */
export function sayChoice(game: Known, c: DoCard, name: string, state: unknown, forHabit = true): string {
  const slot = state === undefined ? undefined : game.pastimes.get(c.p)?.deeds[c.key]?.slots?.find((s) => s.name === name);
  return slot?.options(state, forHabit).find((o) => o.value === c.args[name])?.say ?? (c.args[name] === '' ? GAP : calledAlone(game, c, name, state)) ?? (name.startsWith('who') ? 'somebody who is not here' : 'something that is not here');
}

export function sayDo(game: Known, c: DoCard, state: unknown, forHabit = true): string {
  const deed = game.pastimes.get(c.p)?.deeds[c.key];
  if (!deed) return 'do something forgotten';
  const known = (name: string) => state !== undefined && deed.slots?.find((s) => s.name === name)?.options(state, forHabit).some((o) => o.value === c.args[name]);
  if (deed.slots?.some((s) => !known(s.name))) {
    const called = sayCalled(game, c, state);
    if (called) return called;
  }
  return deed.say.replace(/\{(\w+)\}/g, (_, name: string) => sayChoice(game, c, name, state, forHabit));
}
