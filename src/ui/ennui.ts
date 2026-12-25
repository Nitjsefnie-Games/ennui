import type { Game } from '../core/game.ts';
import { backFor, boredom, bores, fedUp, felt, givesBack, HEART, idle, isAsked } from '../core/habits.ts';
import { OTHERS } from '../core/odds.ts';
import { GOES, gone, isOver, learning, mostGone, placesIn } from '../core/lives.ts';
import type { DeedSpec, DoCard, Habit, HabitDraft, Life } from '../core/types.ts';
import { lacking, putByElsewhere } from '../pastimes/gifts.ts';
import { LARGE, nearest, wantsOf, type Soon, type Want } from '../pastimes/wants.ts';
import { counts, EAGER, isOpen, PAYS, rightOf, ROW } from '../twists/right.ts';
import { bare, canLearn, heartOf, linesOf, nameOf, sayMoment, toLearn, whoIn, WORD, type Moment } from '../twists/heart.ts';
import { h } from './dom.ts';
import { blank } from './habits.ts';
import type { Session } from './session.ts';
import { inFrames } from './frames.ts';
import { liveOthers, nightAhead, nightsSoFar, tonight, type Eve } from './odds.ts';
import { judgeAll, numberOf, sayVerdict, verdictOf } from './verdict.ts';
import { inOne, keeping } from './took.ts';
import { capital, doneBy, listed, nameIn, sayTime, sayTired } from './words.ts';

const NTH = ['', '', '', 'third', 'fourth', 'fifth'];
export const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five'];
/** With so much somebody has some to spare: they are told as well where nobody has asked for anything yet, and once what else there is. */
const SPARE = 40;
/** With so much they have more than small things take, and there is something large to want: whoever has nothing before them that takes more than they have is told what is still to come, before they spend it on whatever is there. */
const MORE = 20;
/** So many pages are named where there is some to be had, and so many things to do on each. */
const [PAGES, DEEDS] = [3, 3];
/** So often a thing can be done in one go before it has come to harm, or is not there to be done any more. */
const GO = 4;

/** What there is in knowing something by heart, for whoever is about to pay for it. What becomes of the word is not said: that is told, step by step. */
const GOOD_FOR = 'A habit can wait for the like of it to happen again, also where there is no other card for that. And one word of it will be yours, and good for something by itself.';
/** What somebody does with a moment to know it by heart, one after the other. The last of each four makes room for one thing more to be kept. */
const BY_HEART: readonly string[] = [
  'You say it until there is nothing left in it but the words.',
  'You leave something out, and only notice because it was the best of it.',
  'Somebody asks what you are doing. You tell them, from the beginning. They had to see to something.',
  'You could say it in your sleep, and by now you do. When this life ends there is room for one thing more.',
  'There is one word in it at which you always go wrong. It has become your favourite.',
  'You say it to the candle. The candle moves its lips.',
  'By the end of it you are bored before you have begun. That saves a great deal of time.',
  'There is nothing left in it that could be forgotten. When this life ends there is room for a fifth thing, and after that your head is full.',
];
/** How far each has got. */
const STEPS = ['Only you know it yet', 'Somebody has heard you say it', 'They tell it, and not as it was', 'They have left out most of it'] as const;

/** Whether a deed with nothing to choose has no ennui left in it as things stand. Of any other that depends on what is chosen. */
export function isEmpty({ pastimes, look }: Pick<Game, 'pastimes' | 'look'>, life: Life, p: string, key: string): boolean {
  const deed = pastimes.get(p)?.deeds[key];
  return !!life.pastimes[p] && !deed?.slots && deed?.dull?.(life.pastimes[p].s, {}, look(life, p)) === false;
}
/** How a hand feels about doing this once more, and that there is nothing in it where nothing has asked for it, or where it is `empty`. */
export function sayFelt(life: Life, p: string, key: string, { answers, dull, slots }: Pick<DeedSpec<unknown>, 'answers' | 'dull' | 'slots'>, empty = false): string {
  if (empty) return 'nothing in it';
  const n = felt(life, `${p}.${key}`);
  // Whatever it is, there is nothing in it for a while.
  if (n > 0 && fedUp(life, p) === 2) return 'enough of all this';
  const more = n > 0 ? boredom(life, n + 1, isAsked(life, p, key, answers), p) : 0;
  if (n > 0 && more === 0) return 'nobody asked';
  // Where there is only so much in it, that is why somebody looks at these words at all, so they say it.
  return dull && !slots && n > 0 ? `${more} ennui in it` : sayTired(n);
}

/** What a hand could do just now that there is ennui in, on one page: what has been asked for first, and how much there is in doing each a few times. */
export interface AtHand { p: string; keys: string[]; asked: boolean; n: number }
/** Where there is ennui to be had just now, the most of it first. */
export function atHand(game: Pick<Game, 'pastimes' | 'doable' | 'look'>, life: Life): AtHand[] {
  const known = game.doable(life).filter(({ p, key }) => {
    const deed = game.pastimes.get(p)!.deeds[key]!;
    // What is new to a hand has none in it, and nobody is bored by what they pay for with it.
    return game.pastimes.get(p)!.no > 0 && !deed.light && !deed.handOnly && felt(life, `${p}.${key}`) > 0 && !isEmpty(game, life, p, key) && !deed.costs?.(life.pastimes[p]!.s, {}, game.look(life, p))?.includes('ennui');
  });
  return life.deal.flatMap((p): AtHand[] => {
    const left: Life = { ...life, ennui: 0, tired: { ...life.tired } };
    const had = (key: string, asked: boolean) => { const was = left.ennui; bores(left, `${p}.${key}`, asked, false); return left.ennui - was; };
    const mine = known.filter((x) => x.p === p).map(({ key }) => ({ key, asked: isAsked(life, p, key, game.pastimes.get(p)!.deeds[key]!.answers) }))
      .sort((a, b) => Number(b.asked) - Number(a.asked) || felt(life, `${p}.${b.key}`) - felt(life, `${p}.${a.key}`));
    const some = mine.slice(0, DEEDS).filter(({ key, asked }) => {
      const first = had(key, asked);
      if (first > 0) for (let i = 1; i < GO; i++) had(key, false);
      return first > 0;
    });
    return left.ennui > 1 ? [{ p, keys: some.map((x) => x.key), asked: some.some((x) => x.asked), n: left.ennui }] : [];
  }).sort((a, b) => b.n - a.n);
}

/** What there is in it the next time. Where there can be nothing in it as well, it is no more than that. */
const sayMore = (n: number, most: boolean): string => (n === 0 ? 'nothing' : most ? `at most ${n}` : String(n));

/** Something large that somebody could want, and where. */
export interface Wanted extends Want { p: string }
export const wanted = (life: Life): Wanted[] =>
  life.deal.flatMap((p) => (life.pastimes[p] ? wantsOf(p, life.pastimes[p].s).all.map((x) => ({ ...x, p })) : []));
/** What is still too dear, by how much it takes. */
export const tooDear = (life: Life): number[] =>
  [...wanted(life).filter((x) => !x.small && x.at === undefined).map((x) => x.n), ...(canLearn(life) ? [learning(life)!] : [])].filter((n) => n > life.ennui);
/** What could be had with what there is, by where it is: whoever has not looked since something was added to it has something to find out. */
export const affordable = (life: Life): string[] =>
  [...wanted(life).filter((x) => !x.small && x.at === undefined && x.n <= life.ennui).map((x) => `${x.p} ${x.key}`), ...(canLearn(life) && learning(life)! <= life.ennui ? [`heart ${gone(life)}`] : [])];

/** What could be paid for now or later that is large, and nothing that somebody has every day. */
const bigOnes = (life: Life): Wanted[] => wanted(life).filter((x) => !x.small && x.at === undefined && x.n >= LARGE[0]);
/** Something that is still to come, for whoever has fewer than `most` large things to want: the one that comes first. What is sure to be there in the morning is said to everybody. */
export function toCome(life: Life, most = 2): (Soon & { p: string }) | undefined {
  const soon = nearest(life.deal.flatMap((p) => { const it = life.pastimes[p] && wantsOf(p, life.pastimes[p].s).soon; return it ? [{ ...it, p }] : []; }));
  return soon?.sure || (life.ennui >= MORE && bigOnes(life).length < most) ? soon : undefined;
}
/** Seconds of company after which something is too far off to be spoken of aloud. Whoever looks it up is told all the same. */
const FAR = 1800;
/** What there is to do that takes no ennui and brings none, by the page. */
export const freeOf = (life: Life): { p: string; key: string; say: string; more: string }[] => life.deal.flatMap((p) => { const free = life.pastimes[p] && wantsOf(p, life.pastimes[p].s).free; return free ? [{ ...free, p }] : []; });
/** Whether it is what somebody saves for: they have said so, or they have enough for it by now. */
export const isGoal = (life: Life, p: string, key: string): boolean => wanted(life).some((x) => x.p === p && x.key === key && !x.small && (x.put || (x.n >= LARGE[0] && x.n <= life.ennui)));

/** How much somebody has put by, wherever that is. */
const putByIn = (game: Pick<Game, 'look'>, life: Life): number => putByElsewhere({ world: game.look(life, life.deal[0]!).world });
/** How much is missing for what somebody has put by for, or for what they are nearest to. */
const lacks = (game: Pick<Game, 'look'>, life: Life): number => lacking({ world: game.look(life, life.deal[0]!).world }, life.ennui);
/** Whether something is missing, and something new would count just now. */
export const isEager = (game: Pick<Game, 'look'>, life: Life): boolean => lacks(game, life) > 0 && counts(rightOf(life), life.now);
/** What is large that could be had, or put by for, and that nobody has spoken of yet. Whoever has put something by knows what they want, and hears of no other thing meanwhile. */
const newlyWanted = (game: Pick<Game, 'look'>, { life, said }: Pick<Session, 'life' | 'said'>): Wanted[] => (putByIn(game, life) > 0 ? [] : wanted(life).filter((x) => !x.small && x.at === undefined && !x.by && !said[keyOf(x)]));
const keyOf = ({ p, key }: Wanted): string => `want ${p}.${key}`;
/** By what it is remembered that all of that has been spoken of. */
export const news = (game: Pick<Game, 'look'>, session: Pick<Session, 'life' | 'said'>): string[] => newlyWanted(game, session).map(keyOf);

/** As soon as there is so much it is worth a word what it is. */
const SOME = 3;
/** So much is asked about, however much there is. */
const PLENTY = 100;
/** Less than this nobody is asked about, however little there is. */
const CHEAP = 10;
/** Whether it takes so much of what there is that it is said before it is paid for: more than half of it, or a hundred. */
export const isDear = (n: number, ennui: number): boolean => n >= PLENTY || (n >= CHEAP && 2 * n > ennui);
export const sayLeft = (n: number, ennui: number): string => `You have ${ennui}, and ${ennui - n === 0 ? 'none' : ennui - n} would be left.`;
/** What a hand is about to pay, and what for, where that is dear. What is paid for bit by bit is told of when it is begun, all of it, and not again by whoever goes on. What only a hand can do cannot be taken back, and is told of however much there is. What is only promised takes nothing before it is kept (`later`). */
export function dearly(game: Pick<Game, 'pastimes' | 'step' | 'look'>, life: Life, card: DoCard): { n: number; what: string; later?: true } | undefined {
  const { p, key, args } = card;
  const deed = game.pastimes.get(p)?.deeds[key];
  const costs = deed?.costs?.(life.pastimes[p]?.s, args, game.look(life, p));
  if (!costs) return undefined;
  // Whether it takes anything is what somebody is about to find out, and nobody tells them.
  const [, most, unless] = /^(\d+) ennui(, unless .*)$/.exec(costs) ?? [];
  if (unless !== undefined) return isDear(Number(most), life.ennui) ? { n: Number(most), what: unless } : undefined;
  const [, owed] = /^about (\d+) ennui, later$/.exec(costs) ?? [];
  if (owed !== undefined) return isDear(Number(owed), life.ennui) && game.step(life, { do: 'deed', ...card }) !== life ? { n: Number(owed), what: '', later: true } : undefined;
  const last = (x: Life) => x.spent.findLast((y) => y.by === 0);
  const next = game.step(life, { do: 'deed', ...card });
  const [was, paid] = [last(life), last(next)];
  if (!paid || paid === was || paid.at !== life.now || paid.what === was?.what) return undefined;
  const wants = (x: Life) => wantsOf(p, x.pastimes[p]!.s).all.filter((y) => !y.small);
  const whole = wants(life).find((x) => wants(next).some((y) => y.key === x.key && x.n - y.n === paid.n))?.n;
  const n = whole ?? paid.n;
  const goesOn = n > paid.n && life.spent.some((x) => x.by === 0 && x.what === paid.what);
  return isDear(n, life.ennui) || (deed!.handOnly && n >= CHEAP && !goesOn) ? { n, what: ` ${paid.what}${n > paid.n ? `, ${paid.n} of it now and the rest bit by bit` : ''}` } : undefined;
}
/**
 * What is said about ennui on the page, each thing once: what it is, as soon as there is any, also to whoever has come by a life that somebody else has lived, and what there is worth having for
 * whoever has some to spare and has not asked. `keys` are what is remembered of having said it. How much there is stands beside it on the page, and may be another number while this can still be read.
 */
export function plenty(game: Pick<Game, 'pastimes' | 'look'>, session: Pick<Session, 'life' | 'said'>): { keys: string[]; text: string } | undefined {
  const { life, said } = session;
  const { ennui } = life;
  if (!said.ennui) return ennui < SOME ? undefined
    : { keys: ['ennui'], text: `“Ennui”, up there, is how bored you are of doing by hand what you have done before. It is all the money there is. You pay with it for a habit that does it for you, and sooner or later somebody here would like some of it as well.` };
  const soon = putByIn(game, life) > 0 ? undefined : toCome(life, 1);
  const ahead = soon && !soon.sure && (soon.in ?? 0) <= FAR && !said[`soon ${soon.p} ${soon.say}`] ? { keys: [`soon ${soon.p} ${soon.say}`], text: `There is still to come, in the ${game.pastimes.get(soon.p)!.name} and for about ${soon.n}: ${soon.say}. It comes ${soon.when}.` } : undefined;
  // With one page there is enough to find out yet, and what is large there is an hour away.
  if (ennui < SPARE) return life.deal.filter((p) => life.pastimes[p]).length > 1 && tooDear(life).length === 0 ? ahead : undefined;
  // What takes the most is something to want for the longest.
  const [want, ...others] = newlyWanted(game, session).sort((a, b) => b.n - a.n);
  if (want) return { keys: news(game, session), text: `For ${want.n} ennui there is something in the ${game.pastimes.get(want.p)!.name}${want.say ? `: ${want.say}` : ''}.${others.length === 0 ? '' : others.length === 1 ? ' There is one other thing like that.' : ` There are ${others.length} other things like that.`}` };
  const [best] = canLearn(life) && learning(life)! <= ennui ? toChoose(life) : [];
  if (best && !said.heart) return { keys: ['heart'], text: `For ${learning(life)!} ennui you could know this by heart: “${begins(sayMoment(best, game.pastimes))}” Or anything else that has happened to you. After that a habit can wait for it to happen again.` };
  const free = freeOf(life).find((x) => !said[`free ${x.p}.${x.key}`]);
  if (!ahead && free) return { keys: [`free ${free.p}.${free.key}`], text: `There is something to do in the ${game.pastimes.get(free.p)!.name} that takes no ennui: ${free.say}.` };
  return ahead;
}

/** So many moments are before whoever chooses one, no more than two of them from one place. The others lie behind a line. */
const [FRONT, OF_ONE] = [4, 2];
/** What there is to learn: first what is about somebody, then by how grave it was, and of two that were as grave the later. */
const toChoose = (life: Life): Moment[] => { const rank = (m: Moment) => m.w + (whoIn(m.d).length > 0 ? 100 : 0); return toLearn(heartOf(life)).sort((a, b) => rank(b) - rank(a) || b.at - a.at); };
/** Its first sentence, where it has several and is long. */
const begins = (text: string): string => (text.length < 110 ? text : /^.*?[.?!]”?(?= |$)/.exec(text)![0]);
/** How often something of its kind has happened, as far as anybody knows. */
const often = (life: Life, { p, kind }: Pick<Moment, 'p' | 'kind'>): number => [...life.past, life.story].reduce((sum, { counts }) => sum + (counts[`${p}.${kind}`] ?? 0), 0);
const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/** Whether the like of a moment comes again, for whoever is about to pay for it so that a habit can wait for it: how often it has been, and how often it is on each of the `nights` like this one, once they are known. */
export function sayLike(n: number, nights: readonly number[] = []): string {
  const [has, on] = [`The like of it has happened ${times(Math.max(1, n))} in this life`, nights.filter((x) => x > 0).length];
  if (nights.length === 0) return `${has}. Nobody knows yet whether it comes again.`;
  if (on === 0) return `${has}, and never on nights like this one: with you away a habit has nothing to wait for.`;
  return `${has}, and ${on < nights.length ? `on ${on} of ${nights.length} nights like this one` : `about ${times(Math.max(1, Math.round(nights.reduce((a, b) => a + b, 0) / nights.length)))} on a night like this one`}.`;
}

/**
 * What of this life is known by heart, and what could be. It stays the same element, and is laid out anew by `draw`, which says whether there is anything to be said. `then` is
 * called after each, and `write` opens a new habit. Without that it is for whoever has just read how much is kept of a life, and wants to know how it could be more.
 */
export function byHeart(game: Game, session: Session, then: () => void, write?: (h: HabitDraft) => void): { el: HTMLElement; draw(): boolean } {
  const brief = !write;
  const el = h('div', { class: 'by-heart' });
  const list = [...game.pastimes.values()].filter((p) => p.no > 0);
  /** What was made of the one that has just been learnt. */
  let done: HTMLElement | undefined;
  /** The moment that somebody looks at, and which of its words they have chosen. */
  let about: Moment | undefined;
  let word = '';
  let all = false;
  const the = (p: string) => `the ${game.pastimes.get(p)!.name}`;
  const text = (m: Moment) => sayMoment(m, game.pastimes);
  const focusOn = (what: string) => {
    const key = el.querySelector<HTMLElement>(what);
    key?.focus({ preventScroll: true });
    key?.scrollIntoView({ block: 'nearest' });
  };

  function learn(m: Moment) {
    const after = BY_HEART[gone(session.life)]!;
    if (!session.send({ do: 'deed', p: HEART, key: 'learn', args: { what: nameOf(m), word } })) return;
    [about, word] = [undefined, ''];
    const it = (done = h('div', { class: 'learnt', role: 'status', tabindex: '-1' }, h('p', {}, after)));
    draw();
    then();
    it.focus({ preventScroll: true });
    it.scrollIntoView({ block: 'nearest' });
  }
  function choose(m: Moment | undefined) {
    const was = about;
    [about, word, done] = [m, '', undefined];
    draw();
    focusOn(m ? '.moment button' : `[data-learn="${was && nameOf(was)}"]`);
    if (m) el.querySelector('.sure')?.scrollIntoView({ block: 'start' });
  }

  /** The whole of it, with each word that can be chosen as a key. */
  function moment(m: Moment, cost: number): HTMLElement {
    const { life } = session;
    const like = h('p', { class: 'note like', role: 'status' });
    const short = life.ennui < cost;
    const pick = (x: string, at: string) => () => {
      word = x;
      draw();
      focusOn(`[data-word="${at}"]`);
      el.querySelector('[data-key="learn"]')?.scrollIntoView({ block: 'nearest' });
    };
    const words = text(m).split(' ').flatMap((x, i): (Node | string)[] => {
      const it = bare(x);
      if (it === '') return [x, ' '];
      const [before, behind] = x.split(it) as [string, string];
      return [h('span', {}, before, h('button', { 'data-word': String(i), 'aria-pressed': String(it === word), onclick: pick(it, String(i)) }, it), behind), ' '];
    });
    // A life that is only looked back on has no nights to come.
    const eve: Eve | undefined = brief ? undefined : { life: tonight(game, session), habits: life.habits };
    const tell = () => {
      const nights = eve ? nightsSoFar(nightAhead(session), eve, eve) : [];
      like.textContent = sayLike(often(life, m), nights.length < OTHERS ? [] : nights.map(([{ counts }]) => counts[`${m.p}.${m.kind}`] ?? 0));
    };
    tell();
    if (eve) inFrames(liveOthers(game, nightAhead(session), [eve]), () => like.isConnected, undefined, { each: (_, over) => { if (over) tell(); } });
    return h('div', { class: 'sure' },
      h('p', { class: 'moment' }, ...words),
      h('p', { class: 'note' }, `In ${the(m.p)}, ${sayTime(life.now - m.at)} ago.`),
      like,
      h('p', {}, word === '' ? 'Which word of it is yours? One day that one will be enough.'
        : `“${capital(word)}.” From now on a habit can wait for it to happen again. The rest others will do: they will tell it, and not as it was.`),
      word !== '' && h('p', {}, short ? `It takes ${cost} ennui, and you have ${life.ennui}.` : sayLeft(cost, life.ennui)),
      h('div', { class: 'row' }, word !== '' && h('button', { class: 'main', 'data-key': 'learn', disabled: short, onclick: () => learn(m) }, `Learn it by heart (${cost} ennui)`), h('button', { onclick: () => choose(undefined) }, 'Not this one')));
  }

  const offer = (m: Moment) => h('button', { class: 'wide', 'data-learn': nameOf(m), onclick: () => choose(m) }, h('span', {}, text(m)), h('small', {}, `${game.pastimes.get(m.p)!.name}, ${sayTime(session.life.now - m.at)} ago`));

  function draw(): boolean {
    const { life } = session;
    const [cost, known, left] = [learning(life), linesOf(heartOf(life)), toChoose(life)];
    if (cost === undefined && known.length === 0 && gone(life) === 0) return false;
    if (!known.length && !left.length && !brief) return false;
    if (cost === undefined || (about && !left.some((m) => nameOf(m) === nameOf(about!)))) about = undefined;
    const front: Moment[] = [];
    for (const m of left) if (front.length < FRONT && front.filter((x) => x.p === m.p).length < OF_ONE) front.push(m);
    const rest = left.filter((m) => !front.includes(m));
    const [n, places, most] = [gone(life) % GOES, placesIn(life), mostGone(list, life)];
    /** Whoever does not know yet that anything is kept of a life is not told so here. */
    const keeps = brief || life.no > 1 || isOver(life);
    const more = h('details', { open: all }, h('summary', {}, `All ${left.length} that have stayed with you`), ...life.deal.flatMap((p) => { const mine = rest.filter((m) => m.p === p); return mine.length > 0 ? [h('h4', {}, game.pastimes.get(p)!.name), ...mine.map(offer)] : []; }));
    more.addEventListener('toggle', () => { all = more.open; });
    el.replaceChildren(...[
      done,
      known.length > 0 && h('ul', { class: 'by-now' }, ...known.toReversed().map(([slot, l]) => h('li', {}, `“${text(l)}” `, h('small', {}, `${l.step >= WORD ? `One word is enough: “${capital(l.word)}”` : STEPS[l.step]!}. ${l.old ? 'It is from another life.' : l.n > 0 ? `Its like has happened ${times(l.n)} since.` : ''}`),
        write && !life.habits.some((x) => x.when.p === HEART && x.when.key === slot) && h('button', { onclick: () => write(blank(l.p, { p: HEART, key: slot })) }, 'Have a habit wait for it')))),
      cost !== undefined && (about ? moment(about, cost) : left.length > 0 && h('div', { class: 'on-offer' },
        h('p', {}, `Which moment would you like to know by heart? It takes ${cost} ennui${life.ennui < cost ? `, and you have ${life.ennui}` : ''}.`), h('p', { class: 'note' }, GOOD_FOR), ...front.map(offer), rest.length > 0 && more)),
      keeps && h('p', {}, cost === undefined ? 'At the end of this life you can keep five things. Your head is full.'
        : `${brief ? '' : `At the end of this life you keep ${NUMBERS[places]!} things. `}For every ${NUMBERS[GOES]!} moments that you know by heart it is one more.`),
      keeps && cost !== undefined && h('p', { class: 'goes', role: 'img', 'aria-label': `${n} of ${GOES} for a ${NTH[places + 1]!} thing` }, ...Array.from({ length: GOES }, (_, i) => h('i', { class: i < n && 'done' }))),
      cost !== undefined && left.length === 0 && h('p', { class: 'note' }, 'Nothing has happened yet that is worth it.'),
      brief && h('p', { class: 'note' }, `${most ? `${capital(the(most.id))} comes again in the next life, whatever you keep, since you know ${life.learnt[most.id]!.n > 1 ? 'most of it' : 'something of it'} by heart. That leaves room for one other that you keep something of.` : 'Of the places that do not come in every life, the one that you know most of by heart comes again, whatever you keep, and leaves room for one other that you keep something of.'} The more you keep beyond three, the more there is that will not be as it was.`),
    ].filter((x) => x !== false && x !== undefined));
    return true;
  }
  return { el, draw };
}

/** Where ennui comes from, what it could be for and where it went, for whoever touches the number. */
export function ennuiSheet(game: Game, session: Session, shown: string, goTo: (p: string, want?: string) => void, refresh: () => void, see: (x: Habit) => void, write: (h: HabitDraft) => void, asked?: { say: string; n: number; go(): void }): HTMLElement {
  const box = h('div', {});
  const name = (p: string) => game.pastimes.get(p)!.name;
  const heart = byHeart(game, session, () => { refresh(); main(); }, write);
  const draw = (...body: (HTMLElement | false | undefined)[]) => box.replaceChildren(...body.filter((x) => x !== false && x !== undefined));

  function sayWant({ p, key, at, n, most = n, say, due }: Wanted): HTMLElement {
    const { ennui } = session.life;
    const costs = most > n ? `${n} to ${most} ennui` : `${n} ennui`;
    return h('button', { class: 'wide', onclick: () => goTo(p, key) }, h('span', {}, `${name(p)}: ${say ?? 'there is something'}`),
      // What is only promised is not to be paid for yet.
      h('small', {}, due && at !== undefined ? `${due} Then it takes about ${costs}, and nothing before that.` : `${costs}${ennui < n ? `, and you have ${ennui}` : ''}${due ? `. ${due}` : say ? '' : '. You will be told there what it is'}`));
  }

  /** Where there is some just now, by the page and by what there is to do there, and then what thinking would bring. */
  function justNow(): HTMLElement {
    const { life } = session;
    const chore = (p: string, key: string) => { const { chore: all, say } = game.pastimes.get(p)!.deeds[key]!; return all ?? say.replace(/( ?\{\w+\})+/g, ' …'); };
    const hands = atHand(game, life);
    const [open, ...others] = life.habits.filter((x) => x.on && isOpen(life, x)).reverse();
    const key = (say: string, small: string, go: () => void) => h('button', { class: 'wide', onclick: go }, h('span', {}, say), h('small', {}, small));
    return h('div', { class: 'on-offer' }, h('h3', {}, 'Where there is some just now'),
      ...hands.slice(0, PAGES).map(({ p, keys, asked: called, n }) => key(`${name(p)}: ${listed(keys.map((x) => chore(p, x)))}`, `up to ${n} ennui${called ? ', and it has been asked for' : ''}`, () => goTo(p))),
      hands.length === 0 && h('p', { class: 'note' }, 'There is none just now in anything that a hand could do. There is again as soon as something asks for it.'),
      open && key(`“${nameIn(game, life, open)}”${others.length === 0 ? '' : ` and ${others.length === 1 ? 'one other' : `${others.length} others`}`}`, others.length === 0 ? `${open.done > 0 ? `has done something ${times(open.done)}, and what you wrote it for has not come of it yet` : 'has not done yet what you wrote it for'}. ${PAYS} ennui when it does` : `have not done yet what you wrote them for. ${PAYS} ennui for each that does`, () => see(open)),
      asked && key(`They ask for ${asked.say}`, `${asked.n} ennui in the morning after it`, asked.go),
      !open && life.habits.length > 0 && h('p', { class: 'note' }, `A new habit that you have thought of yourself, and not as the page put it before you, brings ${PAYS} the first time that it does what it is for.`));
  }

  /** All that ennui could be for. Undefined while there is nothing. */
  function wants(): HTMLElement | undefined {
    const { life } = session;
    const all = wanted(life);
    // What somebody saves for comes first, and then what there is to want for the longest.
    const large = all.filter((x) => !x.small).sort((a, b) => Number(!!b.put) - Number(!!a.put) || b.n - a.n);
    const due = large.filter((x) => x.at === undefined);
    const sum = due.reduce((n, x) => n + x.n, 0);
    const [putBy, missing] = [putByIn(game, life), lacks(game, life)];
    const soon = toCome(life);
    if (all.length === 0 && !soon) return undefined;
    return h('div', { class: 'on-offer' }, h('h3', {}, 'What it could be for'),
      ...large.map(sayWant), due.length > 1 && sum > life.ennui && h('p', { class: 'note' }, `Together that is ${sum}, and you have ${life.ennui}.`),
      soon && h('button', { class: 'wide', onclick: () => goTo(soon.p) }, h('span', {}, `${name(soon.p)}: ${soon.say}`), h('small', {}, `still to come, for ${soon.sure ? '' : 'about '}${soon.n} ennui${soon.sure ? ' or more' : ''}. It comes ${soon.when}`)),
      missing > 0 && h('p', { class: 'note' }, `${putBy > life.ennui ? 'You have put by for something, and' : 'For what you are nearest to'} ${missing} ${missing === 1 ? 'is' : 'are'} missing. Until you have that even what is new to you is in the way: ${EAGER} ennui each time that you do something for the first time that a habit could do as well, up to ${NUMBERS[ROW]!} times in a row and then once in a minute. While that counts there is a ring before the word Ennui.`),
      ...all.filter((x) => x.small).map(sayWant));
  }

  /** What there is to do for its own sake. */
  function free(): HTMLElement | false {
    const all = freeOf(session.life);
    return all.length > 0 && h('div', { class: 'on-offer' }, h('h3', {}, 'What takes none, and brings none'), ...all.map(({ p, key, say, more }) => h('button', { class: 'wide', onclick: () => goTo(p, key) }, h('span', {}, `${name(p)}: ${say}`), h('small', {}, more))));
  }

  /** What is missing for something can be had from a habit, and then a hand has its work again. */
  function short(): HTMLElement | false {
    const { life } = session;
    const n = backFor(life);
    return tooDear(life).length > 0 && n > 0 && life.habits.some(givesBack) && h('div', {}, h('h3', {}, 'When a little is missing'),
      h('p', {}, `A habit can give its work back to you. You would be bored by it at once: ${n} ennui.`),
      h('div', { class: 'row' }, h('button', { 'data-key': 'which', onclick: giving }, 'See which')));
  }

  /** From there to all of it, and whoever goes by keys is where they came from, if that is there still. */
  function back() {
    main();
    (box.querySelector<HTMLElement>('[data-key="which"]') ?? box.closest('dialog')?.querySelector<HTMLElement>('.head button'))?.focus();
  }
  function giving() {
    const { life } = session;
    const n = backFor(life);
    const all = life.habits.filter(givesBack).sort((a, b) => b.done - a.done);
    if (n === 0 || all.length === 0) return back();
    const lines = new Map(all.map((x) => [x.id, h('small', { class: 'worth' })]));
    const tell = () => {
      for (const x of all) {
        const v = verdictOf(game, session, x);
        lines.get(x.id)!.textContent = v ? `${numberOf(game, v)} ${sayVerdict(game, life, x, v)}`.trim() : '…';
      }
    };
    draw(h('div', { class: 'on-offer' },
      h('p', {}, `The habit goes, for good, and what it did is yours to do again. That is ${n} ennui. The next one gives half as much or less, until you have been away for an hour.`),
      h('div', { class: 'row' }, h('button', { 'data-key': 'keep', onclick: back }, 'Keep them all')),
      ...all.map((x) => {
        const key = h('button', { class: 'wide', onclick: () => {
          if (key.dataset.sure) {
            session.send({ do: 'forget', id: x.id, back: true });
            refresh();
            return back();
          }
          key.dataset.sure = 'yes';
          key.querySelector('span')!.textContent = `Really take back “${nameIn(game, life, x)}”`;
        } }, h('span', {}, `“${nameIn(game, life, x)}”`), h('small', {}, `has done this ${x.done} times`), lines.get(x.id)!);
        return key;
      })));
    box.closest('dialog')?.scrollTo(0, 0);
    box.querySelector<HTMLElement>('[data-key="keep"]')!.focus();
    tell();
    inFrames(judgeAll(game, session, tell, shown, (x) => lines.has(x.id)), () => [...lines.values()].some((x) => x.isConnected));
  }

  function main() {
    const { life } = session;
    const often = Object.keys(life.tired).filter((id) => { const [p = '', key = ''] = id.split('.'); return !!game.pastimes.get(p)?.deeds[key]; }).map((id) => [id, felt(life, id)] as const).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 4).flatMap(([id, n]) => {
      const [p = '', key = ''] = id.split('.');
      const deed = game.pastimes.get(p)?.deeds[key];
      // Nobody is bored by what they pay for with it.
      const costs = life.pastimes[p] && deed?.costs?.(life.pastimes[p].s, {}, game.look(life, p));
      return deed && !costs?.includes('ennui') ? [h('li', {}, `${capital(deed.chore ?? deed.say.replace(/( ?\{\w+\})+/g, ' …'))}: “${sayTired(n)}”, and ${sayMore(isEmpty(game, life, p, key) ? 0 : boredom(life, n + 1, isAsked(life, p, key, deed.answers), p), !!deed.dull)} more the next time.`)] : [];
    });
    const sated = life.deal.filter((p) => life.pastimes[p] && fedUp(life, p) > 0).map((p) => `the ${name(p)}`);
    const went = inOne(life.spent).map((it) => {
      const { n, what, by, at } = it;
      const { name: as, h: x } = doneBy(game, life, it);
      const called = as.replace(/,$/, '').replace(/^A /, 'a ');
      const who = x ? h('button', { class: 'who-did', onclick: () => see(x) }, called) : called;
      return h('li', {}, `${n} ${what}, `, ...(by === 0 ? [] : ['by ', who, ', ']), `${sayTime(life.now - at)} ago.`);
    });
    const isLarge = wanted(life).some((x) => !x.small) || !!toCome(life);
    const [some, more, keep] = [wants(), heart.draw(), keeping(game, session, () => { refresh(); main(); })];
    draw(
      h('p', {}, 'It is how bored you are of doing by hand what you have done before, and all the money there is.'),
      ...(isLarge ? [some, justNow()] : [justNow(), some]), free(), more && h('div', {}, h('h3', {}, 'What you could know by heart'), heart.el), short(),
      (went.length > 0 || keep) && h('div', {}, h('h3', {}, 'Where it goes, beside habits'), went.length > 0 && h('ul', {}, ...went), keep),
      (!!some || more || went.length > 0 || !!keep) && h('h3', {}, 'Where it comes from'),
      h('p', {}, 'It comes of doing something by hand that you have done before. What is new to you has none in it, and the oftener you do it, the more there is, until your hand goes numb.'),
      h('p', {}, `Doing what nothing has asked for bores you too, but not for ever: there ${idle(life) > 0 ? `${idle(life) === 1 ? 'is' : 'are'} ${idle(life)} ennui left in all of that together` : 'is no ennui left in any of that'}. Each new thing that you meet adds one, and an hour away brings back all of it.`),
      h('p', {}, `Of one page there is only so much at a time, and more again after some minutes.${sated.length > 0 ? ` Just now there is little left in ${listed(sated)}.` : ''}`),
      h('p', {}, `What a habit does bores nobody, but for the first time that a new one does what you have written it for, in your own words: there is nothing so dull as having been right. The same with another word on it has been thought of already. Whoever finds something out by hand that takes a thought has some each time. A night that somebody had asked for is worth more than that.`),
      h('p', {}, 'Being away bores nobody, unless something kept coming up and nobody answered it.'),
      often.length > 0 && h('div', {}, h('h3', {}, 'What you are tired of'), h('ul', {}, ...often)),
      h('p', { class: 'note' }, 'It is what habits are paid with. The more tired you are of a thing, the less it takes never to do it again, and then you begin anew with being tired of it. An hour away wakes a numb hand as well.'));
  }
  main();
  return box;
}
