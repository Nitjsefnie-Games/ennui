import { isSpoiling, titleOf, wordsOn } from '../core/habits.ts';
import { lacking } from '../pastimes/gifts.ts';
import type { Ctx, DoCard, Habit, Life, Room, Tale, TaleData, Tick } from '../core/types.ts';

/** There is ennui in having been right: a habit that somebody has thought of themselves does what it was written for, and there is nothing left to wonder about. Each is had once, and what goes on running makes none. */

export const RIGHT = 'right';
/** So much of it is in that. A habit from a blank page takes twice as much, so nobody lives on writing them. */
export const PAYS = 5;
/** And in whatever is new to somebody who has put something by, and has not enough for it yet (see `lacking`): they would rather be there already. */
export const EAGER = 3;
/** That is so for so many new things in a row, wherever they are, and after that once in so many seconds: on some pages something is new with every press, and what is large would be paid for in two minutes there. */
export const [ROW, SOON] = [5, 60] as const;
/** That somebody only fidgets is said once in so many seconds. */
const FIDGETS = 300;
/** What comes of a deed comes within so many seconds. */
export const COMES = 600;
/** So many of those of whom something is to come are remembered, the last ones. */
const MOST = 40;
/** So many seconds after one was right with nobody at the page it is looked whether somebody is back. */
const LOOKS = 60;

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

/** What a habit has done, as it was written then. */
interface Deed {
  id: number;
  made: Tick;
  at: Tick;
  /** What it did, seen from what it did it to. */
  say: string;
}
/** One that has just done something, until it is known whether somebody else takes it back. */
interface Did extends Deed { subject: string; deeds: readonly string[] }
/** One of which something is to come. */
interface Awaited extends Deed { p: string; kinds: readonly string[]; names: readonly string[] }
export interface Right {
  /** The words of each that has been right, in whichever life. */
  had: (readonly string[])[];
  now: Did[];
  waits: Awaited[];
  /** Those that were right with nobody there. */
  night: Deed[];
  /** The last time that there was any ennui in it: for which habits, and what they did. `away` where that was in an absence that ended then, and `tale` is the one that showed it, if one did. */
  last: { at: Tick; all: { id: number; say: string }[]; away?: true; tale?: string } | null;
  /** When all that has been had of what was new will have been forgotten, `SOON` seconds for each. It lay in the past in older saves, and that is as good. */
  eager?: Tick;
  /** When it was last said that there is no more in spoiling something for a habit to put right. */
  fidget?: Tick;
  /** What a hand has just spoilt once too often, until a habit has put it right. */
  spoilt?: { at: Tick; p: string };
}
/** What tells a tale from the others of its moment. */
export const printOf = ({ p, kind, d }: Pick<Tale, 'p' | 'kind' | 'd'>): string => JSON.stringify([p, kind, d]);
export const rightOf = (life: Pick<Life, 'pastimes'>): Right | undefined => life.pastimes[RIGHT]?.s as Right | undefined;

/** Whether something new would count just now for whoever has not enough yet for what they have put by. */
export const counts = (s: Pick<Right, 'eager'> | undefined, now: Tick): boolean => (s?.eager ?? 0) - now <= (ROW - 1) * SOON;

/** Whether nobody has thought of the like before. */
const isNew = (h: Habit, { had }: Right): boolean => { const words = wordsOn(h); return !had.some((x) => isAgain(words, x)); };
/** It is not asked about again until it is rewritten, or what it does would be looked at for as long as somebody is away. */
function settles(h: Habit) { h.owed = { ...h.owed!, own: false }; }
/** Whether there is ennui in it still: somebody has paid for it, there is a word on it that the page had not put there, and nobody has thought of the like before. */
export const isOpen = (life: Pick<Life, 'pastimes'>, h: Habit): boolean => { const s = rightOf(life); return !!s && !!h.owed?.own && isNew(h, s); };

/** What there had better be more of once a habit has answered this: it is only right when that has come. */
export const awaited = ({ pastimes }: Pick<NonNullable<Ctx['mind']>, 'pastimes'>, { when }: Pick<Habit, 'when'>): readonly string[] => {
  const { signals, tales } = pastimes.get(when.p)!;
  return (signals[when.key]?.shows ?? []).filter((kind) => tales[kind]?.better === 'more');
};

/** They were right, if they are still as they were then. With somebody there that is said, unless a `tale` has shown it. */
function pays(s: Right, those: readonly Deed[], ctx: Ctx, how: { away?: true; tale?: string } = {}) {
  const { life, pastimes } = ctx.mind!;
  for (const { id, made, say } of those) {
    const h = life.habits.find((x) => x.id === id);
    if (!h?.owed || h.made !== made || !isNew(h, s)) continue;
    s.had.push(wordsOn(h));
    delete h.owed;
    life.ennui += PAYS;
    s.last = { at: ctx.now, all: [...(s.last?.at === ctx.now ? s.last.all : []), { id, say }], ...how };
    if (!how.away && how.tale === undefined) ctx.tell('right', 16, { what: titleOf(pastimes, h, life), did: say }, id, { way: s.had.length - 1 });
  }
}
/** A hand has just done something. If that was for the first time in any life, or it met something that was, it was in the way of what is wanted. */
function hurries(s: Right, ctx: Ctx, cards: readonly DoCard[]) {
  const { life } = ctx.mind!;
  const lacks = lacking(ctx, life.ennui);
  if (lacks === 0 || !counts(s, ctx.now)) return;
  // That it has been done is written down only after this.
  let news = cards.some(({ p, key }) => { const id = `deed:${p}.${key}`; return !(id in life.firsts || id in life.known); });
  if (!news) for (const id in life.firsts) if (life.firsts[id] === ctx.now && !(id in life.known)) { news = true; break; }
  if (!news) return;
  s.eager = Math.max(s.eager ?? 0, ctx.now) + SOON;
  life.ennui += Math.min(EAGER, lacks);
  if (ctx.first('rule', 'eager')) ctx.tell('eager', 12);
}
/** They were right, and wait for somebody to be there. */
function waits(s: Right, those: readonly Deed[], ctx: Ctx) {
  for (const x of those) {
    const h = ctx.mind!.life.habits.find((y) => y.id === x.id && y.made === x.made);
    if (!h?.owed?.own) continue;
    settles(h);
    s.night.push(x);
  }
}
/** Whether what is on its cards beside this could only not be done just then: it has done what there was to do. What was done and did no good is another matter. */
const isRest = ({ ifs, dos, calls }: Habit, cards: readonly DoCard[]): boolean => { const last = dos[calls.at(-1)!.card - ifs.length - 1]; return !!last && !cards.includes(last); };
const isThere = (ctx: Ctx): boolean => ctx.mind!.life.at !== '';
/** With nobody there everything takes longer. */
const isRecent = ({ at }: Deed, ctx: Ctx): boolean => ctx.now - at <= (isThere(ctx) ? 1 : 2) * COMES;
const does = ({ say }: { say: string }): string => (/\bit\b/.test(say) ? '' : say);

export const right: Room<Right> = {
  id: RIGHT, no: -95, name: 'Having been right', v: 1, always: true, found: () => true,
  rule: 'There is ennui in having been right.',
  begin: () => ({ had: [], now: [], waits: [], night: [], last: null }),
  /** What has been thought of once is no news in another life. */
  goesOn: ({ had }) => ({ had, now: [], waits: [], night: [], last: null }),

  did(s, { h, cards, good, touches }, ctx) {
    if (!h) {
      const [{ p, args }] = cards as [DoCard];
      if (!good && Object.keys(args).length === 0 && isSpoiling(ctx.mind!.life, p)) s.spoilt = { at: ctx.now, p };
      return hurries(s, ctx, cards);
    }
    if (s.spoilt && good && s.spoilt.at === ctx.now && h.when.p === s.spoilt.p) {
      delete s.spoilt;
      if (ctx.now - (s.fidget ?? -FIDGETS) >= FIDGETS) {
        s.fidget = ctx.now;
        ctx.tell('spoilt', 12);
      }
    }
    // Whoever does the same to the same one in the same moment has the last word, and the one before has done nothing.
    if (s.now.length > 0 && ctx.subject !== '') s.now = s.now.filter((x) => x.id === h.id || x.at !== ctx.now || x.subject !== ctx.subject || !cards.some((c) => x.deeds.includes(`${c.p}.${c.key}`)));
    if (!h.owed?.own || !(good || isRest(h, cards))) return;
    if (!isNew(h, s)) return settles(h);
    const [kinds, names] = [awaited(ctx.mind!, h), touches.flatMap((x) => namesIn(x.say))];
    const it: Deed = { id: h.id, made: h.made, at: ctx.now, say: touches.map(does).reduce((a, b) => (b.length > a.length ? b : a), '') };
    // Where something is to come of it for somebody that is waited for. Where it is about nobody, to have done it is all that it could do.
    if (kinds.length > 0 && names.length > 0) {
      s.waits = [...s.waits.filter((x) => isRecent(x, ctx)), { ...it, p: h.when.p, kinds, names }].slice(-MOST);
      return;
    }
    s.now = [...s.now.filter((x) => x.id !== h.id), { ...it, subject: ctx.subject, deeds: cards.map((c) => `${c.p}.${c.key}`) }];
    ctx.mind!.wake(ctx.now + 1);
  },
  told(s, tale, _, ctx) {
    const { p, kind, d } = tale;
    // It is the doing of whoever had the last word in it.
    const it = s.waits.findLast((x) => x.p === p && ctx.now > x.at && isRecent(x, ctx) && x.kinds.includes(kind) && ofWhom(d).some((name) => x.names.includes(name)));
    if (!it) return true;
    s.waits = s.waits.filter((x) => x.id !== it.id);
    if (isThere(ctx)) pays(s, [it], ctx, { tale: printOf(tale) });
    else {
      waits(s, [it], ctx);
      ctx.mind!.wake(ctx.now + LOOKS);
    }
    return true;
  },
  /** By now nobody has taken it back. Nobody is bored who is not there. */
  beat(s, ctx) {
    waits(s, s.now.filter((x) => x.at < ctx.now), ctx);
    s.now = s.now.filter((x) => x.at >= ctx.now);
    if (isThere(ctx)) pays(s, s.night.splice(0), ctx);
    return s.now.length > 0 ? 1 : s.night.length > 0 ? LOOKS : 3600;
  },
  returns(s, ctx) {
    pays(s, s.night.splice(0), ctx, { away: true });
    [s.now, s.waits] = [[], []];
  },

  gives: { stale: ({ eager = 0 }) => eager - (ROW - 1) * SOON },
  signals: {}, senses: {}, deeds: {},
  tales: {
    spoilt: { say: [
      () => 'You have spoilt it once more, and a habit has put it right once more, and you have both looked at each other. There is nothing in that any longer. It was hardly boredom. It was fidgeting.',
      () => 'You know what comes now, and so does the habit. It has done it with its eyes shut. Nobody is bored by what they do only to be bored.',
      () => 'That was on purpose. It has been noticed, by the habit, and by you. There is no ennui in it.',
    ] },
    eager: { say: [() => 'That was new. It would have been a pleasure on any other day. But there is something that you want, and there is not enough for it yet, and until then even what is new only stands in the way.'] },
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
