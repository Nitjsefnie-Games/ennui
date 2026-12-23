import { titleOf } from '../core/habits.ts';
import type { Ctx, Habit, Life, Twist } from '../core/types.ts';

/** A habit that has not been thanked for a while does only every third thing it is asked for. */
export interface Thanks {
  /** What each habit has done since it was last thanked. Below nothing when a hand has done it. */
  owed: Record<string, number>;
  /** By whom each was last thanked, and how many times running. */
  by: Record<string, { who: number; times: number }>;
  /** How often each has been asked since it began to sulk. */
  asked: Record<string, number>;
  given: number;
  /** How often a hand has thanked each and meant it. */
  hand: Record<string, number>;
  /** When each was last left out while others were thanked, and how many times since anybody has thanked it. */
  left: Record<string, { at: number; times: number }>;
}

const LIMIT = 10;
/** Times running after which the thanks of the same habit are no longer believed. */
const HOLLOW = 6;
/** One that sulks does one thing in so many, and one that has been left out twice running one in so many. */
const GRUDGE = 3;
const SPITE = 5;
/** Times a hand has to thank one and mean it before it would do anything. */
const DEVOTED = 3;

const devoted = (s: Thanks, id: number) => (s.hand[id] ?? 0) >= DEVOTED;
const sulks = (s: Thanks, id: number) => !devoted(s, id) && (s.owed[id] ?? 0) >= LIMIT;
const offended = (s: Thanks, id: number) => (s.left[id]?.times ?? 0) > 1;
const stateOf = (life: Life) => life.pastimes.thanks?.s as Thanks | undefined;
/** The habits that wait to be thanked in this life. */
export const waiting = (life: Life, s = stateOf(life)): Habit[] => (s ? life.habits.filter((h) => h.on && sulks(s, h.id)) : []);
/** What one of them has done since it began to wait, and whether it was left out the last time, or offended by that. */
export function grievance(life: Life, { id }: Pick<Habit, 'id'>): { done: number; left: boolean; offended: boolean } {
  const s = stateOf(life)!;
  return { done: (s.owed[id] ?? LIMIT) - LIMIT, left: (s.left[id]?.times ?? 0) > 0, offended: offended(s, id) };
}

const called = (h: Readonly<Habit>, ctx: Ctx) => titleOf(ctx.mind!.pastimes, h, ctx.mind!.life);
const most = (s: Thanks, ids: readonly (number | string)[]) => Number(ids.reduce((a, b) => (s.owed[b]! > (s.owed[a] ?? 0) ? b : a), 0));
const pick = (s: Thanks, whom: string, ctx: Ctx): number =>
  whom === '@it' ? (/^h\d/.test(ctx.subject) ? Number(ctx.subject.slice(1)) : -1) : whom === '@most' ? most(s, Object.keys(s.owed)) : Number(whom.slice(1));

/** Nobody thanks itself, or waits for that. */
const others = (s: Thanks, ctx: Ctx): number[] => waiting(ctx.mind!.life, s).map((h) => h.id).filter((id) => id !== ctx.habit);
/** Whom a habit leaves out. */
const BUT: Record<string, { say: string; pick(s: Thanks, all: number[], ctx: Ctx): number | undefined }> = {
  '@but-long': { say: 'whoever was left out longest ago', pick: (s, all) => all.toSorted((a, b) => (s.left[a]?.at ?? -1) - (s.left[b]?.at ?? -1))[0] },
  '@but-most': { say: 'whoever has done most', pick: (s, all) => most(s, all) },
  '@but-it': { say: 'the one it is about', pick: (s, _, ctx) => pick(s, '@it', ctx) },
};
/** Everybody at once, or everybody but one. */
const atOnce = (whom: string) => whom === '@all' || /^@?but-/.test(whom);
function meant(s: Thanks, whom: string, ctx: Ctx): number[] {
  if (!atOnce(whom)) return [pick(s, whom, ctx)];
  const all = others(s, ctx);
  const but = whom === '@all' ? undefined : BUT[whom] ? BUT[whom].pick(s, all, ctx) : Number(whom.slice('but-h'.length));
  return all.filter((id) => id !== but);
}

export const thanks: Twist<Thanks> = {
  id: 'thanks', no: -3, name: 'Manners', v: 2,
  migrations: { 1: (s) => ({ ...(s as object), left: {} }) },
  rule: 'A habit wants to be thanked now and then, and does less until it is.',

  // Those that were kept have not been thanked for the life before, either.
  begin: (ctx) => ({ owed: Object.fromEntries(ctx.mind!.life.habits.map((h) => [h.id, LIMIT - 2])), by: {}, asked: {}, given: 0, hand: {}, left: {} }),

  may(s, h) {
    if (!sulks(s, h.id)) return true;
    const n = (s.asked[h.id] = (s.asked[h.id] ?? 0) + 1);
    return n % (offended(s, h.id) ? SPITE : GRUDGE) === 0;
  },

  did(s, { h }, ctx) {
    if (!h) return;
    // Before anybody has been thanked at all, nobody waits long to say so.
    const n = (s.owed[h.id] = (s.owed[h.id] ?? (s.given === 0 ? LIMIT - 4 : 0)) + 1);
    if (n !== LIMIT || devoted(s, h.id)) return;
    const polite = h.dos.some((d) => d.p === 'thanks');
    const first = ctx.first('rule', 'sulks');
    if (polite && ctx.first('failure', 'polite')) ctx.tell('polite', 12, { who: called(h, ctx) });
    else ctx.tell('sulks', first ? 12 : 4, { who: called(h, ctx) });
    ctx.signal('sulks', `h${h.id}`);
  },

  beat(s, ctx) {
    const { habits } = ctx.mind!.life;
    for (const id of Object.keys(s.owed)) if (!habits.some((h) => h.id === Number(id))) for (const list of [s.owed, s.by, s.asked, s.hand, s.left]) delete list[id];
    // Whoever is not heard says it again, and not all at once.
    const all = waiting(ctx.mind!.life, s);
    if (all.length > 1) ctx.first('sense', 'waiting');
    if (all.length > 0) ctx.signal('sulks', `h${all[Math.floor(ctx.now / 60) % all.length]!.id}`);
    return ctx.now - ctx.here > 600 ? 600 : 60;
  },

  signals: { sulks: { say: 'a habit has not been thanked' } },
  senses: {
    owed: { say: 'what the one it is about has done unthanked', read: (s, ctx) => Math.max(0, s.owed[pick(s, '@it', ctx)] ?? 0), steps: [5, 10, 15, 25, 50, 100], show: (v) => `${v} times` },
    waiting: { say: 'the number of habits that wait to be thanked', read: (s, ctx) => waiting(ctx.mind!.life, s).length, steps: [2, 3, 4, 5, 6] },
  },
  deeds: {
    thank: {
      say: 'thank {whom}', chore: 'saying thank you', answers: 'sulks', about: ['owed', 'waiting'],
      called: ({ whom = '' }) => (atOnce(whom) ? `thank everybody${whom === '@all' ? '' : ` but ${BUT[whom]?.say ?? 'one'}`}` : 'say thank you'),
      slots: [{
        name: 'whom',
        options(s, forHabit) {
          if (forHabit) return [
            { value: '@it', say: 'the one it is about' }, { value: '@most', say: 'whoever has done most' }, { value: '@all', say: 'everybody who waits for it' },
            ...Object.entries(BUT).map(([value, { say }]) => ({ value, say: `everybody but ${say}` })),
          ];
          const all = Object.keys(s.owed).filter((id) => sulks(s, Number(id)));
          return [
            ...all.map((id) => ({ value: `h${id}`, say: 'it' })),
            ...(all.length > 1 ? [{ value: '@all', say: 'everybody' }, ...all.map((id) => ({ value: `but-h${id}`, say: 'everybody but one' }))] : []),
          ];
        },
      }],
      fits(s, { whom = '' }, ctx) {
        const [one] = meant(s, whom, ctx);
        const same = (x: string) => JSON.stringify(meant(s, x, ctx)) === JSON.stringify(meant(s, whom, ctx));
        return (atOnce(whom) ? ['@all', ...Object.keys(BUT)] : ['@it', '@most']).filter((x) => one !== undefined && same(x)).map((x) => `whom=${x}`);
      },
      can(s, { whom = '' }, ctx) {
        const to = meant(s, whom, ctx);
        return to.length > 0 && to.every((id) => (s.owed[id] ?? 0) > 0);
      },
      because: (_, { whom = '' }, ctx) => (whom === '@it' && !/^h\d/.test(ctx.subject) ? 'it was not about a habit' : whom === '@it' ? 'it had been thanked for everything already' : 'nobody else was waiting to be thanked'),
      act(s, { whom = '' }, ctx) {
        const { habits } = ctx.mind!.life;
        const name = (id: number) => { const h = habits.find((x) => x.id === id); return h ? called(h, ctx) : 'It'; };
        const to = meant(s, whom, ctx);
        // Everybody watches a hand. What a habit says to one is heard by nobody else.
        const out = ctx.habit === 0 || (atOnce(whom) && whom !== '@all') ? others(s, ctx).filter((id) => !to.includes(id)) : [];
        const waited = to.some((id) => sulks(s, id));
        const hollow = to.filter((id) => thanked(s, id, to.length === 1 || out.length > 0, out.length > 0, ctx));
        for (const id of out) leaveOut(s, id, ctx.now);
        s.given += 1;
        ctx.first('sense', 'owed');
        const [who, by] = [name(to[0]!), ctx.habit === 0 ? '' : name(ctx.habit)];
        const loyal = ctx.habit === 0 ? to.filter((id) => s.hand[id] === DEVOTED) : [];
        if (loyal.length > 0) {
          ctx.first('rule', 'devoted');
          if (loyal.length === 1) ctx.tell('devoted', 12, { who: name(loyal[0]!) });
          else ctx.tell('devotees', 12, { n: loyal.length });
        }
        const hurt = out.find((id) => offended(s, id));
        if (hurt !== undefined) {
          ctx.first('failure', 'offended');
          ctx.tell('offended', 9, { who: name(hurt) });
        } else if (hollow.length > 0) {
          ctx.first('failure', 'hollow');
          ctx.tell('hollow', 6, { who: name(hollow[0]!), by });
        } else if (out.length > 0) {
          const how = to.length > 1 ? 'but' : 'alone';
          ctx.tell(how, ctx.first('rule', how) ? 10 : 6, { who: how === 'but' ? name(out[0]!) : who, by });
        } else if (to.length > 1) ctx.tell('everybody', ctx.first('rule', 'everybody') ? 9 : 4, { by });
        else if (ctx.habit === 0) {
          ctx.first('rule', 'thanked');
          if (loyal.length === 0) ctx.tell('thanked', 6, { who });
        } else if (s.by[ctx.habit]?.who === to[0] && ctx.first('rule', 'mutual')) ctx.tell('mutual', 10, { who, by });
        else if (ctx.first('rule', 'passed')) ctx.tell('passed', 9, { who, by });
        return ctx.habit === 0 || (waited && hollow.length === 0);
      },
    },
  },
  tales: {
    sulks: { many: 'habits that felt nobody had noticed', say: [
      (d) => `“${d.who}” has stopped, and is looking at you. It has done this over and over, and nobody has said a word.`,
      (d) => `“${d.who}” still does it, one time in three, and sighs.`,
      (d) => `Nobody has thanked “${d.who}”. It says that it is fine.`,
    ] },
    polite: { say: [(d) => `“${d.who}” has thanked everybody, and nobody has thanked “${d.who}”. It has only just noticed.`] },
    thanked: { many: 'habits you thanked yourself', say: [
      (d) => `You thanked “${d.who}”. It has gone red, and will be doing it for a good while yet.`,
      (d) => `You said thank you to “${d.who}”. It was not expecting that from you.`,
    ] },
    devoted: { say: [(d) => `You have thanked “${d.who}” three times yourself. It says that there is really no need, and means it. It will never ask again.`] },
    devotees: { say: [(d) => `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][Number(d.n)] ?? 'A lot'} of them have heard it from you three times now, and it was meant each time. They will never ask again. They have agreed on that among themselves.`] },
    everybody: { many: 'times everybody was thanked at once', say: [
      (d) => `${d.by ? `“${d.by}” has` : 'You have'} thanked all of them at once. They go back to work. Not one of them believes that it was meant.`,
      (d) => `${d.by ? `“${d.by}” has` : 'You have'} thanked everybody. It was taken the way one takes weather.`,
    ] },
    but: { many: 'times one was left out', say: [
      (d) => `${d.by ? `“${d.by}”` : 'You'} thanked everybody but “${d.who}”. The others know now that they were meant. “${d.who}” says nothing, and is suddenly very busy.`,
      (d) => `Everybody has been thanked, and “${d.who}” has not. The others stand a little straighter. “${d.who}” is looking for what it did wrong, and works while it looks.`,
    ] },
    alone: { many: 'times only one was thanked', say: [(d) => `${d.by ? `“${d.by}”` : 'You'} thanked “${d.who}”, and nobody else. It has been noticed, and a great deal is suddenly being done.`] },
    offended: { bad: true, many: 'habits that were left out once too often', say: [
      (d) => `“${d.who}” has been left out again. It does one thing in five now, and has forgotten every kind word you ever said to it.`,
      (d) => `Everybody was thanked but “${d.who}”, again. It has turned its chair round.`,
    ] },
    passed: { say: [(d) => `“${d.by}” said thank you to “${d.who}”, in your name. It has been accepted.`] },
    mutual: { say: [(d) => `“${d.who}” and “${d.by}” thank each other now. It is not clear that either of them has anything else to do.`] },
    hollow: { bad: true, many: 'thanks that nobody believed', say: [
      (d) => `“${d.by}” has thanked “${d.who}” so many times running that it has begun to sound like a draught.`,
      (d) => `“${d.who}” has asked “${d.by}” what for. “${d.by}” did not know.`,
    ] },
  },
};

/** One of them is thanked. Returns whether it has heard that too often to believe it: never where somebody else was left out. */
function thanked(s: Thanks, id: number, personal: boolean, chosen: boolean, ctx: Ctx): boolean {
  const was = s.by[id];
  const times = was?.who === ctx.habit && !chosen ? was.times + 1 : 1;
  s.by[id] = { who: ctx.habit, times };
  delete s.asked[id];
  if (s.left[id]) s.left[id].times = 0;
  if (ctx.habit === 0) {
    s.owed[id] = -2 * LIMIT;
    if (personal) s.hand[id] = (s.hand[id] ?? 0) + 1;
    return false;
  }
  s.owed[id] = times > HOLLOW ? LIMIT >> 1 : 0;
  return times > HOLLOW;
}

/** The first time it wants to be seen to work, and the second time running it is through with that. */
function leaveOut(s: Thanks, id: number, at: number) {
  const times = (s.left[id]?.times ?? 0) + 1;
  s.left[id] = { at, times };
  delete s.asked[id];
  if (times === 1) s.owed[id] = 0;
  else delete s.hand[id];
}
