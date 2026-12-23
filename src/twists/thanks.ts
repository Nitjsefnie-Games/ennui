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
  /** How often a hand has thanked each. */
  hand: Record<string, number>;
}

const LIMIT = 10;
/** Times running after which the thanks of the same habit are no longer believed. */
const HOLLOW = 6;
const GRUDGE = 3;
/** Times a hand has to thank one before it would do anything. */
const DEVOTED = 3;

const devoted = (s: Thanks, id: number) => (s.hand[id] ?? 0) >= DEVOTED;
const sulks = (s: Thanks, id: number) => !devoted(s, id) && (s.owed[id] ?? 0) >= LIMIT;
/** Whether a habit is waiting to be thanked in this life. */
export const wantsThanks = (life: Life, h: Habit): boolean => {
  const s = life.pastimes.thanks?.s as Thanks | undefined;
  return !!s && h.on && sulks(s, h.id);
};

const called = (h: Readonly<Habit>, ctx: Ctx) => titleOf(ctx.mind!.pastimes, h, ctx.mind!.life);
const pick = (s: Thanks, whom: string, ctx: Ctx): number => {
  if (whom === '@it') return Number(ctx.subject.slice(1));
  if (whom === '@most') return Number(Object.entries(s.owed).reduce((a, b) => (b[1] > a[1] ? b : a), ['0', 0])[0]);
  return Number(whom.slice(1));
};

export const thanks: Twist<Thanks> = {
  id: 'thanks', no: -3, name: 'Manners', v: 1,
  rule: 'A habit wants to be thanked now and then, and does less until it is.',

  // Those that were kept have not been thanked for the life before, either.
  begin: (ctx) => ({ owed: Object.fromEntries(ctx.mind!.life.habits.map((h) => [h.id, LIMIT - 2])), by: {}, asked: {}, given: 0, hand: {} }),

  may(s, h) {
    if (!sulks(s, h.id)) return true;
    const n = (s.asked[h.id] = (s.asked[h.id] ?? 0) + 1);
    return n % GRUDGE === 0;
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
    for (const id of Object.keys(s.owed)) if (!habits.some((h) => h.id === Number(id))) for (const list of [s.owed, s.by, s.asked, s.hand]) delete list[id];
    // Whoever is not heard says it again, and not all at once.
    const left = habits.filter((h) => h.on && sulks(s, h.id));
    if (left.length > 0) ctx.signal('sulks', `h${left[Math.floor(ctx.now / 60) % left.length]!.id}`);
    return ctx.now - ctx.here > 600 ? 600 : 60;
  },

  signals: { sulks: { say: 'a habit has not been thanked' } },
  senses: {
    owed: { say: 'what the one it is about has done unthanked', read: (s, ctx) => Math.max(0, s.owed[pick(s, '@it', ctx)] ?? 0), steps: [5, 10, 15, 25, 50, 100], show: (v) => `${v} times` },
  },
  deeds: {
    thank: {
      say: 'thank {whom}', chore: 'saying thank you', answers: 'sulks', about: ['owed'],
      called: () => 'say thank you',
      slots: [{
        name: 'whom',
        options: (s, forHabit) => (forHabit
          ? [{ value: '@it', say: 'the one it is about' }, { value: '@most', say: 'whoever has done most' }]
          : Object.keys(s.owed).filter((id) => sulks(s, Number(id))).map((id) => ({ value: `h${id}`, say: 'it' }))),
      }],
      fits: (s, args, ctx) => ['@it', '@most'].filter((x) => `h${pick(s, x, ctx)}` === args.whom).map((x) => `whom=${x}`),
      can: (s, args, ctx) => (s.owed[pick(s, args.whom ?? '', ctx)] ?? 0) > 0,
      act(s, args, ctx) {
        const id = pick(s, args.whom ?? '', ctx);
        const was = s.by[id];
        const times = was?.who === ctx.habit ? was.times + 1 : 1;
        const { habits } = ctx.mind!.life;
        const it = habits.find((h) => h.id === id);
        const who = it ? called(it, ctx) : 'It';
        const waited = sulks(s, id);
        s.by[id] = { who: ctx.habit, times };
        s.given += 1;
        delete s.asked[id];
        ctx.first('sense', 'owed');
        if (ctx.habit === 0) {
          s.owed[id] = -2 * LIMIT;
          s.hand[id] = (s.hand[id] ?? 0) + 1;
          if (s.hand[id] === DEVOTED) {
            ctx.first('rule', 'devoted');
            ctx.tell('devoted', 12, { who });
            return true;
          }
          ctx.first('rule', 'thanked');
          ctx.tell('thanked', 6, { who });
          return true;
        }
        const hollow = times > HOLLOW;
        s.owed[id] = hollow ? LIMIT >> 1 : 0;
        const by = called(habits.find((h) => h.id === ctx.habit)!, ctx);
        if (hollow) {
          ctx.first('failure', 'hollow');
          ctx.tell('hollow', 6, { who, by });
        } else if (s.by[ctx.habit]?.who === id && ctx.first('rule', 'mutual')) ctx.tell('mutual', 10, { who, by });
        else if (ctx.first('rule', 'passed')) ctx.tell('passed', 9, { who, by });
        return waited && !hollow;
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
    passed: { say: [(d) => `“${d.by}” said thank you to “${d.who}”, in your name. It has been accepted.`] },
    mutual: { say: [(d) => `“${d.who}” and “${d.by}” thank each other now. It is not clear that either of them has anything else to do.`] },
    hollow: { bad: true, many: 'thanks that nobody believed', say: [
      (d) => `“${d.by}” has thanked “${d.who}” so many times running that it has begun to sound like a draught.`,
      (d) => `“${d.who}” has asked “${d.by}” what for. “${d.by}” did not know.`,
    ] },
  },
};
