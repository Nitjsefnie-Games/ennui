import { cardsHeld, mind, nameOf, roomFor } from '../core/habits.ts';
import type { Args, Ctx, DoCard, Life, Twist } from '../core/types.ts';

/** Whatever a hand does, it does once more a little later, to whoever or whatever it would be about by then. */
interface Echo {
  due: { at: number; card: DoCard; good: boolean; times: number }[];
  /** How many times it has done something again. */
  done: number;
  warned: boolean;
  /** How often it has done each thing again, by its card. */
  often: Record<string, number>;
  /** How often running it has been held still, and until when it is asleep because of that. */
  held: number;
  numb: number;
}

/** What a hand is about to do again, in words. */
const says = (ctx: Ctx, card: DoCard) => nameOf(ctx.mind!.pastimes, { when: card, dos: [card] }, ctx.mind!.life);
export const coming = (life: Life): DoCard | undefined => (life.pastimes.echo?.s as Echo | undefined)?.due[0]?.card;

const LATER = 25;
/** Seconds before it, in which it can still be held. */
const NOTICE = 6;
const MOST = 24;
/** After so many times, once more is no longer enough. */
const TWICE = 14;
/** And after so many times of one thing, it is a habit. */
const BYITSELF = 5;
/** Times it can be held still running before it goes to sleep, and for how long. */
const HELD = 8;
const SLEEP = 240;

export const echo: Twist<Echo> = {
  id: 'echo', no: -2, name: 'The hand', v: 1,
  rule: 'Whatever your hand does, it does again a little later.',

  begin: () => ({ due: [], done: 0, warned: false, often: {}, held: 0, numb: 0 }),

  did(s, { h, cards, good, fits }, ctx) {
    const card = cards[0]!;
    // What tires nobody is not worth doing again, and what a rule of this life is asked for is no pastime.
    const { no, deeds } = ctx.mind!.pastimes.get(card.p)!;
    if (h || no < 0 || deeds[card.key]!.light || s.numb > 0) return;
    // Not the one it was, but whoever a habit would have meant by it.
    const args: Record<string, string> = { ...card.args };
    for (const name of Object.keys(args)) {
      const fit = fits.find((f) => f.startsWith(`${name}=@`));
      if (fit) args[name] = fit.slice(name.length + 1);
    }
    s.due.push({ at: ctx.now + LATER, card: { ...card, args }, good, times: s.done >= TWICE ? 2 : 1 });
    if (s.due.length > MOST) s.due.shift();
    ctx.mind!.wake(s.due[0]!.at - NOTICE);
  },

  beat(s, ctx) {
    if (s.numb > 0 && ctx.now >= s.numb) {
      s.numb = 0;
      ctx.first('rule', 'awake');
      ctx.tell('awake', 9);
    }
    const next = s.due[0];
    if (!next) return s.numb > 0 ? Math.max(1, s.numb - ctx.now) : 3600;
    if (ctx.now < next.at) {
      if (ctx.now >= next.at - NOTICE && !s.warned) {
        s.warned = true;
        if (s.done > 0) {
          ctx.first('sense', 'good');
          ctx.signal('echo');
        }
      }
      return Math.max(1, next.at - (s.warned ? 0 : NOTICE) - ctx.now);
    }
    s.due.shift();
    s.warned = false;
    again(s, next, ctx);
    const then = s.due[0];
    return then ? Math.max(1, then.at - NOTICE - ctx.now) : 3600;
  },

  signals: { echo: { say: 'your hand is about to do it again' } },
  senses: {
    good: {
      say: 'what it did the first time', read: (s) => (s.due[0]?.good === false ? 'no' : 'yes'), show: (v) => (v === 'yes' ? 'of some use' : 'of no use'),
      options: () => [{ value: 'yes', say: 'of some use' }, { value: 'no', say: 'of no use' }],
    },
  },
  deeds: {
    still: {
      say: 'hold your hand still', answers: 'echo', light: true,
      can: (s) => s.done > 0 && s.due.length > 0,
      because: () => 'your hand was not about to do anything',
      act(s, _, ctx) {
        s.due.shift();
        s.warned = false;
        if (++s.held >= HELD) {
          [s.due, s.held, s.numb] = [[], 0, ctx.now + SLEEP];
          ctx.mind!.wake(s.numb);
          ctx.first('rule', 'numb');
          ctx.tell('numb', 10);
        } else if (ctx.first('rule', 'still')) ctx.tell('still', 8);
        return true;
      },
    },
  },
  tales: {
    first: { say: [(d) => `“${d.what}.” Your hand has just done that again. You were watching it, and it was not you.`] },
    good: { say: [(d) => `“${d.what}.” Your hand has done it once more, by itself. It was even some use.`] },
    bad: { bad: true, many: 'times your hand did it again and should not have', say: [
      (d) => `“${d.what}.” Your hand has done it again. It was the right thing the first time.`,
      (d) => `“${d.what}.” Once would have been enough. Your hand did not know that.`,
    ] },
    air: { say: [(d) => `“${d.what}.” Your hand wanted to do it again, and there was nothing there to do it to. It went through the whole movement.`] },
    habit: { say: [(d) => `“${d.what}.” Your hand has done this again so often that it has made a habit of it. It did not think it had to ask.`] },
    still: { say: [() => 'You are sitting on your hand. You can feel it trying.'] },
    numb: { say: [() => 'You have sat on your hand for so long that it has gone to sleep. It will not do anything again for a while.'] },
    awake: { say: [() => 'Your hand is awake again. It prickles, and has been thinking of something to do.'] },
    twice: { say: [() => 'Your hand has begun to do things a third time. It says it is getting better at them.'] },
  },
};

function again(s: Echo, { card, times, good }: Echo['due'][number], ctx: Ctx) {
  const did = ctx.mind!.act(card as { p: string; key: string; args: Args });
  if (did === undefined) {
    if (s.done > 0 && ctx.first('rule', 'air')) ctx.tell('air', 8, { what: says(ctx, card) });
    return;
  }
  s.done += 1;
  s.held = 0;
  if (ctx.first('rule', 'again')) ctx.tell('first', 12, { what: says(ctx, card) });
  else if (did === false) {
    ctx.first('failure', 'bad');
    ctx.tell('bad', 6, { what: says(ctx, card) });
  } else if (ctx.first('rule', 'good')) ctx.tell('good', 8, { what: says(ctx, card) });
  const key = JSON.stringify(card);
  s.often[key] = did ? (s.often[key] ?? 0) + 1 : 0;
  const { pastimes, life } = ctx.mind!;
  const when = { p: card.p, key: pastimes.get(card.p)!.deeds[card.key]!.answers ?? '' };
  const draft = { name: nameOf(pastimes, { when: card, dos: [card] }), when, ifs: [], dos: [card] };
  // Whatever is on the card has to mean something without a hand, and not only the one who stood there today.
  const lasting = Object.entries(card.args).every(([name, v]) => pastimes.get(card.p)!.deeds[card.key]!.slots!.find((x) => x.name === name)!.options(life.pastimes[card.p]!.s, true).some((o) => o.value === v));
  if (s.often[key]! >= BYITSELF && when.key !== '' && lasting && !life.habits.some((h) => JSON.stringify(h.dos[0]) === key) && cardsHeld(life) + roomFor(life, draft) <= mind(life)) {
    s.often[key] = 0;
    ctx.mind!.write(draft);
    ctx.first('rule', 'habit');
    ctx.tell('habit', 12, { what: says(ctx, card) });
  }
  if (times > 1) {
    s.due.push({ at: ctx.now + LATER, card, good, times: times - 1 });
    if (ctx.first('rule', 'twice')) ctx.tell('twice', 10);
  }
}
