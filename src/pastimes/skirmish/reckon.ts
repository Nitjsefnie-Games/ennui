import { passes } from '../../core/habits.ts';
import type { Ctx, Life } from '../../core/types.ts';
import { against, BUSY, certain, clanOf, same, shape, skirmish, worked, type Past, type Skirmish, type Spot } from './rules.ts';

const mine = (p: string) => p === 'skirmish';
/** What changes how ours stand, and asks nothing of the life around it. */
const MOVES = new Set(['stand', 'place', 'tell', 'same', 'flip', 'rest']);
/** What is signalled before a visit begins, in that order. */
const BEFORE = ['quiet', 'like', 'edge'];
/** The habits that have their say before a visit begins. */
export const asked = (life: Life) => life.habits.filter((h) => h.on && mine(h.when.p) && BEFORE.includes(h.when.key));

/**
 * How ours would stand if this band came again as it did the last time and every habit had had its say, or nothing where that hangs on something elsewhere. Where no habit would change anything it is how they stand.
 * `calm`: whether nobody comes for long enough before that for a habit to notice.
 * shortcut: no rule of a whole life is asked whether a habit may, ask the core once a pastime can live a moment beside its own.
 */
function answered(life: Life, past: Past, calm: boolean): Pick<Skirmish, 'line' | 'people'> | undefined {
  const real = life.pastimes.skirmish!.s as Skirmish;
  const all = asked(life);
  if (!all.some((h) => h.dos.some((d) => mine(d.p) && MOVES.has(d.key)))) return real;
  const s = structuredClone(real);
  Object.assign(s, { hand: -BUSY, dark: false });
  delete s.plan;
  // What yours would like is nothing that a habit goes by.
  delete s.wishes;
  // What a card does here asks for nothing but whose doing it is. Whatever it would tell or teach stays unsaid.
  const ctx = { habit: 1, now: life.now, here: life.now, folded: life.pastimes.skirmish!.folded, looked: false, first: () => false, tell: () => undefined, signal: () => undefined, send: () => undefined, world: (_: string, otherwise: unknown) => otherwise } as unknown as Ctx;
  /** Whether it can be known what they do. */
  const hear = (key: string): boolean => {
    for (const { ifs, dos } of all.filter((h) => h.when.key === key)) {
      if (!dos.some((d) => mine(d.p) && (MOVES.has(d.key) || d.key === 'come'))) continue;
      if (!ifs.every((c) => mine(c.p))) return false;
      if (!ifs.every((c) => passes(c, skirmish.senses[c.key]!.read(s, ctx)))) continue;
      for (const { p, key: deed, args } of dos) {
        if (!mine(p)) continue;
        // From then on it is too late for anybody to stand elsewhere.
        if (deed === 'come' && s.phase === 'edge') {
          s.phase = 'fight';
          return true;
        }
        if (MOVES.has(deed) && skirmish.deeds[deed]!.can(s, args, ctx)) skirmish.deeds[deed]!.act(s, args, ctx);
      }
    }
    return true;
  };
  if (calm && s.phase === 'quiet' && !hear('quiet')) return undefined;
  Object.assign(s, { banner: past.banner, phase: 'edge' });
  const clan = clanOf(s, past.banner)!;
  [clan.line, clan.was] = [structuredClone(past.theirs), shape(past.theirs)];
  if (past.banner === 'match' && !hear('like')) return undefined;
  return s.phase === 'edge' && !hear('edge') ? undefined : s;
}

export interface Would {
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
  return { holds: kept(after), by: same(after.line, s.line) && after.people.every((p, i) => p.rested === s.people[i]!.rested) ? '' : 'habit', sure };
}

/** What there is to add where somebody works out how that visit would have gone: that it is not how they are going to stand. */
export function unless(life: Life, past: Past): string {
  const { holds, by } = would(life, past);
  return by === '' ? '' : by === 'unsure' ? ' Unless a habit of yours puts them elsewhere.' : by === 'hand' ? ' But you had worked out something else for these, and that is how they will stand.'
    : holds ? ' Your habits have a way of their own, and that is enough as well.' : ' But your habits will have them stand otherwise.';
}
