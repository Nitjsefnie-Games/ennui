import { fareOf } from '../src/core/again.ts';
import { cardsHeld, mind } from '../src/core/habits.ts';
import { BLANK_COST, createGame, type Game } from '../src/core/game.ts';
import { withChances } from '../src/core/odds.ts';
import type { Ctx, HabitDraft, Life, Room } from '../src/core/types.ts';
import { wouldDo, type Variant } from '../src/core/vary.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { alone as byItself, edits, keeps, MANNERS, missing, play, sayEdit, wrongs, type Manner, type Run } from './players.ts';
import { pacer, worked } from './speed.ts';

/** The boredom test: plays the game, reports where it is boring, and says so with its exit code. */

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86_400;
/** A limit moves only with a playtest note that says why. */
export const LIMITS = {
  /** Seconds of attention without a first, in the first hour of attention and after it. */
  early: 4 * MINUTE,
  late: 20 * MINUTE,
  /** Days a set of habits is left alone before one edit has to help it, by this many hundredths. */
  alone: 3,
  help: 10,
  /** Of a thousand, what is left of a pastime after them at least, where a pastime says how it fares. The lowest that any other pastime came to in eight lives is 197, and pastime 3 was at 7 and 81 where it was ruined. */
  least: 150,
  /** Hundredths of a night for which a pastime may lack any one thing still, by what it says itself, once somebody has written so many habits against it. A winter is a quarter of a year in pastime 2, and what is lacking for as long as that is lacking every winter. */
  lacking: 25,
  writes: 4,
  /** Seconds after that over which the two are compared. */
  judged: 6 * HOUR,
  /** Hundredths of its firsts that a later life may have in common with the lives before it. */
  shared: 50,
  /** Seconds of processor time on a CI machine of the usual speed for the lives of one player, a life that is only lived to get to the next one left out. */
  time: 60,
};
/** In six hours pastime 5 has nine raids, and how those go is a toss of a coin, and so is who of them all is just then on the shore of pastime 4, and what the road of pastime 3 wants in one evening: it takes a day to judge any of them. */
const judged = (no: number): number => (no === 3 || no === 4 || no === 5 ? DAY : LIMITS.judged);
const SEEDS = [1, 2, 3];
/** A prime larger than any number of edits. */
const STRIDE = 15_485_863;

export interface Gap {
  from: number;
  to: number;
  after: string;
  before: string;
}

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Every stretch of attention without a first, the one it stopped in included. A habit made is no news to its maker. */
export function gaps(run: Run): Gap[] {
  const all: Gap[] = [];
  let [from, after] = [0, 'the beginning'];
  for (const { at, key } of run.firsts) {
    if (key.startsWith('habit:')) continue;
    if (at > from) all.push({ from, to: at, after, before: key });
    [from, after] = [at, key];
  }
  if (run.attention > from) all.push({ from, to: run.attention, after, before: '' });
  return all;
}

/** Seconds by which a gap is too long: none or less when it is not. */
export function excess({ from, to }: Gap): number {
  const early = from < HOUR ? Math.min(to, HOUR) - from - LIMITS.early : -Infinity;
  return Math.max(early, to - from - LIMITS.late);
}

const at = (run: Run, s: number): string => {
  const id = Object.keys(run.spans).findLast((p) => run.spans[p]!.from <= s)!;
  return `${clock(s)} in pastime ${pastimes.find((p) => p.id === id)?.no ?? id}`;
};

/** What the player did in a stretch, most often first. */
function doing(run: Run, { from, to }: Gap): string {
  const count = new Map<string, number>();
  for (const d of run.doings) if (d.at >= from && d.at < to) count.set(d.what, (count.get(d.what) ?? 0) + 1);
  const most = [...count].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([what, n]) => (n > 1 ? `${what} (${n} times)` : what));
  return most.length > 0 ? most.join('; ') : 'nothing: nothing called for it';
}

const tell = (run: Run, g: Gap): string =>
  `${clock(g.to - g.from)} without a first, from ${at(run, g.from)}, after ${g.after}, until ${g.before || 'it gave up'}. It was doing: ${doing(run, g)}.`;

/** How a life goes when nobody is there: how well one of its pastimes has fared at each of these moments, so many seconds from now, or without a word for that how little has gone wrong. */
function* unattended(game: Game, life: Life, id: string, stops: readonly number[]): Generator<{ after: Readonly<Life>; well: number }, undefined> {
  let [sum, ticks] = [0, 0];
  const { fares } = game.pastimes.get(id)!;
  // Whoever tells of it has no part in it, and takes a tenth of the time.
  const watched = createGame([...game.pastimes.values()].filter((p) => p.id !== 'telling').map((p) => (p.id !== id || !fares ? p : {
    ...p,
    beat(s, ctx) {
      const n = p.beat(s, ctx);
      sum += fareOf(fares, s) * n;
      ticks += n;
      return n;
    },
  })));
  const { telling: _, ...pastimes } = life.pastimes;
  // No time passes, but nobody looks at a page any more.
  const back = watched.step(watched.step({ ...life, pastimes }, { do: 'return' }), { do: 'pass', to: life.now });
  // With a list of what is done, however short, it is a life that is only looked at, and nobody asks what else could be done in it.
  for (const after of watched.along(back, stops.map((s) => life.now + s), undefined, []))
    yield { after, well: fares ? Math.round(sum / Math.max(1, ticks)) : 0 - wrongs(watched, after.story) };
}

/** How an edit that helps is looked for: see `alone`. */
interface Search {
  /** So many seconds of the night are lived with each edit at first. */
  glance: number;
  /** Of each `FIELD` of them so many are lived to the end of the night. */
  leaders: number;
  /** After so many edits, and so many nights lived to their end, there is none that helps. */
  looks: number;
  ends: number;
}
/** Of what helps in the end most is ahead after ten minutes, and most of what a night costs is in its first hour. */
const PLAIN: Search = { glance: 10 * MINUTE, leaders: 2, looks: 600, ends: 80 };
/** Chosen by what every edit came to in lives in which hardly any helped. A night of pastime 2 is cheap and says little before its first hour is nearly over, one of pastime 4 costs most of all and its habits have some 240 edits of a single word before the first card more, and a raid of pastime 5 comes only every four hours. */
const SEARCHES: Readonly<Record<number, Search>> = {
  2: { glance: 45 * MINUTE, leaders: 4, looks: 900, ends: 200 },
  4: { glance: 40 * MINUTE, leaders: 2, looks: 360, ends: 60 },
  5: { glance: 4 * HOUR, leaders: 2, looks: 150, ends: 60 },
};
const FIELD = 24;
/** So many nights say how it is with that trouble, and a choice of no more than so many is gone through whole. */
const [NIGHTS, SMALL] = [3, 16];
/** So many of what did best in one night are asked for more, and so many of those are begun with. */
const [SECOND, STARTS] = [4, 3];
/** At so many calls of a habit each edit of it is asked what it would do. */
const CALLS = 40;

/**
 * The edits in the order in which they are worth trying. A night is lived with the habits as they are, and at each call of a habit every edit of it says what it would do in its place. Four of five would do nothing else than is done
 * anyway, or next to nothing, and come last. Of the others another word on a card comes before one more card, which only holds a habit back.
 */
function likeliest(game: Game, life: Life, seconds: number, all: readonly Variant[]): Variant[] {
  const would = new Map(all.map((edit) => [edit, { acts: 0, differs: false }]));
  const mine = new Map(life.habits.map((h) => [h.id, all.filter((edit) => edit.draft.id === h.id)]));
  const calls = new Map(life.habits.map((h) => [h.id, { n: 0, acts: 0 }]));
  // Whoever is asked whether a habit may have its turn sees what it is about, and nothing is done about it yet.
  const eye: Room = {
    id: 'eye', no: -Infinity, name: '', rule: '', v: 1, begin: () => ({}), beat: () => seconds, found: () => false, signals: {}, senses: {}, deeds: {}, tales: {},
    may(_, h, ctx) {
      const seen = calls.get(h.id)!;
      if (seen.n++ >= CALLS) return true;
      // It is asked as the habit, and not as a hand: some deeds are one's to do and not the other's.
      const as = Object.create(ctx, { habit: { value: h.id } }) as Ctx;
      const does = (draft: HabitDraft) => wouldDo(game.pastimes, ctx.mind!.life, draft, as);
      const was = does(h);
      if (was.length > 0) seen.acts += 1;
      for (const edit of mine.get(h.id)!) {
        const [it, is] = [would.get(edit)!, does(edit.draft)];
        if (is.length > 0) it.acts += 1;
        it.differs ||= JSON.stringify(is) !== JSON.stringify(was);
      }
      return true;
    },
  };
  const open = { v: 1, opened: life.now, folded: false, next: Infinity, s: {} };
  createGame([...game.pastimes.values()], [], [eye]).step({ ...life, pastimes: { ...life.pastimes, eye: open } }, { do: 'pass', to: life.now + seconds });
  const turn = (edit: Variant) => {
    // Nobody can say what it would do at another signal.
    if (edit.card === 0) return 0;
    const { acts, differs } = would.get(edit)!;
    return acts * 10 < calls.get(edit.draft.id!)!.acts ? 3 : !differs ? 2 : edit.card < 0 ? 1 : 0;
  };
  const turns = new Map(all.map((edit) => [edit, turn(edit)]));
  return all.toSorted((a, b) => turns.get(a)! - turns.get(b)!);
}

/** How a night has gone up to a moment: how well, and how often each habit has acted and been called by then. */
interface Judged {
  well: number;
  acts: ReadonlyMap<number, number>;
  heard: ReadonlyMap<number, number>;
}
const stops = (now: Judged, was: Judged, h: number): boolean => now.acts.get(h)! * 10 < was.acts.get(h)!;

/**
 * Leaves a life alone with a full set of habits, then looks for one edit after which one of its pastimes goes on better
 * than as it is. An edit that all but stops a habit is no sensible one: it says the deed is not worth doing.
 *
 * To live a night to its end with each of ten thousand edits takes minutes. So the likeliest are tried first, for a while: of each field of them those that are furthest ahead by then are lived to the end, and one whatever it looks
 * like. The search has an end, or whether a life takes seconds or minutes would hang on luck: of ten thousand edits one helps by chance alone.
 */
export function alone(game: Game, start: Life, id: string, all = false) {
  const added = missing(game, start, id);
  // Room for them is made by hand: what is judged is the pastime, not how far this player got.
  const full = added.reduce((life, habit) => game.step({ ...life, ennui: BLANK_COST, wonder: 1000 }, { do: 'write', habit }), start);
  const { no } = game.pastimes.get(id)!;
  const { glance, leaders, looks, ends } = SEARCHES[no] ?? PLAIN;
  /** A night at a glance, and then at its end. */
  function* judge(life: Life): Generator<Judged, undefined> {
    for (const { after, well } of unattended(game, life, id, [glance, judged(no)])) {
      const since = (key: 'done' | 'heard') => new Map(after.habits.map((h) => [h.id, h[key] - (life.habits.find((x) => x.id === h.id)?.[key] ?? 0)]));
      yield { well, acts: since('done'), heard: since('heard') };
    }
  }
  const [, { well: fresh }] = [...judge(full)] as [Judged, Judged];
  const left = game.step(game.step(full, { do: 'return' }), { do: 'pass', to: full.now + LIMITS.alone * DAY });
  const [early, late] = [...judge(left)] as [Judged, Judged];
  const kept = late.well;
  const enough = kept + Math.max(1, (Math.abs(kept) * LIMITS.help) / 100);

  const every = edits(game, left, id);
  // What nothing calls for goes the same whatever else is on its cards. In long strides, so that every habit has its turn early.
  const asked = every.map((_, i) => every[(i * STRIDE) % every.length]!)
    .filter(({ draft: { id: h, when } }) => late.heard.get(h!)! > 0 || when.key !== left.habits.find((x) => x.id === h)!.when.key);
  const tried: { well: number; say: string; stops: boolean; id: number; card: number }[] = [];
  interface Begun { edit: Variant; rest: Generator<Judged, undefined>; at: Judged }
  const begin = (edit: Variant): Begun => {
    const rest = judge(game.step(left, { do: 'write', habit: edit.draft }));
    return { edit, rest, at: rest.next().value! };
  };
  /** Lives a night to its end, and says whether the edit helps. */
  const end = ({ edit, rest }: Begun): boolean => {
    const now = rest.next().value!;
    const it = { well: now.well, say: sayEdit(edit), stops: stops(now, late, edit.draft.id!), id: edit.draft.id!, card: edit.card };
    tried.push(it);
    return !it.stops && it.well >= enough;
  };
  let looked = 0;
  if (all) for (const edit of asked) {
    end(begin(edit));
    looked += 1;
  } else {
    // Any edit that helps will do.
    const row = likeliest(game, left, judged(no), asked).slice(0, looks);
    let waiting: Begun[] = [];
    const helps = (some: readonly Begun[]): boolean => {
      waiting = waiting.filter((x) => !some.includes(x));
      return some.slice(0, ends - tried.length).some(end);
    };
    let found = false;
    while (looked < row.length && !found) {
      const field = row.slice(looked, looked + FIELD).map(begin).filter(({ edit, at }) => !stops(at, early, edit.draft.id!));
      looked = Math.min(looked + FIELD, row.length);
      waiting = [...waiting, ...field].sort((a, b) => b.at.well - a.at.well);
      found = helps([...new Set([...waiting.filter(({ at }) => at.well > early.well).slice(0, leaders), ...field.slice(0, 1)])]);
    }
    if (!found) helps(waiting);
  }
  tried.sort((a, b) => b.well - a.well);
  const best = tried.find((t) => !t.stops);
  return {
    added: added.map((h) => h.name), habits: left.habits.map((h) => ({ ...h, acts: late.acts.get(h.id)! })), fresh, kept, tried, best, ok: !!best && best.well >= enough,
    idle: tried.find((t) => t.stops && t.well >= enough), looked, asked: asked.length,
    // What only counts how little has gone wrong has nothing to come down from.
    ruined: game.pastimes.get(id)!.fares !== undefined && kept < LIMITS.least,
  };
}

/**
 * For how many hundredths of a night with nobody there a pastime lacks what it lacks for longest, and what comes to that of all things together (`all`), going by what it says of itself, and what a habit about that would wait for. Only what was there
 * before the pastime is there as well: whatever came after it does not feed it.
 */
function lacking(game: Game, life: Life, id: string, nights: number, seconds = LIMITS.judged): { share: number; all: number; when: ReadonlySet<string> } {
  const short = new Map<string, number>();
  const when = new Map<string, Set<string>>();
  let ticks = 0;
  const there = life.deal.slice(0, life.deal.indexOf(id) + 1);
  const watched = createGame([...game.pastimes.values()].filter((p) => there.includes(p.id)).map((p) => (p.id !== id ? p : {
    ...p,
    beat(s, ctx) {
      const n = p.beat(s, ctx);
      for (const x of p.fares!.lacks!(s)) if (x.when) {
        when.set(x.key, (when.get(x.key) ?? new Set()).add(x.when));
        short.set(x.key, (short.get(x.key) ?? 0) + n);
      }
      ticks += n;
      return n;
    },
  })));
  const of = { ...life, deal: there, twists: [], pastimes: Object.fromEntries(there.map((x) => [x, life.pastimes[x]!])), habits: life.habits.filter((h) => [h.when, ...h.ifs, ...h.dos].every((c) => there.includes(c.p))) };
  for (let i = 0; i < nights; i++) watched.step(i === 0 ? of : withChances(of, i), { do: 'pass', to: life.now + seconds });
  const [longest, most] = [...short].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  const part = (n: number) => Math.round((100 * n) / Math.max(1, ticks));
  return { share: part(most), all: part([...short.values()].reduce((a, b) => a + b, 0)), when: when.get(longest) ?? new Set() };
}
/**
 * What somebody gets out of trouble with who writes habits beside those they have, or lets those rest first, for a pastime that says what it lacks: one after the other, each for an occasion that the pastime names for it, or that a hand answers there, and that has
 * been met, and of all that can be done about it what helps the most. They go through the small choices, as the page does. Where no few habits help it is no matter of habits, and somebody who is good at it has the same trouble every night.
 */
export function settles(game: Game, life: Life, id: string): { was: number; now: number; wrote: string[]; anew: boolean } | undefined {
  const spec = game.pastimes.get(id)!;
  if (!spec.fares?.lacks) return undefined;
  const { share: was } = lacking(game, life, id, NIGHTS);
  if (was <= LIMITS.lacking) return { was, now: was, wrote: [], anew: false };
  const bare: Life = { ...life, habits: life.habits.filter((h) => !h.dos.some((d) => d.p === id)) };
  const answered = Object.values(spec.deeds).flatMap((d) => (d.slots && !d.handOnly && d.answers ? [d.answers] : []));
  const small = (args: Record<string, string>, x: { name: string; all: string[] }) => (x.all.length > SMALL ? [] : x.all.filter((v) => v !== args[x.name]).map((v) => ({ ...args, [x.name]: v })));
  /** All that comes to mind about it, what does best first. To see to one thing by leaving another is no way out, so it goes by all that is lacking. What does best in the first half of one night is the luckiest as well: the first few are asked for more. */
  const ideas = (mine: Life, when: ReadonlySet<string>) => {
    const drafts = [...new Set([...when, ...answered])].filter((key) => `signal:${id}.${key}` in mine.firsts).flatMap((key) => Object.entries(spec.deeds).flatMap(([name, deed]): HabitDraft[] => {
      if (deed.handOnly || !(`deed:${id}.${name}` in mine.firsts)) return [];
      const slots = (deed.slots ?? []).map((x) => ({ name: x.name, all: x.options(mine.pastimes[id]!.s, true).map((o) => o.value) }));
      if (slots.some((x) => x.all.length === 0)) return [];
      const plain = { ...Object.fromEntries(slots.map((x) => [x.name, x.all[0]!])), ...deed.starts?.(key) };
      return [plain, ...slots.flatMap((x) => small(plain, x))].map((args) => ({ name: `${key}: ${[name, ...Object.values(args)].join(' ')}`, when: { p: id, key }, ifs: [], dos: [{ p: id, key: name, args }] }));
    }));
    const best = (nights: number, seconds: number, some: readonly { name: string; next: Life }[]) => some.map((x) => ({ ...x, ...lacking(game, x.next, id, nights, seconds) })).sort((a, b) => a.all - b.all);
    return best(NIGHTS, LIMITS.judged, best(1, LIMITS.judged / 2, drafts.map((habit) => ({ name: habit.name, next: game.step({ ...mine, ennui: BLANK_COST, wonder: 1000 }, { do: 'write', habit }) }))).slice(0, SECOND));
  };
  let found = { now: was, wrote: [] as string[], anew: false };
  // Whoever gets nowhere with their first idea begins again with the next one.
  for (const from of [life, bare]) for (const first of found.now <= LIMITS.lacking ? [] : ideas(from, lacking(game, from, id, NIGHTS).when).slice(0, STARTS)) {
    let at = first;
    const wrote = [first.name];
    while (at.share > LIMITS.lacking && wrote.length < LIMITS.writes) {
      const [next] = ideas(at.next, at.when);
      if (!next || next.all >= at.all) break;
      at = next;
      wrote.push(next.name);
    }
    if (at.share < found.now) found = { now: at.share, wrote, anew: from === bare };
    if (found.now <= LIMITS.lacking) break;
  }
  return { was, ...found };
}

/** What the test did with its time, for whoever reads that it took too much of it: the longest first. */
export function sayTime(parts: readonly { what: string; s: number }[]): string {
  return parts.toSorted((a, b) => b.s - a.s).slice(0, 4).map(({ what, s }) => `${s.toFixed(0)} s ${what}`).join(', ');
}

/** What the best edit of each card of each habit gains, the habit with most to gain first. */
function gains({ habits, kept, tried }: ReturnType<typeof alone>) {
  // `tried` runs from the best down.
  const order = [...new Set(tried.map((t) => t.id))].map((id) => habits.find((h) => h.id === id)!);
  for (const h of order) {
    const cards = [`when ${h.when.key}`, ...h.ifs.map((c) => `if ${c.key} ${c.op} ${c.v}`), ...h.dos.map((c) => [c.key, ...Object.values(c.args)].join(' '))];
    console.log(`    Habit ${h.id}, “${h.name}”, acts ${h.acts} times: ${cards.join('; ')}`);
    for (const card of [...cards.keys(), -1]) {
      const mine = tried.filter((t) => t.id === h.id && t.card === card);
      const best = mine.find((t) => !t.stops) ?? mine[0];
      if (best) console.log(`      ${card === -1 ? 'a new card' : `card ${card + 1}`}: ${kept} to ${best.well}, ${best.say.replace(`“${h.name}”: `, '')}${best.stops ? ', which all but stops it' : ''}`);
    }
  }
}

function timeline(run: Run) {
  for (const [id, { from, to }] of Object.entries(run.spans)) {
    const mine = run.firsts.filter((f) => f.p === id && f.at >= from);
    const no = pastimes.find((p) => p.id === id)!.no;
    console.log(`  Pastime ${no}: opened at ${clock(from)}, ${to === undefined ? `not finished by ${clock(run.attention)}` : `finished at ${clock(to)}`}: `
      + `${clock((to ?? run.attention) - from)} of attention, ${mine.length} firsts.`);
    const moments = new Map<number, string[]>();
    for (const f of mine) moments.set(f.at, [...(moments.get(f.at) ?? []), f.key.replace(`${id}.`, '')]);
    for (const [when, keys] of moments) console.log(`    ${clock(when - from).padStart(6)}  ${keys.join(', ')}`);
  }
}

const HELP = `npm run bored -- [options]
  --pastime N   a life of pastime N alone
  --player P    one of: ${MANNERS.map((m) => m.name).join(', ')}
  --seed N      this seed alone
  --rules A,B   these are the only rules that a later life can be dealt, by their ids
  --life N      1 for first lives alone, 2 for those after them alone
  --firsts      when every first arrived, for every life played
  --edits       what the best edit of each card does to habits that were left alone (slow)
  --doings      everything the player did`;

function main(args: string[]): number {
  if (args.includes('--help')) return console.log(HELP), 0;
  const option = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const only = option('--pastime');
  // Alone, one that only later lives are dealt is played like any other.
  const list = only === undefined ? pastimes : pastimes.filter((p) => p.no === Number(only)).flatMap(byItself);
  const players: readonly Manner[] = option('--player') === undefined ? MANNERS : MANNERS.filter((m) => m.name === option('--player'));
  const seeds = option('--seed') === undefined ? SEEDS : [Number(option('--seed'))];
  const lives = option('--life') === undefined ? (only === undefined ? [1, 2] : [1]) : [Number(option('--life'))];
  if (list.length === 0 || players.length === 0 || seeds.some(Number.isNaN) || lives.some((n) => n !== 1 && n !== 2)) return console.log(HELP), 2;

  const rules = option('--rules')?.split(',');
  if (rules?.some((id) => !twists.slice(1).some((t) => t.id === id))) return console.log(HELP), 2;
  const plain = createGame(list, rules ? twists.filter((t, i) => i === 0 || rules.includes(t.id)) : twists, rooms);
  const bored: string[] = [];
  let pace = pacer();
  /** Every step of every player goes through here, so the yardstick is laid beside all that they do. */
  const game: Game = { ...plain, step: (...args) => (pace.lay(), plain.step(...args)) };
  /** Seconds of processor time so far, without those of the yardstick. */
  const spent = () => (worked() - pace.ms()) / 1000;

  const firstLives = new Map<string, Life>();
  for (const manner of players) {
    let took = 0;
    const parts: { what: string; s: number }[] = [];
    pace = pacer();
    console.log(`\n${manner.name.toUpperCase()}`);
    for (const [i, { seed, no }] of seeds.flatMap((seed) => lives.map((no) => ({ seed, no }))).entries()) {
      let start = no === 1 ? game.begin(seed, only === undefined ? undefined : list.slice(-1).map((p) => p.id)) : firstLives.get(`${manner.name} ${seed}`) ?? play(game, manner, seed, { gap: LIMITS.late * 1.5 }).life;
      const from = spent();
      let since = from;
      /** What has just been done, for whoever wants to know what took so long. */
      const did = (what: string) => {
        parts.push({ what: `${what} (seed ${seed}, life ${no})`, s: spent() - since });
        since = spent();
      };
      const who = `${manner.name}, seed ${seed}, life ${no}`;
      if (no === 2) {
        const next = game.step(start, { do: 'end', keep: keeps(game, manner, start) });
        if (next === start) {
          bored.push(`${who}: the life before it was never finished.`);
          continue;
        }
        start = next;
        console.log(`Life 2 of seed ${seed}: pastimes ${start.deal.map((id) => pastimes.find((p) => p.id === id)!.no).join(', ')}; rules ${start.twists.slice(1).join(', ')}; kept ${start.kept.map((k) => k.say).join(', ') || 'nothing'}.`);
      }
      const run = play(game, manner, seed, { gap: LIMITS.late * 1.5, from: start });
      did('living it');
      if (no === 1) firstLives.set(`${manner.name} ${seed}`, run.life);
      else {
        const met = Object.keys(run.life.firsts);
        const share = Math.floor((met.filter((key) => key in run.life.known).length * 100) / met.length);
        const enforced = list.filter((p) => p.later).length >= 2;
        console.log(`  It has ${share} in 100 of its firsts in common with the lives before it${enforced ? '' : ', which is no limit until there are two pastimes for later lives alone'}.`);
        if (enforced && share >= LIMITS.shared) bored.push(`${who}: ${share} in 100 of its firsts were met in a life before it.`);
      }
      const all = gaps(run);
      const longest = all.reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a));
      const { habits } = run.life;
      console.log(`Seed ${seed}: ${clock(run.attention)} of attention over ${(run.life.now / HOUR).toFixed(1)} hours, ${run.firsts.length} firsts, `
        + `${habits.length} habits, ${cardsHeld(run.life)} of ${mind(run.life)} cards, ${wrongs(game, run.life.story)} things gone wrong${run.returns.length > 0 ? ' since the last return' : ''}.`);
      console.log(`  Longest gap: ${tell(run, longest)}`);
      for (const g of all) if (excess(g) > 0) bored.push(`${who}: ${tell(run, g)}`);
      run.returns.forEach(({ at: when, now, news, told, missed, met }, n) => {
        console.log(`  Return ${n + 1} at ${clock(when)}, ${(now / HOUR).toFixed(1)} hours into the life: ${news.length} new decisions${news.length > 0 ? ` (${news.slice(0, 3).join(', ')})` : ''}, ${met} new cards and places. ${missed} firsts happened with nobody there.`);
        if (news.length === 0) bored.push(`${who}: return ${n + 1}, at ${at(run, when)}, second ${now} of the life, had nothing new to decide.`);
        if (!told) bored.push(`${who}: return ${n + 1}, at ${at(run, when)}, had no story.`);
      });
      if (run.undone.length > 0) console.log(`  On offer and never done by hand: ${run.undone.join(', ')}.`);
      if (args.includes('--firsts') || (i === 0 && manner === players[0])) timeline(run);
      if (args.includes('--doings')) for (const d of run.doings) console.log(`    ${clock(d.at).padStart(6)}  ${d.what}`);
      // This judges the pastimes, each at its best. A later life may leave one half done, and that is no fault of the pastime.
      if (manner.leaves && no === 1) for (const [id, life] of Object.entries(run.before)) {
        const result = alone(game, life, id, args.includes('--edits'));
        const { added, fresh, kept, best, ok, idle, looked, asked, ruined } = result;
        did(`looking for an edit that helps pastime ${game.pastimes.get(id)!.no}, ${looked} of ${asked}`);
        const helped = ok ? `one edit makes it ${best!.well} (${best!.say})` : `no sensible edit makes it ${LIMITS.help} in 100 better`;
        const said = `pastime ${game.pastimes.get(id)!.no} left alone${added.length > 0 ? `, with habits added to ${added.join(' and ')},` : ''} fares ${fresh} at first and ${kept} after ${LIMITS.alone} days; ${helped}`;
        console.log(`  ${said[0]!.toUpperCase()}${said.slice(1)}.`);
        if (idle) console.log(`    Not worth doing: it fares ${idle.well} when a habit all but stops (${idle.say}).`);
        if (args.includes('--edits')) gains(result);
        if (!ok) bored.push(`${who}: ${said}, of the ${looked} likeliest of ${asked}.`);
        const settled = settles(game, life, id);
        if (settled) {
          did(`settling what pastime ${game.pastimes.get(id)!.no} lacks`);
          const how = `pastime ${game.pastimes.get(id)!.no} lacks something for ${settled.was} hundredths of a night, and for ${settled.now}${settled.wrote.length > 0 ? ` with ${settled.wrote.length} habits ${settled.anew ? 'in the place of its own' : 'more'} (${settled.wrote.join('; ')})` : ''}`;
          console.log(`  ${how[0]!.toUpperCase()}${how.slice(1)}.`);
          if (settled.now > LIMITS.lacking) bored.push(`${who}: ${how}. Nobody can write a way out of it.`);
        }
        if (ruined) bored.push(`${who}: ${said}. That is next to nothing: whoever comes back has to find ${LIMITS.least} at least.`);
      }
      took += spent() - from;
    }
    const slow = pace.slowness();
    console.log(`  (${took.toFixed(1)} s on a machine that takes ${slow.toFixed(2)} times as long as the usual one, so ${(took / slow).toFixed(1)} s)`);
    took /= slow;
    for (const part of parts) part.s /= slow;
    // Listing every edit is for reading, and takes what it takes.
    if (!args.includes('--edits') && took > LIMITS.time) bored.push(`${manner.name}: the boredom test itself took ${took.toFixed(0)} s: ${sayTime(parts)}.`);
  }

  console.log(bored.length === 0 ? `\nNot boring, as far as this can tell. (${spent().toFixed(0)} s)` : `\nBORING, in ${bored.length} places (${spent().toFixed(0)} s):`);
  for (const b of bored) console.log(`- ${b}`);
  return bored.length === 0 ? 0 : 1;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
