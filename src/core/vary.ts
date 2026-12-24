import { canLeave, isLeave, isOutdated, MIND, nameOf, placeOf, OPS, passes, titleOf } from './habits.ts';
import { sayWord } from './say.ts';
import type { Ctx, DoCard, Habit, HabitDraft, IfCard, Life, Option, Pastime } from './types.ts';

export interface Variant {
  /** What is different, for whoever reads the boredom test. */
  say: string;
  /** The card that is different, the when being 0, or -1 for one that was added. */
  card: number;
  draft: HabitDraft;
}

/** The words of a kind that have been met, but for those that there is no such thing for at present. */
const met = (pastimes: ReadonlyMap<string, Pastime>, life: Life, kind: 'signal' | 'sense') => Object.keys(life.firsts).flatMap((k) => {
  if (!k.startsWith(`${kind}:`)) return [];
  const dot = k.indexOf('.');
  const p = k.slice(kind.length + 1, dot);
  const key = k.slice(dot + 1);
  if (dot < 0 || !life.pastimes[p]) return [];
  const now = pastimes.get(p)?.[`${kind}s`][key]?.now;
  return now && now(life.pastimes[p].s) === undefined ? [] : [{ p, key }];
});

/** Whether two conditions can be true at once, as far as their cards say. */
function agree(a: IfCard, b: IfCard): boolean {
  if (a.p !== b.p || a.key !== b.key) return true;
  if (a.op === 'under' && b.op === 'atLeast') return b.v < a.v;
  if (a.op === 'atLeast' && b.op === 'under') return a.v < b.v;
  if (a.op === 'is' && b.op === 'is') return a.v === b.v;
  return !['is isNot', 'isNot is'].includes(`${a.op} ${b.op}`) || a.v !== b.v;
}
/** Whether all its cards can be true at once, and none of them is there twice. */
export function possible({ ifs, dos }: Pick<HabitDraft, 'ifs' | 'dos'>): boolean {
  for (let i = 1; i < ifs.length; i++) for (let j = 0; j < i; j++) if (!agree(ifs[j]!, ifs[i]!)) return false;
  return dos.length < 2 || new Set(dos.map((d) => JSON.stringify(d))).size === dos.length;
}

/** What a card can wait for and ask about in a life, as things stand. Whoever wants the variants of many habits looks it up only once. */
export const wordsIn = (pastimes: ReadonlyMap<string, Pastime>, life: Life) => ({ signals: met(pastimes, life, 'signal'), senses: met(pastimes, life, 'sense') });

/** What a habit would do if it were called at this moment: nothing, when a card holds it back or there is nobody to do it to. */
export function wouldDo(pastimes: ReadonlyMap<string, Pastime>, life: Life, { ifs, dos }: Pick<HabitDraft, 'ifs' | 'dos'>, ctx: Ctx): DoCard[] {
  const holds = (c: IfCard) => {
    const sense = pastimes.get(c.p)?.senses[c.key];
    return !!sense && !!life.pastimes[c.p] && passes(c, sense.read(life.pastimes[c.p]!.s, ctx));
  };
  if (!ifs.every(holds)) return [];
  return dos.filter((d) => isLeave(d) ? canLeave(d, life) : life.pastimes[d.p] && pastimes.get(d.p)?.deeds[d.key]?.can(life.pastimes[d.p]!.s, d.args, ctx));
}

/** What is so where the other is not. */
const OTHERWISE: Record<IfCard['op'], IfCard['op']> = { atLeast: 'under', under: 'atLeast', is: 'isNot', isNot: 'is' };
/** What is different about a habit that is otherwise like this one, a phrase for each card. */
function differences(pastimes: ReadonlyMap<string, Pastime>, life: Life, old: HabitDraft, now: HabitDraft): string[] {
  const only = <T>(mine: readonly T[], others: readonly T[]) => mine.filter((c) => !others.some((x) => JSON.stringify(x) === JSON.stringify(c)));
  const spec = (c: IfCard) => pastimes.get(c.p)!.senses[c.key]!;
  // A habit that was kept may be about a pastime that has not opened, and there is nothing to choose from there.
  const chosen = (p: string, v: unknown, options?: (s: unknown) => readonly Option[]) => (life.pastimes[p] ? options?.(life.pastimes[p].s).find((o) => o.value === v)?.say : undefined);
  const say = (c: IfCard) => `if ${sayWord({ pastimes }, 'senses', c, life)} ${OPS[c.op]} ${spec(c).show?.(c.v) ?? chosen(c.p, c.v, spec(c).options) ?? c.v}`;
  const [more, less] = [only(now.ifs, old.ifs), only(old.ifs, now.ifs)];
  const deeds = only(now.dos, old.dos).map((is) => {
    const was = old.dos.find((d) => d.p === is.p && d.key === is.key);
    const deed = pastimes.get(is.p)!.deeds[is.key]!;
    const slot = was && deed.slots?.find((x) => is.args[x.name] !== was.args[x.name]);
    return slot ? `or rather ${chosen(is.p, is.args[slot.name], (s) => slot.options(s, true)) ?? deed.called?.(is.args, life.pastimes[is.p]?.s) ?? 'something else'}`
      : `and ${deed.called?.(is.args, life.pastimes[is.p]?.s) || deed.say.replace(/( ?\{\w+\})+/g, ' …')}`;
  });
  return [
    ...(now.when.p === old.when.p && now.when.key === old.when.key ? [] : [`when ${sayWord({ pastimes }, 'signals', now.when, life)}`]),
    ...more.map(say),
    ...deeds,
    // One that asks the same thing with another number has said so already.
    ...less.filter((c) => !more.some((x) => x.p === c.p && x.key === c.key))
      // One that asks nothing any more does it whenever it is called, whatever the other one asks.
      .map((c) => (now.ifs.length === 0 ? 'every time' : `also ${say({ ...c, op: OTHERWISE[c.op] })}`)),
  ].map((x) => x.replace(/[“”‘’]/g, ''));
}

/** What one of the `variants` of a habit is called, to be kept: what the habit is called, and what is different. */
export function nameVariant(pastimes: ReadonlyMap<string, Pastime>, life: Life, old: HabitDraft, { draft }: Pick<Variant, 'draft'>): string {
  const plain = nameOf(pastimes, draft);
  const title = titleOf(pastimes, old);
  if (title === nameOf(pastimes, old) && plain !== title) return plain;
  return [title.replace(/[“”‘’]/g, ''), ...differences(pastimes, life, old, draft).slice(0, 1)].join(', ');
}

/** Tells of each of the `variants` of a habit whether what it is called is taken. Most have one more card, and are called like the habit and then something else: where nothing is, none of those needs to be named. */
export function takenBy(pastimes: ReadonlyMap<string, Pastime>, life: Life, old: HabitDraft, taken: ReadonlySet<string>): (v: Pick<Variant, 'card' | 'draft'>) => boolean {
  const begins = `${titleOf(pastimes, old).replace(/[“”‘’]/g, '')}, `;
  const near = [...taken].some((name) => name.startsWith(begins));
  return (v) => (near || v.card !== -1) && taken.has(nameVariant(pastimes, life, old, v));
}

/** What each habit is called among the others. Of those that would go by the same name, all but the first say what is different about them. */
export function titles(pastimes: ReadonlyMap<string, Pastime>, life: Life): ReadonlyMap<number, string> {
  const { habits } = life;
  const named = new Map<number, string>();
  const first = new Map<string, Habit>();
  const title = new Map(habits.map((h) => [h, isOutdated(pastimes, h, life) ? nameOf(pastimes, h, life) : titleOf(pastimes, h, life)]));
  const taken = new Set([...title.values()].map((x) => x.toLowerCase()));
  // By age, and not by whose turn it is: nobody is called something else for having been moved.
  for (const h of [...habits].sort((a, b) => a.id - b.id)) {
    let name = title.get(h)!;
    const other = first.get(name.toLowerCase());
    if (!other) first.set(name.toLowerCase(), h);
    else {
      const more = differences(pastimes, life, other, h);
      while (taken.has(name.toLowerCase())) name += `, ${more.shift() ?? 'once more'}`;
      taken.add(name.toLowerCase());
    }
    named.set(h.id, name);
  }
  return named;
}

/** Every habit that is like this one but for a single card, in words that have been met, and whose cards can all be true at once. */
export function variants(pastimes: ReadonlyMap<string, Pastime>, life: Life, old: HabitDraft, words = wordsIn(pastimes, life)): Variant[] {
  const all: Variant[] = [];
  const change = (card: number, say: string, to: Partial<HabitDraft>) => {
    const draft = { ...old, ...to };
    if (possible(draft)) all.push({ say, card, draft });
  };
  for (const { p, key } of words.signals)
    if (p === old.when.p && key !== old.when.key) change(0, `when ${p}.${key}`, { when: { p, key } });
  old.ifs.forEach((card, i) => {
    change(i + 1, `without if ${card.p}.${card.key} ${card.op} ${card.v}`, { ifs: old.ifs.filter((_, j) => j !== i) });
    const steps = pastimes.get(card.p)?.senses[card.key]?.steps ?? [];
    const at = steps.indexOf(card.v as number);
    for (const v of [steps[at - 1], steps[at + 1]])
      if (at >= 0 && v !== undefined) change(i + 1, `if ${card.p}.${card.key} ${card.op} ${v}`, { ifs: old.ifs.with(i, { ...card, v }) });
  });
  for (const { p, key } of words.senses) {
    if ((p !== old.when.p && p !== placeOf(old)) || old.ifs.some((c) => c.p === p && c.key === key)) continue;
    const sense = pastimes.get(p)!.senses[key]!;
    const cards: IfCard[] = sense.steps
      ? sense.steps.flatMap((v) => (['atLeast', 'under'] as const).map((op) => ({ p, key, op, v })))
      : (sense.options?.(life.pastimes[p]!.s) ?? []).map(({ value: v }) => ({ p, key, op: 'is' as const, v }));
    for (const card of cards) change(-1, `if ${p}.${key} ${card.op} ${card.v}`, { ifs: [...old.ifs, card] });
  }
  old.dos.forEach((card, i) => {
    if (!life.pastimes[card.p] && card.p !== MIND) return;
    for (const slot of pastimes.get(card.p)?.deeds[card.key]?.slots ?? [])
      for (const { value } of slot.options(life.pastimes[card.p]?.s, true))
        if (value !== card.args[slot.name])
          change(old.ifs.length + i + 1, `${card.key} with ${slot.name}=${value}`, { dos: old.dos.with(i, { ...card, args: { ...card.args, [slot.name]: value } }) });
  });
  return all;
}
