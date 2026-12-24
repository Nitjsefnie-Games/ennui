import { cardsHeld, isLeave, isOutdated, mind, nameOf, placeOf, roomFor, titleOf } from '../core/habits.ts';
import { isDone } from '../core/lives.ts';
import { mix } from '../core/rand.ts';
import type { Args, Ctx, DoCard, Habit, HabitDraft, Life, Twist } from '../core/types.ts';
import { variants } from '../core/vary.ts';

/**
 * What a life that is not the first carries with it whatever its rules are: habits that were left behind and turn up again,
 * habits that were kept and have nowhere to go yet, and leave to go on from what is known by heart.
 */
export interface Past {
  /** The habits left behind that have been here, by their number in the life before. */
  been: number[];
  /** Who stands at the door. */
  door: Caller | null;
  /** A second one, when they come as two. Only one of them is let in. */
  other: Caller | null;
  since: number;
  /** Everybody who used to work in the pastime that has just opened: one of them may stay. */
  crowd: number[];
  /** The last pastime they came for. */
  gathered: string;
  /** How long somebody has been here with nothing new to see, and how much had been met by then. */
  quiet: number;
  met: number;
  came: number;
  /** Those who were sent away, and may try once more under another name. */
  sent: number[];
  /** Those who were let in, and when: whoever is never called on does not stay. */
  inside: Record<string, number>;
  /** What each homeless habit has taken on meanwhile: a signal, as `pastime.key`. */
  lent: Record<string, string>;
  /** What the newest pastime has had done for it since a hand last did anything there. */
  alone: { p: string; n: number; t: number; hand: number };
  told: string;
  /** How often they have come together. */
  times: number;
}
export interface Caller {
  id: number;
  draft: HabitDraft;
  /** The card that is not what it was, or -1. */
  card: number;
  done: number;
  /** It does not say which of its cards it has changed. */
  silent?: true;
  /** What it has been tired of since, and brings along. */
  gift?: number;
  /** The habit whose place it would like. */
  instead?: number;
}

/** Deeds done by habits, and none by a hand, after which what is known by heart can be left to itself. */
const ENOUGH = 12;
const BEAT = 10;
/** It comes when it has been quiet for so many seconds. */
const QUIET = 150;
const SOON = 100;
/** Seconds in what is known by heart after which it can be left in any state. Nobody is kept where they do not get on. */
const LONG = 360;
/** Something that was kept and does not belong here is in a hurry: half as many, and less than half as long. */
const HURRY = { enough: 6, long: 150 };
/** Seconds after which whoever is not answered sees to it themselves. */
const WAITS = 90;
/** How long a pastime has been open before those who knew it come, and how many of them there is room to look at. */
const SETTLE = 40;
const CROWD = 6;
/** Seconds they stand about. */
const GATHERED = 120;
const GIFT = 25;
/** Seconds after which one that was let in and never called on has had enough. */
const BORED = 600;

export const callers = (life: Life): Caller[] => {
  const s = life.pastimes.past?.s as Past | undefined;
  return s ? [s.door, s.other].filter((x) => x !== null) : [];
};
/** For how long those who have come, or whoever is at the door, are going to stand there still. Nothing while nobody is. */
export function sayLeaves(life: Life): string {
  const s = life.pastimes.past?.s as Past | undefined;
  if (!s || (!s.door && s.crowd.length === 0)) return '';
  const [left, one] = s.crowd.length > 0 ? [GATHERED - s.since, s.crowd.length === 1] : [WAITS - s.since, !s.other];
  if (left <= 45) return `${one ? 'It' : 'They'} will not stand there much longer.`;
  return `${one ? 'It waits' : 'They wait'} for another minute or ${left > 90 ? 'two' : 'so'}.`;
}
/** Whether what a habit does can be done in this life yet. */
export function athome(life: Life, h: Pick<Habit, 'when' | 'dos'>): boolean {
  if (!life.pastimes[h.when.p]) return false;
  for (const d of h.dos) if (d.p !== h.when.p && !life.pastimes[d.p] && !isLeave(d)) return false;
  return true;
}

const wasKept = (life: Life, h: Readonly<Habit>): boolean => life.kept.some((k) => k.kind === 'habit' && k.data === h.id);

/** The habits that were all at home when that was last asked, and in which places. It is so until there is another list or a longer one: what has opened stays open, and what a habit does never changes. */
let atHome: Pick<Life, 'habits' | 'pastimes'> & { among: number } | undefined;
/** A habit that has nowhere to go yet, and has not taken on anything else than this. Mostly there is none, and it is asked for every signal that nobody answers. */
function homeless(s: Past, life: Life, p: string, key: string): Habit | undefined {
  const { habits, pastimes } = life;
  if (atHome?.habits === habits && atHome.among === habits.length && atHome.pastimes === pastimes) return undefined;
  let all = true;
  for (const h of habits) if (!athome(life, h)) {
    all = false;
    if (h.on && (s.lent[h.id] ?? `${p}.${key}`) === `${p}.${key}`) return h;
  }
  if (all) atHome = { habits, pastimes, among: habits.length };
  return undefined;
}

/** Those who are waiting for one of them to be chosen, as they were in the life before. */
export const crowd = (life: Life): Habit[] => {
  const s = life.pastimes.past?.s as Past | undefined;
  return (s?.crowd ?? []).flatMap((id) => life.before.find((h) => h.id === id) ?? []);
};

/** Where the last of the deal was open when that was last asked: nothing newer is to come there. Every deed asks, and to look up one of many places takes longer than all the rest. */
let allOpen: Pick<Life, 'deal' | 'pastimes'> | undefined;
function newest({ deal, pastimes }: Life): string {
  let i = deal.length - 1;
  if (allOpen?.deal === deal && allOpen.pastimes === pastimes) return deal[i]!;
  if (deal[i]! in pastimes) allOpen = { deal, pastimes };
  while (i >= 0 && !pastimes[deal[i]!]) i--;
  return deal[i]!;
}
const fits = (life: Life, d: HabitDraft) => cardsHeld(life) + roomFor(life, d) <= mind(life);

export const past: Twist<Past> = {
  id: 'past', no: -1, name: 'The door', v: 1,
  rule: 'What you left behind has not gone far.',

  begin: () => ({ been: [], door: null, other: null, since: 0, crowd: [], gathered: '', quiet: 0, met: 0, came: 0, sent: [], inside: {}, lent: {}, alone: { p: '', n: 0, t: 0, hand: -60 }, told: '', times: 0 }),

  beat(s, ctx) {
    const { life } = ctx.mind!;
    for (const h of life.habits) if (s.lent[h.id] && athome(life, h)) {
      delete s.lent[h.id];
      if (ctx.first('rule', 'home')) ctx.tell('home', 9, { who: called(h, ctx) });
    }
    if (ctx.now - ctx.here > 30) return 60;
    here(s, ctx);
    left(s, ctx);
    s.quiet += BEAT;
    if (life.wonder > s.met) {
      if (Object.keys(life.firsts).slice(s.met).some((k) => !(k in life.known) && !k.startsWith('habit:'))) s.quiet = Math.min(s.quiet, 0);
      s.met = life.wonder;
    }
    if (s.crowd.length > 0) {
      s.since += BEAT;
      if (s.since >= GATHERED) disperse(s, ctx);
      return BEAT;
    }
    if (!s.door && gather(s, ctx)) return BEAT;
    if (s.door) {
      s.since += BEAT;
      if (s.since >= WAITS) itself(s, ctx);
      return BEAT;
    }
    // The first of them does not wait for a quiet moment.
    if (s.quiet >= QUIET || (s.came === 0 && ctx.now >= SOON)) knock(s, ctx);
    return BEAT;
  },

  did(s, { h, cards }, ctx) {
    const { life, pastimes } = ctx.mind!;
    // The first time that something kept does what it was kept for.
    if (h && h.done === 1 && wasKept(life, h) && athome(life, h)) {
      ctx.first('rule', 'still');
      ctx.tell('still', 9, { who: called(h, ctx) });
    }
    const p = newest(life);
    if (s.alone.p !== p) s.alone = { p, n: 0, t: 0, hand: -60 };
    let mine: DoCard | undefined;
    for (const c of cards) if (c.p === p) mine ??= c;
    if (!mine) return;
    if (!h) s.alone.hand = ctx.now;
    if (h) s.alone.n += 1;
    else if (!pastimes.get(p)!.deeds[mine.key]!.light) s.alone.n = 0;
  },

  unanswered(s, { p, key }, subject, ctx) {
    const { life, pastimes } = ctx.mind!;
    const h = homeless(s, life, p, key);
    if (!h || pastimes.get(p)!.no < 0) return;
    const name = `${p}.${key}`;
    const found = Object.entries(pastimes.get(p)!.deeds).find(([, d]) => d.answers === key && !d.handOnly);
    if (!found) return;
    const [deed, spec] = found;
    const args: Record<string, string> = {};
    for (const slot of spec.slots ?? []) args[slot.name] = slot.options(life.pastimes[p]!.s, true)[0]?.value ?? '';
    const card = { p, key: deed, args: { ...args, ...spec.starts?.(key) } as Args };
    if (ctx.mind!.act(card, h, subject) === undefined || s.lent[h.id]) return;
    s.lent[h.id] = name;
    ctx.first('rule', 'lent');
    ctx.tell('lent', 10, { who: called(h, ctx), say: spec.chore ?? spec.say });
  },

  signals: { knock: { say: 'an old habit is at the door', once: true }, crowd: { say: 'all the old habits of a place are here', once: true } },
  senses: {
    did: { say: 'how often it was called on in the last life', read: (s) => s.door?.done ?? 0, steps: [1, 30, 100, 500, 2000], show: (v) => (v === 1 ? 'once' : `${v} times`) },
  },
  deeds: {
    take: {
      say: 'have {which} back', chore: 'choosing among old habits', answers: 'crowd', light: true, called: () => 'have the one that did most back',
      slots: [{ name: 'which', options: (s, forHabit) => (forHabit ? [{ value: '@most', say: 'the one that did most' }] : s.crowd.map((id) => ({ value: `h${id}`, say: 'it' }))) }],
      can: (s, args, ctx) => {
        const h = chosen(s, args.which, ctx);
        return !!h && fits(ctx.mind!.life, h);
      },
      because: (s) => (s.crowd.length > 0 ? 'there was no room for it in your mind' : 'nobody had come'),
      act(s, args, ctx) {
        const h = chosen(s, args.which, ctx)!;
        const who = called(h, ctx);
        [s.crowd, s.since, s.quiet] = [[], 0, 0];
        s.been.push(h.id);
        ctx.mind!.write({ name: titleOf(ctx.mind!.pastimes, h), when: h.when, ifs: h.ifs, dos: h.dos });
        ctx.first('rule', 'taken');
        ctx.tell('taken', 8, { who });
        return true;
      },
    },
    in: {
      say: 'let it in', answers: 'knock', light: true, can: (s, _, ctx) => !!s.door && fits(ctx.mind!.life, s.door.draft),
      because: (s) => (s.door ? 'there was no room for it in your mind' : 'nobody was at the door'),
      act: (s, _, ctx) => (enter(s, s.door!, ctx), true),
    },
    other: {
      say: 'let the other one in', light: true, can: (s, _, ctx) => !!s.other && fits(ctx.mind!.life, s.other.draft),
      because: (s) => (s.other ? 'there was no room for it in your mind' : 'there was no other one at the door'),
      act: (s, _, ctx) => (enter(s, s.other!, ctx), true),
    },
    swap: {
      say: 'give it the place it asks for', light: true,
      can: (s, _, ctx) => !!s.door?.instead && ctx.mind!.life.habits.some((h) => h.id === s.door!.instead && h.on),
      because: (s) => (!s.door ? 'nobody was at the door' : s.door.instead ? 'the one whose place it wanted was gone' : 'it did not ask for anybody’s place'),
      act(s, _, ctx) {
        const { draft, instead } = s.door!;
        const old = ctx.mind!.life.habits.find((h) => h.id === instead)!;
        close(s);
        ctx.mind!.rest(old.id, false);
        ctx.mind!.write(settled(draft, ctx), old.id);
        ctx.first('rule', 'swapped');
        ctx.tell('swapped', 9, { who: atDoor(draft, ctx), other: called(old, ctx) });
        return true;
      },
    },
    away: {
      say: 'send it away', answers: 'knock', light: true, can: (s) => !!s.door,
      because: () => 'nobody was at the door',
      act(s, _, ctx) {
        const { id, draft } = s.door!;
        const again = s.sent.includes(id);
        s.sent.push(id);
        ctx.first('rule', 'away');
        ctx.tell(again ? 'awayagain' : 'away', 5, { who: atDoor(draft, ctx) });
        close(s);
        return true;
      },
    },
    go: {
      say: 'go on without this', handOnly: true, light: true,
      can: (s, _, ctx) => {
        const { life } = ctx.mind!;
        const p = newest(life);
        return s.told === p && !isDone(life, p);
      },
      act(_s, _, ctx) {
        ctx.tell('go', 9, { what: ctx.mind!.pastimes.get(newest(ctx.mind!.life))!.name });
        ctx.mind!.go();
        return true;
      },
    },
  },
  tales: {
    still: { say: [(d) => `“${d.who}”. It was done before you had thought of it. Your hand has remembered that much.`] },
    waits: { say: [(d) => `“${d.what}” has come along as well. Nobody here knows what it is for. It has been put down beside the candle, facing the door.`] },
    pulls: { say: [(d) => `“${d.what}” has moved a little nearer to the door. You could go on, if only for its sake.`] },
    long: { say: [() => 'You have been here for as long as anybody needs to be who knows how it ends. You could go on.'] },
    enough: { say: [
      () => 'Nothing here has needed you for a while. You know how it ends. You could go on.',
      () => 'It does all of this without you now. It did the last time, too.',
    ] },
    go: { say: [(d) => `You leave the ${d.what} to what you have made of it, and do not look back. You looked back the last time.`] },
    lent: { say: [(d) => `“${d.who}” has found nothing here of what it knows. It has ${instead(String(d.say))} instead, until something comes along.`] },
    home: { say: [(d) => `“${d.who}” knows where it is now. It has put down whatever it was doing, in the middle.`] },
    first: { say: [(d) => `There is somebody at the door. It is “${d.who}”. You left it behind. It says that it has changed.`] },
    knock: { many: 'old habits at the door', say: [
      (d) => `“${d.who}” is at the door, from the life before. It says that it is not what it was. It says so about one of its cards.`,
      (d) => `“${d.who}” is at the door again, from the life before. It is holding one of its cards behind its back.`,
    ] },
    // They come once for a pastime, and are never told of in the same words.
    crowd: { say: [(d) => [
      `They are all here: ${d.n} habits you had in the ${d.where}, standing about as if it were the last life. One of them could stay.`,
      `Everybody who ever did anything for you in the ${d.where} has come to see it open. There are ${d.n} of them, and one chair.`,
      `The ${d.where} is open, and there is a queue: ${d.n} of your old habits, in the order in which you wrote them. Only the first few have noticed that it is for one place.`,
    ][Number(d.nth) % 3]!] },
    alone: { say: [(d) => `“${d.who}” has come to see the ${d.where} open. It is the only one that ever did anything there, and has brought a chair.`] },
    taken: { say: [
      (d) => `“${d.who}” has sat down. It is exactly as you left it. The others say that they only came for the walk.`,
      (d) => `You pointed at “${d.who}”. The rest of them have gone home in twos and threes, not talking.`,
    ] },
    dispersed: { say: [() => 'Nobody was asked to stay, and so nobody did. The chair is still warm from being looked at.'] },
    two: { say: [(d) => `Two of them at the door, “${d.who}” and “${d.other}”. They used to work together. There is room for one.`] },
    practised: { say: [(d) => `“${d.who}” is at the door. You never once had a use for it. It has been practising.`] },
    silent: { say: [(d) => `“${d.who}” is at the door. One of its cards is not what it was, and it will not say which. It would like to know whether you ever read them.`] },
    gift: { say: [(d) => `“${d.who}” is at the door, with a bag. Whatever it has got tired of since you last saw it is in there, and you may have it.`] },
    rival: { say: [(d) => `“${d.who}” is at the door. It has seen “${d.other}” through the window, and says that this used to be its place.`] },
    swapped: { say: [(d) => `“${d.who}” sits where “${d.other}” sat. “${d.other}” is resting, and wants everybody to hear it.`] },
    unchanged: { say: [(d) => `“${d.who}” is at the door. It has not changed at all, and says so twice.`] },
    disguise: { say: [(d) => `Somebody called “${d.who}” is at the door. You have never heard of them. They are standing exactly like somebody you sent away.`] },
    in: { say: [
      (d) => `“${d.who}” has come in, and has started already. It still knows where everything is.`,
      (d) => `You let “${d.who}” in. It hung up its coat on the hook it always used.`,
    ] },
    left: { say: [(d) => `“${d.who}” has gone again. In all this time nobody has asked it for anything. It has left the key.`] },
    away: { say: [
      (d) => `You sent “${d.who}” away. It said it had only been passing.`,
      (d) => `“${d.who}” has gone. It left its cards on the step, and then came back for them.`,
    ] },
    awayagain: { say: [() => 'You sent it away for the second time. It took the false name with it.'] },
    itself: { say: [(d) => `Nobody opened, so “${d.who}” has let itself in. The key was where you always leave it.`] },
    gone: { say: [(d) => `Nobody answered the door. “${d.who}”, your habit from the life before, has gone again.${d.full ? ' There was no room for it in any case.' : ''}`] },
    last: { say: [() => 'Nobody is at the door. You looked. Everything you left behind has been by.'] },
  },
};

/** A chore is “digging”, a deed “trim the wick”. */
const instead = (say: string) => (/ing$/.test(say.split(' ')[0]!) ? `taken up ${say}` : `decided to ${say}`);

/** Says when what is known by heart can be left: once habits do it all, or after a long while in any case. */
function here(s: Past, ctx: Ctx) {
  const { life } = ctx.mind!;
  const p = newest(life);
  if (s.alone.p !== p) s.alone = { p, n: 0, t: 0, hand: -60 };
  s.alone.t += BEAT;
  // A thing kept from somewhere else lies about until there is somewhere to put it.
  const lost = life.kept.find((k) => k.kind !== 'habit' && k.kind !== 'word' && life.deal.indexOf(k.p) > 1 && !life.pastimes[k.p]);
  if (lost && s.alone.t >= 2 * BEAT && ctx.first('rule', 'waits')) ctx.tell('waits', 8, { what: lost.say });
  const [enough, long] = lost ? [HURRY.enough, HURRY.long] : [ENOUGH, LONG];
  // Nobody is told so in the middle of something, unless they never stop.
  const busy = ctx.now - s.alone.hand < 60 && s.alone.t < 2 * long;
  if (s.told === p || !life.finished[p] || isDone(life, p) || busy || (s.alone.n < enough && s.alone.t < long)) return;
  s.told = p;
  const how = s.alone.n < enough ? (lost ? 'pulls' : 'long') : 'enough';
  ctx.first('rule', how);
  ctx.tell(how, 11, lost && { what: lost.say });
}

const chosen = (s: Past, which = '', ctx: Ctx): Habit | undefined =>
  ctx.before.find((h) => h.id === (which === '@most' ? s.crowd[0] : Number(which.slice(1))) && s.crowd.includes(h.id));

/** When a pastime opens that they knew, they come together. The first two of a life are too soon for that. */
function gather(s: Past, ctx: Ctx): boolean {
  const { life, pastimes } = ctx.mind!;
  const p = newest(life);
  if (s.gathered === p || !life.finished[p] || life.deal.indexOf(p) < 2 || ctx.now - life.pastimes[p]!.opened < SETTLE) return false;
  s.gathered = p;
  const titles = new Set<string>();
  const all = ctx.before.filter((h) => placeOf(h) === p && h.done > 0 && athome(life, h) && !s.been.includes(h.id) && !life.kept.some((k) => k.kind === 'habit' && k.key === String(h.id)))
    .sort((a, b) => b.done - a.done).filter((h) => !titles.has(called(h, ctx)) && titles.add(called(h, ctx)));
  if (all.length === 0) return false;
  [s.crowd, s.since, s.quiet] = [all.slice(0, CROWD).map((h) => h.id), 0, 0];
  // Which of them it should be is another question in every pastime.
  ctx.first('rule', `crowd-${pastimes.get(p)!.no}`);
  if (all.length === 1) ctx.tell('alone', 13, { who: called(all[0]!, ctx), where: pastimes.get(p)!.name });
  else ctx.tell('crowd', 13, { nth: s.times++, n: ['', '', 'two', 'three', 'four', 'five', 'six'][s.crowd.length]!, where: pastimes.get(p)!.name });
  ctx.signal('crowd');
  return true;
}

function disperse(s: Past, ctx: Ctx) {
  [s.crowd, s.since] = [[], 0];
  ctx.first('failure', 'dispersed');
  ctx.tell('dispersed', 12);
}

function close(s: Past) {
  [s.door, s.other, s.since] = [null, null, 0];
}

/** One that nobody has had any use for goes again, and makes room. */
function left(s: Past, ctx: Ctx) {
  for (const [id, since] of Object.entries(s.inside)) {
    const h = ctx.mind!.life.habits.find((x) => x.id === Number(id));
    if (h && h.heard === 0 && h.made === since && ctx.now - since < BORED) continue;
    delete s.inside[id];
    if (!h || h.heard > 0 || h.made !== since) continue;
    ctx.mind!.forget(h.id);
    ctx.first('rule', 'left');
    ctx.tell('left', 9, { who: called(h, ctx) });
    return;
  }
}

function enter(s: Past, { draft, gift = 0 }: Caller, ctx: Ctx) {
  close(s);
  ctx.mind!.life.ennui += gift;
  s.inside[ctx.mind!.write(settled(draft, ctx)).id] = ctx.now;
  ctx.first('rule', 'in');
  ctx.tell('in', 5, { who: atDoor(draft, ctx) });
}

/** Nobody has answered it. */
function itself(s: Past, ctx: Ctx) {
  const { draft } = s.door!;
  const room = fits(ctx.mind!.life, draft);
  if (room && ctx.first('failure', 'itself')) {
    close(s);
    ctx.mind!.write(settled(draft, ctx));
    ctx.tell('itself', 9, { who: atDoor(draft, ctx) });
  } else {
    close(s);
    ctx.first('failure', 'gone');
    // Whoever has not looked up in all that time is told in any case, once.
    ctx.tell('gone', 12, { who: atDoor(draft, ctx), ...(!room && { full: 1 }) });
  }
}

/** The one who comes, with one of its cards changed. */
function caller(h: Habit, ctx: Ctx, changed = true): Caller {
  const { life, pastimes } = ctx.mind!;
  const old: HabitDraft = { name: titleOf(pastimes, h), when: h.when, ifs: h.ifs, dos: h.dos };
  const all = changed ? variants(pastimes, life, old).filter((v) => v.card !== 0) : [];
  const kinds = [...new Set(all.map((v) => v.card))];
  const card = kinds[mix(life.seed, h.id) % Math.max(1, kinds.length)];
  const alike = all.filter((v) => v.card === card);
  const pick = alike[mix(life.seed, h.id, 1) % Math.max(1, alike.length)];
  return { id: h.id, draft: pick?.draft ?? old, card: pick ? (pick.card === -1 ? h.ifs.length + 1 : pick.card) : -1, done: h.done };
}

const called = (h: Pick<HabitDraft, 'name' | 'when' | 'dos'>, ctx: Ctx) => titleOf(ctx.mind!.pastimes, h, ctx.mind!.life);
/** Once it is in it goes by the cards that it has now. */
const settled = (d: HabitDraft, ctx: Ctx): HabitDraft => (isOutdated(ctx.mind!.pastimes, d, ctx.mind!.life) ? { ...d, name: nameOf(ctx.mind!.pastimes, d) } : d);
/** Whoever is at the door goes by the name they had, also where a card has been changed since: they say that one has, and not which. */
const atDoor = (h: Pick<HabitDraft, 'name' | 'when' | 'dos'>, ctx: Ctx) => titleOf(ctx.mind!.pastimes, h);

interface Queue {
  /** Whose turn it is, and everybody else who has not been here yet. */
  next: Habit;
  waiting: Habit[];
  /** Everybody who could be here, those who have been included. */
  all: Habit[];
}
interface Way {
  key: string;
  /** Who comes like this, or nobody. The words are for its tale. */
  who(q: Queue, s: Past, ctx: Ctx): { door: Caller; other?: Caller; words: Record<string, string>; been: Habit[] } | undefined;
}
/** Ways of coming to the door, each once in a life and in this order, as soon as there is somebody for it. */
const WAYS: readonly Way[] = [
  { key: 'first', who: ({ next }, _, ctx) => ({ door: caller(next, ctx), words: { who: called(next, ctx) }, been: [next] }) },
  {
    key: 'silent',
    who({ next }, _, ctx) {
      const door = caller(next, ctx);
      return door.card < 0 ? undefined : { door: { ...door, silent: true }, words: { who: called(next, ctx) }, been: [next] };
    },
  },
  {
    key: 'two',
    who({ next, waiting }, _, ctx) {
      const pair = waiting.find((h) => h !== next && placeOf(h) === placeOf(next));
      return pair && { door: caller(next, ctx), other: caller(pair, ctx), words: { who: called(next, ctx), other: called(pair, ctx) }, been: [next, pair] };
    },
  },
  { key: 'unchanged', who: ({ next }, _, ctx) => ({ door: caller(next, ctx, false), words: { who: called(next, ctx) }, been: [next] }) },
  {
    key: 'rival',
    who({ waiting }, _, ctx) {
      for (const h of waiting) {
        const sits = ctx.mind!.life.habits.find((x) => x.on && !x.nature && x.when.p === h.when.p && x.when.key === h.when.key);
        if (sits) return { door: { ...caller(h, ctx), instead: sits.id }, words: { who: called(h, ctx), other: called(sits, ctx) }, been: [h] };
      }
      return undefined;
    },
  },
  {
    key: 'practised',
    who({ waiting }, _, ctx) {
      const idle = waiting.find((h) => h.done === 0);
      return idle && { door: caller(idle, ctx), words: { who: called(idle, ctx) }, been: [idle] };
    },
  },
  { key: 'gift', who: ({ next }, _, ctx) => ({ door: { ...caller(next, ctx), gift: GIFT }, words: { who: called(next, ctx) }, been: [next] }) },
  {
    key: 'disguise',
    who({ all }, s, ctx) {
      const back = all.find((h) => s.sent.includes(h.id));
      const who = ['Nobody in particular', 'A cousin', 'Somebody from the shore'][ctx.roll(1, 3)]!;
      const door = back && caller(back, ctx, false);
      return door && { door: { ...door, draft: { ...door.draft, name: who } }, words: { who }, been: [] };
    },
  },
];

function knock(s: Past, ctx: Ctx) {
  const { life } = ctx.mind!;
  const cards = (h: Habit) => JSON.stringify([h.when, h.ifs, h.dos]);
  const mine = new Set(life.habits.map(cards));
  const kept = new Set(life.kept.filter((k) => k.kind === 'habit').map((k) => Number(k.key)));
  // Those of the newest pastime first: that is where one is wanted.
  const here = newest(life);
  const all = ctx.before.filter((h) => !kept.has(h.id) && athome(life, h) && !mine.has(cards(h)));
  const waiting = all.filter((h) => !s.been.includes(h.id))
    .sort((a, b) => Number(placeOf(b) === here) - Number(placeOf(a) === here) || (s.came === 0 ? b.done - a.done : mix(life.seed, a.id) - mix(life.seed, b.id)));
  [s.since, s.quiet] = [0, 0];
  const next = waiting[0];
  if (!next) {
    if (s.came > 0 && life.deal.every((p) => life.pastimes[p]) && ctx.first('rule', 'last')) ctx.tell('last', 9);
    return;
  }
  s.came += 1;
  ctx.first('sense', 'did');
  for (const { key, who } of WAYS) {
    if (`rule:past.${key}` in life.firsts) continue;
    const found = who({ next, waiting, all }, s, ctx);
    if (!found) continue;
    [s.door, s.other] = [found.door, found.other ?? null];
    s.been.push(...found.been.map((h) => h.id));
    ctx.first('rule', key);
    ctx.tell(key, key === 'first' ? 12 : 11, found.words);
    return ctx.signal('knock');
  }
  // It is no news any more that one comes, and so they come less often.
  s.quiet = -QUIET;
  s.been.push(next.id);
  s.door = caller(next, ctx);
  ctx.tell('knock', 8, { who: called(next, ctx) });
  ctx.signal('knock');
}
