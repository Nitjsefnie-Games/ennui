import { placeOf, titleOf } from '../core/habits.ts';
import type { Game } from '../core/game.ts';
import type { Habit, HabitDraft } from '../core/types.ts';
import { before, childOf, likeTheLast } from '../twists/children.ts';
import { changes, gains, judge, sides, type Night } from '../core/again.ts';
import { points, sayChanges, sayDifference, sayMorning, sayVerdict, wrongs } from './again.ts';
import { h } from './dom.ts';
import { kindOf, sayCard } from './habits.ts';
import { lateFold } from './late.ts';
import { sayHolds } from './odds.ts';
import type { Session } from './session.ts';
import { isOpen, keyOf, lasting, lastingBy, twoStrips, type Book, type Way } from './worth.ts';

/** A habit, and somebody of its family who would have done the last absence another way. */
export interface Rival extends Way {
  name: string;
  /** Whose place the habit has taken. None for a child that has not been let have its way yet. */
  parent?: Habit;
  /** It asks the same kind of thing as the last one that was answered. */
  again?: boolean;
}

/** Whether a habit was there during the last absence, as it is now. */
const wasThere = (session: Session, x: Habit) => session.left?.habits.some((y) => y.id === x.id && y.on && y.made === x.made) === true;

export function rivalOf(session: Session, x: Habit): Rival | undefined {
  const child = childOf(session.life, x);
  return child && { h: x, ifs: child.ifs, dos: child.dos, name: child.name, again: likeTheLast(session.life, child) };
}

/** Everybody who lay awake during the last absence. A parent does so for the first absence that is not its own any more. */
export function rivals(session: Session): Rival[] {
  const { life } = session;
  const night = session.night();
  if (!night) return [];
  // One that a habit has let have its way did so during the absence before.
  const since = life.past[life.past.indexOf(night) - 2]?.from ?? -1;
  return life.habits.filter((x) => x.on && wasThere(session, x)).flatMap((x) => {
    const parent = before(life, x);
    const child = rivalOf(session, x);
    return [...(parent && x.made > since ? [{ h: x, ifs: parent.ifs, dos: parent.dos, name: parent.name, parent }] : []), ...(child ? [child] : [])];
  });
}

/**
 * Who has something to show for the last absence. Whoever asks something else than the last one comes first, and then whoever is
 * hardest to answer, whoever did best, and of those who did worse whoever did worst.
 */
export function telling(session: Session, book: Book): Rival[] {
  const of = (r: Rival) => book.ways.get(keyOf(r))!;
  return rivals(session).filter((r) => {
    const way = of(r);
    // Who did nothing at all, or came to the same by the morning, has nothing to say, and a parent speaks up only for something better.
    return way && way.night.calls.some((c) => c.h === r.h.id && c.did.length > 0)
      && (r.parent ? lasting(way.worth) > 0 : lasting(way.worth) !== 0 || ((!way.worth.odds || way.worth.odds.torn) && sides(book.was!, way.night).torn > 0));
  }).map((r) => {
    const { night, worth } = of(r);
    const { torn } = sides(book.was!, night);
    return { r, by: [Number(!!r.parent), Number(!r.again), torn, Number(lasting(worth) > 0), lastingBy(worth)] };
  }).sort((a, b) => b.by.map((x, i) => x - a.by[i]!).find((x) => x !== 0) ?? 0).map((x) => x.r);
}

/** Both sides of a night that is better in one thing and worse in another. */
export function sayBoth(game: Game, a: Night, b: Night, own?: string): string {
  const { up, down, more, by: gain } = sides(a, b);
  const { better, p } = judge(a, b);
  const ends = p ? sayMorning(a, b, p, better) : '';
  const wrong = `${wrongs(more)} in it`;
  // Where it comes to nothing all in all, it is about the place that has changed most.
  const what = sayChanges(game, changes(a, b, p ?? gains(a, b).reduce((x, y) => (Math.abs(y.by) > Math.abs(x.by) ? y : x)).p), gain, own);
  const say = !p || (up.length > 0 && down.length > 0) ? `All in all it is ${p ? `${points(gain)} ${gain > 0 ? 'better' : 'worse'}${ends}` : 'much the same'}.${more !== 0 ? ` ${wrong}.` : ''}`
    : `It is the ${up.length > 0 ? 'better' : 'worse'} night by ${points(gain)}${ends}${ends ? ', and' : ', but'} ${wrong}.`;
  return `${say} ${what}`.trim();
}

/** The cards that are only on one of the two. What the habit has now is crossed out. */
function differing(game: Game, session: Session, r: Rival): HTMLElement {
  const all = (x: Pick<HabitDraft, 'ifs' | 'dos'>) => [...x.ifs, ...x.dos].map((c, i) => ({ key: JSON.stringify(c), at: i + 1 }));
  const only = (x: Pick<HabitDraft, 'ifs' | 'dos'>, y: Pick<HabitDraft, 'ifs' | 'dos'>, gone: boolean) => all(x).filter(({ key }) => !all(y).some((c) => c.key === key)).map(({ at }) => {
    const say = sayCard(game, session.life, { ...x, when: r.h.when }, at);
    return h('li', { class: `card ${kindOf(x, at)}` }, gone ? h('del', {}, say) : h('ins', {}, say));
  });
  return h('ol', { class: 'cards' }, ...only(r.h, r, true), ...only(r, r.h, false));
}

/** Two ways to have done the last absence, the card between them, and one press to choose. `done` hears of the press. */
export function duel(game: Game, session: Session, r: Rival, book: Book | undefined, done: (said: string) => void, leave?: () => void): HTMLElement {
  const { life } = session;
  const [mine, theirs] = [titleOf(game.pastimes, r.h, life), titleOf(game.pastimes, { ...r, when: r.h.when }, life)];
  const tried = book?.ways.get(keyOf(r));
  const [was, way] = tried?.worth.parts ? [book!.was, tried] : [];
  const card = differing(game, session, r);
  const both = way && sides(was!, way.night);
  /** Nothing is held out to be pressed where there is something to be said for either. */
  const lit = (better: number) => both?.torn === 0 && lasting(way!.worth) === better && 'main';
  const send = (key: 'let' | 'back' | 'home', said: string) => () => {
    if (session.send({ do: 'deed', p: 'children', key, args: { which: `h${r.h.id}` } })) done(said);
  };
  const offered = (key: 'let' | 'home') => game.offers(life, (p, k) => p === 'children' && k === key).some((o) => o.args.which === `h${r.h.id}`);
  const ways: [string, string] = r.parent ? ['its way', 'your way'] : ['your way', 'its way'];
  const big = ways.map((x) => x[0]!.toUpperCase() + x.slice(1)) as [string, string];
  return h('div', { class: 'duel' },
    h('p', {}, r.parent ? `You let “${mine}” have its way. Its parent lay awake beside it, and went through all of it as you had written.`
      : way ? `“${mine}” did as you had written. Its child lay awake beside it, and went through all of it its own way.`
        : `It has a child, “${theirs}”, that would do it another way. ${tried ? 'The last time you were gone it would have come to the same.' : wasThere(session, r.h) && session.night() ? 'It lay awake while you were gone, and is still at it.' : 'It is not allowed to touch anything, and gets to try the next time you are gone.'}`),
    way ? twoStrips(way.worth, ways, card) : card,
    way && h('p', {}, both!.torn > 0 ? sayBoth(game, was!, way.night, placeOf(r.h)) : sayVerdict(game, was!, way.night, { own: placeOf(r.h) }), way.worth.odds && ` ${sayHolds(way.worth, way.worth.odds)}`),
    h('div', { class: 'row' }, ...(r.parent
      ? [h('button', { class: lit(1), disabled: !offered('home'), onclick: send('home', `“${theirs}” does it again, as you wrote it.`) }, 'Have it your way again'), leave && h('button', { onclick: leave }, 'Leave it as it is')]
      : [h('button', { class: lit(1), disabled: !offered('let'), onclick: send('let', `“${theirs}” does it from now on. “${mine}” is resting, and can be had back.`) }, 'Let it have its way'),
        h('button', { class: lit(-1), onclick: send('back', `“${theirs}” has gone to bed. Everything stays as you wrote it.`) }, 'Send it to bed')]),
    !r.parent && !offered('let') && h('span', { class: 'note' }, 'There is no room in your mind for its way.')),
    // What can be done about it comes before how it came about: on a small screen there is room for one of them.
    way && h('p', { class: 'note' }, sayDifference(game, life, was!, way.night, new Map(way.night.habits.map((x) => [x.id, titleOf(game.pastimes, x, life)])), big)),
  );
}

/** The place in the story of an absence where one of them after the other is heard, once all of them are through with it: a line that says how it went, with the two nights behind it. */
export function family(game: Game, session: Session) {
  const box = h('div', { role: 'status', tabindex: '-1' });
  const { el, tell: say } = lateFold('Somebody lay awake while you were gone.', 'family', box);
  const all = rivals(session);
  el.hidden = all.length === 0;
  const left = new Set<number>();
  const firstOf = (book: Book) => telling(session, book).find((r) => !left.has(r.h.id));
  const show = (book: Book) => {
    const first = firstOf(book);
    box.replaceChildren(first ? duel(game, session, first, book, (now) => next(book, now), () => { left.add(first.h.id); next(book, 'It stays as it is.'); }) : '');
  };
  const next = (book: Book, said: string) => {
    // One question is enough for one morning. Whoever wants more of them asks.
    box.replaceChildren(h('p', {}, said), firstOf(book) ? h('button', { onclick: () => { show(book); box.querySelector('button')?.focus(); } }, 'Somebody else was awake as well') : '');
    // The button that was pressed is gone.
    (box.querySelector('button') ?? box).focus();
  };
  let told = all.length === 0;
  return {
    el, ways: all,
    /** Everything is said at once: what has been read does not change under a finger. */
    tell(book: Book) {
      if (told || !all.every((r) => { const way = book.ways.get(keyOf(r)); return way && !isOpen(way.worth); })) return;
      told = true;
      const first = firstOf(book);
      if (!first) return say('Somebody lay awake, and it came to the same.', false);
      // Two nights are drawn on a page that can be seen.
      el.addEventListener('toggle', () => { if (el.open && box.childElementCount === 0) show(book); });
      const { night, worth } = book.ways.get(keyOf(first))!;
      say(`${first.parent ? 'A parent' : 'A child'} ${sides(book.was!, night).torn > 0 || lasting(worth) === 0 ? 'went another way' : `does ${lasting(worth) > 0 ? 'better' : 'worse'}`} than “${titleOf(game.pastimes, first.h, session.life)}”.`);
    },
  };
}
