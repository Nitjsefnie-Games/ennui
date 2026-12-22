import type { Hint } from '../hint.ts';
import { bad, effect, free, holders, lawOf, looseOf, passFor, retold, slipOf, under, used, valid, waits, type Edit, type Statute } from './rules.ts';
import { edited, type Board } from './law.ts';
import { kindOf } from './words.ts';

/** For the boredom test alone: somebody who mends the word that let something happen, and lets it be morning when there is none. */

type Move = NonNullable<ReturnType<Hint<Statute>['play']>>;

export const hint: Hint<Statute> = {
  play(s, ctx, call) {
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
      return { key: better.length > worse.length ? 'grant' : 'refuse' };
    }
    if (s.told > 0) return undefined;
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
      const helps = (edit: Edit, least = 1) => { const { better, worse } = effect(s, edit); return better.length - worse.length >= least; };
      const slip = slipOf(s, o);
      if (slip && !s.counts) return { key: 'change', args: { at: `L${slip.law.id}:${slip.kind}`, to: slip.atom } };
      if (slip && helps({ do: 'count', atom: slip.atom, word: slip.word, on: slip.kind !== 'why' }, 0)) return { key: slip.kind === 'why' ? 'uncount' : 'count', args: { what: slip.atom, as: slip.word } };
      if (slip) return undefined;
      if (o.end === 'wrong' && !o.made) {
        if (free(s) > 0 && s.room > 1) return { key: 'forbid', args: { what: `p${i}`, over: 'room' } };
        // With no line left it has to go under one there is.
        for (const law of s.laws) {
          const edits = under(s, law, o.way);
          const board = edits.reduce<Board>((b, e) => edited(b, e, 0, s.day), { laws: s.laws, amends: s.amends });
          const [first] = edits;
          if (law.must || law.by === 'them' || first?.do !== 'count' || retold(s, board).filter(bad).length >= all.filter(bad).length) continue;
          return { key: first.on ? 'count' : 'uncount', args: { what: first.atom, as: first.word } };
        }
        return undefined;
      }
      if (o.end === 'without') {
        const pass = passFor(s, o);
        const law = lawOf(s, o.law);
        if (pass?.do === 'word' && law && law[pass.kind] === '') return { key: 'change', args: { at: `L${pass.law}:${pass.kind}`, to: pass.to } };
        const loose = looseOf(s, o);
        if (loose && helps({ do: 'count', atom: loose.atom, word: loose.word, on: false })) return { key: 'uncount', args: { what: loose.atom, as: loose.word } };
        // Two reasons do not fit into one line, but one can count as the other.
        if (law?.why && helps({ do: 'count', atom: o.way.why, word: law.why, on: true })) return { key: 'count', args: { what: o.way.why, as: law.why } };
        return undefined;
      }
      return o.law !== undefined && s.room > 1 ? { key: 'strike', args: { law: `L${o.law}` } } : undefined;
    };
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
