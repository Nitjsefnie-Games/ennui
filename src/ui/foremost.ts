import { changed, type How } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { isLeave } from '../core/habits.ts';
import type { Habit, Lack, Life, Story, Tale } from '../core/types.ts';
import { askedIn, before, happenedIn, toldBefore, type Line, type Row } from '../twists/telling.ts';
import { sayTale } from '../core/chronicle.ts';
import { points } from './again.ts';
import { stoppedIn } from './invain.ts';
import { countedBy, isCounted, subjectsOf } from './purpose.ts';
import type { Session } from './session.ts';
import { keyOf, sayAlso, settled, verdictOf, type Found, type Verdict, type Worth } from './verdict.ts';
import { capital, doneBy, nameIn } from './words.ts';

/**
 * What somebody who has just come back wants to know before anything else: what went most wrong and what went best, whose doing that was, and a sentence or two that they would tell a friend. All of it is known at once, from
 * what was written down as it happened, held against the night before.
 */

/** One thing that came of a night, and who had to do with it. */
export interface Outcome {
  p: string;
  /** What it was: a tale, with how often it was told, or else in words. It says nothing of whose doing that was. */
  line?: Line;
  say: string;
  /** The habit to go to: the one that was behind it, or that is there for it. */
  h?: Habit;
  /** The card of that one that was in its way. */
  card?: number;
  /** How often that was called and did nothing. */
  vain?: number;
  /** What had been said that it would be better by, of 1000, where nothing came of it. */
  promised?: number;
  /** The others that were changed in the evening and are for the same. */
  with: readonly Habit[];
  /** What was done to all of these in the evening, where `h` or any of `with` was changed in it. */
  did?: 'wrote' | 'changed';
  /** It was known in the evening that `h` makes the difference. */
  proven?: true;
  /** It was behind what there was less of, and less often than the night before. */
  less?: true;
  /** The kinds of tale that are told by it. */
  kinds: readonly string[];
  /** It is what its place lacks at this moment, and that is missing here, by its name on the page. */
  lack?: string;
}
export interface Foremost {
  /** What went most wrong first. */
  worst: Outcome[];
  best: Outcome[];
  /** Whom habits have lost, however many it had been the night before: somebody who is gone for one is not left for whoever unfolds all the rest. */
  lost: Outcome[];
  /** What nobody was behind, and is worth telling all the same. */
  sentences: Tale[];
}

/** So often something has to have been called in a night to say that nothing came of it. */
const CALLED = 8;
/** So much of a night, as a factor of two, has to be more or less than the night before: half as much again. */
const CLEAR = Math.log2(1.5);
/** Two nights of which one is so much longer than the other say nothing about each other. */
const ALIKE = 1.5;
/** What happens for the first time in a life counts for so much more. */
const NEW = 1.5;
/** From such a weight on a tale is a sentence that somebody would tell a friend, and what a habit did for the first time is worth being told as its doing. */
const TELLING = 8;
/** From such a weight on it is said in any case, however often its like has been: it counts for more than what goes on all night. */
const GRAVE = 12;
/** What is not known to weigh anything, since it did not happen. */
const PLAIN = 5;
const SENTENCES = 2;

const seconds = (x: Story) => x.to - x.from;
/** The night before, where this one can be held against it. */
export function lastLike(life: Life, night: Story): Story | undefined {
  const last = before(life, night);
  return last && Math.max(seconds(night), seconds(last)) <= ALIKE * Math.min(seconds(night), seconds(last)) ? last : undefined;
}

/** What was known of each habit in the evening before a night, by how it was written then. It is of that evening, and has to be asked for before anything is found out about the next one. */
const saidThen = new WeakMap<Life, ReadonlyMap<string, Verdict>>();
export function knownThen({ left, judged }: Pick<Session, 'left' | 'judged'>): ReadonlyMap<string, Verdict> {
  const known = saidThen.get(left!);
  if (known) return known;
  const { worth, words } = judged && judged.at <= left!.now ? judged : { worth: [], words: [] };
  const found = new Map(words as [string, Found][]);
  const all = new Map((worth as [string, Worth][]).map(([key, x]) => [key, { ...x, word: 'leave' as const, ...found.get(key) }]));
  saidThen.set(left!, all);
  return all;
}
/** What a habit was called that night, which is what it is called now unless it has been rewritten or forgotten since: then that is said with it. */
export function thatNight(game: Game, session: Session, { id }: Pick<Habit, 'id'>): { name: string; now?: Habit | undefined } {
  const { life, left } = session;
  const [now, was, at] = [life.habits.find((x) => x.id === id), left?.habits.find((x) => x.id === id), session.night()!.to - 1];
  return { ...doneBy(game, life, { by: id, at, ...((!now || now.made > at) && was && { as: nameIn(game, left!, was) }) }), now };
}
/** What else there is to say of one that has just been praised (1) or blamed (-1) for a night: what the page of habits says of it, by now or else as that evening left it. Nothing of one that has been rewritten since. */
export function sayBoth(game: Game, session: Session, { id }: Pick<Habit, 'id'>, way: 1 | -1): string {
  const x = session.life.habits.find((y) => y.id === id);
  if (!x || x.made >= session.night()!.to) return '';
  // Once it has a number of now what that evening said is over, also while nobody knows yet what is to be done.
  const [now, then] = [verdictOf(game, session, x), x.on && session.left ? knownThen(session).get(keyOf(x)) : undefined];
  const v = now ?? (then && settled(then));
  return v?.word ? sayAlso(game, session.life, x, v, way) : '';
}

const WRITTEN: readonly How[] = ['new', 'rewritten', 'instead'];
const plural = (n: number) => (n === 0 ? 'none' : String(n));

/** `but` has been told already. */
export function foremost(game: Pick<Game, 'pastimes'>, session: Pick<Session, 'left' | 'life' | 'tried' | 'judged' | 'night'>, but: readonly Pick<Tale, 'p' | 'kind'>[] = []): Foremost {
  const [{ life }, left, night] = [session, session.left!, session.night()!];
  const { pastimes } = game;
  const last = lastLike(life, night);
  const { stale, heard } = toldBefore(pastimes, life, night);
  const specOf = (name: string) => { const dot = name.indexOf('.'); return { p: name.slice(0, dot), kind: name.slice(dot + 1), spec: pastimes.get(name.slice(0, dot))?.tales[name.slice(dot + 1)] }; };
  const rowsOf = (story: Story) => new Map(happenedIn(pastimes, life, story).map((all): [string, Row[]] => [`${all[0]!.t.p}.${all[0]!.t.kind}`, all]));
  const rows = rowsOf(night);
  const [count, was] = [(name: string) => night.counts[name] ?? 0, (name: string) => last?.counts[name] ?? 0];

  /** What was changed in the evening and was in force: as it was then. */
  const mine = changed(left.habits, session.tried ?? {}).flatMap(({ id, how }) => { const h = left.habits.find((x) => x.id === id && x.on); return h ? [{ h, how }] : []; });
  const isMine = (h: Habit) => mine.some((x) => x.h.id === h.id);
  const kindsOf = new Map(left.habits.filter((x) => x.on).map((x) => [x, subjectsOf(game, x).filter(isCounted).flatMap((of) => countedBy(of))]));
  const then = knownThen(session);
  /** Whether it was known in the evening that there is less of it with the habit, or more where that is what somebody wants: undefined where nobody had asked. */
  const isProven = (x: Habit, name: string): boolean | undefined => {
    const known = then.get(keyOf(x));
    if (!known?.purpose) return undefined;
    const { was: without, now, steady } = known.purpose;
    return !known.idle && steady && countedBy(known.purpose).includes(name) && now < without === (specOf(name).spec!.bad === true);
  };
  /** What nobody has asked is taken for so where it was written for it only last evening, or does what there is to do about it. */
  const isMeant = (x: Habit) => isMine(x) || x.dos.some((d) => d.p === x.when.p && pastimes.get(d.p)?.deeds[d.key]?.answers === x.when.key);
  /** Those that are there for something, those of the evening first. */
  const serving = (name: string) => [...kindsOf].filter(([x, all]) => all.includes(name) && (isProven(x, name) ?? isMeant(x))).map(([x]) => x).sort((a, b) => Number(isMine(b)) - Number(isMine(a)));
  /** How often it happened, and how often the night before. */
  const counted = (name: string) => `${capital(specOf(name).spec!.many!)}: ${plural(count(name))}, and ${plural(was(name))} the night before.`;
  const rise = (name: string) => Math.log2((count(name) + 1) / (was(name) + 1));

  const asked = askedIn(life, night);
  /** What was changed in the evening, was called all night and did nothing: first what was to be good for most. */
  const vain = !asked ? [] : mine.flatMap(({ h, how }): (Outcome & { by: number[] })[] => {
    const [n, did] = [asked.called[h.id] ?? 0, asked.did[h.id] ?? 0];
    if (n < CALLED || did > 0 || h.dos.every(isLeave)) return [];
    const { said, was: old } = session.tried?.[h.id] ?? {};
    // What had been said of a change is held against the habit as it was before. What it is good for itself is its own number, and only for one that is new the two are the same.
    const [own, before] = [then.get(keyOf(h))?.odds, old && then.get(keyOf({ ...old, id: h.id }))?.odds];
    const [change, isNewOne] = [said && said.on !== 'torn' ? said.by : 0, !old?.on];
    const promised = Math.max(0, own ? own.better * Math.abs(own.by) : isNewOne ? change : 0);
    // Where the good of the change was that the habit does no more harm, it has done what it was changed for.
    if (promised === 0 && !isNewOne && (change > 0 || (before?.better ?? 0) < 0)) return [];
    const now = life.habits.find((x) => x.id === h.id);
    const card = now && stoppedIn(now, night);
    // One that waits for a day like no other has only been waiting, unless it was to be good for something.
    if (promised === 0 && (!WRITTEN.includes(how) || (card !== undefined && card <= h.ifs.length))) return [];
    const kinds = kindsOf.get(h)!.filter((name) => specOf(name).spec?.bad && last && count(name) > was(name));
    return [{ p: h.when.p, say: kinds[0] ? counted(kinds[0]) : '', h, vain: n, ...(card !== undefined && { card }), ...(promised > 0 && { promised }), with: [], kinds, by: [promised, Number(WRITTEN.includes(how)), n] }];
  }).sort((a, b) => b.by.map((x, i) => x - a.by[i]!).find((x) => x !== 0) ?? 0);
  const [broken, idle] = [vain.filter((x) => x.promised !== undefined), vain.filter((x) => x.promised === undefined)];
  const told = new Set(broken.flatMap((x) => x.kinds));

  const isNew = (name: string) => !(`tale:${name}` in life.known) && (life.firsts[`tale:${name}`] ?? 0) > night.from;
  /** Who was behind what the night before, where that was written down. */
  const rowsThen = last && asked && askedIn(life, last) ? rowsOf(last) : undefined;
  /** The one that was behind a thing so much less often than the night before, most of all. */
  const fell = (name: string): Habit | undefined => {
    const now = (id: number) => rows.get(name)?.find((r) => r.t.h === id)?.n ?? 0;
    const [most] = (rowsThen?.get(name) ?? []).flatMap(({ t: { h: id }, n }) => { const x = life.habits.find((y) => y.id === id); return x && n > now(id) ? [{ x, by: n - now(id) }] : []; }).sort((a, b) => b.by - a.by);
    return most?.x;
  };
  const names = [...new Set([...rows.keys(), ...Object.keys(last?.counts ?? {})])].filter((name) => specOf(name).spec);
  /** Kinds of tale with a habit behind them or for them, by how much more of them there was than the night before, by what each is worth, and by how much of the evening went into it. */
  const matters = (way: 1 | -1): Outcome[] => names.flatMap((name) => {
    const { p, spec } = specOf(name);
    const [bad, all, for_] = [spec!.bad === true, rows.get(name) ?? [], serving(name)];
    const more = rise(name) * (bad ? -1 : 1) * way;
    const behind = all.filter((r) => r.t.h > 0).sort((a, b) => b.n - a.n);
    const gone = bad ? way > 0 : way < 0;
    const had = gone ? fell(name) : life.habits.find((x) => x.id === behind[0]?.t.h);
    // One that nobody has changed is not to be praised for having done less of it.
    const h = gone && way > 0 && had && !isMine(had) ? undefined : had;
    // Whoever is there against it is not to blame for what got past them on a night that nobody can hold against another.
    if (!last && way < 0 && h && kindsOf.get(left.habits.find((x) => x.id === h.id)!)?.includes(name)) return [];
    // Nobody can say whose doing it was, or it is as it was.
    if (told.has(name) || (!h && for_.length === 0) || (last ? more < CLEAR : more <= 0)) return [];
    const dear = pastimes.get(p)!.fares?.dear?.some((x) => 'tale' in x && `${p}.${x.tale}` === name && !x.bad);
    const weight = all.length > 0 ? Math.max(...all.map((r) => r.t.w)) : PLAIN;
    // Of what is no harm only that is good which somebody looks after, or what a habit has brought about for the first time.
    if (!bad && (way < 0 ? !dear : !dear && for_.length === 0 && !(isNew(name) && weight >= TELLING))) return [];
    // Less of it is news only held against more, and so is a number that has no name.
    if (gone && !(last && spec!.many)) return [];
    const [evening, t] = [[...(h && isMine(h) ? [h] : []), ...for_.filter((x) => isMine(x) && x.id !== h?.id)], behind.map((r) => r.t).find((x) => !stale(x)) ?? behind[0]?.t];
    const who = gone ? evening[0] ?? for_[0] ?? h : h ?? for_[0];
    return [{ p, ...(gone || !t ? { say: last && spec!.many ? counted(name) : '' } : { say: sayTale(t, pastimes), line: { t, n: count(name), ...(last && { was: was(name) }) } }), ...(who && { h: who, ...((gone || !t) && isProven(left.habits.find((x) => x.id === who.id) ?? who, name) && { proven: true as const }), ...(gone && who === h && { less: true as const }) }), with: evening.filter((x) => x.id !== who?.id), ...(evening.length > 0 && { did: evening.every((x) => mine.some((y) => y.h.id === x.id && y.how === 'new')) ? 'wrote' as const : 'changed' as const }), kinds: [name],
      by: more * weight * (1 + evening.length) * (isNew(name) ? NEW : 1) * (weight >= GRAVE ? NEW : 1) }];
  }).filter((x) => x.say !== '' && x.by > 0).sort((a, b) => b.by - a.by);

  const lost = [...rows].flatMap(([name, all]): Outcome[] => {
    const { p, kind } = specOf(name);
    if (!pastimes.get(p)!.fares?.dear?.some((x) => 'tale' in x && x.bad && x.tale === kind)) return [];
    const { t } = all.filter((r) => r.t.h > 0).sort((a, b) => b.n - a.n)[0] ?? {};
    const h = t && life.habits.find((x) => x.id === t.h);
    return h ? [{ p, say: sayTale(t, pastimes), line: { t, n: count(name), ...(last && { was: was(name) }) }, h, with: [], kinds: [name] }] : [];
  }).sort((a, b) => b.line!.n - a.line!.n);

  // One of which nothing had been said has the place of what went wrong for its doing nothing, and where nothing did it comes after all that has gone wrong.
  const wrong = matters(-1).map((x) => idle.find((y) => y.kinds.some((kind) => x.kinds.includes(kind))) ?? x).filter((x, i, all) => all.indexOf(x) === i);
  const [worst, best] = [[...broken, ...wrong, ...idle.filter((x) => !wrong.includes(x))], matters(1)];
  const spoken = new Set([worst[0], best[0]].flatMap((x) => x?.kinds ?? []));
  /** A place of which nothing has been said has the first word, and none has two. */
  const others = [...rows].filter(([name]) => !specOf(name).spec!.bad && !spoken.has(name) && !but.some((t) => `${t.p}.${t.kind}` === name))
    .flatMap(([, all]) => all.map((r) => r.t).find((t) => t.w >= TELLING && !t.quiet && !heard(t) && sayTale(t, pastimes) !== '') ?? [])
    .map((t) => ({ t, told: Number([worst[0]?.p, best[0]?.p, ...but.map((x) => x.p)].includes(t.p)) })).sort((a, b) => a.told - b.told || b.t.w - a.t.w || b.t.at - a.t.at).map(({ t }) => t);
  const sentences = others.filter((t, i) => others.findIndex((x) => x.p === t.p) === i).slice(0, SENTENCES);
  return { worst, best, lost, sentences };
}

/** What is told of a trouble that a habit can wait for, by its names: what the occasion shows, or what goes by its name. */
export const toldBy = ({ pastimes }: Pick<Game, 'pastimes'>, p: string, key: string): string[] => { const { signals, tales } = pastimes.get(p)!; return (signals[key]?.shows ?? [key]).filter((x) => tales[x]?.bad && tales[x].many).map((x) => `${p}.${x}`); };
/** The occasions at which a habit can do something about it, as `toldBy` has them. */
export const occasionsOf = (game: Pick<Game, 'pastimes'>, { p, kinds }: Pick<Outcome, 'p' | 'kinds'>): string[] => Object.keys(game.pastimes.get(p)!.signals).filter((key) => toldBy(game, p, key).some((x) => kinds.includes(x)));

/**
 * What a place lacks at this moment, as what went most wrong: how often there was none of it that night, and the first of `worst` that tells of just that, if any does. Whoever read that there is no wood, and right under it whose doing something else was, took the one for the cause of the other. Nothing where the night has
 * no word for it: then they are two things.
 */
export function ofLack(game: Pick<Game, 'pastimes'>, session: Pick<Session, 'life' | 'night'>, worst: readonly Outcome[], p: string, all: readonly Lack[]): Outcome | undefined {
  const night = session.night()!;
  const last = lastLike(session.life, night);
  for (const { what, when } of all) {
    const kinds = when === undefined ? [] : toldBy(game, p, when).filter((x) => (night.counts[x] ?? 0) > 0);
    const [first] = kinds;
    if (!first) continue;
    const told = worst.find((x) => x.vain === undefined && x.kinds.some((y) => kinds.includes(y)));
    return told ? { ...told, lack: what } : { p, say: `${capital(game.pastimes.get(p)!.tales[first.slice(p.length + 1)]!.many!)}: ${night.counts[first]}${last ? `, and ${plural(last.counts[first] ?? 0)} the night before` : ''}.`, kinds, with: [], lack: what };
  }
  return undefined;
}

/** Of so many of what is there for good (`news`) and what somebody would tell a friend (`sentences`) as have room in front. Where somebody has waited for the player that is one: something that is so for the first time in this life goes before all that can happen on any night, the weightiest of it first. */
export function inFront(news: readonly Tale[], sentences: readonly Tale[], waited: boolean): { news: Tale[]; sentences: Tale[] } {
  const first = [...news].sort((a, b) => b.w - a.w).slice(0, 1);
  return { news: first, sentences: waited && first.length > 0 ? [] : sentences.slice(0, 1) };
}

/** That something was called all night for nothing, by its name, and that whatever had been promised of it is not to be counted on. */
export const sayVainly = (name: string, { vain = 0, promised }: Pick<Outcome, 'vain' | 'promised'>): string =>
  `${name} was called ${vain} times and did nothing.${promised === undefined ? '' : ` You had been told that it would make most nights better by about ${points(promised)}. That is taken back.`}`;
/** The same of what went wrong all the same: whoever is there against it, or for it, did not manage it that night. */
export function sayKeeps({ pastimes }: Pick<Game, 'pastimes'>, { less, proven, kinds: [kind = ''] }: Pick<Outcome, 'less' | 'proven' | 'kinds'>): string {
  if (less) return 'did that less often';
  const dot = kind.indexOf('.');
  const isBad = pastimes.get(kind.slice(0, dot))?.tales[kind.slice(dot + 1)]?.bad === true;
  return `${isBad ? (proven ? 'keeps that down on most nights' : 'is there against that') : proven ? 'sees to that on most nights' : 'is there for that'}, and it was not enough that night`;
}
/** What a habit has to do with what came of a night, as far as that is known. */
export const sayShare = ({ line, less, proven }: Pick<Outcome, 'line' | 'less' | 'proven'>): string => (line ? 'did that' : less ? 'did that less often' : proven ? 'sees to that' : 'is there for that');
/** Whose doing it was that something went well: of the one that was behind it, or else the one that sees to it, and how many of those changed in the evening are for the same. */
export function sayDoer(name: string, m: Pick<Outcome, 'line' | 'with' | 'did' | 'proven' | 'less'>): string {
  const { with: others, did } = m;
  return `${name} ${sayShare(m)}${others.length > 0 ? ` with ${others.length} more` : ''}${did ? `, ${others.length > 0 ? 'and' : 'which'} you ${did}${others.length > 0 ? ' them' : ''} last evening` : ''}.`;
}
