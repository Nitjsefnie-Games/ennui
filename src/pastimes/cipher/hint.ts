import type { Ctx } from '../../core/types.ts';
import type { Hint } from '../hint.ts';
import { inTheWay, isWornOut, PLACES } from './below.ts';
import { chiselled, DEAREST, office } from './chisel.ts';
import { reading, type Cipher, type Entry } from './rules.ts';
import { canLay } from './coined.ts';
import { wants } from './longing.ts';
import { allOf } from './plots.ts';
import { clause, isIdea, isJoined, isThing, partsOf, readAs, wordsOf, type Clause, type Sign, type Thing, type Word } from './tongue.ts';
import { isBody, lit, twin, apply, up, well, YARD } from './yard.ts';

/**
 * For the boredom test and the tests: somebody who works out what every sign means, and who is named first, from nothing
 * but what has been said and what was seen to come of it. The order in which to say things they copy from the stones, and what
 * whoever is small mixes up they are told.
 */

/** The words in what was seen to happen, if all of it was seen. */
function shown(e: Entry): Word[] | undefined {
  if (e.out.some((o) => o.r === 'absent' || o.r === 'told')) return undefined;
  const of = (c: Clause) => [c.w, c.d, c.o, c.not && 'not', c.many && 'many'].filter(Boolean) as Word[];
  const all = [...(e.when ? [...of(e.when), 'then' as const] : []), ...e.out.flatMap(of)];
  return all.length === e.row.length ? all : undefined;
}

/** What each sign can still mean. */
export function workOut(book: readonly Entry[]): Map<Sign, Word[]> {
  const can = new Map<Sign, Word[]>();
  const facts = book.flatMap((e) => {
    const words = shown(e);
    return words ? [{ row: e.row, words }] : [];
  });
  for (const { row, words } of facts) for (const x of row) can.set(x, (can.get(x) ?? words).filter((w) => words.includes(w)));
  for (let changed = true; changed;) {
    changed = false;
    for (const [x, words] of can) if (words.length === 1) for (const [y, others] of can)
      if (y !== x && others.includes(words[0]!)) {
        can.set(y, others.filter((w) => w !== words[0]));
        changed = true;
      }
  }
  return can;
}
/** Whether whoever does it is named before whoever it is done to, if that has been seen. */
export function whoIsFirst(book: readonly Entry[], can: ReadonlyMap<Sign, readonly Word[]>): 'doer' | 'done' | undefined {
  for (const e of book) {
    for (const o of e.when ? [] : e.out) {
      if (o.r !== 'did' || !isThing(o.w as Word) || !isThing(o.o as Word)) continue;
      const at = (w: string) => e.row.flatMap((x, i) => (can.get(x)?.length === 1 && can.get(x)![0] === w ? [i] : []));
      const [who, whom] = [at(o.w), at(o.o)];
      if (who.length === 0 || whom.length === 0) continue;
      if (Math.max(...who) < Math.min(...whom)) return 'doer';
      if (Math.min(...who) > Math.max(...whom)) return 'done';
    }
  }
  return undefined;
}

type Move = ReturnType<Hint<Cipher>['play']>;
const ANSWER: Record<string, Clause[]> = {
  dark: [clause('fire'), clause('fire', 'come'), clause('', 'come')],
  flood: [clause('water', 'shrink'), clause('water', 'go')], gale: [clause('wind', 'sleep'), clause('wind', 'go')],
  blaze: [clause('fire', 'shrink')], stalk: [clause('bird', 'rise'), clause('cat', 'sleep')],
  bird: [clause('bird', 'shrink')], still: [clause('', 'sing'), clause('', 'come')], cat: [clause('cat', 'fall')], fires: [clause('fire', 'eat', 'fire')],
  moon: [clause('moon', 'rise')], tree: [clause('tree', 'fall')], water: [clause('water', 'go')], cry: [clause('moon', 'come')], quiet: [clause('stone', 'come')],
};

function speak(s: Cipher, all: readonly Clause[], ctx: Ctx): Move {
  // Not the same words as the last time, if there are others.
  for (let i = 0; i < all.length; i++) {
    const row = wordsOf(all[(i + ctx.roll(1, 2)) % all.length]!, s.tongue).map((w) => s.signs.find((x) => readAs(s.gloss, x) === w));
    if (row.every((x) => x !== undefined)) return { key: 'speak', args: { who: `=${row.join(' ')}`, does: 'name', whom: 'none' } };
  }
  return undefined;
}

/** A line of their own: that the fire is not to sleep, or that it is to come back each time, with whoever is awake just then to see to it. */
function carves(s: Cipher, ctx: Ctx): Move {
  if (!s.cut.smooth) return ctx.ennui >= DEAREST ? { key: 'smooth', args: { what: 'line' } } : undefined;
  if (!lit(s.yard)) return undefined;
  const n = s.cut.row.length;
  const words: Word[] = s.cut.open % 2 === 0 ? wordsOf(clause('fire', 'sleep', '', { not: true }), s.tongue) : [...wordsOf(clause('fire', 'sleep'), s.tongue), 'then', ...wordsOf(clause('fire', 'come'), s.tongue)];
  const word = n === 0 ? YARD.find((w) => w !== 'fire' && w !== 'wind' && up(s.yard, w)) : words[n - 1];
  if (!word) return n > 1 ? { key: 'down', args: { what: 'line' } } : undefined;
  const sign = s.signs.find((x) => s.gloss[x] === word);
  return sign ? { key: 'cut', args: { sign } } : undefined;
}

/** Down through the floor, by what the page says is in the way: something large from high up, then something that gives light, then themselves, and smaller if they do not fit. Down there they have six of their habits cut. */
function falls(s: Cipher, ctx: Ctx): Move {
  const { below, yard, nails } = s;
  if (below.down) {
    const next = below.lines.length < PLACES ? below.pile.find((id) => !below.lines.some((x) => x.id === id) && ctx.habits.some((h) => h.id === id)) : undefined;
    return next === undefined ? { key: 'climb' } : { key: 'carve', args: { habit: `h${next}` } };
  }
  if (below.been > 0) return undefined;
  // Whatever hangs on a nail may forbid any of it.
  if (nails.length > 0) return { key: 'off', args: { nail: String(nails[0]!.id) } };
  const { moon, fire } = yard;
  const way = below.ear ? inTheWay(s, ctx.now) : '';
  if (way === 'whole') return speak(s, [moon.n === 0 ? clause('moon', 'come') : moon.big < 2 ? clause('moon', 'grow') : moon.up ? clause('moon', 'fall') : clause('moon', 'rise')], ctx);
  if (way === 'dark') return speak(s, [fire.n === 0 ? clause('fire', 'come') : fire.awake ? clause('fire', 'fall') : clause('fire')], ctx);
  return speak(s, [way === 'narrow' ? clause('me', 'shrink') : clause('me', 'fall')], ctx);
}
/** Stones about somebody else than the last time, for as long as whoever carves does not mind. */
function asks(s: Cipher, ctx: Ctx): Move {
  const sign = s.signs.filter((x) => isBody(s.gloss[x] ?? '') && s.gloss[x] !== 'wind' && s.gloss[x] !== s.below.about)[ctx.roll(6, 5)];
  return s.below.been > 0 && !s.below.wish && !isWornOut(s, ctx.now) && sign ? { key: 'ask', args: { who: `=${sign}`, does: 'name', whom: 'none' } } : undefined;
}

/** What there is no word for, and in the end whoever carves: they are called something, called up, and shown whatever they have not seen. */
function words(s: Cipher, ctx: Ctx): Move {
  const { want, name, met, tried } = s.coined;
  const down = (...all: readonly Word[]): Move => ({ key: 'ask', args: { who: `=${all.map((w) => s.signs.find((x) => s.gloss[x] === w)).join(' ')}`, does: 'name', whom: 'none' } });
  // Somebody in the yard would like something, and any word will do that is good for that.
  const asked = wants(s);
  if (asked) {
    const some = allOf(asked.ask.kind).filter((w) => !asked.got.includes(w) && partsOf(w).every((x) => s.signs.some((y) => s.gloss[y] === x)));
    const w = some[ctx.roll(13, Math.max(1, some.length))];
    if (w) return { key: 'lay', args: { who: down(...partsOf(w))!.args!.who! } };
  }
  if (want?.w === 'name') return down('moon', 'fire');
  if (want) {
    const [a, b] = partsOf(want.w);
    if (isIdea(want.w)) return { key: 'lay', args: { who: down(a, b)!.args!.who! } };
    return want.tries.length === 0 && a !== b && !(tried as readonly string[]).includes(`${b}+${a}`) ? down(b, a) : down(a, b);
  }
  if (!name || met.length === YARD.length || ctx.now < s.coined.up) return undefined;
  const gone = YARD.find((w) => !met.includes(w) && s.yard[w].n === 0);
  return speak(s, [clause(gone ?? name, 'come')], ctx);
}

/** One call in so many finds somebody who has read the wall at what that leads to. */
const BETWEEN = 4;
/** What nothing calls for: a line of their own, the way down, and whatever they are asked for there. */
const onward = (s: Cipher, ctx: Ctx): Move => (chiselled(s) ? carves(s, ctx) : undefined) ?? (s.read ? falls(s, ctx) ?? (s.below.last === '' ? asks(s, ctx) : undefined) : undefined) ?? (!canLay(s) || ctx.roll(9, 4) > 0 ? undefined : words(s, ctx));
const leaves = (s: Cipher, ctx: Ctx): Move => (s.door && !ctx.folded ? { key: 'out' } : s.read && !s.door ? { key: 'obey' } : undefined);

export const hint: Hint<Cipher> = {
  play(s, ctx, call) {
    const can = workOut(s.book);
    for (const [sign, words] of can)
      // No slip hangs under two signs at once: what they say comes of the slips under each.
      if (words.length === 1 && !isJoined(sign) && readAs(s.gloss, sign) !== words[0]) return { key: 'gloss', args: { sign, word: words[0]! } };
    const first = whoIsFirst(s.book, can);
    if (first && s.first !== first) return { key: 'gloss', args: { sign: 'order', word: first } };
    if (s.below.down) return falls(s, ctx);
    if (!lit(s.yard)) return speak(s, ANSWER.dark!, ctx);
    if (call?.key === 'grand') return speak(s, [clause(call.subject as Thing, 'shrink')], ctx);
    // Where something calls all the time nobody would ever come to what nothing calls for.
    const now = call && s.read && ctx.roll(12, BETWEEN) === 0 ? onward(s, ctx) ?? leaves(s, ctx) : undefined;
    if (now) return now;
    if (call && call.key !== 'stone') {
      if (call.key === 'cutout') return asks(s, ctx);
      if (call.key === 'frayed') return s.broken ? { key: 'mend' } : undefined;
      if (call.key === 'odd') return s.odd === '' ? undefined : speak(s, ANSWER[s.odd]!, ctx);
      if (call.key in ANSWER) return speak(s, ANSWER[call.key]!, ctx);
      if (isThing(call.subject as Word)) return speak(s, call.key === 'gone' ? [clause(call.subject as Thing, 'come')] : [clause(call.subject as Thing), clause(call.subject as Thing, 'come')], ctx);
      return undefined;
    }
    const next = call ? undefined : onward(s, ctx);
    if (next) return next;
    const away = leaves(s, ctx);
    if (away) return away;
    if (s.odd !== '' && ctx.roll(2, 5) === 0) return speak(s, ANSWER[s.odd]!, ctx);
    // The wall by moonlight.
    if (s.lines.length === s.wall.length - 1 && !s.moonlit && ctx.roll(4, 3) === 0 && s.nails.length > 0) return { key: 'off', args: { nail: String(s.nails[0]!.id) } };
    const stays = s.lines.find((i) => s.wall[i]!.says && !s.wall[i]!.off);
    if (s.lines.length === s.wall.length - 1 && !s.moonlit && stays !== undefined) return { key: 'heed', args: { line: String(stays) } };
    // Whoever keeps the fire awake has to sleep first.
    if (s.lines.length === s.wall.length - 1 && !s.moonlit && s.own && office(s, true, ctx.now) === 'on' && ctx.roll(5, 2) === 0) return speak(s, [clause(s.own.keeper, 'sleep')], ctx);
    if (s.lines.length === s.wall.length - 1 && !s.moonlit && ctx.roll(4, 3) === 0)
      return speak(s, [s.yard.moon.n > 0 && s.yard.moon.awake ? (s.yard.moon.up ? clause('fire', 'sleep') : clause('moon', 'rise')) : clause('moon', 'come')], ctx);
    if (s.bed) {
      const { hand, row, mind, was } = s.bed;
      const asCut = row.join(' ') === was;
      if (hand === 'old' && asCut) return { key: 'turn' };
      if (hand === 'small' && asCut && was !== mind) {
        const [a, b] = s.pair.map((w) => s.signs.find((x) => s.gloss[x] === w)) as [Sign?, Sign?];
        // By now it may be two others that they mix up. Then there is nothing to put right by that, and it is said as it stands.
        if (a && b && (row.includes(a) || row.includes(b))) return { key: 'swap', args: { this: s.pair[0]!, that: s.pair[1]! } };
      }
      const { sentence } = reading(s, row);
      const c = sentence?.all[0];
      if (c && !sentence!.when && !c.not && c.w !== '' && s.step > 6) {
        const y = twin(s.yard);
        if (apply(y, c) && well(y, s.words) < well(s.yard, s.words) - 60 && s.temper < 6) return { key: 'back' };
      }
      return { key: 'say' };
    }
    if (call) return undefined;
    // What still means two things is said by itself, to see who moves.
    const open = s.signs.find((x) => (can.get(x)?.length ?? 2) > 1);
    // Whoever has read the wall has nothing left to work out.
    if (!open || s.step <= 3 || s.read) return undefined;
    // Whoever is not here does not answer to their name.
    const come = ctx.roll(3, 2) === 0 ? s.signs.find((x) => s.gloss[x] === 'come') : undefined;
    const row = come ? (s.tongue.order.indexOf('w') < s.tongue.order.indexOf('d') ? [open, come] : [come, open]) : [open];
    return { key: 'speak', args: { who: `=${row.join(' ')}`, does: 'name', whom: 'none' } };
  },
};
