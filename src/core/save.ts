import type { Arranged, Stood } from './byhand.ts';
import { actedBy, lastEvening, lastNight, type Evening, type Said, type Told } from './evening.ts';
import { VERSION } from './game.ts';
import type { HabitDraft, Life, Pastime, Tale, Tick, WhenCard } from './types.ts';

/** What is kept between visits. `wall` is the caller's clock in ms, so absence can be measured. */
export interface Save {
  wall: number;
  life: Life;
  /** The life as it was at the last departure, for looking back at an absence. */
  left?: Life;
  /** Up to which moment of the life the player has looked through the words there are for habits. */
  read?: Tick;
  /** Habits that were laid to rest together, by their ids, the last of them first. */
  laid?: readonly (readonly number[])[];
  /** What was said to come of waking them, by their ids in a row, when that was first tried: on another evening it can be the opposite. */
  awake?: Readonly<Record<string, Said>>;
  /** An absence that the player has kept, to try on it what they change. */
  kept?: Kept;
  /** The life before, for as long as its end can be taken back. */
  ended?: Ended;
  /** The player has been told that being away bores nobody. */
  unbored?: true;
  /** How often the player has been told of something that is said only once or twice, and of `short` when they were told of it first, by the time of that life. */
  said?: Readonly<Record<string, number>>;
  /** How each place was said to have gone, in the last few absences, by when they ended. */
  went?: readonly Went[];
  /** Which habits the player has changed since the last night, or since they began, and which before it. */
  evening?: Evening;
  tried?: Evening;
  /** What was said to be expected of all that together, by the time of the last change in it and by the time of the last night. `null` where nobody had said, and nothing in a save from before anybody took note. */
  promise?: Said | null;
  promised?: Said | null;
  /** What had been said of each habit on the evening before the last night, by its number, where that was anything: whoever is told something else is told why. */
  foretold?: Readonly<Record<string, Told>>;
  /** What a hand has arranged since the last night, and what it had arranged before it that stood until then. */
  arranged?: Arranged;
  stood?: Stood;
  /** For how many seconds somebody has looked at each place since the last night, and where they had been longest before it. */
  stayed?: Readonly<Record<string, Tick>>;
  stayedAt?: string;
  /** How often each habit had done something when the last evening ended, by its number. */
  acted?: Readonly<Record<string, number>>;
  /** What came of what a hand had worked for, the oldest first: it can be read again, whatever was said after it. */
  earned?: readonly Tale[];
  /** What a hand has set going, until somebody has read what came of it. */
  sent?: readonly Sent[];
  /** What waits on the page of its place until somebody has been there and has read it. */
  waits?: readonly Tale[];
  /** What each place lacked when somebody was last told of it, and when that was. */
  lacked?: Readonly<Record<string, Lacked>>;
  /** What the player wants most, and what that was when they left for the last night. */
  wish?: Wish;
  wished?: Wish;
  /** What somebody was writing and has not kept, the last of them last. */
  begun?: readonly Begun[];
  /** What somebody tries together before they pay for any of it. */
  beside?: Beside;
  /** What was found out this evening about each habit, so that nobody reads something else of it for having opened the page again. */
  judged?: Judged;
}
/** A habit that somebody was writing when they closed the page over it: how far they had got, what they had begun with, and what the page had put on the cards for them, if that was something else. */
export interface Begun {
  draft: HabitDraft;
  from: HabitDraft;
  as?: HabitDraft;
}
/** Habits that nobody has yet, or that stand in other words in the place of those they have (with their numbers), and those that are left out for it. */
export interface Beside {
  drafts: HabitDraft[];
  struck: number[];
}
/** What a player can want most, of all that places count already: a part that one fares by, or a tale that it tells, by its key. */
export type Wish = { p: string } & ({ part: string } | { tale: string });
/** The page knows what these are. They are of an evening that is over before long, and a save without them has them found out anew. */
export interface Judged {
  at: Tick;
  worth: readonly (readonly [habit: string, worth: unknown])[];
  words: readonly (readonly [habit: string, word: unknown])[];
  /** The habits with which it was found out what to do. */
  tried: string;
}
export interface Went {
  to: Tick;
  said: Readonly<Record<string, string>>;
  /** Signals that the player has taken a habit away from: that nobody answers them is no news to them. */
  cured?: readonly string[];
  /** What the first sheet about it said that would be found otherwise later on. */
  sheet?: Sheet;
}
/** What was there for good, what had become of whom the player had to do with and what had become well, place by place, and how many there were of those whom one of them counts. */
export interface Sheet {
  news: readonly Tale[];
  became: readonly Became[];
  better: readonly Became[];
  heads?: Heads;
}
export interface Became {
  p: string;
  say: string;
}
/** What became overnight of those of whom anybody can say how many there are: the morning begins with it, in plain numbers. */
export interface Heads {
  p: string;
  /** The part of `fares` that counts them, and what a lot of them are called. */
  part: string;
  many: string;
  was: number;
  now: number;
  /** It is what the player wanted most when they left. */
  wanted?: true;
}
export interface Lacked {
  at: Tick;
  keys: readonly string[];
}
/** Something that a hand has set going: where, when, and the tales that can tell what came of it. */
export interface Sent {
  p: string;
  at: Tick;
  kinds: readonly string[];
  /** What came of it, for as long as nobody has read that. */
  told?: Tale;
  /** That has stood on the page for as long as it takes to read, whether or not anybody has moved since: it is not told again when the page is opened anew. */
  stood?: true;
}
export type Ended = Pick<Save, 'life' | 'left' | 'read' | 'laid' | 'kept' | 'evening' | 'tried' | 'promise' | 'promised' | 'foretold' | 'arranged' | 'stood' | 'stayed' | 'stayedAt' | 'acted' | 'went' | 'lacked' | 'earned' | 'sent' | 'wish' | 'wished' | 'begun' | 'beside'>;
/** An absence, and the life as it was when it began: the same object as `left` for as long as it is the last one as well. */
export interface Kept {
  life: Life;
  to: Tick;
}

type Old = Record<string, unknown>;
type Known = ReadonlyMap<string, Pastime>;
/** `migrations[n]` turns a life of version n into version n + 1. Never edited once released. */
const migrations: Record<number, (life: Old) => Old> = {
  1: (life) => {
    for (const place of Object.values(life.pastimes as Record<string, Old>)) place.v = 1;
    for (const samples of Object.values(life.watched as Record<string, Old[]>))
      for (const sample of samples) sample.subject = '';
    return life;
  },
  // A page is saved while somebody looks at it, or as they leave.
  2: (life) => ({ ...life, here: life.now }),
  3: (life) => {
    for (const habit of life.habits as Old[]) {
      const last = habit.last as { at: number };
      habit.calls = last.at >= 0 ? [last] : [];
      delete habit.last;
    }
    for (const story of [life.story, ...(life.past as Old[])] as Old[]) story.unanswered = {};
    life.looked = '';
    return life;
  },
  4: (life) => ({ ...life, no: 1, twists: [], kept: [], known: {}, finished: {}, before: [] }),
  5: (life) => ({ ...life, quiet: [] }),
  6: (life) => ({ ...life, at: '' }),
  7: (life) => ({ ...life, rested: {} }),
  8: (life) => ({ ...life, spent: [] }),
  9: (life) => ({ ...life, taken: [] }),
  10: (life) => ({ ...life, hands: { since: life.now, all: [] } }),
  11: (life) => ({ ...life, learnt: {} }),
  12: (life) => ({ ...life, shut: false }),
};

export function migrate(life: Old, pastimes: Known): Life {
  let now = life;
  for (let v = Number(now.v); v < VERSION; v = Number(now.v)) {
    const up = migrations[v];
    if (!up) throw new Error(`No way forward from save version ${v}.`);
    now = { ...up(now), v: v + 1 };
  }
  if (now.v !== VERSION) throw new Error('This save is from a later version of the game.');
  const ready = now as unknown as Life;
  for (const [id, place] of Object.entries(ready.pastimes)) {
    const spec = pastimes.get(id);
    if (!spec || place.v > spec.v) throw new Error('This save is from a later version of the game.');
    for (; place.v < spec.v; place.v++) {
      const up = spec.migrations?.[place.v];
      if (!up) throw new Error(`No way forward from version ${place.v} of pastime ${spec.no}.`);
      place.s = up(place.s, ready);
    }
  }
  return ready;
}

/** A kept life without what the life itself still knows of it, and what makes no difference to one. */
function slim({ known, before, firsts, watched, past, lately, ...rest }: Life): Old {
  return rest;
}
/** The whole of it again, from a life of the same version. */
function whole(kept: Old, life: Old): Old {
  // A copy: a migration may change what it is given.
  const { known, before, firsts } = JSON.parse(JSON.stringify(life)) as Life;
  return { ...kept, known, before, firsts: Object.fromEntries(Object.entries(firsts).filter(([, at]) => at <= Number(kept.now))), watched: {}, past: [], lately: [] };
}

/** What a habit was worth used to be kept as well, and how a place was said to stand: nothing is held against either any more. */
const wentOf = ({ to, said, cured, sheet }: Went): Went => ({ to, said, ...(cured && { cured }), ...([sheet?.news, sheet?.became, sheet?.better].every(Array.isArray) && { sheet: sheet! }) });

interface Raw {
  went?: unknown;
  earned?: unknown;
  sent?: unknown;
  lacked?: unknown;
  evening?: unknown;
  tried?: unknown;
  promise?: unknown;
  promised?: unknown;
  foretold?: unknown;
  arranged?: unknown;
  acted?: unknown;
  stood?: unknown;
  stayed?: unknown;
  stayedAt?: unknown;
  wish?: unknown;
  wished?: unknown;
  begun?: unknown;
  beside?: unknown;
  life?: Old;
  left?: Old;
  kept?: { life?: Old; to: Tick };
  read?: unknown;
  laid?: unknown;
}

export function read(text: string, pastimes: Known): Save {
  const raw = JSON.parse(text) as Raw & { wall?: unknown; awake?: unknown; ended?: Raw; unbored?: unknown; said?: unknown; judged?: Partial<Judged>; waits?: unknown };
  if (!raw || typeof raw !== 'object' || typeof raw.life !== 'object' || !raw.life) throw new Error('This is not a save.');
  const isRecord = (x: unknown): x is Record<string, never> => typeof x === 'object' && x !== null && !Array.isArray(x);
  const isSaid = (x: unknown): x is Said | null => x === null || (isRecord(x) && typeof x.by === 'number' && typeof x.to === 'number');
  const isTold = (x: unknown): x is Told => {
    if (!isRecord(x) || typeof x.side !== 'number') return false;
    const clear = x.clear as Partial<NonNullable<Told['clear']>> | undefined;
    return clear === undefined || (isRecord(clear) && typeof clear.say === 'string' && Array.isArray(clear.of) && [clear.was, clear.now].every((n) => typeof n === 'number'));
  };
  /** One of which nobody has any words any more is wanted by nobody. */
  const isWish = (x: unknown): x is Wish => {
    const spec = isRecord(x) ? pastimes.get(x.p ?? '') : undefined;
    return isRecord(x) && !!spec && (typeof x.part === 'string' ? !!spec.fares?.words[x.part] : typeof x.tale === 'string' && !!spec.tales[x.tale]?.many);
  };
  /** Whether every card of it has a word that there still is. What it waits for may be open yet. */
  const isDraft = (x: unknown): x is HabitDraft => {
    const { name, when, ifs, dos } = (isRecord(x) ? x : {}) as Partial<HabitDraft>;
    const knows = (c: WhenCard | null, kind: 'signals' | 'senses' | 'deeds') => !!pastimes.get(c?.p ?? '')?.[kind][c!.key];
    return typeof name === 'string' && !!when && (when.key === '' || knows(when, 'signals')) && Array.isArray(ifs) && ifs.every((c) => knows(c, 'senses')) && Array.isArray(dos) && dos.every((c) => knows(c, 'deeds') && isRecord(c.args));
  };
  const isBegun = (x: unknown): x is Begun => isRecord(x) && isDraft(x.draft) && isDraft(x.from) && (x.as === undefined || isDraft(x.as));
  const isTale = (x: Partial<Tale> | null): x is Tale => typeof x?.at === 'number' && isRecord(x.d) && !!pastimes.get(x.p ?? '')?.tales[x.kind ?? ''];
  const one = ({ life, left, kept, read: looked, laid, evening, tried, promise, promised, foretold, arranged, stood, stayed, stayedAt, acted, went, lacked, earned, sent, wish, wished, begun, beside }: Raw): Ended => {
    // Before the life moves on to another version.
    const apart = kept?.life && whole(kept.life, life!);
    const last = left && migrate(left, pastimes);
    const night = apart ? migrate(apart, pastimes) : last;
    const now = migrate(life!, pastimes);
    const since = isRecord(evening) ? evening : lastEvening(now, last);
    // A save from before anybody counted knows it as long as that night was the last time that somebody was gone.
    const did = isRecord(acted) ? acted : last && lastNight(now)?.from === last.now ? actedBy(last) : undefined;
    return {
      life: now, ...(since && { evening: since }), ...(isRecord(tried) && { tried }), ...(isSaid(promise) && { promise }), ...(isSaid(promised) && { promised }), ...(isRecord(foretold) && { foretold: Object.fromEntries(Object.entries(foretold as Record<string, unknown>).filter((x): x is [string, Told] => isTold(x[1]))) }), ...(isRecord(lacked) && { lacked }),
      // A save from before anybody took note of that knows nothing of it, and has nothing to say.
      ...(isRecord(arranged) && { arranged }), ...(isRecord(stood) && { stood }), ...(isRecord(stayed) && { stayed }), ...(typeof stayedAt === 'string' && { stayedAt }), ...(did && { acted: did }), ...(isWish(wish) && { wish }), ...(isWish(wished) && { wished }),
      ...(Array.isArray(went) && { went: went.filter((x) => typeof x?.to === 'number' && typeof x?.said === 'object' && x.said !== null).map(wentOf) }), ...(last && { left: last }), ...(kept && night && { kept: { life: night, to: kept.to } }), ...(typeof looked === 'number' && { read: looked }),
      // Whatever nobody has words for any more is left out.
      ...(Array.isArray(earned) && { earned: earned.filter(isTale) }),
      ...(Array.isArray(sent) && { sent: sent.filter((x: Partial<Sent> | null): x is Sent => typeof x?.at === 'number' && typeof x.p === 'string' && Array.isArray(x.kinds) && (x.told === undefined || isTale(x.told))) }),
      ...(Array.isArray(begun) && { begun: begun.filter(isBegun) }),
      ...(isRecord(beside) && Array.isArray(beside.drafts) && Array.isArray(beside.struck) && { beside: { drafts: (beside.drafts as unknown[]).filter(isDraft), struck: (beside.struck as unknown[]).filter((id) => typeof id === 'number') } }),
      ...(Array.isArray(laid) && { laid: laid.filter((ids) => Array.isArray(ids)) as number[][] }),
    };
  };
  const isJudged = (x: Partial<Judged> | undefined): x is Judged => typeof x?.at === 'number' && Array.isArray(x.worth) && Array.isArray(x.words) && typeof x.tried === 'string';
  return { wall: Number(raw.wall) || 0, ...one(raw), ...(isRecord(raw.awake) && { awake: Object.fromEntries(Object.entries(raw.awake as Record<string, unknown>).filter((x): x is [string, Said] => !!x[1] && isSaid(x[1]))) }), ...(isJudged(raw.judged) && { judged: raw.judged }), ...(Array.isArray(raw.waits) && { waits: raw.waits.filter(isTale) }), ...(raw.ended && { ended: one(raw.ended) }), ...(raw.unbored === true && { unbored: true as const }),
    ...(typeof raw.said === 'object' && raw.said !== null ? { said: Object.fromEntries(Object.entries(raw.said).filter(([, n]) => typeof n === 'number')) as Record<string, number> } : {}) };
}

export function write(save: Save): string {
  const one = <T extends Ended>(of: T) => (of.kept ? { ...of, kept: { to: of.kept.to, ...(of.kept.life !== of.left && { life: slim(of.kept.life) }) } } : of);
  return JSON.stringify({ ...one(save), ...(save.ended && { ended: one(save.ended) }) });
}
