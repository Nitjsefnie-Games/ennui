import type { HabitDraft, IfCard, Life, Pastime } from './types.ts';

export interface Variant {
  /** What is different, for whoever reads the boredom test. */
  say: string;
  /** The card that is different, the when being 0, or -1 for one that was added. */
  card: number;
  draft: HabitDraft;
}

const met = (life: Life, kind: string) => Object.keys(life.firsts).flatMap((k) => {
  if (!k.startsWith(`${kind}:`)) return [];
  const dot = k.indexOf('.');
  const p = k.slice(kind.length + 1, dot);
  return dot < 0 || !life.pastimes[p] ? [] : [{ p, key: k.slice(dot + 1) }];
});

/** Every habit that is like this one but for a single card, in words that have been met. */
export function variants(pastimes: ReadonlyMap<string, Pastime>, life: Life, old: HabitDraft): Variant[] {
  const all: Variant[] = [];
  const change = (card: number, say: string, to: Partial<HabitDraft>) => { all.push({ say, card, draft: { ...old, ...to } }); };
  for (const { p, key } of met(life, 'signal'))
    if (p === old.when.p && key !== old.when.key) change(0, `when ${p}.${key}`, { when: { p, key } });
  old.ifs.forEach((card, i) => {
    change(i + 1, `without if ${card.p}.${card.key} ${card.op} ${card.v}`, { ifs: old.ifs.filter((_, j) => j !== i) });
    const steps = pastimes.get(card.p)?.senses[card.key]?.steps ?? [];
    const at = steps.indexOf(card.v as number);
    for (const v of [steps[at - 1], steps[at + 1]])
      if (at >= 0 && v !== undefined) change(i + 1, `if ${card.p}.${card.key} ${card.op} ${v}`, { ifs: old.ifs.with(i, { ...card, v }) });
  });
  for (const { p, key } of met(life, 'sense')) {
    if ((p !== old.when.p && p !== old.dos[0]!.p) || old.ifs.some((c) => c.p === p && c.key === key)) continue;
    const sense = pastimes.get(p)!.senses[key]!;
    const cards: IfCard[] = sense.steps
      ? sense.steps.flatMap((v) => (['atLeast', 'under'] as const).map((op) => ({ p, key, op, v })))
      : (sense.options?.(life.pastimes[p]!.s) ?? []).map(({ value: v }) => ({ p, key, op: 'is' as const, v }));
    for (const card of cards) change(-1, `if ${p}.${key} ${card.op} ${card.v}`, { ifs: [...old.ifs, card] });
  }
  old.dos.forEach((card, i) => {
    if (!life.pastimes[card.p]) return;
    for (const slot of pastimes.get(card.p)?.deeds[card.key]?.slots ?? [])
      for (const { value } of slot.options(life.pastimes[card.p]!.s, true))
        if (value !== card.args[slot.name])
          change(old.ifs.length + i + 1, `${card.key} with ${slot.name}=${value}`, { dos: old.dos.with(i, { ...card, args: { ...card.args, [slot.name]: value } }) });
  });
  return all;
}
