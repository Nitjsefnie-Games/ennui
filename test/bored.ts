import { fareOf } from '../src/core/again.ts';
import { cardsHeld, mind } from '../src/core/habits.ts';
import { BLANK_COST, createGame, type Game } from '../src/core/game.ts';
import type { Habit, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { alone as byItself, edits, keeps, MANNERS, missing, play, sayEdit, wrongs, type Manner, type Run } from './players.ts';
import { pacer } from './speed.ts';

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
  /** Seconds after that over which the two are compared. */
  judged: 6 * HOUR,
  /** Hundredths of its firsts that a later life may have in common with the lives before it. */
  shared: 50,
  /** Seconds of processor time on a CI machine of the usual speed for the lives of one player, a life that is only lived to get to the next one left out. */
  time: 60,
};
/** In six hours pastime 5 has nine raids, and how those go is a toss of a coin, and so is who of them all is just then on the shore of pastime 4: it takes a day to judge either. */
const judged = (no: number): number => (no === 4 || no === 5 ? DAY : LIMITS.judged);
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

/** How a life goes when nobody is there, for some seconds: how well each pastime fares, and how much goes wrong. */
function unattended(list: readonly Pastime[], life: Life, seconds: number) {
  const seen = new Map(list.map((p) => [p.id, { sum: 0, ticks: 0 }]));
  const watched = createGame(list.map((p) => ({
    ...p,
    beat(s, ctx) {
      const ticks = p.beat(s, ctx);
      const here = seen.get(p.id)!;
      here.sum += (p.fares ? fareOf(p.fares, s) : 0) * ticks;
      here.ticks += ticks;
      return ticks;
    },
  })));
  const after = watched.step(watched.step(life, { do: 'return' }), { do: 'pass', to: life.now + seconds });
  return { after, wrong: wrongs(watched, after.story), fares: (id: string) => Math.round(seen.get(id)!.sum / Math.max(1, seen.get(id)!.ticks)) };
}

/**
 * Leaves a life alone with a full set of habits, then looks for one edit after which one of its pastimes goes on better
 * than as it is. An edit that all but stops a habit is no sensible one: it says the deed is not worth doing.
 */
export function alone(game: Game, start: Life, id: string, all = false) {
  const list = [...game.pastimes.values()];
  const added = missing(game, start, id);
  // Room for them is made by hand: what is judged is the pastime, not how far this player got.
  const full = added.reduce((life, habit) => game.step({ ...life, ennui: BLANK_COST, wonder: 1000 }, { do: 'write', habit }), start);
  const judge = (life: Life) => {
    const { after, wrong, fares } = unattended(list, life, judged(game.pastimes.get(id)!.no));
    const since = (h: Habit, key: 'done' | 'heard') => h[key] - (life.habits.find((x) => x.id === h.id)?.[key] ?? 0);
    const acts = new Map(after.habits.map((h) => [h.id, since(h, 'done')]));
    const called = new Set(after.habits.filter((h) => since(h, 'heard') > 0).map((h) => h.id));
    return { well: game.pastimes.get(id)!.fares ? fares(id) : 0 - wrong, acts, called };
  };
  const fresh = judge(full).well;
  const { after: left } = unattended(list, full, LIMITS.alone * DAY);
  const { well: kept, acts, called } = judge(left);
  const enough = kept + Math.max(1, (Math.abs(kept) * LIMITS.help) / 100);
  const tried: { well: number; say: string; stops: boolean; id: number; card: number }[] = [];
  const every = edits(game, left, id);
  for (let i = 0; i < every.length; i++) {
    // In long strides, so that every habit has its turn early.
    const edit = every[(i * STRIDE) % every.length]!;
    const { card, draft } = edit;
    // What nothing calls for goes the same whatever else is on its cards.
    if (!called.has(draft.id!) && draft.when.key === left.habits.find((h) => h.id === draft.id)!.when.key) continue;
    const now = judge(game.step(left, { do: 'write', habit: draft }));
    const stops = now.acts.get(draft.id!)! * 10 < acts.get(draft.id!)!;
    tried.push({ well: now.well, say: sayEdit(edit), stops, id: draft.id!, card });
    // Any edit that helps will do, unless somebody wants to read them all.
    if (!all && !stops && now.well >= enough) break;
  }
  tried.sort((a, b) => b.well - a.well);
  const best = tried.find((t) => !t.stops);
  return {
    added: added.map((h) => h.name), habits: left.habits.map((h) => ({ ...h, acts: acts.get(h.id)! })), fresh, kept, tried, best, ok: !!best && best.well >= enough,
    idle: tried.find((t) => t.stops && t.well >= enough),
  };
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
  const spent = () => process.cpuUsage().user / 1e6 - pace.ms() / 1000;

  const firstLives = new Map<string, Life>();
  for (const manner of players) {
    let took = 0;
    pace = pacer();
    console.log(`\n${manner.name.toUpperCase()}`);
    for (const [i, { seed, no }] of seeds.flatMap((seed) => lives.map((no) => ({ seed, no }))).entries()) {
      let start = no === 1 ? game.begin(seed, only === undefined ? undefined : list.slice(-1).map((p) => p.id)) : firstLives.get(`${manner.name} ${seed}`) ?? play(game, manner, seed, { gap: LIMITS.late * 1.5 }).life;
      const from = spent();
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
        const { added, fresh, kept, best, ok, idle } = result;
        const helped = ok ? `one edit makes it ${best!.well} (${best!.say})` : `no sensible edit makes it ${LIMITS.help} in 100 better`;
        const said = `pastime ${game.pastimes.get(id)!.no} left alone${added.length > 0 ? `, with habits added to ${added.join(' and ')},` : ''} fares ${fresh} at first and ${kept} after ${LIMITS.alone} days; ${helped}`;
        console.log(`  ${said[0]!.toUpperCase()}${said.slice(1)}.`);
        if (idle) console.log(`    Not worth doing: it fares ${idle.well} when a habit all but stops (${idle.say}).`);
        if (args.includes('--edits')) gains(result);
        if (!ok) bored.push(`${who}: ${said}.`);
      }
      took += spent() - from;
    }
    const slow = pace.slowness();
    console.log(`  (${took.toFixed(1)} s on a machine that takes ${slow.toFixed(2)} times as long as the usual one, so ${(took / slow).toFixed(1)} s)`);
    took /= slow;
    // Listing every edit is for reading, and takes what it takes.
    if (!args.includes('--edits') && took > LIMITS.time) bored.push(`${manner.name}: the boredom test itself took ${took.toFixed(0)} s.`);
  }

  console.log(bored.length === 0 ? `\nNot boring, as far as this can tell. (${spent().toFixed(0)} s)` : `\nBORING, in ${bored.length} places (${spent().toFixed(0)} s):`);
  for (const b of bored) console.log(`- ${b}`);
  return bored.length === 0 ? 0 : 1;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
