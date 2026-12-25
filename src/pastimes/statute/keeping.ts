import type { Ctx, DeedSpec, TaleData, TaleSpec } from '../../core/types.ts';
import { busyElsewhere, savesForTwo } from '../gifts.ts';
import { atomsOf, boardOf, countsAs, forbidder, meanings, misses, sayLaw, sayWay, wayOf, waysOf, type Board, type How, type Law, type Way } from './law.ts';
import { cap, keyOf, KINDS, sayAtom, sayCount, WHEN } from './words.ts';
import type { Statute } from './rules.ts';
import { ours } from './rival.ts';
import { WANTS } from './wants.ts';

/**
 * A day by your own laws. Nobody has ever seen whoever writes them keep one. The board is turned to the wall, and somebody who ought to know it by heart gets through a day by it, with
 * everybody looking on. What they cannot keep nobody has to. In the evening they say how it is to be read, once in a life, and from then on it is.
 */
export interface Keep {
  /** Seconds of company in which somebody could have asked, but for something else that was open. */
  sat: number;
  /** Seconds of company since anything else that takes a great deal was settled, then since somebody has asked, and in the end since it was said. */
  rest: number;
  /** When somebody asked, or 0, and who. */
  open: number;
  by: string;
  /** It has been said that it will be done, and what it takes is put by. */
  put: boolean;
  /** What all of it takes, from when it was begun, and how many hours of it have been begun. */
  takes: number;
  told: number;
  /** When somebody was last at it. */
  at: number;
  /** The board as it hung there when it was turned round. */
  board: Pick<Board, 'laws' | 'amends' | 'how'> | null;
  hour: Hour | null;
  /** How often something has been done without that could have been had. */
  without: number;
  /** The lines that were broken. */
  broke: number[];
  /** What has been written down of each hour: 1 when nobody could say anything against it, x when a line was broken, 0 when it was done without. */
  marks: string;
}
export interface Hour {
  key: string;
  /** Whose it is. */
  of: string;
  /** Three ways of doing it, each as its five words. */
  ways: string[];
  /** Whether one of them can be done at all. */
  free: boolean;
  /** Which was taken, 0 … 2, or -1 for none, and undefined before that. */
  did?: number;
  /** The line that it broke, and what is to be read out of it. */
  law?: string;
  /** Which hour of those that were broken it was. */
  nth?: number;
}

const LEAST = 40;
export const DEAREST = 60;
/** So many things that words have come to mean make it dearer by one. */
const WORDY = 3;
/** Seconds of company in which nothing else is asked for before somebody asks, and for which others wait with theirs after that. */
const PAUSE = 240;
const POLITE = 1500;
/** Seconds after the last of it for which nobody does anything else. */
const ALONG = 150;
/** Seconds of company after which there is something to be seen of what was said. */
const AFTER = 600;
/** No line is anything to keep by itself. */
const LINES = 2;
/** How often something can be done without. */
export const SPARE = 2;

export const noKeep = (): Keep => ({ sat: 0, rest: 0, open: 0, by: '', put: false, takes: 0, told: 0, at: 0, board: null, hour: null, without: 0, broke: [], marks: '' });

interface Time {
  key: string;
  want: string;
  /** What it is about where that is not what people mostly want, and when. */
  things?: readonly string[];
  when?: string;
  at: string;
  say(of: string): string;
  /** What comes of it when nobody can say anything against it, and when it was left. */
  kept(of: string): string;
  without(of: string): string;
}
/** The hours of the day, and two things that there could be to do in each. */
export const TIMES: readonly (readonly [Time, Time])[] = [
  [{
    key: 'fence', want: 'fence', at: 'Before breakfast', say: (of) => `In the night ${of}’s fence has fallen over, across your doorstep. You would like to go out. Everybody is standing there to see how.`,
    kept: () => 'You are out. Nobody can find anything wrong with it. Somebody asks to have it said again, more slowly.',
    without: () => 'You stay in until somebody comes for the fence. It makes for a short morning. It is written down that you have been good.',
  }, {
    key: 'egg', want: 'bird', things: ['egg', 'hen'], when: 'dawn', at: 'Before breakfast', say: (of) => `There is no egg in the house. There is one next door, under ${of}’s hen. They are all standing in the yard by now, and the hen has noticed.`,
    kept: () => 'You have had breakfast. They have watched you chew. It was legal from end to end, and it had gone cold.',
    without: () => 'You have a piece of bread, your own. They nod, as one does at somebody who has not been tested yet.',
  }],
  [{
    key: 'letter', want: 'letter', at: 'In the morning', say: (of) => `A letter has been put through your door. It is for ${of}, two houses on. One corner of it has come open, as they do.`,
    kept: () => 'Nobody can say which word you ought to have tripped over. Somebody goes home to try it, with a letter of their own.',
    without: (of) => `You have the letter sent on. ${of} reads it, looks up at you, and reads it again. It was about you. That is all you are told.`,
  }, {
    key: 'well', want: 'well', at: 'In the morning', say: () => 'You have chalk up to your elbows, and have had it there for years. There is a well. It has never looked so much like one.',
    kept: () => 'You are cleaner than you were. They go through it word by word, and have to let you go.',
    without: () => 'You keep your hands in your pockets. By lunch it can be seen on the pockets.',
  }],
  [{
    key: 'pie', want: 'pie', at: 'At noon', say: (of) => `Somebody has put a pie on a windowsill to cool. It is ${of}’s. It has been a long morning, and nobody has said what you do about lunch.`,
    kept: () => 'It was very good, and it was within the law. They had been hoping for one or the other.',
    without: () => 'You go home and have turnips. You had been told about the turnips, every day. You had not known that they were like that.',
  }, {
    key: 'soup', want: 'pie', things: ['soup', 'cheese'], at: 'At noon', say: (of) => `${of} has gone out, and has left the door open and lunch on the table. It is because of the law. Before there was one, doors were shut.`,
    kept: () => 'You wipe your mouth. Everybody looks at the back of the board, as if it might say something.',
    without: () => 'You shut the door, from outside. Through it you can hear lunch getting cold.',
  }],
  [{
    key: 'chair', want: 'seat', at: 'In the afternoon', say: (of) => `You have been on your feet since breakfast, and so have all of them. There is one chair in the whole street, and it is ${of}’s.`,
    kept: () => 'It does your back good. They stand round you and read you from top to bottom.',
    without: () => 'You go on standing. After a while somebody comes and stands closer, so that you can lean a little, and asks whether there is anything about that.',
  }, {
    key: 'secret', want: 'secret', at: 'In the afternoon', say: (of) => `${of} has told you something, and that it was only for you. Everybody saw that you were being told something, and would like to know what.`,
    kept: (of) => `Now they know, and nobody has broken anything. ${of} is looking at the back of the board, and then at you.`,
    without: () => 'You say nothing. It is the quietest afternoon that there has ever been, and by the end of it all of them have guessed.',
  }],
  [{
    key: 'goose', want: 'bird', at: 'At dusk', say: (of) => `A goose has followed you home. It is ${of}’s. It stands at your door in the last of the light, and has begun to look like supper.`,
    kept: () => 'Nobody says a word against it. Several of them have had to go through all their words to be sure of that.',
    without: () => 'You tell the goose to go home. It does not go. That makes two of you who have had no supper, one on each side of the door.',
  }, {
    key: 'window', want: 'window', at: 'At dusk', say: (of) => `At ${of}’s they have lit a lamp, and are sitting down to supper. You have often wondered whether it is like that everywhere.`,
    kept: () => 'It is soup. One of them has seen you, and waves. That is not against anything, either.',
    without: () => 'You look at your shoes, all the way past. It takes eleven people to make sure that you do.',
  }],
  [{
    key: 'light', want: 'dark', at: 'At night', say: (of) => `You are in bed. There is still a light at ${of}’s, and it falls exactly on your pillow. You had never understood why anybody made a fuss about that.`,
    kept: () => 'It is dark. You lie there and go through it once more, and it holds.',
    without: () => 'You put your pillow at the other end. The light has been waiting there.',
  }, {
    key: 'bell', want: 'noise', at: 'At night', say: () => 'You are in bed, and would like to hear that somebody else is awake. They are all standing round the bed. It is not the same.',
    kept: () => 'Three houses on somebody turns over. That was all you had wanted to know, and it was legal.',
    without: () => 'You lie still, and so do they. Nobody finds out whether anybody is awake.',
  }],
];
export const HOURS = TIMES.length;
const TIME = new Map(TIMES.flat().map((x) => [x.key, x]));
export const timeOf = (hour: Hour): Time => TIME.get(hour.key)!;
const BROKEN: readonly ((by: string) => string)[] = [
  (by) => `Nobody says anything. ${by} writes it down.`,
  () => 'They all know it by heart. They had thought that you did.',
  () => 'Somebody would like to help you out, and knows a way round it. It is one of those that you have closed.',
  () => '“Oh,” says somebody.',
  () => 'By now nobody is looking at you. They are being kind, and it is worse.',
  () => 'It goes on a list. The list is getting to be as long as the board.',
];

/** Whether the board is something between them and the player just now, or not there. */
const away = (s: Statute): boolean => (s.end > 0 && s.end < 9) || s.last.still;
/** Whether somebody has asked, and it has not been said yet how the board is to be read. */
export const wondered = (s: Statute): boolean => s.keep.open > 0 && (s.how ?? '') === '';
/** Whether that can be seen to as things stand. */
export const ready = (s: Statute): boolean => wondered(s) && (s.keep.told > 0 || (!away(s) && ours(s).length >= LINES));
/** Whether anybody else had better not ask for such a thing now. */
export const asks = (s: Statute): boolean => ready(s) && !s.keep.put && s.keep.rest < POLITE;
/** How many things the words on a board have come to mean, beside themselves. */
const grown = (s: Board): number => [...new Set(s.laws.flatMap((l) => KINDS.map((k) => l[k]).filter(Boolean)))].reduce((n, word) => n + countsAs(s, word).length - 1, 0);
/** What all of it takes: more, the more there is to know by heart. */
export const whole = (s: Statute): number => (s.keep.told > 0 ? s.keep.takes : Math.min(DEAREST, LEAST + Math.floor(grown({ ...boardOf(s), laws: ours(s) }) / WORDY)));
const upTo = (s: Statute, hours: number): number => Math.floor((whole(s) * hours) / HOURS);
export const share = (s: Statute): number => upTo(s, s.keep.told + 1) - upTo(s, s.keep.told);
export const rest = (s: Statute): number => whole(s) - upTo(s, s.keep.told);
/** What no habit touches. */
export const pledged = (s: Statute): number => (ready(s) && s.keep.put ? rest(s) : 0);
/** The day is over, and it is to be said how the board is read. */
export const evening = (s: Statute): boolean => wondered(s) && s.keep.told >= HOURS && s.keep.hour?.did !== undefined;
/** Whether the board hangs the wrong way round. */
export const turned = (s: Statute): boolean => wondered(s) && s.keep.told > 0;
/** Whether everybody is going along with somebody, and nobody does anything else. */
export const going = (s: Statute, ctx: Pick<Ctx, 'looked' | 'now'>): boolean => turned(s) && ctx.looked && ctx.now - s.keep.at < ALONG;

/** Whoever has done all this in another life is told of it in other words. */
const more = (ctx: Ctx): TaleData => (ctx.again > 0 ? { again: 1 } : {});

/** Seconds of company until somebody asks, if nothing else that takes as much comes between, or nothing where it has not got that far yet. */
export const asksIn = ({ keep }: Statute): number | undefined => (keep.sat > 0 ? PAUSE - keep.rest : undefined);
/** One more second with somebody there. `far` says whether the story has got to where somebody could ask. */
export function thinks(s: Statute, ctx: Ctx, far: boolean) {
  const { keep } = s;
  if ((s.how ?? '') !== '') {
    keep.rest += 1;
    if (keep.rest === AFTER && ctx.first('rule', 'read-after')) ctx.tell(`after-${s.how}`, 12, { by: keep.by, ...more(ctx) });
    return;
  }
  if (keep.open > 0) {
    keep.rest += 1;
    return;
  }
  if (!far || away(s) || ours(s).length < LINES) return;
  keep.sat += 1;
  // Whoever is asked for something else, or saves for two things, is not asked for this, and whoever will not settle something for long enough is asked all the same.
  keep.rest = busyElsewhere(ctx, 'wondering') ? 0 : keep.rest + 1;
  // One of them asks at a time.
  if (savesForTwo(ctx, 'pledged', s.sides.open?.put === true) || s.petition || (keep.rest < PAUSE && keep.sat < POLITE)) return;
  const kid = s.cast.find((p) => p.want === 'kid')?.name ?? ['Una', 'Pim', 'Tove'][ctx.roll(310, 3)]!;
  Object.assign(keep, { open: ctx.now, by: kid, rest: 0 });
  ctx.tell(ctx.again > 0 ? 'keeps-again' : 'keeps', 14, { by: kid });
}

/** What there is to do in an hour, and three ways of doing it: if there are any, one that can be done, and one that cannot. */
function hourOf(board: Board, time: Time, of: string, lot: (salt: number, n: number) => number): Hour {
  const spec = WANTS[time.want]!;
  const odd = (w: Way) => KINDS.filter((k) => {
    const key = keyOf(w[k]);
    return k === 'when' && time.when ? key !== time.when : k === 'thing' && time.things ? key !== time.things[0] : spec[k][key] !== 0;
  }).length;
  const all = waysOf(time.want, '').filter((w) => odd(w) <= 2 && (!time.things || time.things.includes(keyOf(w.thing))) && (!time.when || keyOf(w.when) === time.when));
  const means = meanings(board);
  const law = (w: Way) => forbidder(board, w);
  const [free, not] = [all.filter((w) => !law(w)), all.filter((w) => law(w))];
  /** What only just passes, and what is only forbidden because of what a word has come to mean: whoever knows no more than the lines knows neither. */
  const close = free.filter((w) => board.laws.some((l) => !l.must && misses(l, w, means).length === 1));
  const subtle = not.filter((w) => KINDS.some((k) => k !== 'why' && law(w)![k] !== '' && law(w)![k] !== w[k]));
  const ways: Way[] = [];
  const take = (from: readonly Way[], salt: number) => {
    const all = from.filter((w) => !ways.some((x) => x.act === w.act));
    // Mostly it is about what is there, and now and then about something else that would do.
    const it = all.filter((w) => (time.things ? keyOf(w.thing) === time.things[0] : spec.thing[keyOf(w.thing)] === 0));
    const left = it.length > 0 && lot(salt + 20, 4) > 0 ? it : all;
    if (left.length > 0) ways.push(left[lot(salt, Math.min(left.length, 14))]!);
  };
  take(close.length > 0 ? close : free, 320);
  take(subtle.length > 0 ? subtle : not, 321);
  take(lot(322, 3) === 0 && close.length > 0 ? close : subtle.length > 0 ? subtle : not.length > 0 ? not : free, 323);
  for (let i = 0; ways.length < 3 && i < 4; i++) take(all, 324 + i);
  const at = lot(330, 3);
  return { key: time.key, of, ways: [...ways.slice(at), ...ways.slice(0, at)].map(atomsOf), free: ways.some((w) => !law(w)) };
}
/** The next hour of the day: of two things that there could be to do, one on which the board has a view, and not the one of the last life if there is another. */
function next(s: Statute, ctx: Ctx): Hour {
  const { keep } = s;
  const others = s.cast.filter((p) => p.trait !== 'goat' && p.name !== keep.by);
  const of = others[ctx.roll(300, Math.max(1, others.length))]?.name ?? 'Oda';
  const pair = TIMES[keep.told]!;
  const both = (ctx.again % 2 === 0 ? pair : [pair[1], pair[0]]).map((time) => ({ hour: hourOf(keep.board!, time, of, ctx.roll) }));
  const open = (x: Hour) => x.ways.some((w) => forbidder(keep.board!, wayOf(w)));
  return (both.find((x) => x.hour.free && open(x.hour)) ?? both.find((x) => x.hour.free) ?? both[0]!).hour;
}

/** What a line has to say to somebody who has broken it: itself, and what its words have come to mean. */
function readOut(board: Board, law: Law, way: Way): string {
  const said = KINDS.filter((k) => k !== 'why' && law[k] !== '' && law[k] !== way[k]).map((k) => `${sayCount(way[k], law[k], true)}.`);
  // Whoever had something to say for themselves would like to know why that was not enough.
  const excuses = law.why === '' ? [] : countsAs(board, law.why).map(sayAtom);
  const why = way.why === 'why:none' ? '' : excuses.length === 0 ? ` ${cap(sayAtom(way.why))} is no excuse, since the line has none.`
    : ` What excuses it is ${excuses.length < 2 ? excuses[0] : `${excuses.slice(0, -1).join(', ')} or ${excuses.at(-1)}`}, and ${sayAtom(way.why)} is not ${excuses.length < 2 ? 'that' : 'any of that'}.`;
  return `“${sayLaw(law)}.”${said.length > 0 ? ` ${said.join(' ')} That is what it says by now.` : ''}${why}`;
}
/** What came of an hour. */
export function came(s: Statute): string {
  const { hour, by } = s.keep;
  if (hour?.did === undefined) return '';
  const time = timeOf(hour);
  return hour.did < 0 ? `${time.without(hour.of)}${hour.free ? '' : ' There was no other way. They have looked for one as well.'}` : hour.law ? `${hour.law} ${BROKEN[hour.nth! % BROKEN.length]!(by)}` : time.kept(hour.of);
}
/** What the player would do, or did. When is only said where they would have to wait for that. */
export function sayYours(hour: Hour, i: number): string {
  const time = timeOf(hour);
  const way = wayOf(hour.ways[i]!);
  const when = keyOf(way.when);
  const now = when === time.when || WANTS[time.want]!.when[when] === 0;
  return `${sayWay({ name: 'You', of: hour.of, want: time.want }, { ...way, when: 'when:day' }, true)}${now ? '' : `, but only ${WHEN[when]!}`}`;
}

/** Whom a line is about: those who are after what it speaks of. */
export const about = (s: Statute, law: Pick<Law, 'act' | 'thing'>): string[] => {
  const after = (all: boolean) => s.cast.filter(({ want }) => { const { act, thing, nice } = WANTS[want]!; return !nice && keyOf(law.thing) in thing && (!all || keyOf(law.act) in act); });
  const both = after(true);
  return (both.length > 0 ? both : after(false)).slice(0, NAMES).map((p) => p.name);
};
/** So many names there is room for beside a line. */
export const NAMES = 3;

export const HOWS: readonly { value: Exclude<How, ''>; say: string }[] = [
  { value: 'meant', say: 'by what you meant' }, { value: 'turns', say: 'with a day off for each line' }, { value: 'names', say: 'by the names beside it' }, { value: 'letter', say: 'to the letter' },
];

const DAY = [{ value: 'day', say: 'your own laws' }];
export const keepDeeds: Readonly<Record<string, DeedSpec<Statute>>> = {
  ...Object.fromEntries(([['vow', 'say that you will keep {what} for a day', true], ['unvow', 'say that you will keep {what} some other day', false]] as const).map(([key, say, put]): [string, DeedSpec<Statute>] => {
    const open = (s: Statute) => ready(s) && s.keep.told === 0 && s.keep.put !== put;
    return [key, {
      say, handOnly: true, light: true,
      slots: [{ name: 'what', options: (s) => (open(s) ? DAY : []) }],
      can: (s, { what }) => open(s) && what === 'day',
      act(s, _, ctx) {
        s.keep.put = put;
        ctx.tell(put ? 'vowed' : 'unvowed', 9, { by: s.keep.by, ...more(ctx) });
        return true;
      },
    }];
  })),
  hour: {
    say: 'get through the next hour by {what}', handOnly: true, light: true,
    costs: (s) => `${share(s)} ennui`,
    slots: [{ name: 'what', options: (s) => (ready(s) && s.keep.told < HOURS ? DAY : []) }],
    // Nobody begins a day that they could not get to the end of.
    can: (s, { what }, ctx) => ready(s) && what === 'day' && s.keep.told < HOURS && (s.keep.told === 0 || s.keep.hour?.did !== undefined) && ctx.ennui >= (s.keep.told === 0 ? rest(s) : share(s)),
    act(s, _, ctx) {
      const { keep } = s;
      if (keep.told === 0) {
        Object.assign(keep, { takes: whole(s), put: true, board: JSON.parse(JSON.stringify({ ...boardOf(s), laws: ours(s) })) as Board });
        ctx.first('rule', 'keeping');
      }
      ctx.spend(share(s), 'to keep your own laws');
      keep.hour = next(s, ctx);
      keep.told += 1;
      keep.at = ctx.now;
      ctx.first('place', `hour-${keep.hour.key}`);
      return true;
    },
  },
  act: {
    say: 'do it: {way}', handOnly: true, light: true,
    slots: [{ name: 'way', options: ({ keep: { hour } }) => (hour && hour.did === undefined ? [...hour.ways.map((_, i) => ({ value: String(i), say: sayYours(hour, i) })), { value: 'none', say: 'do without' }] : []) }],
    can: (s, { way = '' }) => turned(s) && !!s.keep.hour && s.keep.hour.did === undefined && (way === 'none' ? s.keep.without < SPARE || !s.keep.hour.free : ['0', '1', '2'].includes(way)),
    act(s, { way = '' }, ctx) {
      const { keep } = s;
      const hour = keep.hour!;
      keep.at = ctx.now;
      hour.did = way === 'none' ? -1 : Number(way);
      if (way === 'none') {
        // What nobody could have done is not counted.
        if (hour.free) keep.without += 1;
      } else {
        const did = wayOf(hour.ways[hour.did]!);
        const law = forbidder(keep.board!, did);
        if (law) {
          hour.law = readOut(keep.board!, law, did);
          hour.nth = keep.broke.length;
          if (!keep.broke.includes(law.id)) keep.broke.push(law.id);
          ctx.first('failure', 'own-law');
          ctx.tell('own-law', 7, { what: sayYours(hour, hour.did), law: hour.law });
        }
      }
      keep.marks += hour.law ? 'x' : way === 'none' ? '0' : '1';
      if (keep.told >= HOURS) ctx.tell(keep.broke.length === 0 ? 'day-kept' : 'day-broken', 14, { by: keep.by, n: keep.broke.length, ...more(ctx) });
      return !hour.law;
    },
  },
  readby: {
    say: 'have the board read {how}', handOnly: true, light: true,
    slots: [{ name: 'how', options: (s) => (evening(s) ? HOWS : []) }],
    can: (s, { how }) => evening(s) && HOWS.some((x) => x.value === how),
    act(s, { how }, ctx) {
      const { keep } = s;
      const gone = s.laws.filter((l) => keep.broke.includes(l.id));
      s.laws = s.laws.filter((l) => !gone.includes(l)).map((l) => (how === 'names' ? { ...l, names: about(s, l) } : l));
      Object.assign(s, { how, asis: false, rota: [], off: 0 });
      Object.assign(keep, { put: false, board: null, hour: null, rest: 0, at: ctx.now });
      ctx.first('rule', `read-${how}`);
      ctx.tell(`read-${how}`, 16, { by: keep.by, who: s.laws.flatMap((l) => l.names ?? [])[0] ?? s.cast[0]!.name, ...more(ctx) });
      return true;
    },
  },
};

const said = (text: string, again = text): TaleSpec => ({ say: [(d) => (d.again ? again : text)] });
const laws = (n: unknown): string => (n === 1 ? 'one of your own laws' : `${['', '', 'two', 'three', 'four', 'five', 'six'][Number(n)]} of your own laws`);
export const keepTales: Readonly<Record<string, TaleSpec<Statute>>> = {
  keeps: { so: wondered, say: [(d) => `${d.by} is seven, and has been reading the board. ${d.by} would like to know whether you keep them as well. It has gone very quiet. It turns out that all of them had wondered.`] },
  'keeps-again': { so: wondered, say: [(d) => `${d.by} is seven, and wants to know whether you keep them as well. There is always somebody who is seven. It is never enough to say yes.`] },
  vowed: { say: [(d) => (d.again ? `You have said that you will keep them for a day. ${d.by} asks whether you have ever done that. You say that you cannot remember, and that is written down.` : `You have said that you will keep them, every one, for a whole day. They have gone to look for a way to hang the board the other way round. ${d.by} has sharpened a pencil.`)] },
  unvowed: { say: [(d) => `You have said that it will be some other day. ${d.by} has made a mark on the back of the board. There is room for a good many.`] },
  'own-law': { bad: true, many: 'laws of your own that you broke', say: [(d) => `${d.what}. ${d.law}`] },
  'day-kept': { say: [(d) => (d.again ? `You have kept every one of them for a whole day. “Is it hard?” asked ${d.by}. You said that one gets used to it, and they all looked at you for some time.` : `You have kept every one of them, from before breakfast until the light was out. There was a silence. “So it can be done,” said ${d.by}. Nobody had been sure of that, and you least.`)] },
  'day-broken': { say: [(d) => (d.again ? `You have broken ${laws(d.n)} in a single day. One would think that it got easier with the years. “If you cannot,” said ${d.by}, “nobody has to.” The sponge was there already.` : `You have broken ${laws(d.n)} in a single day, with everybody looking. They have been very decent about it. “If you cannot,” said ${d.by}, “nobody has to,” and looked for a sponge.`)] },
  'read-meant': said('“By what I meant,” you said. They have gone home to think about what that was. Several have stopped halfway, with one foot in the air.', '“By what I meant,” you said. They asked what that was. You said that they knew. They did not look as if they had known.'),
  'read-turns': said('“Each of them gets a day off,” you said. It was quiet for as long as it takes to count something on one’s fingers. Then they all thanked you, much too warmly.', '“Each of them gets a day off,” you said. Somebody had a calendar with them, and a pencil, and had not wanted to say anything.'),
  'read-names': { say: [(d) => (d.again ? `“It is about ${d.who},” you said. ${d.who} has asked how that is spelt, and has gone to stand where it can be seen.` : `“It is about ${d.who},” you said. It was a relief. You had been wanting to say so since the first morning. ${d.who} says that they had wondered.`)] },
  'read-letter': { say: [(d) => (d.again ? `“To the letter,” you said. It seems to be what one says. ${d.by} looked as if there had been money on it.` : `“To the letter,” you said. “As always.” They nodded, and some of them breathed out. ${d.by} has written that down as well.`)] },
  'after-meant': said('Somebody has come to ask whether borrowing a cup is nearly taking a goose. They have brought the cup. They mean it well, and that is what is so terrible about it.', 'They do what you mean now. It turns out that you have never been quite sure what that is, in any life.'),
  'after-turns': said('There are flags out on the day off now. Nobody breaks anything, since there is nothing to break. The day after it everybody is very tired and very good.', 'On the evening before a day off nobody can sleep. They have asked whether there could be a law about that, and when it would have its day off.'),
  'after-names': said('Somebody was found crying before the board. They had read it from top to bottom, and nobody had thought of them.', 'Two people have asked whether they could be taken off the board, and one whether they could be on it, somewhere near the top.'),
  'after-letter': { say: [(d) => (d.again ? 'It is read to the letter, as it always has been. Somebody has begun to count the letters.' : `${d.by} is eight now, and has read the board once more. “It does not say how old one has to be to write on it,” says ${d.by}.`)] },
};
