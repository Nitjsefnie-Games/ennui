import { ALOUD, gist, moments, sayTale } from '../core/chronicle.ts';
import { isDone } from '../core/lives.ts';
import { placeOf, titleOf } from '../core/habits.ts';
import { mix } from '../core/rand.ts';
import type { Ctx, Habit, Life, Pastime, Room, Story, Tale, Tick } from '../core/types.ts';

/**
 * Whoever tells the story is a habit as well, and has cards. They decide what is said aloud, what comes first and in how many words, and
 * never what is known: whatever they leave out is still in the Chronicle, with the card behind it.
 */
export interface Teller {
  id: number;
  on: boolean;
  when: TellWhen;
  ifs: TellIf[];
  dos: TellDo[];
}
/** Something happens, or goes wrong, or a habit says how it has done in a story. */
export type TellWhen = 'any' | 'wrong' | 'habit';
export interface TellIf {
  about: About;
  not?: true;
  v: string;
}
export type About = 'often' | 'worth' | 'at' | 'by' | 'what' | 'like' | 'you';
export type TellDo = 'say' | 'first' | 'short' | 'count';

/** Everything of one kind that one habit was behind, or nobody: how often, and one of them, any as likely as another. */
export interface Row {
  n: number;
  t: Tale;
}
/**
 * What happened in one story. It is copied whole at every step in which anything is told, so it is flat: a tale is text until somebody reads it.
 * `n` and `t` go by the full name of a kind and whose doing it was, as `pastime.kind habit`, and the others by the id of a habit.
 */
export interface Book {
  /** When it began, and when the one before it did: whoever closes the page over the morning was there for no time, and the next night begins at the same moment. */
  from: Tick;
  after: Tick;
  /** It had begun already when this was opened, so nobody can say what was not asked for in it. */
  late?: true;
  n: Record<string, number>;
  t: Record<string, string>;
  called: Record<string, number>;
  did: Record<string, number>;
}
/** Something that can be said when a story is told. */
export interface Line {
  t: Tale;
  n: number;
  short?: true;
  first?: true;
  /** It was told in the same words of the night before, and is only counted. */
  again?: true;
  /** It was not so the night before, or is what a habit got wrong: the story begins with it. */
  lead?: true;
  /** How often it happened the night before, where a card has asked. */
  was?: number;
  /** Nothing is known of it but how often it happened, and `t` has nothing in it but its kind. */
  only?: true;
}
export interface Told {
  lines: Line[];
  rest: Line[];
  /** Something else happened, and nobody knows any more what. */
  gaps: boolean;
}
export interface Telling {
  tellers: Teller[];
  /** The story that goes on, and the last few before it, as text. */
  now: Book;
  books: string[];
  /** What was said of stories that are longer over, as text, by `keyOfStory`: whoever has it told differently since has not been told it so then. */
  told: Record<string, string>;
  /** How many things have been said, by and large. */
  said: number;
  /** Seconds of company until it can be found, and up to when that has been counted. */
  wait: number;
  at: Tick;
  /** Whether anybody has asked who it is that tells it. */
  asked: boolean;
  /** What it has said about itself. It says nothing twice. */
  heard: string[];
  /** It had been set up before a night began with what was new in it, and is told as it was then. */
  old?: true;
}

export const NARRATOR = 1;
export const MOST_TELLERS = 9;
/** How it has always been told. */
export const plain = (): Teller => ({ id: NARRATOR, on: true, when: 'any', ifs: [{ about: 'worth', v: String(ALOUD) }], dos: ['say'] });
const cardsOf = (all: readonly Teller[]) => JSON.stringify(all.filter((x) => x.on).map(({ when, ifs, dos }) => [when, ifs, dos]));
const PLAIN = cardsOf([plain()]);
export const isPlain = (all: readonly Teller[]): boolean => cardsOf(all) === PLAIN;

export const tellingOf = (life: Life): Telling | undefined => life.pastimes.telling?.s as Telling | undefined;
/** Whether the end of a story gives away that somebody tells it. */
export const isFound = (s: Telling | undefined): boolean => !!s && !s.asked && s.wait <= 0;

const MINUTE = 60;
/** Company between the first thing on the page that has too little to do and this, and in a later life before it can be found. */
const AFTER = 15 * MINUTE;
const LATER = 12 * MINUTE;
const HANDED = 5;
/** Something on the page has said that it has nothing to do: see `own.ts`. */
const ASKED = ['rule:own.deed4', 'rule:own.page4'];

/** So many stories are known in full after they are over, and of so many more it is known what was said. */
const BOOKS = 4;
const TOLD = 8;
const newBook = (from: Tick, after: Tick): Book => ({ from, after, n: {}, t: {}, called: {}, did: {} });
/** Where a story that is over stands among them, and the one that goes on after them all. */
const placeIn = (life: Life, story: Story): number => (story === life.story ? life.past.length : life.past.findIndex((x) => x.from === story.from && x.to === story.to));
const afterWhich = (life: Life, story: Story): Tick => life.past[placeIn(life, story) - 1]?.from ?? -1;
const keyOfStory = (life: Life, story: Story): string => `${story.from} ${afterWhich(life, story)}`;
function bookOf(s: Telling, ctx: Ctx): Book {
  const { past, story: { from } } = ctx.mind!.life;
  const after = past[past.length - 1]?.from ?? -1;
  if (s.now.from === from && s.now.after === after) return s.now;
  settle(s, ctx);
  s.books = [...s.books, JSON.stringify(s.now)].slice(-BOOKS);
  return (s.now = newBook(from, after));
}
/** All but the story that has only just ended have been told by now, and stay as they are. */
function settle(s: Telling, ctx: Ctx) {
  const { life, pastimes } = ctx.mind!;
  // The Chronicle shows none in which nothing happened.
  const over = life.past.slice(0, -1).filter((x) => x.best.length > 0).slice(-TOLD);
  s.told = Object.fromEntries(over.map((x) => [keyOfStory(life, x), s.told[keyOfStory(life, x)] ?? JSON.stringify(tellBy(pastimes, life, x, s.tellers).lines)]));
}
/** What is text is read many times, and never changes. */
const read = new Map<string, unknown>();
function readOnce<T>(text: string): T {
  if (!read.has(text)) {
    if (read.size > 2 * (BOOKS + TOLD)) read.clear();
    read.set(text, JSON.parse(text));
  }
  return read.get(text) as T;
}
/** What is known of the last few stories, the one that goes on being the last. */
export const booksOf = ({ now, books }: Telling): Book[] => [...books.map((x) => readOnce<Book>(x)), now];
const bookFor = (life: Life, story: Story): Book | undefined => { const s = tellingOf(life); return s && booksOf(s).find((b) => b.from === story.from && b.after === afterWhich(life, story)); };
/** Of each kind in a book what each habit was behind, or nobody. */
export function rowsIn(book: Book): Map<string, Row[]> {
  const rows = new Map<string, Row[]>();
  for (const [key, n] of Object.entries(book.n)) {
    const name = key.slice(0, key.indexOf(' '));
    rows.set(name, [...(rows.get(name) ?? []), { n, t: unpack(key, book.t[key]!) }]);
  }
  return rows;
}

/** These are asked for forty thousand times in a month, and each is put together once. */
const names = new Map<string, Map<string, string>>();
/** The full name of its kind. */
function nameOf({ p, kind }: Pick<Tale, 'p' | 'kind'>): string {
  let of = names.get(p);
  if (!of) names.set(p, (of = new Map()));
  let name = of.get(kind);
  if (name === undefined) of.set(kind, (name = `${p}.${kind}`));
  return name;
}
const keys = new Map<string, string[]>();
function keyOf(tale: Readonly<Tale>): string {
  const name = nameOf(tale);
  let of = keys.get(name);
  if (!of) keys.set(name, (of = []));
  return (of[tale.h] ??= `${name} ${tale.h}`);
}

/** What its key does not say of a tale: when, what it was worth, the card, and whether that was only asked about it, in which words where the pastime has said that, and what it is about, if that is anything. */
function pack({ at, w, card, asked, way, quiet, d }: Readonly<Tale>): string {
  const how = (asked ? '?' : '') + (way === undefined ? '' : `${quiet ? '~' : ':'}${way}`);
  for (const _ in d) return `${at} ${w} ${card}${how} ${JSON.stringify(d)}`;
  return `${at} ${w} ${card}${how}`;
}
function unpack(key: string, text: string): Tale {
  const [, p, kind, h] = /^([^.]+)\.(\S+) (-?\d+)$/.exec(key)!;
  const [, at, w, card, asked, how, way, d] = /^(\d+) (-?\d+) (\d+)(\?)?(?:([:~])(\d+))? ?(.*)$/s.exec(text)!;
  return { at: Number(at), p: p!, kind: kind!, d: d ? (JSON.parse(d) as Tale['d']) : {}, ...(how && { way: Number(way) }), ...(how === '~' && { quiet: true as const }), w: Number(w), h: Number(h), card: Number(card), ...(asked && { asked: true as const }) };
}

function enter(book: Book, tale: Readonly<Tale>) {
  const key = keyOf(tale);
  const n = (book.n[key] = (book.n[key] ?? 0) + 1);
  if (mix(tale.at, n) % n === 0) book.t[key] = pack(tale);
}

/** What the cards of a teller are held against. */
interface Asked {
  life: Life;
  story: Story;
  t: Tale;
  bad: boolean;
  /** How often its like has happened, whoever was behind it, and how often it would have at the pace of the night before, if there was one. */
  n: number;
  was: number | undefined;
  /** What it is worth by now. */
  w: number;
  /** Whether somebody is there as it happens. */
  there: boolean;
}
/** Whether it is how a habit has done, and nothing that happened. */
export const isAccount = (t: Pick<Tale, 'p' | 'kind'>): boolean => t.p === 'telling' && t.kind === 'account';

/** The habits that were written last, by their ids. */
const newest = (life: Life, n: number): number[] => [...life.habits].sort((a, b) => b.made - a.made || b.id - a.id).slice(0, n).map((h) => h.id);

/** The pastime a story is told for, that a line of is said if there is any: the newest that was open before it ended. */
const placeOfStory = (life: Life, story: Story): string | undefined => life.deal.findLast((id) => (life.pastimes[id]?.opened ?? Infinity) < (story === life.story ? life.now : story.to));

/** The last story of the same sort that was not much shorter. Those with somebody there and those with nobody there take turns. */
export function before(life: Life, story: Story): Story | undefined {
  const [at, long] = [placeIn(life, story), story.to - story.from];
  return life.past.findLast((x, i) => i < at && (at - i) % 2 === 0 && x.to - x.from >= Math.max(10 * MINUTE, long / 4));
}
const MORE = 1.5;
/** Whether something happened more often than the night before, at the pace of that one. */
const isMore = (n: number, was: number): boolean => n > (was === 0 ? 0 : was * MORE + 1);

function holds({ about, not, v }: TellIf, { life, story, t, n, was, w, there }: Asked): boolean {
  const so = () => {
    switch (about) {
      case 'often': return v === 'more' ? was !== undefined && isMore(n, was) : v === 'less' ? was !== undefined && was > n * MORE + 1 : v === '1' ? n === 1 : v === '0' ? n === 0 : n >= Number(v);
      case 'worth': return w >= Number(v);
      case 'at': return (isAccount(t) ? t.d.at : t.p) === v;
      case 'by': return t.h > 0 && (v === 'any' || (v === 'last' ? newest(life, 1).includes(t.h) : v === 'last3' ? newest(life, 3).includes(t.h) : String(t.h) === v));
      case 'what': return nameOf(t) === v;
      case 'like': return !(`tale:${nameOf(t)}` in life.known) && (life.firsts[`tale:${nameOf(t)}`] ?? 0) >= story.from;
      case 'you': return there === (v === 'there');
    }
  };
  return so() !== !!not;
}

/** How something is told. `first` is the place among the tellers of the one who wants it first. */
interface How {
  say: boolean;
  first?: number;
  short?: true;
  /** It is held against the night before. */
  than?: true;
}
/** All of them are asked in their turn, and where they disagree, the last of them is right. */
function howOf(tellers: readonly Teller[], x: Asked): How {
  const waits = (when: TellWhen) => (isAccount(x.t) ? when === 'habit' : when === 'any' || (when === 'wrong' && x.bad));
  let how: How = { say: false };
  tellers.forEach((teller, i) => {
    if (!teller.on || !waits(teller.when) || !teller.ifs.every((c) => holds(c, x))) return;
    for (const d of teller.dos) how = d === 'count' ? { say: false } : { ...how, say: true, ...(d === 'first' && { first: i }), ...(d === 'short' && { short: true as const }) };
    if (how.say && x.was !== undefined && teller.ifs.some((c) => c.about === 'often' && (c.v === 'more' || c.v === 'less'))) how.than = true;
  });
  return how;
}

const faded = (w: number, n: number) => Math.floor((w * 2) / (n + 1));
/** What it is worth to be told how a habit has done. */
const WORK = 6;
/** The room there is in a story: a line takes two parts of it, or one when it is told in a few words. What comes first may take more. */
const ROOM = 6;
const MOST = 10;

/** What a thing that happened more often than the night before has to be worth to come before the rest, one that had not happened then at all, and one that a habit got wrong. */
const NEWS = 5;
const UNHEARD = 3;
const FAULT = 4;
/** One of the moments a night is told by. Those that `lead` come at the beginning, in their order, and one that is told `again` is only counted. */
interface Chosen {
  t: Tale;
  lead?: true;
  again?: true;
  /** There was so much more or less of it that the night before is named beside it. */
  than?: true;
}

/** For so many nights a line is not told in the same words again. */
const HEARD = 3;
/** The last few nights before this one, the latest first. */
export function nightsBefore(life: Life, story: Story): Story[] {
  const all: Story[] = [];
  for (let x = before(life, story); x && all.length < HEARD; x = before(life, x)) all.push(x);
  return all;
}

/** Of what happened with nobody there, whatever happened for the first time in this life and is there to be seen still: so many at `most` of what weighs most, in the order in which it happened. */
export function forGood(pastimes: ReadonlyMap<string, Pastime>, life: Life, story: Story, most: number): Tale[] {
  const all = rowsOf(pastimes, life, story, bookFor(life, story)).flatMap(([row]) => {
    const { t } = row!;
    const [at, place] = [life.firsts[`tale:${nameOf(t)}`], life.pastimes[t.p]];
    return at !== undefined && at > story.from && at <= story.to && place && pastimes.get(t.p)?.tales[t.kind]?.stays?.(place.s) ? [t] : [];
  });
  const chosen = [...all].sort((a, b) => b.w - a.w || a.at - b.at).slice(0, most);
  return all.filter((t) => chosen.includes(t)).sort((a, b) => a.at - b.at);
}

/** What was said of a story, by those who told it then. */
const linesOf = (pastimes: ReadonlyMap<string, Pastime>, life: Life, story: Story): readonly Line[] => {
  const s = tellingOf(life);
  const then = s?.told[keyOfStory(life, story)];
  return then === undefined ? tellBy(pastimes, life, story, s?.tellers ?? [plain()]).lines : readOnce<Line[]>(then);
};

/**
 * What a night is told by when nobody has said how: as many moments as ever, but it begins with what was not so the night before, what a habit got
 * wrong before all else. After that comes what a habit gets wrong as always, and then the rest in its order. Whatever was `told` of
 * one of the last few nights, in these words or in others, waits, or is counted when it is a habit that goes on getting it wrong. `old` is what was said of the last of them.
 */
function morning(pastimes: ReadonlyMap<string, Pastime>, life: Life, story: Story, rows: readonly Row[][], old: readonly Line[], told: ReadonlySet<string>): Chosen[] {
  const best = moments(story, placeOfStory(life, story));
  const last = before(life, story);
  if (!last || story === life.story) return best.map((t) => ({ t, ...(t.quiet && { again: true as const }) }));
  // What was said the evening before is as stale by the morning as what was told of the last night.
  const evening = life.past[placeIn(life, story) - 1];
  const said = new Set([...told, ...(evening?.best ?? []).map((t) => gist(t, pastimes))]);
  const pace = (story.to - story.from) / (last.to - last.from);
  const all = rows.filter(([r]) => !isAccount(r!.t)).map((of) => {
    const name = nameOf(of[0]!.t);
    const n = story.counts[name] ?? of.reduce((sum, r) => sum + r.n, 0);
    const bad = pastimes.get(of[0]!.t.p)!.tales[of[0]!.t.kind]?.bad === true;
    // The one that would have been told stands for its kind, unless it has been told already. Of what went wrong, one with a habit behind it.
    const ways = [...best, ...of.map((r) => r.t)].filter((t) => nameOf(t) === name).sort((x, y) => (bad ? Number(y.h > 0) - Number(x.h > 0) : 0));
    const fresh = ways.find((t) => !t.quiet && !said.has(gist(t, pastimes)));
    return { t: fresh ?? ways[0]!, again: !fresh, n, worth: Math.max(...of.map((r) => r.t.w)), mine: bad && ways[0]!.h > 0, more: isMore(n, (last.counts[name] ?? 0) * pace) };
  }).filter((x) => sayTale(x.t, pastimes) !== '' && (!x.again || (x.mine && x.n > 1)));
  const by = (x: (typeof all)[number], y: (typeof all)[number]) => Number(y.mine) - Number(x.mine) || y.worth - x.worth || y.t.at - x.t.at;
  const news = all.filter((x) => x.more && x.worth >= (last.counts[nameOf(x.t)] ? NEWS : UNHEARD)).sort(by);
  // One of what goes wrong as always: first whatever nobody has heard of for a night, and then the one that the story is about.
  const heard = (x: (typeof all)[number]) => Number(old.some(({ t }) => nameOf(t) === nameOf(x.t))) * 2 + Number(!story.fault || nameOf(story.fault.tale) !== nameOf(x.t));
  const [fault] = all.filter((x) => x.mine && x.worth >= FAULT && !news.includes(x)).sort((x, y) => heard(x) - heard(y) || by(x, y));
  const lead = [...news.slice(0, best.length - Number(!!fault)), ...(fault ? [fault] : [])]
    .map(({ t, again, more }): Chosen => ({ t, lead: true, ...(again && { again: true }), ...((more || again) && { than: true }) }));
  const rest = all.filter((x) => !x.again && best.some((t) => nameOf(t) === nameOf(x.t)) && !lead.some(({ t }) => t === x.t)).sort((x, y) => Number(y.mine) - Number(x.mine) || x.t.at - y.t.at);
  return [...lead, ...rest.map(({ t, mine }): Chosen => ({ t, ...(mine && { lead: true }) }))].slice(0, best.length);
}

/** What there is to tell of a story. Of one that was over before anybody wrote it down only its best moments are known. */
function rowsOf(pastimes: ReadonlyMap<string, Pastime>, life: Life, story: Story, book: Book | undefined): Row[][] {
  const all = book ? rowsIn(book) : new Map<string, Row[]>();
  for (const t of [...story.best, ...(story.fault ? [story.fault.tale] : [])]) {
    const n = story.counts[nameOf(t)] ?? 1;
    // What rewrites the rules is no pastime, and is in no book.
    if (!all.has(nameOf(t))) all.set(nameOf(t), [{ n, t: { ...t, w: Math.max(t.w, Math.ceil((t.w * (n + 1)) / 2)) } }]);
  }
  const work = !book || book.late || story === life.story ? [] : life.habits.filter((h) => h.on && h.made <= story.from).map((h): Row[] => {
    const [called = 0, did = 0] = [book.called[h.id], book.did[h.id]];
    const card = h.calls.at(-1)?.card ?? 0;
    return [{ n: did, t: { at: story.to, p: 'telling', kind: 'account', d: { who: titleOf(pastimes, h, life), at: placeOf(h), called, did }, w: WORK, h: h.id, card } }];
  });
  return [...all.values(), ...work];
}

/** Whether two lines are about the same kind of thing, or about the same habit. */
export const sameKind = (x: Line, y: Line): boolean => x.t.p === y.t.p && x.t.kind === y.t.kind && (!isAccount(x.t) || x.t.h === y.t.h);

/** What is said of a story, and everything else, what went wrong first. One that is long over is told as it was told then. */
export function tell(pastimes: ReadonlyMap<string, Pastime>, life: Life, story: Story): Told {
  const s = tellingOf(life);
  const now = tellBy(pastimes, life, story, s?.tellers ?? [plain()]);
  const then = s?.told[keyOfStory(life, story)];
  const lines = then === undefined ? now.lines : readOnce<Line[]>(then);
  // All that happened was counted, so whatever is not said of it is left.
  const left = new Map(Object.entries(story.counts));
  for (const { t, n } of lines) if (!isAccount(t)) left.set(nameOf(t), (left.get(nameOf(t)) ?? n) - n);
  const others = [...now.rest, ...now.lines].filter((x) => !isAccount(x.t));
  const rest: Line[] = [];
  for (const x of others) {
    const n = Math.min(x.n, left.get(nameOf(x.t)) ?? 0);
    // Whoever is spoken of already was not behind what is left. If nobody knows who was, it is only counted.
    if (n === 0 || lines.some((y) => sameKind(x, y) && x.t.h === y.t.h)) continue;
    rest.push({ ...x, n });
    left.set(nameOf(x.t), left.get(nameOf(x.t))! - n);
  }
  const only = [...left].filter(([, n]) => n > 0).map(([name, n]): Line => {
    const [p, kind] = name.split(/\.(.*)/s) as [string, string];
    return { t: { at: story.from, p, kind, d: {}, w: 0, h: 0, card: 0 }, n, short: true, only: true };
  });
  const known = only.filter(({ t, n }) => { const spec = pastimes.get(t.p)?.tales[t.kind]; return !!spec && ((n > 1 && !!spec.many) || spec.say.every((x) => x.length === 0)); });
  return { lines, rest: [...rest, ...known], gaps: known.length < only.length };
}

/** What was told of the last few nights before this one: of the one before it (`old`), and whether a thing was told in one of them, in these words or in others (`stale`), or in these words (`heard`). It is no news then. Of what goes on just now nothing has been told yet. */
export function toldBefore(pastimes: ReadonlyMap<string, Pastime>, life: Life, story: Story): { old: readonly Line[]; gists: ReadonlySet<string>; stale(t: Tale): boolean; heard(t: Tale): boolean } {
  const [s, last] = [tellingOf(life), story === life.story ? undefined : before(life, story)];
  const old = last ? linesOf(pastimes, life, last) : [];
  // Of a night that is longer over only what was written down of it counts: to tell each of them anew would take the ones before it as well.
  const olds = last ? nightsBefore(life, story).slice(1).flatMap((x) => { const then = s?.told[keyOfStory(life, x)]; return then === undefined ? [] : readOnce<Line[]>(then); }) : [];
  const all = [...old, ...olds].filter((x) => !x.only);
  const gists = new Set(all.map(({ t }) => gist(t, pastimes)));
  const words = new Set(all.map(({ t }) => sayTale(t, pastimes)));
  return { old, gists, stale: (t) => t.quiet === true || gists.has(gist(t, pastimes)), heard: (t) => words.has(sayTale(t, pastimes)) };
}
/** Everything that is known to have happened in a story, by its kind, each with what every habit was behind, or nobody. */
export const happenedIn = (pastimes: ReadonlyMap<string, Pastime>, life: Life, story: Story): Row[][] => rowsOf(pastimes, life, story, bookFor(life, story)).filter(([row]) => !isAccount(row!.t));
/** How often each habit was called in a story, and how often it did something. Nothing where nobody has written it down. */
export const askedIn = (life: Life, story: Story): Pick<Book, 'called' | 'did'> | undefined => bookFor(life, story);

/** The same, if these had told it. */
export function tellBy(pastimes: ReadonlyMap<string, Pastime>, life: Life, story: Story, tellers: readonly Teller[]): { lines: Line[]; rest: Line[] } {
  const s = tellingOf(life);
  const book = bookFor(life, story);
  const last = before(life, story);
  const pace = last ? (story.to - story.from) / (last.to - last.from) : 1;
  const like = (t: Tale, u: Tale | undefined) => !!u && t.p === u.p && t.kind === u.kind;
  const all: (Line & { how: How; w: number; bad: boolean })[] = [];
  const { old, gists, stale: isStale } = toldBefore(pastimes, life, story);
  const stale = ({ t }: Pick<Line, 't'>) => isStale(t);
  /** Nobody has said anything about it, and it is told as ever. */
  const asEver = isPlain(tellers);
  const happened = rowsOf(pastimes, life, story, book);
  const picks: readonly Chosen[] = s?.old && !asEver ? moments(story, placeOfStory(life, story)).map((t) => ({ t })) : morning(pastimes, life, story, happened, old, gists);
  const best = picks.map((x) => x.t);
  for (const rows of happened) {
    const written = rows.reduce((sum, r) => sum + r.n, 0);
    const n = Math.max(written, story.counts[nameOf(rows[0]!.t)] ?? 0);
    const by = new Map<string, (typeof all)[number]>();
    for (const { t, n: own } of rows) {
      const { bad = false } = pastimes.get(t.p)?.tales[t.kind] ?? {};
      const work = isAccount(t);
      // What goes wrong all night fades like the rest, and is the very thing to be told: see `moments`. So is what was not so the night before.
      const w = work || like(t, story.fault?.tale) || picks.some((x) => x.lead && like(t, x.t)) ? t.w : faded(t.w, n);
      const how = asEver ? { say: true } : howOf(tellers, { life, story, t, bad, n, was: last && !work ? (last.counts[nameOf(t)] ?? 0) * pace : undefined, w, there: story === life.story });
      const line = by.get(JSON.stringify(how));
      if (line) {
        line.n += own;
        if (stale(line) ? !stale({ t }) || mix(t.at, line.n) % line.n < own : !stale({ t }) && mix(t.at, line.n) % line.n < own) line.t = t;
      } else by.set(JSON.stringify(how), { t, n: own, how, w, bad });
    }
    // What happened before the book was opened may have been anybody's, so it goes with the others only where all of them are told alike.
    if (by.size === 1) for (const line of by.values()) line.n += n - written;
    all.push(...by.values());
  }
  // The same one of its kind stands for it, whoever tells it.
  for (const was of best) {
    const same = all.filter((x) => like(x.t, was));
    const x = same.length > 1 ? same.find((y) => y.t.h === was.h) : same[0];
    if (x && (stale(x) || !stale({ t: was }))) x.t = was;
  }
  const by = (a: (typeof all)[number], b: (typeof all)[number]) => b.w - a.w || b.t.at - a.t.at;
  const pickOf = (x: (typeof all)[number]) => picks.find((y) => y.t === x.t);
  for (const x of all) {
    const pick = pickOf(x);
    if (asEver) x.how = { say: !!pick };
    if (pick && x.how.say) x.how = { ...x.how, ...(pick.again && x.how.first === undefined && { short: true as const }), ...(pick.than && { than: true as const }) };
    // What was heard only just now in these words is counted, whoever asks for it.
    if (x.t.quiet && x.how.say) x.how = { ...x.how, say: x.n > 1, short: true };
  }
  const said = all.filter((x) => x.how.say);
  const firsts = said.filter((x) => x.how.first !== undefined).sort((a, b) => Number(stale(a)) - Number(stale(b)) || b.how.first! - a.how.first! || by(a, b));
  const others = said.filter((x) => x.how.first === undefined).sort(by);
  const lines: typeof all = [];
  let room = 0;
  const take = (x: (typeof all)[number] | undefined, most: number) => {
    const cost = x?.how.short ? 1 : 2;
    if (!x || lines.includes(x) || room + cost > most) return;
    lines.push(x);
    room += cost;
  };
  for (const x of firsts) take(x, MOST);
  // Whatever would be told in any case has its place before the rest, so that a card changes only what it is about.
  for (const x of [...others.filter((o) => best.includes(o.t)), ...others]) take(x, ROOM);
  /** What was not so the night before keeps its order at the beginning. */
  const leads = (x: (typeof all)[number]) => { const i = picks.findIndex((y) => y.lead && y.t === x.t); return i < 0 ? picks.length : i; };
  const line = (x: (typeof all)[number]): Line => {
    const { t, n, how: { short, first, than } } = x;
    return { t, n, ...(short && { short }), ...(first !== undefined && { first: true as const }), ...(pickOf(x)?.again && short && { again: true as const }), ...(pickOf(x)?.lead && { lead: true as const }), ...(than && last && { was: last.counts[nameOf(t)] ?? 0 }) };
  };
  // What one and the same teller wants first is told as it happened: a goat dies before there is another.
  const inOrder = [...lines.filter((x) => x.how.first !== undefined).sort((a, b) => Number(stale(a)) - Number(stale(b)) || b.how.first! - a.how.first! || a.t.at - b.t.at || all.indexOf(a) - all.indexOf(b)), ...lines.filter((x) => x.how.first === undefined).sort((a, b) => leads(a) - leads(b) || a.t.at - b.t.at)];
  // No two nights begin with the same line, as long as there is another.
  const fresh = inOrder.findIndex((x) => !stale(x));
  const opens = Math.max(0, fresh >= 0 || !old[0] ? fresh : inOrder.findIndex((x) => gist(x.t, pastimes) !== gist(old[0]!.t, pastimes)));
  return {
    lines: [...inOrder.slice(opens, opens + 1), ...inOrder.slice(0, opens), ...inOrder.slice(opens + 1)].map(line),
    rest: all.filter((x) => !lines.includes(x) && !isAccount(x.t)).sort((a, b) => Number(b.bad) - Number(a.bad) || by(a, b)).map(line),
  };
}

const sentence = (text: string) => /^.{12,}?[.?!]”?(?=\s|$)/.exec(text)?.[0] ?? text;
/** A line in as many words as it is to have. `text` is what it says in all of them. */
export function sayLine(pastimes: ReadonlyMap<string, Pastime>, { t, n, short, was }: Line, text = sayTale(t, pastimes)): string {
  const many = pastimes.get(t.p)?.tales[t.kind]?.many;
  // Of a single one it goes without saying.
  const than = was === undefined || (was === 0 && n === 1) ? '' : was === 0 ? ' None the night before.' : ` ${was} the night before.`;
  if (isAccount(t)) return short ? `“${t.d.who}”: ${n > 0 ? manyTimes(n) : t.d.called === 0 ? 'nothing asked for it' : 'called, and nothing came of it'}.` : text;
  if (short && n > 1) return many ? `${n} ${many}.${than}` : `${sentence(text)} ${n} times.${than}`;
  return (short ? sentence(text) : text) + (than && n > 1 ? ` ${n} times.${than}` : than);
}

/** How something is told that the Chronicle has just written down. */
export function howNow(pastimes: ReadonlyMap<string, Pastime>, life: Life, t: Tale): How {
  const s = tellingOf(life);
  const { no, tales } = pastimes.get(t.p)!;
  if (t.quiet) return { say: false };
  // What rewrites the rules says so in any case.
  if (!s || no < 0 || isPlain(s.tellers)) return { say: t.w >= ALOUD };
  return howOf(s.tellers, { life, story: life.story, t, bad: !!tales[t.kind]?.bad, n: life.story.counts[nameOf(t)] ?? 1, was: undefined, w: t.w, there: true });
}

/** What it has to say about itself when it is to be told in another way: the first of these that has become so by it and has not been said. */
const REMARKS: readonly [string, (now: readonly Teller[]) => boolean][] = [
  ['none', (now) => now.length === 0],
  ['resting', (now) => !now.some((x) => x.id === NARRATOR)],
  ['plain', isPlain],
  ['all', (now) => now.some((x) => x.when === 'any' && x.ifs.length === 0 && x.dos.includes('say'))],
  ['wrong', (now) => now.some((x) => x.when === 'wrong' && x.dos.includes('count'))],
  ['more', (now) => now.some((x) => x.ifs.some((c) => c.about === 'often' && (c.v === 'more' || c.v === 'less')))],
  ['habit', (now) => now.some((x) => x.dos.includes('first') && x.ifs.some((c) => c.about === 'by' && c.v !== 'any' && !c.not))],
  ['short', (now) => now.some((x) => x.dos.includes('short'))],
  ['second', (now) => now.length > 1],
  ['edit', (now) => !isPlain(now)],
];

/** The tellers in this text, if that is what it holds. */
function parse(text: string): Teller[] | undefined {
  const all = JSON.parse(text) as Teller[];
  return all.length <= MOST_TELLERS && all.every((x) => x.dos.length > 0) ? all : undefined;
}
const count = (life: Life): number => [...life.past, life.story].reduce((sum, x) => sum + Object.values(x.counts).reduce((a, b) => a + b, 0), 0);
const manyTimes = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

export const telling: Room<Telling> = {
  id: 'telling', no: -98, name: 'Telling', v: 2,
  // Whoever has said how it is to be told keeps exactly that.
  migrations: { 1: (old) => (isPlain((old as Telling).tellers) ? old : { ...(old as Telling), old: true }) },
  rule: 'It is told by somebody, and you can say how.', always: true, found: () => true,

  begin(ctx) {
    const { life } = ctx.mind!;
    const now: Book = { ...newBook(life.story.from, afterWhich(life, life.story)), ...(ctx.now > life.story.from && { late: true }) };
    const s: Telling = { tellers: [plain()], now, books: [], told: {}, said: count(life), wait: AFTER, at: ctx.now, asked: false, heard: [] };
    settle(s, ctx);
    return s;
  },
  /** It goes on telling it as it was told to. Habits of the life before are not there to be spoken of. */
  goesOn: (s) => ({
    ...s, now: newBook(0, -1), books: [], told: {}, at: 0, wait: Math.min(s.wait, LATER),
    tellers: s.tellers.map((x) => ({ ...x, ifs: x.ifs.map((c) => (c.about === 'by' && Number(c.v) > 0 ? { ...c, v: 'gone' } : c)) })),
  }),

  beat(s, ctx) {
    const { life } = ctx.mind!;
    const past = ctx.now - s.at;
    s.at = ctx.now;
    if (s.asked || s.wait <= 0) return 3600;
    if (ctx.now - ctx.here > MINUTE) return 600;
    // In a first life it is after the first thing that had too little to do, or whatever would have been that.
    const ready = life.no > 1 ? life.habits.length >= HANDED && life.deal.some((id) => isDone(life, id)) : ASKED.some((k) => k in life.firsts);
    if (ready) s.wait -= Math.min(MINUTE, past);
    return MINUTE;
  },

  told(s, tale, _, ctx) {
    if (tale.w >= ALOUD) s.said += 1;
    enter(bookOf(s, ctx), tale);
    return true;
  },
  may(s, h: Readonly<Habit>, ctx) {
    const { called } = bookOf(s, ctx);
    called[h.id] = (called[h.id] ?? 0) + 1;
    return true;
  },
  did(s, { h }, ctx) {
    if (!h) return;
    const { did } = bookOf(s, ctx);
    did[h.id] = (did[h.id] ?? 0) + 1;
  },

  signals: {}, senses: {},
  deeds: {
    ask: {
      say: 'ask who is telling it', handOnly: true, light: true, can: (s) => isFound(s),
      act(s, _, ctx) {
        s.asked = true;
        ctx.first('rule', 'asked');
        ctx.tell('asked', 12);
        return true;
      },
    },
    /** All of them at once, as they are from now on. */
    tell: {
      say: 'have it told like this', handOnly: true, light: true, can: (s, { all }) => s.asked && !!all && parse(all) !== undefined,
      act(s, { all }, ctx) {
        // Whatever has been told by now was told by those there were.
        settle(s, ctx);
        const was = s.tellers.filter((x) => x.on);
        s.tellers = parse(all!)!;
        const now = s.tellers.filter((x) => x.on);
        if (isPlain(now)) delete s.old;
        const [kind] = REMARKS.find(([key, so]) => !s.heard.includes(key) && so(now) && !so(was)) ?? [];
        ctx.first('rule', 'told');
        if (kind && cardsOf(now) !== cardsOf(was)) remark(s, ctx, kind);
        return true;
      },
    },
    /** Somebody reads what was not said. */
    leaf: { say: 'read what was not said', handOnly: true, light: true, can: (s) => s.asked && !s.heard.includes('left'), act: (s, _, ctx) => (remark(s, ctx, 'left'), true) },
  },

  tales: {
    account: { say: [({ who, called, did }) => (called === 0 ? `Nothing has asked “${who}” for anything.` : called === did ? `“${who}” was called ${manyTimes(Number(called))}, and did what it does.` : did === 0 ? `“${who}” was called ${manyTimes(Number(called))}, and did nothing.` : `“${who}” was called ${manyTimes(Number(called))}, and did something ${manyTimes(Number(did))}.`)] },
    asked: { say: [() => 'You have asked who is telling this. It is a habit like the others, and it has cards like the others. It had put itself last, among the less memorable things, and hoped.'] },
    edit: { say: [() => 'It is to be told differently from now on. It has taken that down without a word, which is unlike it.'] },
    second: { say: [() => 'Somebody else is telling it as well now. They have agreed to take turns. One of them has been clearing its throat ever since.'] },
    short: { say: [() => 'In a few words, then. It had others ready.'] },
    wrong: { say: [() => 'What goes wrong is only counted now. It is all still written down, further in. It was always the best part.'] },
    habit: { say: [() => 'One of your habits is to be spoken of before the rest. The others have stopped what they were doing. Only for a moment.'] },
    all: { say: [() => 'Everything is to be said. The match took. The match took again. It can go on like this for longer than you can.'] },
    more: { say: [() => 'It has to hold one night against the other now. It had been hoping that nobody would ever put them side by side.'] },
    none: { say: [() => 'Nothing is to be said any more. This was the last of it.'] },
    resting: { say: [() => 'The one that has always told it is resting. It is told by others now, and it corrects them under its breath.'] },
    plain: { say: [() => 'It is told again the way it always was. It says that it never doubted it.'] },
    left: { say: [() => 'You have turned over what was never said. It had been meaning to come to that.'] },
  },
};

function remark(s: Telling, ctx: Ctx, kind: string) {
  s.heard.push(kind);
  ctx.tell(kind, 12);
}
