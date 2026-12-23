import { changes, gain, judge, type Night } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import type { Kept } from '../core/save.ts';
import type { Habit } from '../core/types.ts';
import { goingBy, nightsOf, points, sayChanges, sayChangesShort, sayDifference, sayMorning, strips, whole, wrongs } from './again.ts';
import { h } from './dom.ts';
import type { Session } from './session.ts';
import { nameIn, sayTime } from './words.ts';

/** From so many habits on there is something to find one's way in, and a night to keep. */
export const MANY = 8;
export const hasMany = ({ life }: Pick<Session, 'life'>): boolean => life.habits.length >= MANY;

/** The absence that was kept, where it is another one than the last. */
export const keptApart = (session: Session): Kept | undefined =>
  hasMany(session) && session.kept && session.kept.life !== session.left ? session.kept : undefined;

/** What it is held against when it is lived with these habits: those there were `before` the change, or itself where nothing has changed. */
export const heldAgainst = (kept: Kept, habits: readonly Habit[], before?: readonly Habit[]): readonly Habit[] =>
  before && livedWith(before) !== livedWith(habits) ? before : kept.life.habits;

/** By how much one night is the better or the worse one, in what, unless that is said elsewhere, and whether its morning says something else. */
function by(game: Game, a: Night, b: Night, plain = false, own?: string): string {
  const { better, p } = judge(a, b);
  if (!p) return `by a hair: ${wrongs(b.wrongs.length - a.wrongs.length)}`;
  const [what, ends] = [changes(a, b), sayMorning(a, b, p, better)];
  return `by ${points(gain(a, b))}${ends}${plain ? goingBy(game, what, better, p) : sayChangesShort(game, whole(what, ends !== ''), better, p, own, 2)}`;
}

const HOW = { [-1]: 'worse', 0: 'the same', 1: 'better' };
/**
 * What a change comes to in both nights. `said` is what there is to say of the last one, which goes `better` or not, and the three are the
 * kept one: as it was, before the change, and with it. `own` is the pastime it is about, `shut` the same if that had not opened then, and `short` what the last one goes so for, in brackets.
 */
export function sayWithKept(game: Game, said: string, better: -1 | 0 | 1, [first, had, has]: readonly [Night, Night, Night], own?: string, shut?: string, short = ''): string {
  const { better: now, p } = judge(had, has);
  const what = p ? sayChangesShort(game, changes(had, has), now, p, own) : now === 0 ? '' : ' by a hair';
  const [beaten, beats] = [judge(first, had).better > 0, judge(first, has).better > 0];
  const beat = beats && !beaten ? `That beats the night you kept ${by(game, first, has, false, own)}.` : '';
  const lost = beaten && !beats ? 'The night you kept is not beaten any more.' : '';
  if (now * better < 0) return `Your last absence goes ${HOW[better]} for it${short}, and the night you kept ${HOW[now]}${what}. ${beat || lost}`.trim();
  // Where it is held against itself as it was, what it goes better by is what it is beaten by.
  if (beat && gain(first, has) === gain(had, has)) return `${said} ${beat}`;
  const goes = now === 0 ? lost : `The night you kept goes ${HOW[now]}${better === 0 ? ' for it' : ' as well'}${what}${lost && ', and is not beaten any more'}.`;
  if (goes || beat) return [said, goes, beat].filter(Boolean).join(' ');
  return shut && game.pastimes.has(shut) ? `${said} In the night you kept, the ${game.pastimes.get(shut)!.name} had not opened.` : better === 0 ? said : `${said} The night you kept goes the same.`;
}

/** Whoever goes by keys finds the key again after the page has been laid out anew. */
const again = (redraw: () => void) => {
  redraw();
  document.querySelector<HTMLElement>('.keep-night')?.focus({ preventScroll: true });
};
/** Keeps the night that is looked at, with one press where it is seen, and lets it go with another. */
export function keepKey(session: Session, redraw?: () => void): HTMLElement | false {
  if (!hasMany(session) || !session.night()) return false;
  const isKept = () => session.kept?.life === session.left;
  const name = () => (isKept() ? 'Kept. Let it go' : session.kept ? 'Keep this night instead' : 'Keep this night');
  const el = h('button', { class: 'keep-night', onclick: () => {
    if (isKept()) session.letGo();
    else session.keepNight();
    el.textContent = name();
    if (redraw) again(redraw);
  } }, name());
  return el;
}
/** The same, where a night is told of and nobody has said yet what it is good for. */
export function keepIt(session: Session, redraw?: () => void): HTMLElement | false {
  const key = keepKey(session, redraw);
  return key && h('div', { class: 'row' }, key, h('span', { class: 'note' }, 'After the next absence, whatever you change is tried on this night as well.'));
}

/** What it says when it has been beaten. */
const BEATEN = ['It takes it well.', 'It was only a night, and did not know that it was being kept.', 'Nobody saw you do it. You were there, though.', 'It had been so sure of itself.'];

/** The night that was kept, in one line that opens. `ready` lives it, and has to be gone on with until it is through. */
export function keptNight(game: Game, session: Session, redraw: () => void): { el: HTMLElement; ready: Generator<void, void> } | undefined {
  const { life } = session;
  const kept = keptApart(session);
  if (!kept) return undefined;
  const how = h('span', { class: 'how', role: 'status' }, '…');
  const what = h('small', { class: 'what' });
  const [two, said, parted] = [strips(), h('p', {}), h('p', { class: 'note' })];
  two.name('as it was', 'as you are now');
  const since = life.deal.filter((p) => life.pastimes[p] && !kept.life.pastimes[p]).map((p) => `the ${game.pastimes.get(p)!.name}`);
  const had = kept.life.habits.length;
  const age = `It was ${sayTime(kept.to - kept.life.now)} long, and ended ${sayTime(life.now - kept.to)} ago. You had ${had} ${had === 1 ? 'habit' : 'habits'} then${since.length > 0 ? `, and had not seen ${since.join(' or ')}` : ''}.`;
  let nights: [Night, Night] | undefined;
  const draw = () => { if (nights && el.open) two.show(...nights, life.deal[0]!); };
  const el: HTMLDetailsElement = h('details', { class: 'kept-night', ontoggle: draw },
    h('summary', {}, h('span', {}, 'The night you kept, if it came again'), how, what),
    two.el, said, parted, h('p', { class: 'note' }, age),
    h('div', { class: 'row' }, h('button', { onclick: () => { session.keepNight(); again(redraw); } }, 'Keep the last one instead'),
      h('button', { onclick: () => { session.letGo(); again(redraw); } }, 'Let it go')));
  const ready = function* (): Generator<void, void> {
    nights = (yield* nightsOf(game, kept.life, kept.to, [kept.life.habits, life.habits])) as [Night, Night];
    const [was, now] = nights;
    const { better, p } = judge(was, now);
    // The line is about whichever of the two is the better one, and so is its morning.
    const [worse, best] = better < 0 ? [now, was] : [was, now];
    const much = p ? ` by ${points(gain(was, now))}${sayMorning(worse, best, p, 1)}` : ' by a hair';
    what.textContent = p ? sayChanges(game, whole(changes(worse, best), sayMorning(worse, best, p, 1) !== ''), 1) : '';
    how.textContent = better > 0 ? `you beat it${much}` : better < 0 ? `was better${much}` : 'came to the same';
    el.classList.toggle('beaten', better > 0);
    said.textContent = better > 0 ? `You have beaten it ${by(game, was, now, true)}. ${BEATEN[kept.to % BEATEN.length]}`
      : better < 0 ? `As you are now it goes worse ${by(game, was, now, true)}.` : 'As you are now it comes to the same.';
    parted.textContent = sayDifference(game, life, was, now, new Map(life.habits.map((x) => [x.id, nameIn(game, life, x)])), ['Then', 'Now']);
    draw();
  };
  return { el, ready: ready() };
}
