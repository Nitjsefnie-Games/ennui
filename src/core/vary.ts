import { canLeave, isLeave, isOutdated, MIND, nameOf, placeOf, OPS, passes, titleOf } from './habits.ts';
import { sayDo, sayWord } from './say.ts';
import type { Ctx, DoCard, Habit, HabitDraft, IfCard, Life, Option, Pastime, WhenCard } from './types.ts';

export interface Variant {
  /** What is different, for whoever reads the boredom test. */
  say: string;
  /** The card that is different, the when being 0, or -1 for one that was added. */
  card: number;
  draft: HabitDraft;
}

type Words = Record<'signal' | 'sense', WhenCard[]>;
/** What each name in `firsts` is a word of, if it is one. */
const words = new Map<string, readonly [kind: keyof Words, word: WhenCard] | undefined>();
/** The words among all that has been met, by how much that was (`wonder`): it is a list of a thousand things that hardly ever gets longer, and is asked for with every child that a habit thinks of. */
const listed = new WeakMap<Life['firsts'], Words & { wonder: number }>();
function wordsOf({ firsts, wonder }: Life): Words {
  const known = listed.get(firsts);
  if (known?.wonder === wonder) return known;
  const all: Words & { wonder: number } = { wonder, signal: [], sense: [] };
  for (const name of Object.keys(firsts)) {
    if (!words.has(name)) {
      const [, kind, p, key] = /^(signal|sense):([^.]*)\.(.*)$/s.exec(name) ?? [];
      words.set(name, kind ? [kind as keyof Words, { p: p!, key: key! }] : undefined);
    }
    const word = words.get(name);
    if (word) all[word[0]].push(word[1]);
  }
  listed.set(firsts, all);
  return all;
}
/** The words of a kind that have been met, but for those that there is no such thing for at present. */
const met = (pastimes: ReadonlyMap<string, Pastime>, life: Life, kind: 'signal' | 'sense') => wordsOf(life)[kind].filter(({ p, key }) => {
  if (!life.pastimes[p]) return false;
  const now = pastimes.get(p)?.[`${kind}s`][key]?.now;
  return !now || now(life.pastimes[p].s) !== undefined;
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
/** What a name says to be told from another one: something after it, or all of the deed in its place, where the name had left out just what is different. */
type Difference = { add: string } | { whole: string };
/** Without the marks round what is quoted in it. The one in the middle of a word, or alone, is no such mark. */
export const unquoted = (text: string): string => text.replace(/[“”]/g, '').replace(/‘((?:[^‘’]|(?<=\p{L})’(?=\p{L}))*)’/gu, '$1');
/** What is different about a habit that is otherwise like this one, one for each card. `isPlain` says that nobody has given it another name than that of what it does: whoever asks knows that, and to find it out takes long. */
function differences(pastimes: ReadonlyMap<string, Pastime>, life: Life, old: HabitDraft, now: HabitDraft, isPlain: boolean): Difference[] {
  const only = <T>(mine: readonly T[], others: readonly T[]) => mine.filter((c) => !others.some((x) => JSON.stringify(x) === JSON.stringify(c)));
  const spec = (c: IfCard) => pastimes.get(c.p)!.senses[c.key]!;
  // A habit that was kept may be about a pastime that has not opened, and there is nothing to choose from there.
  const chosen = (p: string, v: unknown, options?: (s: unknown) => readonly Option[]) => (life.pastimes[p] ? options?.(life.pastimes[p].s).find((o) => o.value === v)?.say : undefined);
  const say = (c: IfCard) => `if ${sayWord({ pastimes }, 'senses', c, life)} ${OPS[c.op]} ${spec(c).show?.(c.v) ?? chosen(c.p, c.v, spec(c).options) ?? c.v}`;
  const [more, less] = [only(now.ifs, old.ifs), only(old.ifs, now.ifs)];
  const add = (all: readonly string[]): Difference[] => all.map((x) => ({ add: unquoted(x) }));
  const deeds = only(now.dos, old.dos).map((is): Difference => {
    const was = old.dos.find((d) => d.p === is.p && d.key === is.key);
    const deed = pastimes.get(is.p)!.deeds[is.key]!;
    if (!was) return { add: unquoted(`and ${deed.called?.(is.args, life.pastimes[is.p]?.s) || deed.say.replace(/( ?\{\w+\})+/g, ' …')}`) };
    const whole = unquoted(sayDo({ pastimes }, is, life.pastimes[is.p]?.s));
    // Only what it is named after can stand in the place of its name.
    return is === now.dos[0] && isPlain ? { whole: whole.charAt(0).toUpperCase() + whole.slice(1) } : { add: `but ${whole}` };
  });
  return [
    ...add(now.when.p === old.when.p && now.when.key === old.when.key ? [] : [`when ${sayWord({ pastimes }, 'signals', now.when, life)}`]),
    ...add(more.map(say)),
    ...deeds,
    // One that asks the same thing with another number has said so already.
    ...add(less.filter((c) => !more.some((x) => x.p === c.p && x.key === c.key))
      // One that asks nothing any more does it whenever it is called, whatever the other one asks.
      .map((c) => (now.ifs.length === 0 ? 'every time' : `also ${say({ ...c, op: OTHERWISE[c.op] })}`))),
  ];
}
/** A name with what is different: `title` is what it began with. */
const told = (name: string, title: string, x: Difference): string => ('whole' in x ? x.whole + name.slice(title.length) : `${name}, ${x.add}`);
/** Those that are the same in every word are counted. */
const AGAIN = ['', '', 'the same again', 'the same a third time', 'the same a fourth time'];

/** What one of the `variants` of a habit is called, to be kept: what the habit is called, and what is different. */
export const nameVariant = (pastimes: ReadonlyMap<string, Pastime>, life: Life, old: HabitDraft, v: Pick<Variant, 'draft'>): string => namesVariants(pastimes, life, old)(v);
/** The same for whoever asks about many of them: what the habit itself is called is put together once. */
function namesVariants(pastimes: ReadonlyMap<string, Pastime>, life: Life, old: HabitDraft): (v: Pick<Variant, 'draft'>) => string {
  const title = titleOf(pastimes, old);
  const isPlain = title === nameOf(pastimes, old);
  return ({ draft }) => {
    const plain = isPlain && nameOf(pastimes, draft);
    if (plain !== false && plain !== title) return plain;
    const [first] = differences(pastimes, life, old, draft, isPlain);
    return first ? told(unquoted(title), unquoted(title), first) : unquoted(title);
  };
}

/** Tells of each of the `variants` of a habit whether what it is called is taken. Most have one more card, and are called like the habit and then something else: where nothing is, none of those needs to be named. */
export function takenBy(pastimes: ReadonlyMap<string, Pastime>, life: Life, old: HabitDraft, taken: ReadonlySet<string>): (v: Pick<Variant, 'card' | 'draft'>) => boolean {
  const begins = `${unquoted(titleOf(pastimes, old))}, `;
  const [near, name] = [[...taken].some((x) => x.startsWith(begins)), namesVariants(pastimes, life, old)];
  return (v) => (near || v.card !== -1) && taken.has(name(v));
}

/** What each habit is called among the others. Those that would go by the same name say what is different about them, the first of them as well: whoever reads only that one's has to see that there is another. */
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
      const isPlain = name === nameOf(pastimes, h, life);
      const apart = (from: Habit, x: Habit) => differences(pastimes, life, from, x, isPlain).reduce((n, d) => (taken.has(n.toLowerCase()) ? told(n, title.get(x)!, d) : n), title.get(x)!);
      name = apart(other, h);
      const old = named.get(other.id) === title.get(other) ? apart(h, other) : title.get(other)!;
      if (!taken.has(old.toLowerCase())) {
        named.set(other.id, old);
        taken.add(old.toLowerCase());
      }
      const same = name;
      for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${same}, ${AGAIN[n] ?? `the same, number ${n}`}`;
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
