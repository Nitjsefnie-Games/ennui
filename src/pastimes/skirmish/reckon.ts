import { passes } from '../../core/habits.ts';
import type { Ctx, Habit, Life } from '../../core/types.ts';
import { against, BUSY, certain, clanOf, same, shape, skirmish, worked, type Past, type Skirmish, type Spot } from './rules.ts';

const mine = (p: string) => p === 'skirmish';
/** What changes how ours stand, and asks nothing of the life around it. */
const MOVES = new Set(['stand', 'place', 'tell', 'same', 'flip', 'rest']);
/** What is signalled before a visit begins, in that order. */
const BEFORE = ['quiet', 'like', 'edge'];
/** How many have a say in how everybody is to stand, and who has the last word. */
interface Say {
  who?: Habit | undefined;
  many: number;
}
/** The habits that have their say before a visit begins. */
export const asked = (life: Life) => life.habits.filter((h) => h.on && mine(h.when.p) && BEFORE.includes(h.when.key));

/**
 * How ours would stand if this band came again as it did the last time and every habit had had its say, or nothing where that hangs on something elsewhere. Where no habit would change anything it is how they stand.
 * `calm`: whether nobody comes for long enough before that for a habit to notice.
 * shortcut: no rule of a whole life is asked whether a habit may, ask the core once a pastime can live a moment beside its own.
 */
function answered(life: Life, past: Past, calm: boolean): (Pick<Skirmish, 'line' | 'people'> & Say) | undefined {
  const real = life.pastimes.skirmish!.s as Skirmish;
  const all = asked(life);
  if (!all.some((h) => h.dos.some((d) => mine(d.p) && MOVES.has(d.key)))) return { line: real.line, people: real.people, many: 0 };
  const s = structuredClone(real);
  /** Those who have told anybody anything, in their order. */
  const said = new Set<Habit>();
  Object.assign(s, { hand: -BUSY, dark: false, asks: false });
  s.plan = null;
  // What yours would like is nothing that a habit goes by.
  s.wishes = null;
  // What a card does here asks for nothing but whose doing it is. Whatever it would tell or teach stays unsaid.
  const ctx = { habit: 1, now: life.now, here: life.now, folded: life.pastimes.skirmish!.folded, looked: false, first: () => false, tell: () => undefined, signal: () => undefined, send: () => undefined, world: (_: string, otherwise: unknown) => otherwise } as unknown as Ctx;
  /** Whether it can be known what they do. */
  const hear = (key: string): boolean => {
    for (const h of all.filter((x) => x.when.key === key)) {
      const { ifs, dos } = h;
      if (!dos.some((d) => mine(d.p) && MOVES.has(d.key))) continue;
      if (!ifs.every((c) => mine(c.p))) return false;
      if (!ifs.every((c) => passes(c, skirmish.senses[c.key]!.read(s, ctx)))) continue;
      for (const { p, key: deed, args } of dos) {
        if (!mine(p)) continue;
        if (!MOVES.has(deed) || !skirmish.deeds[deed]!.can(s, args, ctx)) continue;
        skirmish.deeds[deed]!.act(s, args, ctx);
        said.delete(h);
        said.add(h);
      }
    }
    return true;
  };
  if (calm && s.phase === 'quiet' && !hear('quiet')) return undefined;
  Object.assign(s, { banner: past.banner, phase: 'edge' });
  const clan = clanOf(s, past.banner)!;
  [clan.line, clan.was] = [structuredClone(past.theirs), shape(past.theirs)];
  if (past.banner === 'match' && !hear('like')) return undefined;
  return hear('edge') ? { line: s.line, people: s.people, who: [...said].at(-1), many: said.size } : undefined;
}

export interface Would extends Partial<Say> {
  /** Whether this visit would come to nothing if it came once more. Where that is `unsure` it goes by how they stand now. */
  holds: boolean;
  /** Who has them stand otherwise than they do now. `unsure`: a habit may, and what it does hangs on something that nobody can know yet. */
  by: '' | 'hand' | 'habit' | 'unsure';
  /** Whether they are going to come just so. Whoever went home thinks of something first, and what comes of that nobody knows. */
  sure: boolean;
}
export function would(life: Life, past: Past): Would {
  const s = life.pastimes.skirmish!.s as Skirmish;
  const sure = certain(s, clanOf(s, past.banner)!);
  const by = (line: readonly Spot[], who: Would['by']): Would => ({ holds: against(s, past, line), by: same(line, s.line) ? '' : who, sure });
  // At the other light no habit is asked how anybody is to stand.
  if (past.far) return by(s.line, '');
  const hand = worked(s, past.banner);
  if (hand) return by(hand, 'hand');
  // For as long as a hand is at it no habit has a say, and whoever lets them come does not wait for one. What would be enough as it is and was not worked out can still be undone by a habit.
  if (life.now < s.hand + BUSY && !against(s, past)) return by(s.line, '');
  const after = answered(life, past, true);
  // Whether it is quiet for long enough is anybody's guess until it has been.
  const at = s.phase === 'quiet' && !s.noticed ? answered(life, past, false) : after;
  const kept = ({ line, people }: Pick<Skirmish, 'line' | 'people'>) => against({ ...s, people: [...people] }, past, line);
  if (!after || !at || kept(after) !== kept(at)) return { holds: against(s, past), by: 'unsure', sure };
  return { who: after.who, many: after.many, holds: kept(after), by: same(after.line, s.line) && after.people.every((p, i) => p.rested === s.people[i]!.rested) ? '' : 'habit', sure };
}

const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** Which of several habits has the last word when this band comes: whether that is enough can be seen on its flag. Nothing where there is only one, or where a hand has worked it out. */
export function lastWord(life: Life, past: Past): string {
  const s = life.pastimes.skirmish!.s as Skirmish;
  const after = past.far || worked(s, past.banner) ? undefined : answered(life, past, true);
  if (!after?.who || after.many < 2) return '';
  return `“${after.who.name}” has the last word of ${NUMBER[after.many] ?? after.many}.`;
}
/** What there is to add where somebody works out how that visit would have gone: that it is not how they are going to stand. */
export function unless(life: Life, past: Past): string {
  const { holds, by, who, many = 0 } = would(life, past);
  // Where several have had their say it is the last of them that counts.
  if (by === 'habit' && who && many > 1) return ` But ${NUMBER[many] ?? many} of your habits have them stand otherwise. “${who.name}” has the last word${holds ? ', and that is enough as well' : ''}.`;
  return by === '' ? '' : by === 'unsure' ? ' Unless a habit of yours puts them elsewhere.' : by === 'hand' ? ' But you had worked out something else for these, and that is how they will stand.'
    : holds ? ' Your habits have a way of their own, and that is enough as well.' : ' But your habits will have them stand otherwise.';
}
