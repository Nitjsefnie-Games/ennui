import { MOVED } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { cardsHeld, mind, placeOf, roomFor } from '../core/habits.ts';
import type { Odds } from '../core/odds.ts';
import type { Habit } from '../core/types.ts';
import { marks, SCALE } from './ahead.ts';
import { points, sayFor } from './again.ts';
import { h } from './dom.ts';
import { asTold, gainsOf, mindedOf, nightAhead, oddsBetween, tonight, type Minded } from './odds.ts';
import type { Session } from './session.ts';
import { inFrames, judgeAll, numberOf, sayVerdict, verdictOf } from './verdict.ts';
import { capital, nameIn } from './words.ts';

/** Which habits are left out together, for as long as the page is open. */
const marked = new WeakMap<Session, Set<number>>();

/** Those that can be left out. */
export const spared = ({ life }: Pick<Session, 'life'>): Habit[] => life.habits.filter((x) => x.on && !x.nature);

/** Those that were laid to rest together, and for each such lot the one press that wakes them. */
export function asleep(game: Game, session: Session, redraw: () => void): HTMLElement | false {
  const { life } = session;
  const lots = session.asleep();
  if (lots.length === 0) return false;
  return h('section', { class: 'asleep' }, ...lots.map((all) => {
    let room = mind(life) - cardsHeld(life);
    let fit = 0;
    for (const x of all) if (roomFor(life, x) <= room) [room, fit] = [room - roomFor(life, x), fit + 1];
    const [one, some] = [all.length === 1, fit < all.length];
    return h('div', {}, h('p', {}, one ? `You laid “${nameIn(game, life, all[0]!)}” to rest.` : `You laid ${all.length} habits to rest together.`),
      h('div', { class: 'row' }, h('button', { disabled: fit === 0, onclick: () => { session.wake(all); redraw(); } }, one ? 'Wake it again' : some && fit > 0 ? `Wake ${fit} of them` : 'Wake them all again'),
        some && h('span', { class: 'note' }, fit > 0 ? 'There is no room in your mind for the others.' : `There is no room in your mind for ${one ? 'it' : 'any of them'}.`)));
  }));
}

/** What most nights are without all of these, people first. `alone` is what they are without each of them by itself, of 1000, or NaN where that is not known, and `without` what they are without all of them. */
export function sayTogether(game: Game, without: Odds, minded: readonly Minded[], alone: readonly number[]): string {
  const [n, them] = [alone.length, alone.length === 1 ? 'it' : 'them'];
  const { better, by, torn, changes } = without;
  const lost = minded.filter((x) => x.good).map((x) => `${capital(/ without it$/.test(x.say) ? x.say.replace(/it$/, them) : `${x.say} with ${them}`)}.`).slice(0, 1);
  const [why] = sayFor(game, changes, better);
  const it = torn ? `Without ${them} some nights are better, and some worse.` : better === 0 ? `Without ${them} it comes to the same.`
    : `Without ${them} most nights are ${better > 0 ? 'better' : 'worse'}, by ${points(by)}${why ? `: ${why}` : ''}.`;
  // What several come to that is not the sum of each of them is what somebody looks for here.
  const odd = n < 2 || torn ? '' : better < 0 && alone.every((x) => x > 0) ? 'They make up for each other.' : better < 0 && alone.every((x) => x > -2 * MOVED) ? 'Any one of them could be spared. All of them cannot.'
    : better > 0 && alone.every((x) => x <= 0) ? 'It takes all of them to do harm.' : '';
  return [...lost, it, odd].filter(Boolean).join(' ');
}

/**
 * The page of habits while several of them are left out of the nights to come: a press marks one, another press unmarks it, and what comes of leaving out
 * all of them stays in sight below. With `harm` it begins with all that are better left to rest, whatever was marked before.
 */
export function together(game: Game, session: Session, own: string, back: () => void, harm = false): HTMLElement {
  const { life } = session;
  const all = spared(session);
  const rows = new Map<number, { el: HTMLButtonElement; line: HTMLElement; much: HTMLElement }>();
  const body = h('div', { class: 'together' });
  const four = marks();
  const said = h('p', { role: 'status' });
  const sum = h('div', { class: 'ahead' }, four.el, said);
  /** What is marked comes first, and each by itself while nothing else is wanted. */
  let turn = 0;

  const resting = () => all.filter((x) => verdictOf(game, session, x)?.word === 'rest').map((x) => x.id);
  const tell = (x: Habit) => {
    const [{ el, line, much }, v] = [rows.get(x.id)!, verdictOf(game, session, x)];
    line.textContent = v ? sayVerdict(game, life, x, v) : '…';
    much.textContent = v ? numberOf(v) : '';
    el.classList.toggle('harm', v?.word === 'rest' || v?.word === 'change');
    el.classList.toggle('good', v?.word === 'leave' && v.odds.better > 0);
  };
  const chosen = marked.get(session) ?? new Set<number>();
  marked.set(session, chosen);
  /** Whether what is marked is still what somebody finds here, and not what they have marked. */
  let asFound = harm || chosen.size === 0;
  const ids = () => all.filter((x) => chosen.has(x.id)).map((x) => x.id);

  const those = h('button', { onclick: () => choose(resting()) });
  const none = h('button', { onclick: () => choose([]) }, 'none');
  const rest = h('button', { onclick: () => { session.lay(ids()); chosen.clear(); back(); } });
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
    those.disabled = found.length === now.length && found.every((id) => chosen.has(id));
    none.disabled = now.length === 0;
    rest.textContent = now.length < 2 ? 'Let it rest' : `Let all ${now.length} rest`;
    rest.disabled = now.length === 0;
    sum.hidden = now.length === 0;
    hint.hidden = now.length > 0;
    mark.hidden = those.hidden && none.disabled;
  }
  function live() {
    const [mine, now] = [++turn, ids()];
    show();
    light(0);
    four.draw([], '');
    said.textContent = 'You go through a few nights without that.';
    const [eve, seconds] = [tonight(game, session), nightAhead(session)];
    const [without, has] = [{ life: eve, habits: life.habits.filter((x) => !chosen.has(x.id)) }, { life: eve, habits: life.habits }];
    inFrames((function* (): Generator<void, void> {
      if (now.length > 0) {
        // One alone has been gone through already, and there is one number for it.
        const v = now.length === 1 ? verdictOf(game, session, all.find((x) => x.id === now[0])!) : undefined;
        const odds = v ? opposite(v.odds) : asTold(life, yield* oddsBetween(game, seconds, has, without));
        const minded = v?.minded ?? mindedOf(game, life, seconds, without, has);
        four.draw(v ? v.gains.map((x) => -x) : gainsOf(seconds, has, without), odds.better === 0 ? '' : `${odds.better > 0 ? '+' : '−'}${points(odds.by)}`);
        said.textContent = sayTogether(game, odds, minded, now.map((id) => -(verdictOf(game, session, all.find((x) => x.id === id)!)?.odds.by ?? NaN)));
        light(minded.some((x) => x.good) ? -1 : odds.better);
      }
      yield* judgeAll(game, session, (x) => {
        for (const y of x ? all.filter((z) => z.id === x.id) : all) tell(y);
        if (x) return;
        // Whoever has marked nothing yet begins with those that are better left out.
        const found = resting();
        if (asFound && found.length > 0) choose(found);
        else show();
      }, own);
    })(), () => mine === turn && body.isConnected);
  }

  const natures = life.habits.filter((x) => x.nature).length;
  // They stay where they are while more becomes known, so that none moves away from under a finger.
  const places = [...new Set([own, ...life.deal, ...all.map(placeOf)])].map((p) => ({ p, mine: all.filter((x) => placeOf(x) === p) })).filter((x) => x.mine.length > 0);
  body.append(
    h('p', {}, 'You go through nights like this one, and leave out all that are marked.'),
    mark,
    ...places.flatMap(({ p, mine }) => [h('h3', {}, game.pastimes.get(p)?.name ?? ''), ...mine.map((x) => {
      const [line, much] = [h('small', {}), h('b', { class: 'worth-number' })];
      const el = h('button', { class: 'pick', 'aria-pressed': 'false', onclick: () => {
        asFound = false;
        if (!chosen.delete(x.id)) chosen.add(x.id);
        live();
      } }, h('span', {}, nameIn(game, life, x), line), much);
      rows.set(x.id, { el, line, much });
      tell(x);
      return el;
    })]),
    natures > 0 ? h('p', { class: 'note' }, `${natures === 1 ? 'One habit is' : `${natures} habits are`} not among them. What has become second nature cannot be laid to rest: nobody can stop what they do not notice.`) : '',
    h('p', { class: 'note' }, SCALE),
    h('div', { class: 'row foot' }, hint, sum, rest, leave));
  // It is lived as soon as it is on the page.
  requestAnimationFrame(live);
  return body;
}
const opposite = ({ better, by, torn, changes }: Odds): Odds => ({ better: better === 0 ? 0 : better > 0 ? -1 : 1, by: -by, ...(torn && { torn }), changes: changes.map((x) => ({ ...x, by: -x.by })) });
