import { ALOUD } from '../core/chronicle.ts';
import { fray } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import { mix } from '../core/rand.ts';
import { sayIf } from '../core/say.ts';
import { unquoted } from '../core/vary.ts';
import type { Ctx, DoCard, Habit, Life, Pastime, Room, Tale, TaleData } from '../core/types.ts';

/**
 * A room in which nothing happens. It is come upon by touching nothing, and any touch is the end of a stay. Whatever comes in
 * comes because of what goes on outside meanwhile: with nothing going on out there, nobody ever would.
 */
export interface Still {
  /** Since when somebody has been sitting there, or -1. */
  since: number;
  /** The longest that anybody has sat there. */
  longest: number;
  /** What has gone on outside since the last one came, one thing a moment, and when that was counted last. */
  n: number;
  counted: number;
  /** All of that, how much of it there had been when something was last said, and how often something called and nobody went. */
  all: number;
  said: number;
  left: number;
  /** Who and what has come, in that order. */
  came: string[];
  /** The habits that sit there as well, and since when. */
  beside: { id: number; at: number }[];
  /** Who or what is at the door, to be told of at the next beat: a line that is told while a habit does something would be that habit's doing. */
  comes: { key: string; d: TaleData } | null;
  /** What was last heard through the wall: what a habit is called, or as much of a story as comes through. */
  heard: { at: number; say: string };
  /** It has asked to be left alone, and then it was. */
  asked: boolean;
  shut: boolean;
}

/** Seconds of touching nothing after which there is one more place than there was. */
export const UNTOUCHED = 180;
/** How many habits have to have done something before that: with fewer there is next to nobody who could come in. */
export const AT_WORK = 5;
/** Seconds that are one moment, however much goes on in them. */
const MOMENT = 8;
const BEAT = 5;
/** Moments before the first of them comes. Everybody after that takes one more than the last, up to so many. */
const FIRST = 2;
const LONGEST = 7;
/** Moments without a word after which somebody at least goes by. */
const SILENT = 4;
/** How often something has to call in vain before it is seen that it can be left be, and how much has to go on where nothing does. */
const LEFT = 2;
const ENOUGH = 7;
/** Seconds since a habit was written after which it can be said that nobody asks it for anything. */
const UNASKED = 300;
/** How many have to have been there before the room wants to be alone, or how many when nobody else has come for so many moments. */
const FULL = 8;
const FEW = 5;
const NOBODY = 20;

/** Seconds in the chair after which somebody who has not moved since is taken to be asleep: the page takes them for gone a moment later. */
const ASLEEP = 590;

const LEAVE: DoCard = { p: 'mind', key: 'leave', args: { long: 'now' } };

export const stateOf = (life: Life): Still | undefined => life.pastimes.still?.s as Still | undefined;
/** Whether there is a door to it. */
export const open = (life: Life): boolean => stateOf(life)?.shut === false;
export const sitting = (life: Life): boolean => (stateOf(life)?.since ?? -1) >= 0;

/** Something that has just gone on outside: a habit did something, something called in vain, something went wrong, or was only told. */
interface Event {
  how: 'did' | 'left' | 'wrong' | 'told';
  h?: Readonly<Habit> | undefined;
  /** The story that was told. */
  text?: string;
}
interface Comer {
  key: string;
  /** Whether this is the moment for it, and the habit it is about, if it is about one. */
  who(e: Event, s: Still, life: Life): Readonly<Habit> | boolean | undefined;
  /** What else there is to say of that habit. */
  more?(h: Readonly<Habit>, pastimes: ReadonlyMap<string, Pastime>): TaleData;
  /** It sits down. */
  sits?: true;
}

/** Those who come, each of them once. The first for whom it is the moment has the door. */
const COMERS: readonly Comer[] = [
  { key: 'wall', who: ({ h }) => h },
  { key: 'call', who: ({ how }) => how === 'left' },
  { key: 'card', who: ({ how }, s, life) => how === 'left' && s.left >= LEFT && !('deed:mind.leave' in life.firsts) },
  { key: 'card-did', who: ({ how }, s, life) => how === 'did' && s.all >= ENOUGH && !('deed:mind.leave' in life.firsts) },
  { key: 'spared', sits: true, who: (_, s, life) => life.habits.find((h) => h.on && h.calls.some((c) => c.by !== undefined && c.by !== h.id && c.at >= s.since)) },
  {
    key: 'stopped', who: (_, s, life) => life.habits.find((h) => h.on && stoppedBy(h, s.since)),
    more: (h, pastimes) => ({ card: sayIf({ pastimes }, h.ifs[h.calls.at(-1)!.card - 1]!) }),
  },
  { key: 'wrong', who: ({ how }) => how === 'wrong' },
  { key: 'resting', sits: true, who: (_, __, life) => life.habits.find((h) => !h.on) },
  { key: 'unasked', sits: true, who: (_, __, life) => life.habits.find((h) => h.on && h.heard === 0 && h.before === undefined && h.calls.length === 0 && life.now - h.made > UNASKED) },
  { key: 'busiest', who: ({ h }, _, life) => (h && h.done >= 20 && life.habits.every((x) => x.done <= h.done) ? h : undefined) },
  { key: 'nature', who: ({ h }) => (h?.nature ? h : undefined) },
  { key: 'worn', who: (_, __, life) => life.habits.find((h) => h.on && h.wear.some((_, i) => fray(h, i) > 0)) },
  { key: 'oldest', who: ({ h }, _, life) => (h && life.habits.length > 3 && life.habits.every((x) => x.id >= h.id) ? h : undefined) },
  { key: 'newest', who: ({ h }, _, life) => (h && life.habits.length > 3 && life.habits.every((x) => x.id <= h.id) ? h : undefined) },
  // Whoever was kept or has been let in again is not waiting anywhere.
  {
    key: 'before', who: (_, __, life) => life.before.filter((h) => !life.kept.some((k) => k.kind === 'habit' && k.key === String(h.id)) && !life.habits.some((x) => cardsOf(x) === cardsOf(h)))
      .reduce<Habit | undefined>((a, b) => (a && a.done >= b.done ? a : b), undefined),
  },
];
const cardsOf = ({ when, ifs, dos }: Readonly<Habit>) => JSON.stringify([when, ifs, dos]);

/** Whether the last thing that happened to a habit since then is that one of its own cards held it back. */
const stoppedBy = ({ calls, ifs }: Readonly<Habit>, since: number): boolean => {
  const last = calls.at(-1);
  return !!last && last.at >= since && last.by === undefined && last.card > 0 && last.card <= ifs.length;
};

/** As much of a story as comes through a wall: which words are lost depends on the moment. */
export function muffled(text: string, at: number): string {
  const words = unquoted(text).split(' ').map((w, i) => (mix(at, i) % 5 < 2 ? '…' : w));
  return words.filter((w, i) => w !== '…' || words[i - 1] !== '…').join(' ').replace(/^… /, '…').replace(/ …$/, '…');
}

const there = (s: Still, ctx: Ctx) => s.since >= 0 && ctx.now <= ctx.here;

/** Something has gone on outside, and somebody is sitting there to hear of it. */
function hears(s: Still, e: Event, ctx: Ctx, say?: string) {
  if (!there(s, ctx)) return;
  const { life, pastimes } = ctx.mind!;
  if (say) s.heard = { at: ctx.now, say };
  if (e.how === 'left') s.left += 1;
  if (ctx.now - s.counted >= MOMENT) [s.n, s.all, s.counted] = [s.n + 1, s.all + 1, ctx.now];
  if (s.asked || s.comes) return;
  const at = (key: string, d: TaleData = {}) => {
    s.comes = { key, d };
    s.said = s.all;
    ctx.mind!.wake(ctx.now + 1);
  };
  /** Nobody comes in, and there is somebody to be heard all the same. */
  const passes = () => {
    if (s.all - s.said < SILENT) return;
    if (e.h) at('passes', { who: titleOf(pastimes, e.h, life) });
    else if (e.text) at('clear', { text: e.text });
  };
  if (s.n < Math.min(LONGEST, FIRST + s.came.length)) return passes();
  for (const { key, who, sits, more } of COMERS) {
    if (s.came.includes(key) || (key.startsWith('card') && s.came.some((x) => x.startsWith('card')))) continue;
    const it = who(e, s, life);
    if (!it) continue;
    s.came.push(key);
    s.n = 0;
    const h = it === true ? undefined : it;
    if (h && sits) s.beside.push({ id: h.id, at: ctx.now });
    return at(key, h && { who: titleOf(pastimes, h, life), n: h.done, ...more?.(h, pastimes) });
  }
  if (s.came.length < (s.n < NOBODY ? FULL : FEW)) return passes();
  s.asked = true;
  at('alone');
}

/** Ends a stay. Nothing goes with it: whoever was on the way still is. */
function ends(s: Still, until: number, ctx: Ctx) {
  const [sat, longest] = [until - s.since, s.longest];
  s.since = -1;
  s.longest = Math.max(longest, sat);
  if (s.asked && !s.comes) {
    s.shut = true;
    ctx.tell('shut', 13);
  } else if (sat >= ASLEEP) ctx.tell('asleep', 6);
  else if (longest >= 60 && minutes(sat) !== minutes(longest) && sat > longest) ctx.tell('longest', 5, { time: minutes(sat) });
}

const minutes = (seconds: number) => ['', 'One minute', 'Two minutes', 'Three minutes', 'Four minutes', 'Five minutes', 'Six minutes', 'Seven minutes', 'Eight minutes', 'Nine minutes', 'Ten minutes'][Math.min(10, Math.floor(seconds / 60))]!;

export const still: Room<Still> = {
  id: 'still', no: -9, name: 'Room', v: 1, rule: '',
  found: (seconds, life) => seconds >= UNTOUCHED && life.habits.filter((h) => h.done > 0).length >= AT_WORK,

  begin: () => ({ since: -1, longest: 0, n: 0, counted: 0, all: 0, said: 0, left: 0, came: [], beside: [], comes: null, heard: { at: -1, say: '' }, asked: false, shut: false }),

  beat(s, ctx) {
    if (s.since < 0) return 60;
    // Whoever has gone away without a word is not sitting there.
    if (ctx.now > ctx.here) {
      ends(s, ctx.here, ctx);
      return 60;
    }
    const { life, pastimes } = ctx.mind!;
    if (s.comes) {
      const { key, d } = s.comes;
      s.comes = null;
      if (key.startsWith('card')) ctx.mind!.meet(LEAVE);
      ctx.tell(key, key === 'alone' ? 14 : key === 'passes' || key === 'clear' ? 5 : 12, d);
      return BEAT;
    }
    for (const it of s.beside) {
      const h = life.habits.find((x) => x.id === it.id);
      if (h && (!h.on || !h.calls.some((c) => c.by === undefined && c.at > it.at))) continue;
      s.beside = s.beside.filter((x) => x !== it);
      if (h) ctx.tell('called', 6, { who: titleOf(pastimes, h, life) });
      break;
    }
    return BEAT;
  },

  did(s, { h }, ctx) {
    if (h && there(s, ctx)) hears(s, { how: 'did', h }, ctx, titleOf(ctx.mind!.pastimes, h, ctx.mind!.life));
  },
  unanswered(s, { p, key }, _, ctx) {
    if (there(s, ctx)) hears(s, { how: 'left' }, ctx, muffled(ctx.mind!.pastimes.get(p)?.signals[key]?.say ?? '', ctx.now));
  },
  told(s, tale: Readonly<Tale>, text, ctx) {
    if (tale.w < ALOUD || !there(s, ctx)) return true;
    hears(s, { how: ctx.mind!.pastimes.get(tale.p)?.tales[tale.kind]?.bad ? 'wrong' : 'told', text: text() }, ctx, muffled(text(), ctx.now));
    return true;
  },

  signals: {}, senses: {},
  deeds: {
    sit: {
      say: 'sit down', handOnly: true, light: true, can: (s) => s.since < 0 && !s.shut,
      act(s, _, ctx) {
        [s.since, s.counted] = [ctx.now, ctx.now];
        ctx.mind!.wake(ctx.now + BEAT);
        if (s.came.length === 0 && s.longest === 0) ctx.tell(ctx.mind!.life.no > 1 ? 'again' : 'begin', 12);
        return true;
      },
    },
    go: {
      say: 'get up', handOnly: true, light: true, can: (s) => s.since >= 0,
      act(s, _, ctx) {
        ends(s, ctx.now, ctx);
        return true;
      },
    },
  },

  tales: {
    begin: { say: [() => 'There is a chair in here, and nothing else. Nothing is going to happen. You are welcome to wait for it.'] },
    again: { say: [() => 'The chair is where it was. It has been a whole life, and nobody has moved it.'] },
    wall: { say: [(d) => `Somebody next door is seeing to something. “${d.who}”, very quietly. It thinks that you are asleep.`] },
    call: { say: [() => 'Something is calling outside. Nobody goes. You do not go, either. After a while it stops.'] },
    card: { say: [() => 'It calls again, and again you leave it be. And that is that: it has been left be. It had not occurred to you that this was something one could do on purpose.'] },
    'card-did': { say: [() => 'All of that has gone on without you. You have left it be the whole time, and nothing has come of it. It had not occurred to you that this was something one could do on purpose.'] },
    spared: { say: [(d) => `“${d.who}” has come in and sat down. It was told that it need not. It does not know what to do with its hands.`] },
    wrong: { say: [() => 'Something has gone wrong out there. You can tell by how quiet everybody has become. Nobody comes in to say so.'] },
    stopped: { say: [(d) => `“${d.who}” was called, came as far as this door and turned round. “${d.card}”, it says. It is only doing what it has been told.`] },
    worn: { say: [(d) => `“${d.who}” has come in to read its cards where it is quiet. It has read one of them twice, and put it back without a word.`] },
    oldest: { say: [(d) => `“${d.who}” has looked in. It was the first, and remembers when you did all of this yourself. It says that you were always in a hurry.`] },
    newest: { say: [(d) => `“${d.who}” has opened the door, said that it was sorry, and shut it again. It is new. Nobody has told it about this room.`] },
    resting: { say: [(d) => `“${d.who}” is in here already. You laid it to rest, and this is where they rest. It has moved over a little.`] },
    unasked: { say: [(d) => `“${d.who}” has come in and sat down beside you. Nobody has ever asked it for anything. It has brought its cards, in case.`] },
    busiest: { say: [(d) => `“${d.who}” has put its head round the door. It has done that ${d.n} times, and wanted to see what it looks like when somebody does not.`] },
    nature: { say: [(d) => `“${d.who}” has been in here for some time. Neither of you had noticed.`] },
    before: { say: [(d) => `There is somebody in the corner. It is “${d.who}”, from the life before. It says that it was told to wait, and that it is not in a hurry.`] },
    called: { say: [(d) => `“${d.who}” is being called. It looks at you, to see whether you have heard it too, and goes.`] },
    longest: { say: [(d) => `${d.time}. You have never sat still for as long as that. Nobody was counting but the chair.`] },
    passes: { many: 'habits that went by outside', say: [
      (d) => `“${d.who}” goes by outside, on the tips of its toes. The floor gives it away.`,
      (d) => `“${d.who}” has stopped at the door and listened. It has heard you doing nothing, and goes on.`,
      (d) => `Out there somebody tells “${d.who}” not to make such a noise. It had not been making any.`,
      (d) => `“${d.who}” is done, and does not come to say so. You hear it wait for a moment, in case you ask.`,
      (d) => `Something is put down very gently on the other side of the wall. That will have been “${d.who}”.`,
    ] },
    clear: { many: 'things that came through the wall', say: [
      (d) => `The wall is thinner than it looks. “${d.text}”`,
      (d) => `For once every word of it comes through: “${d.text}”`,
      (d) => `Somebody out there says it right against the wall: “${d.text}”`,
    ] },
    asleep: { say: [() => 'You have nodded off in the chair. Somebody has carried you back out, and has put you down exactly where you were.'] },
    alone: { say: [() => 'The room would like to be alone for a while. It is nothing that you have done. You have not done anything.'] },
    shut: { say: [() => 'You have shut the door behind you, quietly. There is only a wall there now. It is a very calm wall.'] },
  },
};
