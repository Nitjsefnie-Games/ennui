import { gain, judge, oddity, parting, sides, type Night } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { cardsHeld, livedWith, mind, placeOf, roomFor } from '../core/habits.ts';
import type { Habit, Life } from '../core/types.ts';
import { panel, points, sayChangesShort, sayVerdict } from './again.ts';
import { h } from './dom.ts';
import { sayBoth } from './family.ts';
import type { Session } from './session.ts';
import { nameIn } from './words.ts';
import { isTorn, lasting, lastingBy, sayHow, sayOthersToo, weighAll, type Book, type Worth } from './worth.ts';

/** Which habits are left out of the last absence together, for as long as it is the last. */
const marked = new WeakMap<Life, Set<number>>();

/** Those that can be left out: they were there, and can be laid to rest now. */
export const spared = (session: Session): Habit[] =>
  session.life.habits.filter((x) => x.on && !x.nature && session.left?.habits.some((y) => y.id === x.id && y.on));

/** Whether the last absence would be lived otherwise with the habits there are now. */
export const isChanged = ({ left, life }: Pick<Session, 'left' | 'life'>): boolean => !!left && livedWith(left.habits) !== livedWith(life.habits);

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

/** What all of them together come to that did harm one by one, where they are missed or matter to nobody. */
export function sayJoint(game: Game, { joint }: Pick<Book, 'joint'>): string {
  // Where most nights say something else of it than the last one, that one is no riddle.
  if (!joint || joint.worth.better > 0 || (joint.worth.odds && joint.worth.odds.better !== joint.worth.better)) return '';
  const { n, worth: { better, by, p, changes } } = joint;
  const all = `Yet with ${n === 2 ? 'both' : `all ${n}`} that do harm left out`;
  return better === 0 ? `${all} it comes to the same.`
    : `${all} it goes worse by ${p ? points(by) : 'a hair'}${sayChangesShort(game, changes, better, p)}. They have been making up for each other.`;
}

const them = (n: number) => (n === 1 ? 'it' : 'them');

/** What came of leaving them out, in a sentence or two. `alone` is what was known of each by then, and `own` the place that most of them are for. */
export function sayTogether(game: Game, life: Life, was: Night, night: Night, ids: readonly number[], alone: ReadonlyMap<number, Worth>, own?: string): string {
  if (!parting(was, night)) return 'The same night, to the second.';
  const both = sides(was, night);
  const said = both.torn > 0 ? sayBoth(game, was, night, own) : sayVerdict(game, was, night, { own });
  const each = ids.flatMap((id) => { const w = alone.get(id); return w ? [{ h: id, better: w.better, by: w.by }] : []; });
  const odd = each.length === ids.length ? oddity(each, { better: judge(was, night).better, by: gain(was, night) }) : undefined;
  const x = odd?.h !== undefined && life.habits.find((y) => y.id === odd.h);
  const name = x ? `“${nameIn(game, life, x)}”` : '';
  const more = odd && {
    amends: 'Not one of them is missed by itself. They have been making up for each other.',
    spare: 'Any one of them could be spared. All of them cannot.',
    gang: 'None of them does harm alone. It takes all of them.',
    nothing: 'One by one they matter. Together they come to nothing.',
    less: `It is better still if only ${name} is left out.`,
    missed: `It is ${name} that is missed most.`,
  }[odd.find];
  return more ? `${said} ${more}` : said;
}

/**
 * The page of habits while several of them are left out of the last absence: a press marks one, another press unmarks it, and what
 * all of them together would have made of it stays in sight below. With `harm` it begins with all that did harm, whatever was marked before.
 */
export function together(game: Game, session: Session, own: string, back: () => void, harm = false): HTMLElement {
  const { life } = session;
  const left = session.left!;
  const all = spared(session);
  const twice = panel(game, session, true);
  /** Work is done for whoever was marked last, and for each by itself only while nothing else is wanted. */
  let busy = false;
  let turn = 0;
  let book: Book | undefined;
  const rows = new Map<number, { el: HTMLButtonElement; line: HTMLElement }>();
  const body = h('div', { class: 'together' });

  const better = (id: number) => { const w = book?.worth.get(id); return w && lasting(w); };
  const much = (id: number) => { const w = book?.worth.get(id); return w ? lastingBy(w) : 0; };
  const harmful = () => all.filter((x) => better(x.id) === 1).map((x) => x.id);
  const say = (x: Habit) => {
    const w = book?.worth.get(x.id);
    return w ? `${x.made >= session.night()!.to ? 'as it was then, ' : ''}without it: ${sayHow(game, x, w)}${w.odds ? `.${sayOthersToo(w)}`.replace(/\.$/, '') : ''}` : 'still to be gone through';
  };
  const tell = (x: Habit) => {
    const { el, line } = rows.get(x.id)!;
    line.textContent = `${game.pastimes.get(placeOf(x))?.name}. ${say(x)[0]!.toUpperCase()}${say(x).slice(1)}.`;
    el.classList.toggle('harm', better(x.id) === 1);
    el.classList.toggle('good', better(x.id) === -1);
  };
  const weigh = () => {
    const mine = ++turn;
    book = weighAll(game, session, () => mine === turn && !busy && body.isConnected, (now, x) => {
      book = now;
      for (const y of x ? all.filter((z) => z.id === x.id) : all) tell(y);
      if (x) show();
    }, { own });
  };
  weigh();
  const chosen = (!harm && marked.get(left)) || new Set(harmful());
  marked.set(left, chosen);
  const ids = () => all.filter((x) => chosen.has(x.id)).map((x) => x.id);

  const those = h('button', { onclick: () => choose(harmful()) });
  const none = h('button', { onclick: () => choose([]) }, 'none');
  const rest = h('button', { onclick: () => { session.lay(ids()); back(); } });
  const leave = h('button', { onclick: back }, 'Leave them be');
  /** The one that does the better thing is lit, and neither while that is not known or cannot be said. */
  const light = (better: number) => { rest.classList.toggle('main', better > 0); leave.classList.toggle('main', better < 0); };
  const hint = h('p', { class: 'note' }, 'Press whichever you want to leave out.');
  const choose = (now: readonly number[]) => {
    chosen.clear();
    for (const id of now) chosen.add(id);
    live();
  };

  /** Where the list needs the room, the words begin in two lines each, and all of them are one press away. */
  const more = h('button', { 'aria-expanded': 'false', hidden: true, onclick: () => { more.setAttribute('aria-expanded', String(!twice.sum.classList.contains('whole-words'))); twice.sum.classList.toggle('whole-words'); fit(); } });
  const fit = () => {
    const all = twice.sum.classList.contains('whole-words');
    more.hidden = twice.sum.hidden || (!all && ![...twice.sum.querySelectorAll('p')].some((p) => p.scrollHeight > p.clientHeight + 2));
    more.textContent = all ? 'less' : 'all of it';
  };
  new MutationObserver(fit).observe(twice.sum, { childList: true, characterData: true, subtree: true });
  new ResizeObserver(fit).observe(twice.sum);

  function show() {
    const now = ids();
    for (const [id, { el }] of rows) el.setAttribute('aria-pressed', String(chosen.has(id)));
    const harm = harmful();
    those.textContent = harm.length === 1 ? 'the one that does harm' : `all ${harm.length} that do harm`;
    those.hidden = harm.length === 0;
    those.disabled = harm.length === now.length && harm.every((id) => chosen.has(id));
    none.disabled = now.length === 0;
    rest.textContent = now.length < 2 ? 'Let it rest' : `Let all ${now.length} rest`;
    rest.disabled = now.length === 0;
    twice.sum.hidden = now.length === 0;
    twice.el.hidden = now.length === 0;
    hint.hidden = now.length > 0;
  }
  function live() {
    const now = ids();
    show();
    light(0);
    busy = now.length > 0;
    if (!busy) {
      twice.stop();
      return weigh();
    }
    const places = now.map((id) => placeOf(all.find((x) => x.id === id)!));
    const most = places.reduce((a, b) => (places.filter((p) => p === b).length > places.filter((p) => p === a).length ? b : a));
    /** It goes better in one thing for it and worse in another. */
    let torn = false;
    twice.live({
      habits: left.habits.filter((x) => !chosen.has(x.id)), p: most, was: book?.was, since: [life.habits, life.habits.filter((x) => !chosen.has(x.id))], names: ['as it was', `without ${them(now.length)}`],
      says: (was, night) => {
        torn = sides(was, night).torn > 0;
        return sayTogether(game, life, was, night, now, book?.worth ?? new Map(), most);
      },
      // Nothing is held out to be pressed for the luck of one night.
      last: (odds) => {
        light(torn ? 0 : odds?.better ?? 0);
        busy = false;
        weigh();
      },
    });
  }

  /** They stay where they are while more becomes known, so that none moves away from under a finger. */
  /** A number that is none stands for those of which nobody knows. */
  const kindOf = (id: number) => { const w = book?.worth.get(id); return w && isTorn(w) ? NaN : better(id); };
  const kinds: [string, number | undefined][] = [['It goes better without each of these', 1], ['Nobody can say what comes of leaving these out', NaN], ['It makes no difference to speak of without each of these', 0], ['It goes worse without each of these', -1], ['Still to be gone through', undefined]];
  const lists = kinds.flatMap(([title, kind]) => {
    const mine = all.filter((x) => Object.is(kindOf(x.id), kind)).sort((a, b) => much(b.id) - much(a.id));
    return mine.length === 0 ? [] : [h('h3', {}, title), ...mine.map((x) => {
      const line = h('small', {});
      const el = h('button', { class: 'pick', 'aria-pressed': 'false', onclick: () => {
        if (!chosen.delete(x.id)) chosen.add(x.id);
        live();
      } }, h('span', {}, nameIn(game, life, x), line));
      rows.set(x.id, { el, line });
      tell(x);
      return el;
    })];
  });
  const natures = life.habits.filter((x) => x.nature).length;
  body.append(
    h('p', {}, `You go through your last absence once more${isChanged(session) ? ', with your habits as they were then' : ''}, and leave out all that are marked.`),
    h('div', { class: 'row', role: 'group', 'aria-label': 'Mark' }, h('span', {}, 'Mark'), those, none),
    ...lists,
    natures > 0 ? h('p', { class: 'note' }, `${natures === 1 ? 'One habit is' : `${natures} habits are`} not among them. What has become second nature cannot be laid to rest: nobody can stop what they do not notice.`) : '',
    twice.el,
    h('div', { class: 'row foot' }, hint, twice.sum, rest, leave, more));
  // It is lived as soon as it is on the page.
  requestAnimationFrame(live);
  return body;
}
