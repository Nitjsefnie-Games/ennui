import { titleOf, wordsOn } from '../core/habits.ts';
import type { Ctx, DoCard, Habit, Life, Room, TaleData, Tick } from '../core/types.ts';

/** There is ennui in having been right: a habit that somebody has thought of themselves does what it was written for, and there is nothing left to wonder about. Each is had once, and what goes on running makes none. */

export const RIGHT = 'right';
/** So much of it is in that. A habit from a blank page takes twice as much, so nobody lives on writing them. */
export const PAYS = 5;
/** What comes of a deed comes within so many seconds. */
export const COMES = 600;
/** So many of those of whom something is to come are remembered, the last ones. */
const MOST = 40;

/** Whether two are the same but for one word. */
function isAgain(a: readonly string[], b: readonly string[]): boolean {
  const more = (x: readonly string[], y: readonly string[]) => x.filter((w) => !y.includes(w)).length;
  return more(a, b) <= 1 && more(b, a) <= 1;
}

const NAME = /(?<!\p{L})\p{Lu}\p{L}+/gu;
/** Who is named in a line. */
export const namesIn = (text: string): string[] => text.match(NAME) ?? [];
/** Who is named in what a tale tells of. */
export const ofWhom = (d: TaleData): string[] => Object.values(d).filter((x): x is string => typeof x === 'string' && /^\p{Lu}\p{L}+$/u.test(x));

/** A habit that has just done something, until it is known whether that was what it was written for. */
interface Did {
  id: number;
  at: Tick;
  subject: string;
  deeds: readonly string[];
  /** What it did, seen from what it did it to. */
  say: string;
}
/** One of which something is to come. */
interface Awaited extends Pick<Did, 'id' | 'at'> { p: string; kinds: readonly string[]; names: readonly string[] }
export interface Right {
  /** The words of each that has been right, in whichever life. */
  had: (readonly string[])[];
  now: Did[];
  waits: Awaited[];
  /** Those that were right with nobody there. */
  night: number[];
  /** The last time that there was any ennui in it, for which habits, and whether that was in an absence that ended then. */
  last: { at: Tick; ids: number[]; away?: true } | null;
}
export const rightOf = (life: Pick<Life, 'pastimes'>): Right | undefined => life.pastimes[RIGHT]?.s as Right | undefined;

/** Whether there is ennui in it still: somebody has paid for it, there is a word on it that the page had not put there, and nobody has thought of the like before. */
function isOwn({ owed, ...h }: Pick<Habit, 'when' | 'ifs' | 'dos' | 'owed'>, had: Right['had']): boolean {
  if (!owed) return false;
  const words = wordsOn(h);
  return words.some((w) => !owed.includes(w)) && !had.some((x) => isAgain(words, x));
}
export const isOpen = (life: Pick<Life, 'pastimes'>, h: Habit): boolean => { const s = rightOf(life); return !!s && isOwn(h, s.had) && !s.night.includes(h.id); };

/** What there had better be more of once a habit has answered this: it is only right when that has come. */
export const awaited = ({ pastimes }: Pick<NonNullable<Ctx['mind']>, 'pastimes'>, { when }: Pick<Habit, 'when'>): readonly string[] => {
  const { signals, tales } = pastimes.get(when.p)!;
  return (signals[when.key]?.shows ?? []).filter((kind) => tales[kind]?.better === 'more');
};

/** It was right. With somebody there that is said, unless what came of it has been told already. */
function pays(s: Right, ids: readonly number[], ctx: Ctx, say?: string, away?: true) {
  const { life, pastimes } = ctx.mind!;
  const all = life.habits.filter((h) => ids.includes(h.id) && isOwn(h, s.had));
  for (const h of all) {
    // Two that are nearly the same have been thought of once.
    if (!isOwn(h, s.had)) continue;
    s.had.push(wordsOn(h));
    delete h.owed;
    life.ennui += PAYS;
    s.last = s.last?.at === ctx.now ? { ...s.last, ids: [...s.last.ids, h.id] } : { at: ctx.now, ids: [h.id], ...(away && { away }) };
    if (say !== undefined) ctx.tell('right', 16, { what: titleOf(pastimes, h, life), did: say }, h.id, { way: s.had.length - 1 });
  }
}
/** Whether what is on its cards beside this could only not be done just then: it has done what there was to do. What was done and did no good is another matter. */
const isRest = ({ ifs, dos, calls }: Habit, cards: readonly DoCard[]): boolean => { const last = dos[calls.at(-1)!.card - ifs.length - 1]; return !!last && !cards.includes(last); };
const does = ({ say }: { say: string }): string => (/\bit\b/.test(say) ? '' : say);

export const right: Room<Right> = {
  id: RIGHT, no: -95, name: 'Having been right', v: 1, always: true, found: () => true,
  rule: 'There is ennui in having been right.',
  begin: () => ({ had: [], now: [], waits: [], night: [], last: null }),
  /** What has been thought of once is no news in another life. */
  goesOn: ({ had }) => ({ had, now: [], waits: [], night: [], last: null }),

  did(s, { h, cards, good }, ctx) {
    if (!h) return;
    // Whoever does the same to the same one in the same moment has the last word, and the one before has done nothing.
    if (s.now.length > 0 && ctx.subject !== '') s.now = s.now.filter((x) => x.id === h.id || x.at !== ctx.now || x.subject !== ctx.subject || !cards.some((c) => x.deeds.includes(`${c.p}.${c.key}`)));
    if (!h.owed || !(good || isRest(h, cards)) || s.night.includes(h.id) || !isOwn(h, s.had)) return;
    const { life } = ctx.mind!;
    const mine = life.hands.all.filter((x) => x.by === h.id && x.at === ctx.now);
    const [kinds, names] = [awaited(ctx.mind!, h), mine.flatMap((x) => namesIn(x.say))];
    // Where something is to come of it for somebody that is waited for. Where it is about nobody, to have done it is all that it could do.
    if (kinds.length > 0 && names.length > 0) {
      s.waits = [...s.waits.filter((x) => ctx.now - x.at <= COMES), { id: h.id, at: ctx.now, p: h.when.p, kinds, names }].slice(-MOST);
      return;
    }
    const say = mine.map(does).reduce((a, b) => (b.length > a.length ? b : a), '');
    s.now = [...s.now.filter((x) => x.id !== h.id), { id: h.id, at: ctx.now, subject: ctx.subject, deeds: cards.map((c) => `${c.p}.${c.key}`), say }];
    ctx.mind!.wake(ctx.now + 1);
  },
  told(s, { p, kind, d }, _, ctx) {
    if (s.waits.length === 0) return true;
    const those = s.waits.filter((x) => x.p === p && ctx.now > x.at && ctx.now - x.at <= COMES && x.kinds.includes(kind) && ofWhom(d).some((name) => x.names.includes(name)));
    if (those.length === 0) return true;
    const ids = [...new Set(those.map((x) => x.id))];
    s.waits = s.waits.filter((x) => !ids.includes(x.id));
    if (ctx.mind!.life.at === '') s.night.push(...ids);
    else pays(s, ids, ctx);
    return true;
  },
  /** By now nobody has taken it back. */
  beat(s, ctx) {
    const those = s.now.filter((x) => x.at < ctx.now);
    if (those.length > 0) s.now = s.now.filter((x) => x.at >= ctx.now);
    // Nobody is bored who is not there.
    if (ctx.mind!.life.at === '') s.night.push(...those.map((x) => x.id));
    else {
      for (const x of those) pays(s, [x.id], ctx, x.say);
      if (s.night.length > 0) {
        for (const id of s.night) pays(s, [id], ctx, '');
        s.night = [];
      }
    }
    return s.now.length > 0 ? 1 : 3600;
  },
  returns(s, ctx) {
    if (s.night.length > 0) pays(s, s.night, ctx, undefined, true);
    [s.night, s.now, s.waits] = [[], [], []];
  },

  signals: {}, senses: {}, deeds: {},
  tales: {
    right: { say: [
      ({ what, did }) => `“${what}” has done what you wrote it for.${did ? ` It ${did}.` : ''} There is nothing so dull as having been right.`,
      ({ what, did }) => `You had thought of that, and so it was: “${what}”.${did ? ` It ${did}.` : ''} That is one thing fewer to wonder about.`,
      ({ what, did }) => `“${what}” was called, and went, and did it.${did ? ` It ${did}.` : ''} You had half hoped to find out why it would not.`,
      ({ what, did }) => `${did ? `Your habit ${did}` : 'Your habit did it'}, word for word as you had written: “${what}”. You yawn before it has finished.`,
      ({ what, did }) => `Somebody has thought of everything, and it was you. “${what}” needed telling once.${did ? ` It ${did}.` : ''}`,
      ({ what, did }) => `“${what}” works.${did ? ` It ${did}.` : ''} Until a moment ago that was the best question you had.`,
    ] },
  },
};
