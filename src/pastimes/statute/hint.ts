import type { Hint } from '../hint.ts';
import { advice, deedOf, steps, type Move as Change } from './near.ts';
import { bad, effect, free, holders, lawOf, looseOf, offers, passFor, rested, retold, slipOf, under, used, valid, waits, type Edit, type Statute } from './rules.ts';
import { done, heads, price } from './head.ts';
import { evening, HOURS, HOWS, NAMES, ready, rest, SPARE, turned } from './keeping.ts';
import { guesses } from './dare.ts';
import { edited, forbidder, wayOf, type Board } from './law.ts';
import { deals, ours, turnings } from './rival.ts';
import { between, brink, goal, missing, settling, STEPS, type Which } from './sides.ts';
import { WANTS } from './wants.ts';
import { kindOf } from './words.ts';

/** For the boredom test alone: somebody who mends the word that let something happen, and lets it be morning when there is none. */

type Move = NonNullable<ReturnType<Hint<Statute>['play']>>;

/** Whether a board would forbid what somebody waits for whose side has been taken. */
function spoils(s: Statute, board: Board): boolean {
  const mine = s.sides.open?.mine;
  const way = mine ? missing(s, mine)?.way ?? goal(s, mine) : undefined;
  return !!way && !!forbidder(board, way) && !forbidder(s, way);
}
/** Two who want something of each other: whoever is asked first is helped, and the other one as well once there is enough to see to both. */
function sided(s: Statute, ennui: number): Move | undefined {
  const q = s.sides.open;
  if (!q || (s.end > 0 && s.end < 7) || s.last.fest) return undefined;
  const n = settling(s);
  if (brink(s)) {
    if (ennui >= n) return { key: 'settle' };
  }
  const far: Which = q.a.step < q.b.step ? 'a' : 'b';
  const mine = q.mine && q[q.mine].step === STEPS - 1 && !brink(s) && ennui >= n - 8 ? far : q.mine || 'a';
  if (q.mine !== mine) return { key: 'side', args: { who: mine } };
  const it = between(s, mine);
  if (it?.why === 'wall') {
    const [turn] = turnings(s);
    if (deals(s) && (!turn || turn.left.sooner.length > 0 || q[far].step < 1)) return { key: 'deal' };
    return turn && { key: 'turn', args: { word: turn.word, to: turn.to } };
  }
  if (!it || (it.why !== 'law' && it.why !== 'nearer')) return undefined;
  const id = JSON.stringify([s.day, q.key, mine, s.last.cast]);
  if (plan.id !== id || plan.left.length === 0) {
    const step = steps(s, mine).find((x) => !x.again);
    const out = step ? undefined : advice(s, mine).out;
    plan = { id, left: step ? [...step.moves] : out ? [{ do: 'strike', law: out.id }] : [] };
    if (!step && out) struck = today(s);
  }
  const next = plan.left.shift();
  return next && deedOf(next, it.i);
}
/** What is left to be done of the step that was last begun with, on that day. */
let plan: { id: string; left: Change[] } = { id: '', left: [] };
/** The day on which a line last had to go for what somebody waits for. Whoever writes the next one on the same day has it struck out again, and so on until night, which never comes. */
let struck = '';
const today = (s: Statute): string => JSON.stringify([s.day, s.last.cast]);

export const hint: Hint<Statute> = {
  play(s, ctx, call) {
    // A day by their own laws, known by heart but for one hour in four.
    if (evening(s)) return { key: 'readby', args: { how: HOWS[ctx.roll(400, HOWS.length)]!.value } };
    if (turned(s) && s.keep.hour?.did === undefined) {
      const free = s.keep.hour!.ways.findIndex((w) => !forbidder(s.keep.board!, wayOf(w)));
      return { key: 'act', args: { way: ctx.roll(401, 4) === 0 ? String(ctx.roll(402, 3)) : free >= 0 ? String(free) : s.keep.without < SPARE || !s.keep.hour!.free ? 'none' : '0' } };
    }
    if (ready(s) && s.keep.told < HOURS && ctx.ennui >= rest(s) && !call) return { key: 'hour', args: { what: 'day' } };
    // Once it is a part of something else, only what goes wrong is worth getting up for.
    if (ctx.folded && (!call || call.key === 'over')) return undefined;
    const waiting = waits(s);
    if (waiting === 'still') return { key: s.end === 7 ? 'look' : 'morning' };
    if (s.end === 6 || s.day === 0) return undefined;
    if (waiting === 'reader') return { key: 'hire' };
    if (waiting === 'line') return { key: 'heed' };
    if (waiting === 'petition') return { key: 'hear' };
    if (s.petition && (!call || call.key === 'petition')) {
      const { better, worse } = effect(s, s.petition.edit);
      return { key: better.length > 0 && better.length >= worse.length ? 'grant' : 'refuse' };
    }
    if (s.told > 0) return undefined;
    const dare = call ? undefined : s.dares.open;
    if (dare && !dare.on) return { key: 'dare', args: { what: 'yes' } };
    // One word a morning, and it is a guess.
    if (dare && dare.said === 0) { const all = guesses(s); const word = all[ctx.roll(403, Math.max(1, all.length))]; if (word) return { key: word.on ? 'count' : 'uncount', args: { what: word.atom, as: word.word } }; }
    if (done(s).length > 0 && !call) return { key: 'custom', args: { what: done(s)[0]! } };
    const took = call && call.key !== 'over' && call.key !== 'sides' && call.key !== 'astray' && call.key !== 'brink' ? undefined : sided(s, ctx.ennui);
    if (took) return took;
    const line = call ? undefined : heads(s).find((l) => price(s, l) * 2 <= ctx.ennui);
    if (line && s.head.calm > 2) return { key: 'upend', args: { line: `L${line.id}` } };
    const all = retold(s);
    const i = call?.subject.startsWith('p') ? Number(call.subject.slice(1)) : all.findIndex(bad);
    const o = all[i];
    if (s.end === 5) {
      // Anything nobody minds will do.
      for (const word of used(s)) for (const what of s.words)
        if (kindOf(word) === kindOf(what) && kindOf(what) === 'thing' && valid(s, { do: 'count', atom: what, word, on: true }) && effect(s, { do: 'count', atom: what, word, on: true }).worse.length === 0)
          return { key: 'count', args: { what, as: word } };
      return undefined;
    }
    const mend = (): Move | undefined => {
      if (!o || !bad(o)) return undefined;
      const helps = (edit: Edit, least = 1) => { if (spoils(s, edited(s, edit, 0, s.day))) return false; const { better, worse } = effect(s, edit); return better.length - worse.length >= least; };
      const slip = slipOf(s, o);
      if (slip && !s.counts) return { key: 'change', args: { at: `L${slip.law.id}:${slip.kind}`, to: slip.atom } };
      if (slip && helps({ do: 'count', atom: slip.atom, word: slip.word, on: slip.kind !== 'why' }, 0)) return { key: slip.kind === 'why' ? 'uncount' : 'count', args: { what: slip.atom, as: slip.word } };
      if (slip) return undefined;
      if (o.end === 'wrong' && !o.made) {
        if (free(s) > 0 && s.room > 1 && struck !== today(s) && !spoils(s, edited(s, { do: 'law', law: { must: false, who: o.way.who, act: o.way.act, thing: o.way.thing, when: '', why: '' } }, 0, s.day))) return { key: 'forbid', args: { what: `p${i}`, over: 'room' } };
        // With no line left it has to go under one there is.
        for (const law of s.laws) {
          const edits = under(s, law, o.way);
          const board = edits.reduce<Board>((b, e) => edited(b, e, 0, s.day), { laws: s.laws, amends: s.amends, how: s.how });
          const [first] = edits;
          if (law.must || law.by === 'them' || spoils(s, board) || first?.do !== 'count' || retold(s, board).filter(bad).length >= all.filter(bad).length) continue;
          return { key: first.on ? 'count' : 'uncount', args: { what: first.atom, as: first.word } };
        }
        return undefined;
      }
      if (o.end === 'without') {
        const pass = passFor(s, o);
        const law = lawOf(s, o.law);
        if (pass?.do === 'word' && law && ours(s).includes(law) && law[pass.kind] === '') return { key: 'change', args: { at: `L${pass.law}:${pass.kind}`, to: pass.to } };
        const loose = looseOf(s, o);
        if (loose && helps({ do: 'count', atom: loose.atom, word: loose.word, on: false })) return { key: 'uncount', args: { what: loose.atom, as: loose.word } };
        // Two reasons do not fit into one line, but one can count as the other.
        if (law?.why && helps({ do: 'count', atom: o.way.why, word: law.why, on: true })) return { key: 'count', args: { what: o.way.why, as: law.why } };
        return undefined;
      }
      return o.law !== undefined && s.room > 1 && ours(s).some((l) => l.id === o.law) ? { key: 'strike', args: { law: `L${o.law}` } } : undefined;
    };
    if (s.how === 'turns' && call?.key === 'over' && offers(s)) {
      const line = rested(s).find((l) => !all.some((x) => x.law === l.id)) ?? rested(s)[0];
      if (line && s.off !== line.id) return { key: 'dayoff', args: { line: `L${line.id}` } };
    }
    if (s.how === 'names' && o && bad(o)) {
      const law = o.end === 'wrong' && o.misses.length === 0 ? o.law : undefined;
      if (law !== undefined && (lawOf(s, law)?.names?.length ?? 0) < NAMES) return { key: 'name', args: { who: `p${i}`, line: `L${law}` } };
      if (o.end === 'without' && WANTS[s.last.cast[i]!.want]!.nice) return { key: 'unname', args: { who: `p${i}` } };
    }
    const move = mend();
    if (s.end === 4 && s.chalk === 'who:you') {
      const [who] = holders(s);
      if (who) return { key: 'lend', args: { who } };
    }
    if (move) return move;
    if (call && call.key !== 'over') return undefined;
    // The board is in order, and there is something that it cannot explain.
    return ctx.folded ? undefined : { key: s.end === 9 ? 'trace' : 'morning' };
  },
};
