import { placeOf, titleOf } from '../core/habits.ts';
import type { Ctx, Habit, Life, Room, TaleData, Tick } from '../core/types.ts';

/**
 * A cat that somebody has let out. It is on one page or another, in this life and in all that follow, and now and then it lies down on a habit that is warm. Nobody gets up who has a cat on them, so that habit does nothing until it has gone, and it can be put
 * on one for just that. It is there for whoever is there: with nobody about it is out, and nothing is ever left undone in a night because of it.
 */
export interface Cat {
  /** Which of its lives this is. */
  life: number;
  /** The page that it is on, or '' while it is out, and since when. */
  at: string;
  since: Tick;
  /** The habit that it lies on, or 0, and until when. */
  on: number;
  until: Tick;
  /** Until when it does not lie down of its own accord. */
  busy: Tick;
  /** How often what it lies on has been called since. */
  called: number;
}
export const CAT = 'cat';
export const NINE = 9;
/** Seconds without anybody after which it goes out, between two looks, and that it stays on a page at least. */
const [GONE, LOOK, STAYS] = [60, 10, 150];
/** Seconds that it lies on a habit of its own accord, which is not long enough for a village to come to harm in the dark, and where somebody has put it, and until it lies down again after that. */
const [NAP, LONG, PAUSE] = [45, 600, 420];
/** A habit that has done something in the last so many seconds is warm. */
const WARM = 90;

export const catOf = (life: Pick<Life, 'pastimes'>): Cat | undefined => life.pastimes[CAT]?.s as Cat | undefined;
/** The habit that it lies on, if there is one. */
export const under = (life: Life): Habit | undefined => { const on = catOf(life)?.on; return on ? life.habits.find((h) => h.id === on) : undefined; };

const isThere = (ctx: Ctx): boolean => ctx.now - ctx.here <= GONE;
const lifeOf = (ctx: Ctx): Life => ctx.mind!.life;
const called = (h: Habit, ctx: Ctx): string => titleOf(ctx.mind!.pastimes, h, lifeOf(ctx));
/** Those that it could lie on where it is, the one that has done most first. */
const warm = (s: Cat, ctx: Ctx): Habit[] => lifeOf(ctx).habits.filter((h) => h.on && placeOf(h) === s.at && ctx.now - (h.calls.at(-1)?.at ?? -WARM) < WARM && h.calls.at(-1)!.card === 0).sort((a, b) => b.done - a.done);
function meant(whom: string, ctx: Ctx): Habit | undefined {
  const { habits } = lifeOf(ctx);
  if (whom === '@most') return habits.filter((h) => h.on && h.id !== ctx.habit).reduce<Habit | undefined>((a, b) => (a && a.done >= b.done ? a : b), undefined);
  if (whom === '@last') return habits.filter((h) => h.on && h.id !== ctx.habit && h.done > 0).reduce<Habit | undefined>((a, b) => (a && a.calls.at(-1)!.at >= (b.calls.at(-1)?.at ?? -1) ? a : b), undefined);
  const id = Number((whom === '@it' ? ctx.subject : whom).slice(1));
  return habits.find((h) => h.id === id && h.on);
}

function lies(s: Cat, ctx: Ctx, h: Habit, long: Tick) {
  const at = placeOf(h);
  // One that is about no page can be anywhere.
  Object.assign(s, { on: h.id, at: lifeOf(ctx).deal.includes(at) ? at : s.at || lifeOf(ctx).at, since: ctx.now, until: ctx.now + long, called: 0 });
  ctx.first('sense', 'on');
  ctx.signal('lies', `h${h.id}`);
}
function rises(s: Cat, ctx: Ctx) {
  const id = s.on;
  Object.assign(s, { on: 0, since: ctx.now, busy: ctx.now + PAUSE });
  ctx.signal('up', `h${id}`);
}

/** Whether it is on that habit still. */
const lain = (s: Cat, { on }: TaleData): boolean => on === undefined || s.on === on;

/** `key`: what is met, by its name in `firsts`, as somebody lets it out. */
export const cat = (key: string): Room<Cat> => ({
  id: CAT, no: -94, name: 'The cat', v: 1,
  rule: 'There is a cat about.',
  found: (_, life) => key in life.firsts,
  begin: (ctx) => ({ life: 1, at: lifeOf(ctx).at, since: ctx.now, on: 0, until: 0, busy: ctx.now + 60, called: 0 }),
  /** It has nine of them, and after the last it begins again and says nothing. */
  goesOn: ({ life }) => ({ life: (life % NINE) + 1, at: '', since: 0, on: 0, until: 0, busy: PAUSE, called: 0 }),

  may(s, h, ctx) {
    if (s.on !== h.id || !isThere(ctx)) return true;
    s.called += 1;
    if (s.called === 1) ctx.tell('stays', 4, { what: called(h, ctx), on: h.id }, h.id);
    return false;
  },
  /** Nobody is to blame for what was left undone under a cat. */
  unanswered(s, { p, key: signal }, _, ctx) {
    const h = s.on ? under(lifeOf(ctx)) : undefined;
    return !!h && h.when.p === p && h.when.key === signal && isThere(ctx);
  },

  beat(s, ctx) {
    const { deal, pastimes, at } = lifeOf(ctx);
    if (!isThere(ctx)) {
      if (s.on || s.at) Object.assign(s, { on: 0, at: '', since: ctx.now });
      return 600;
    }
    if (s.on) {
      if (ctx.now >= s.until || !under(lifeOf(ctx))?.on) rises(s, ctx);
      return LOOK;
    }
    if (s.at === '' && ctx.now - s.since >= LOOK) {
      Object.assign(s, { at: at || deal[0]!, since: ctx.now });
      if (s.life > 1 && ctx.first('rule', 'back')) ctx.tell('back', 12, { n: NTH[s.life]! });
    } else if (ctx.now - s.since >= STAYS && ctx.roll(1, 12) === 0) {
      // Mostly it comes along, and does not say so.
      const all = deal.filter((p) => pastimes[p] && p !== s.at);
      const to = ctx.roll(2, 2) === 0 && at !== '' && at !== s.at ? at : all[ctx.roll(3, Math.max(1, all.length))];
      if (to) Object.assign(s, { at: to, since: ctx.now });
    } else if (ctx.now >= s.busy && s.at === at && ctx.now - s.since >= 30) {
      const [h] = warm(s, ctx);
      if (h) {
        lies(s, ctx, h, NAP);
        ctx.tell('lies', ctx.first('rule', 'lies') ? 12 : 3, { what: called(h, ctx), on: h.id }, h.id);
      }
    }
    return LOOK;
  },
  leaves(s, ctx) { Object.assign(s, { on: 0, at: '', since: ctx.now }); },
  returns(s, ctx) { Object.assign(s, { since: ctx.now, busy: Math.max(s.busy, ctx.now + PAUSE) }); ctx.mind!.wake(ctx.now + LOOK); },

  gives: { loose: () => true },
  signals: {
    lies: { say: 'the cat lies down on a habit', quiet: true },
    up: { say: 'the cat gets up from a habit', quiet: true },
  },
  senses: {
    on: { say: 'the cat', read: (s) => (s.on ? 'lies' : 'about'), options: () => [{ value: 'lies', say: 'on a habit' }, { value: 'about', say: 'about somewhere' }], show: (v) => (v === 'lies' ? 'on a habit' : 'about somewhere') },
  },
  deeds: {
    lay: {
      say: 'put the cat on {whom}', light: true, answers: 'up',
      called: ({ whom }) => `put the cat on ${WHOM[whom ?? ''] ?? 'a habit'}`,
      slots: [{ name: 'whom', options: () => Object.entries(WHOM).map(([value, say]) => ({ value, say })) }],
      starts: () => ({ whom: '@last' }),
      can: (s, { whom = '' }, ctx) => { const h = isThere(ctx) && meant(whom, ctx); return !!h && h.id !== s.on && h.id !== ctx.habit; },
      because: (_, { whom = '' }, ctx) => (!isThere(ctx) ? 'the cat was out, since nobody was there' : meant(whom, ctx) ? 'the cat lay there already' : whom === '@it' ? 'it was not about a habit that is awake' : 'there was no habit to put it on'),
      act(s, { whom = '' }, ctx) {
        const h = meant(whom, ctx)!;
        lies(s, ctx, h, LONG);
        ctx.tell('laid', 6, { what: called(h, ctx), on: h.id }, h.id);
        return true;
      },
    },
    lift: {
      say: 'lift the cat down', light: true, answers: 'lies',
      can: (s) => s.on !== 0,
      because: () => 'the cat did not lie on any habit',
      act(s, _, ctx) {
        const h = under(lifeOf(ctx));
        rises(s, ctx);
        ctx.tell('lifted', 6, h ? { what: called(h, ctx), on: h.id } : { what: 'it' });
        return true;
      },
    },
  },
  tales: {
    back: { say: [(d) => `There is a cat here. It is the same one. It has nine of them, and this is its ${d.n}. It looks at you as if you had only been to the door.`] },
    lies: { so: lain, many: 'habits that had a cat on them', say: [
      (d) => `The cat has lain down on “${d.what}”. It is warm there. Nobody gets up who has a cat on them.`,
      (d) => `“${d.what}” has a cat on it now, and is sitting very still.`,
      (d) => `The cat has walked round “${d.what}” three times, and is lying on it.`,
      (d) => `The cat has found “${d.what}”, which had only just sat down.`,
    ] },
    stays: { so: lain, many: 'habits that did not get up because of the cat', say: [
      (d) => `“${d.what}” was called. It has looked at the cat, and then at you, and has stayed where it is.`,
      (d) => `Somebody wants something of “${d.what}”. “I would,” it says, very quietly.`,
      (d) => `“${d.what}” would be needed. The cat has stretched out a paw, in its sleep, and laid it on its arm.`,
    ] },
    laid: { so: lain, say: [
      (d) => `The cat has been put on “${d.what}”. It has turned round once, and stays there.`,
      (d) => `The cat lies on “${d.what}”. It was going to do that anyway.`,
    ] },
    lifted: { so: (s, { on }) => on === undefined || s.on !== on, say: [
      (d) => `The cat has been lifted down from “${d.what}”. It was just leaving.`,
      (d) => `“${d.what}” can get up again. It has cat hair on it, and will not hear a word against it.`,
      (d) => `The cat has been lifted down from “${d.what}”, and for a moment it was very long.`,
    ] },
  },
});
const WHOM: Readonly<Record<string, string>> = { '@last': 'whichever habit did something last', '@most': 'whichever habit has done most', '@it': 'the habit that it is about' };
export const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
