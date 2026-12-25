import { MOVED } from '../core/again.ts';
import { isForetold, lastNight, type Said } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { cardsHeld, mind, placeOf, roomFor } from '../core/habits.ts';
import type { Odds } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { figure, howOf, looksLike } from './ahead.ts';
import { points, sayFor as saySide } from './again.ts';
import { h, isSeen } from './dom.ts';
import { ASLEEP, foretoldAlone, sayWake } from './foretold.ts';
import { laysNow } from './justnow.ts';
import { lateFold } from './late.ts';
import { asTold, mindedOf, nightAhead, oddsBetween, purposeSoFar, saidOfOdds, sayWaking, tonight, type Minded } from './odds.ts';
import { giversIn, onlyOnes, sayGivers, sayOnly } from './inname.ts';
import { countedBy, helps, sayBut, sayPurpose, type Purpose } from './purpose.ts';
import type { Session } from './session.ts';
import { sayOtherwise } from './since.ts';
import { SPARE, spoilt } from './spoilt.ts';
import { BELOW, inFrames } from './frames.ts';
import { allJudged, ifAwake, isBad, isGood, isSaidBefore, judgeAll, opposite, sayNumber, saySplit, sayVerdict, verdictOf, weightOf, type Verdict } from './verdict.ts';
import { isAgainst, isSameAsWish, numberOfWish, sayWished, wishBetween, type Told, type Wished } from './wish.ts';
import { capital, nameIn } from './words.ts';

/** From so many on of which there is nothing to say they are folded up. */
const FOLDED = 4;

/** Those that can be left out. */
export const spared = ({ life }: Pick<Session, 'life'>): Habit[] => life.habits.filter((x) => x.on && !x.nature);

/** What comes of waking several that rest, in one breath with what is to be done. Where nights do not agree it is said on how many they would help, and nobody is told to wake what they have only just been told to lay to rest. */
export const sayAwake = (game: Game, odds: Told, life?: Life): string => odds.wish && life ? sayWaking(odds, sayWished(game, life, odds.wish, true), 'them') : odds.split ? saySplit(game, odds, undefined, 'with them awake') : sayWaking(odds, '', 'them');
/** That it was the other way round when that was first asked, with the number that was read then. Both are right, of two evenings. */
export const sayTurned = ({ better, wish }: Pick<Told, 'better' | 'wish'>, was: Said): string => !wish && better !== 0 && Math.sign(was.by) === -better
  ? ` When that was first asked it was the other way round, ${was.by > 0 ? 'better' : 'worse'} by about ${points(was.by)}. Those were other nights.` : '';
/** What comes of waking several at once. */
function awake(game: Game, session: Session, all: readonly Habit[], then: (odds: Told) => void): HTMLElement | false {
  const { life } = session;
  if (!isForetold(life)) return false;
  const line = lateFold('The page tries it on a few nights like this one.', 'cure two');
  inFrames((function* (): Generator<void, void> { const odds = yield* ifAwake(game, session, all);
    then(odds);
    const [said, turned] = [sayAwake(game, odds, life), sayTurned(odds, session.wakes(all, saidOfOdds(lastNight(life)?.to ?? 0, odds)))];
    line.tell(said + turned);
    // What was read an hour ago is nearer than what was said when they were laid to rest.
    const since = yield* sayOtherwise(game, session, all, odds);
    if (since) line.tell(`${said} ${since}`);
  })(), () => line.el.isConnected, BELOW);
  return line.el;
}
/** Those that were laid to rest together, and for each such lot the one press that wakes them. Those that would help with what is wanted go to `first`, where somebody looks for that, and those that would do any good stand before the others, which take one line. `woke` hears of whoever has been woken. */
export function asleep(game: Game, session: Session, woke: (all: readonly Habit[]) => void, first?: HTMLElement): HTMLElement | false {
  const { life } = session;
  const lots = session.asleep();
  if (lots.length === 0) return false;
  /** What would spoil the night that somebody works at says so beside the press, one after the other. */
  const warnings: Generator<void, void>[] = [];
  const [good, lines] = [h('div', {}), h('details', { class: 'by-place' }, h('summary', {}, sayAsleep(lots.flat().length, life.habits.filter((x) => !x.on).length)))];
  const helpful = (el: HTMLElement) => { good.append(el); lines.hidden = lines.childElementCount < 2; };
  const each = lots.map((all) => {
    let room = mind(life) - cardsHeld(life);
    const fitting: Habit[] = [];
    for (const x of all) if (roomFor(life, x) <= room) { room -= roomFor(life, x); fitting.push(x); }
    const fit = fitting.length;
    const [one, some] = [all.length === 1, fit < all.length];
    // What they give and promise in the player's name is said before the press, and one press does without that.
    const givers = giversIn(game, life, fitting);
    const others = fitting.filter((x) => !givers.some((y) => y.x === x));
    const key = h('button', { disabled: fit === 0, onclick: () => { session.wake(all); woke(fitting); } }, one ? 'Wake it again' : some && fit > 0 ? `Wake ${fit} of them` : 'Wake them all again');
    const warns = spoilt(session);
    if (fit > 0) warnings.push(warns.asks(life.habits.map((x) => (fitting.includes(x) ? { ...x, on: true } : x)), fit === 1 ? undefined : ['with them', 'without them']));
    const el: HTMLElement = h('div', {}, h('p', {}, one ? `You laid “${nameIn(game, life, all[0]!)}” to rest.` : `You laid ${all.length} habits to rest together.`),
      one ? foretoldAlone(game, session, all[0]!, ASLEEP, (v) => { if (isGood(game, v)) helpful(el); key.textContent = sayWake(v, 'Wake it again'); }, BELOW) : awake(game, session, all, (odds) => { if (odds.wish && odds.wish.way > 0 && first) first.append(el); else if (!odds.wish && odds.better > 0) helpful(el); if (isAgainst(odds)) key.textContent = sayWake({ word: 'rest' }, key.textContent!); }),
      warns.el, givers.length > 0 && h('p', { class: 'in-your-name' }, sayGivers(game, life, givers)),
      h('div', { class: 'row' }, key,
        givers.length > 0 && others.length > 0 && h('button', { onclick: () => { session.wake(others); woke(others); } }, `Wake ${others.length === 1 ? 'the other one' : `the other ${others.length}`}`),
        some && h('span', { class: 'note' }, fit > 0 ? 'There is no room in your mind for the others.' : `There is no room in your mind for ${one ? 'it' : 'any of them'}.`)));
    return el;
  });
  lines.append(...each);
  const all = h('section', { class: 'asleep' }, good, lines);
  inFrames((function* (): Generator<void, void> { for (const x of warnings) yield* x; })(), () => all.isConnected, SPARE);
  return all;
}

/** What the fold is called behind which some of those at rest can be woken again. That there are more of them than that is said with it, since the places count them all. */
export const sayAsleep = (n: number, all: number): string => (n < all ? `${n} of the ${all} habits at rest, to be woken again` : n === 1 ? 'One habit that you have laid to rest' : `${n} habits that you have laid to rest`);

/** So many of the things that they were written for are named. */
const FOR = 2;
/** What becomes of what several were written for without all of them, where that is another thing than with them. Two that are for the same thing say it once. */
export const sayFor = (game: Game, life: Life, all: readonly (Purpose | undefined)[]): string =>
  [...new Set(all.flatMap((x) => (x?.differs ? [sayPurpose(game, life, x)] : [])))].slice(0, FOR).map((x) => (all.length > 1 ? x.replace(/(with(?:out)?) it\b/g, '$1 them') : x)).join(' ');

/** Both of it: what becomes of what they are for, and what nights are without them. What they are for comes first, also where the two point different ways. */
export function sayWithout(game: Game, all: readonly (Purpose | undefined)[], { better }: Pick<Odds, 'better'>, mainly: string, most: string): string {
  const against = !!mainly && better !== 0 && all.some((x) => !!x && helps(game, x) === better) && !all.some((x) => !!x && helps(game, x) === -better);
  return against ? sayBut(mainly, most) : `${mainly} ${most}`.trim();
}
/** What most nights are without all of these, people first. `alone` is what they are without each of them by itself, of 1000, or NaN where that is not known, and `without` what they are without all of them. `clear` says that something counted has just been told that is another without them. */
export function sayTogether(game: Game, without: Odds, minded: readonly Minded[], alone: readonly number[], clear = false): string {
  const [n, them] = [alone.length, alone.length === 1 ? 'it' : 'them'];
  const { better, by, torn, changes } = without;
  const lost = minded.filter((x) => x.good).map((x) => `${capital(/ without it$/.test(x.say) ? x.say.replace(/it$/, them) : `${x.say} with ${them}`)}.`).slice(0, 1);
  const [why] = saySide(game, changes, better);
  const it = torn && (clear || lost.length > 0) ? '' : torn ? without.split ? saySplit(game, without, undefined, `without ${them}`) : `Some nights are better without ${them}, and some worse.` : better === 0 ? `Without ${them} it comes to the same.`
    : `Without ${them} most nights are ${better > 0 ? 'better' : 'worse'}, by ${points(by)}${why ? `: ${why}` : ''}.`;
  // What several come to that is not the sum of each of them is what somebody looks for here.
  const odd = n < 2 || torn ? '' : better < 0 && alone.every((x) => x > 0) ? 'They make up for each other.' : better < 0 && alone.every((x) => x > -2 * MOVED) ? 'Any one of them could be spared. All of them cannot.'
    : better > 0 && alone.every((x) => x <= 0) ? 'It takes all of them to do harm.' : '';
  return [...lost, it, odd].filter(Boolean).join(' ');
}

/** Whether there is anything to say of a habit that somebody would go by: any other can stand with those of which there is not. */
export const saysSomething = (game: Game, v: Verdict | undefined): boolean => !!v && (v.word !== 'leave' || !!v.wish || !!v.purpose?.differs || isGood(game, v));

/**
 * The page of habits while several of them are left out of the nights to come: a press marks one, another press unmarks it, and what comes of leaving out
 * all of them stays in sight below, with the names of all that are marked. It begins with all that are better left to rest, or with those that somebody has just read of, and ends with the page: nobody finds marks that they do not remember.
 */
export function together(game: Game, session: Session, own: string, back: () => void, these: readonly number[] = []): HTMLElement {
  const { life } = session;
  const all = spared(session);
  const rows = new Map<number, { el: HTMLButtonElement; line: HTMLElement; much: HTMLElement }>();
  const body = h('div', { class: 'together' });
  const much = figure();
  const said = h('p', { role: 'status' });
  const warns = spoilt(session);
  const sum = h('div', { class: 'ahead' }, much.el, said, warns.el);
  /** What is marked comes first, and each by itself while nothing else is wanted. */
  let turn = 0;

  const resting = () => all.filter((x) => verdictOf(game, session, x)?.word === 'rest').map((x) => x.id);
  const tell = (x: Habit) => {
    const [{ el, line, much: number }, v] = [rows.get(x.id)!, verdictOf(game, session, x)];
    // What a place has to say of several stands beside the first of them.
    line.textContent = !v ? '…' : saysSomething(game, v) ? sayVerdict(game, life, x, v, 0, isSaidBefore(game, session, x, all)) : '';
    // Of what is wanted the line has the number itself.
    number.textContent = v && !(v.wish && line.textContent) ? sayNumber(game, x, v) : '';
    looksLike(number, v && howOf(v));
    el.classList.toggle('harm', !!v && isBad(v));
    el.classList.toggle('good', v?.word === 'leave' && weightOf(v) > 0);
  };
  const chosen = new Set(these);
  /** Whether what is marked is still what somebody finds here, and not what they have marked. */
  let asFound = these.length === 0;
  const ids = () => all.filter((x) => chosen.has(x.id)).map((x) => x.id);

  const those = h('button', { onclick: () => choose([...chosen, ...resting()]) });
  const none = h('button', { onclick: () => choose([]) }, 'none');
  const rest = h('button', { onclick: () => { laysNow(game, session, marked()); back(); } });
  /** All that would be laid to rest, wherever on the page they are marked. */
  const names = h('p', { class: 'marked-ones' });
  /** Those of them whose work nobody else does, and one press that leaves them out of it. */
  const [missed, spare] = [h('p', { class: 'in-your-name' }), h('button', { onclick: () => { const only = onlyOnes(life, marked()).flat(); choose(ids().filter((id) => !only.some((x) => x.id === id))); } })];
  const marked = () => all.filter((x) => chosen.has(x.id));
  const leave = h('button', { onclick: back }, 'Leave them be');
  /** The one that does the better thing is lit, and neither while that is not known or cannot be said. */
  const light = (better: number) => { rest.classList.toggle('main', better > 0); leave.classList.toggle('main', better < 0); };
  const mark = h('div', { class: 'row', role: 'group', 'aria-label': 'Mark' }, h('span', {}, 'Mark'), those, none);
  const hint = h('p', { class: 'note' }, 'Press whichever you want to leave out.');
  const choose = (now: readonly number[]) => {
    asFound = false;
    chosen.clear();
    for (const id of now) chosen.add(id);
    live();
  };

  function show() {
    const [now, found] = [ids(), resting()];
    for (const [id, { el }] of rows) el.setAttribute('aria-pressed', String(chosen.has(id)));
    those.textContent = found.length === 1 ? 'the one that is better left out' : `all ${found.length} that are better left out`;
    those.hidden = found.length === 0;
    those.disabled = found.every((id) => chosen.has(id));
    none.disabled = now.length === 0;
    rest.textContent = now.length < 2 ? 'Let it rest' : `Let ${now.length === 2 ? 'both' : `all ${now.length}`} rest`;
    rest.disabled = now.length === 0;
    sum.hidden = names.hidden = now.length === 0;
    names.textContent = `Marked: ${all.filter((x) => chosen.has(x.id)).map((x) => `“${nameIn(game, life, x)}”`).join(', ')}.`;
    const only = onlyOnes(life, marked());
    missed.textContent = sayOnly(game, life, only);
    missed.hidden = only.length === 0;
    spare.hidden = only.length === 0 || only.flat().length === now.length;
    spare.textContent = `Unmark ${only.flat().length === 1 ? 'that one' : `those ${only.flat().length}`}`;
    hint.hidden = now.length > 0;
    mark.hidden = those.hidden && none.disabled;
  }
  function live() {
    const [mine, now] = [++turn, ids()];
    show();
    light(0);
    much.draw('');
    said.textContent = 'You go through a few nights without that.';
    warns.el.textContent = '';
    const [eve, seconds] = [tonight(game, session), nightAhead(session)];
    const [without, has] = [{ life: eve, habits: life.habits.filter((x) => !chosen.has(x.id)) }, { life: eve, habits: life.habits }];
    inFrames((function* (): Generator<void, void> {
      if (now.length > 0) {
        // One alone has been gone through already, and there is one number for it.
        const v = now.length === 1 ? verdictOf(game, session, all.find((x) => x.id === now[0])!) : undefined;
        const odds = v ? opposite(v.odds) : asTold(life, yield* oddsBetween(game, seconds, has, without));
        const wish = v ? v.wish : yield* wishBetween(game, session, without, has);
        const minded = (v?.minded ?? mindedOf(game, life, seconds, without, has)).filter((x) => !x.of || !isSameAsWish(wish, [x.of]));
        if (wish) much.draw(numberOfWish(game, turnedWish(wish)), wish.way > 0);
        else much.draw(odds.better === 0 ? '' : `${odds.better > 0 ? '+' : '−'}${points(odds.by)}`);
        const purposes = all.filter((x) => chosen.has(x.id)).map((x) => v?.purpose ?? purposeSoFar(game, seconds, without, has, x)).filter((x) => !x || !isSameAsWish(wish, countedBy(x)));
        const mainly = sayFor(game, life, purposes);
        said.textContent = `${wish ? `${sayWished(game, life, wish, now.length > 1)} ` : ''}${sayWithout(game, purposes, odds, mainly, sayTogether(game, odds, minded, now.map((id) => (wish ? NaN : -1) * (verdictOf(game, session, all.find((x) => x.id === id)!)?.odds.by ?? NaN)), mainly !== ''))}`;
        light(wish ? -wish.way : minded.some((x) => x.good) ? -1 : odds.better);
        // What somebody is working at for a night weighs more than what most nights are.
        yield* warns.asks(without.habits, now.length > 1 ? ['without them', 'with them'] : ['without it', 'with it']);
        if (warns.el.textContent) light(-1);
      }
      yield* judgeAll(game, session, (x) => {
        for (const y of x ? all.filter((z) => z.id === x.id) : all) tell(y);
        if (x) return;
        fold();
        // Whoever has marked nothing yet begins with those that are better left out.
        const found = resting();
        if (asFound && found.length > 0) choose(found);
        else show();
      }, own, (x) => isSeen(rows.get(x.id)?.el));
    })(), () => mine === turn && body.isConnected);
  }

  const natures = life.habits.filter((x) => x.nature).length;
  // They stay where they are while more becomes known, so that none moves away from under a finger.
  const places = [...new Set([own, ...life.deal, ...all.map(placeOf)])].map((p) => ({ p, mine: all.filter((x) => placeOf(x) === p) })).filter((x) => x.mine.length > 0);
  const [first, inside] = [h('div', {}), h('div', {})];
  const count = h('summary', {});
  const others = h('details', { class: 'by-place', hidden: true }, count, inside);
  let folded = false;
  /** Those of which there is nothing to say take one line together, once that is known, and unless somebody has begun to mark them by then. */
  function fold() {
    if (folded || !(asFound || these.length > 0) || !allJudged(game, session)) return;
    folded = true;
    const quiet = all.filter((x) => !chosen.has(x.id) && !saysSomething(game, verdictOf(game, session, x)));
    if (quiet.length < FOLDED) return;
    for (const { p, mine } of places) {
      const those = mine.filter((x) => quiet.includes(x));
      if (those.length === 0) continue;
      inside.append(h('h3', {}, game.pastimes.get(p)?.name ?? ''), ...those.map((x) => rows.get(x.id)!.el));
      if (those.length === mine.length) first.querySelector(`[data-of="${p}"]`)!.remove();
    }
    count.textContent = `${quiet.length} ${quiet.length < all.length ? 'others' : 'habits'}, of which none makes much difference by itself.`;
    others.hidden = false;
  }
  first.append(...places.flatMap(({ p, mine }) => [h('h3', { 'data-of': p }, game.pastimes.get(p)?.name ?? ''), ...mine.map((x) => {
      const [line, much] = [h('small', {}), h('b', { class: 'worth-number' })];
      const el = h('button', { class: 'pick', 'aria-pressed': 'false', onclick: () => {
        asFound = false;
        if (!chosen.delete(x.id)) chosen.add(x.id);
        live();
      } }, h('span', {}, nameIn(game, life, x), much, line));
      rows.set(x.id, { el, line, much });
      tell(x);
      return el;
    })]));
  fold();
  body.append(
    h('p', {}, 'You go through nights like this one, and leave out all that are marked.'),
    mark, first, others,
    natures > 0 ? h('p', { class: 'note' }, `${natures === 1 ? 'One habit is' : `${natures} habits are`} not among them. What has become second nature cannot be laid to rest: nobody can stop what they do not notice.`) : '',
    h('div', { class: 'row foot' }, hint, names, missed, sum, rest, leave, spare));
  // It is lived as soon as it is on the page.
  requestAnimationFrame(live);
  return body;
}
/** The same held the other way round: what there is of it without them. */
const turnedWish = (x: Wished): Wished => ({ ...x, was: x.now, now: x.was, way: x.way > 0 ? -1 : 1 });
