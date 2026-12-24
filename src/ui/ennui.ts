import type { Game } from '../core/game.ts';
import { backFor, boredom, felt, givesBack, idle, isAsked } from '../core/habits.ts';
import { sayTale } from '../core/chronicle.ts';
import { GOES, gone, goneThrough, learning, memoryOf, mostGone, placesIn } from '../core/lives.ts';
import type { DeedSpec, DoCard, Habit, Life } from '../core/types.ts';
import { LARGE, wantsOf, type Want } from '../pastimes/wants.ts';
import { h } from './dom.ts';
import type { Session } from './session.ts';
import { inFrames, judgeAll, numberOf, sayVerdict, verdictOf } from './verdict.ts';
import { inOne, keeping } from './took.ts';
import { introduced } from './why.ts';
import { capital, listed, nameIn, sayTime, sayTired } from './words.ts';

const NTH = ['', '', '', 'third', 'fourth', 'fifth'];
export const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five'];
/** With so much somebody has some to spare, and is told as well where nobody has asked for anything yet. */
const SPARE = 30;

/** What somebody does with a memory to know it by heart, before it and after it, one after the other. The last of each four makes room for one thing more. */
const BY_HEART: readonly (readonly [before: string, after: string])[] = [
  ['You begin with this:', 'You say it until there is nothing left in it but the words.'],
  ['This one without looking:', 'You leave something out, and only notice because it was the best of it.'],
  ['', 'Somebody asks what you are doing. You tell them, from the beginning. They had to see to something.'],
  ['And then this:', 'You could say it in your sleep, and by now you do. There is room for one thing more.'],
  ['', 'There is one word in it at which you always go wrong. It has become your favourite.'],
  ['You say it to the candle:', 'The candle moves its lips.'],
  ['', 'By the end of it you are bored before you have begun. That saves a great deal of time.'],
  ['The last of it:', 'There is nothing left in it that could be forgotten. There is room for a fifth thing, and after that your head is full.'],
];

/** Whether a deed with nothing to choose has no ennui left in it as things stand. Of any other that depends on what is chosen. */
export function isEmpty({ pastimes, look }: Pick<Game, 'pastimes' | 'look'>, life: Life, p: string, key: string): boolean {
  const deed = pastimes.get(p)?.deeds[key];
  return !!life.pastimes[p] && !deed?.slots && deed?.dull?.(life.pastimes[p].s, {}, look(life, p)) === false;
}
/** How a hand feels about doing this once more, and that there is nothing in it where nothing has asked for it, or where it is `empty`. */
export function sayFelt(life: Life, p: string, key: string, { answers }: Pick<DeedSpec<unknown>, 'answers'>, empty = false): string {
  if (empty) return 'nothing in it';
  const n = felt(life, `${p}.${key}`);
  return n > 0 && boredom(life, n + 1, isAsked(life, p, key, answers)) === 0 ? 'nobody asked' : sayTired(n);
}

/** What there is in it the next time. Where there can be nothing in it as well, it is no more than that. */
const sayMore = (n: number, most: boolean): string => (n === 0 ? 'nothing' : most ? `at most ${n}` : String(n));

/** Something large that somebody could want, and where. */
export interface Wanted extends Want { p: string }
export const wanted = (life: Life): Wanted[] =>
  life.deal.flatMap((p) => (life.pastimes[p] ? wantsOf(p, life.pastimes[p].s).all.map((x) => ({ ...x, p })) : []));
/** What is still too dear, by how much it takes. Another go counts only where there is something to go through. */
export const tooDear = (life: Life, pastimes: Game['pastimes']): number[] =>
  [...wanted(life).filter((x) => !x.small).map((x) => x.n), ...(life.deal.some((p) => memoryOf(life, p, pastimes)) ? [learning(life) ?? 0] : [])].filter((n) => n > life.ennui);
/** What could be had with what there is, by where it is: whoever has not looked since something was added to it has something to find out. */
export const affordable = (life: Life, pastimes: Game['pastimes']): string[] =>
  [...wanted(life).filter((x) => !x.small && x.n <= life.ennui).map((x) => `${x.p} ${x.key}`), ...((learning(life) ?? Infinity) <= life.ennui ? life.deal.filter((p) => memoryOf(life, p, pastimes)).map((p) => `${p} ${life.learnt[p]?.n ?? 0}`) : [])];

/** With so much ennui somebody has far more than anything takes. */
const PLENTY = 100;
/** Less than this nobody is asked about, however little there is. */
const CHEAP = 10;
/** Whether it takes so much of what there is that it is said before it is paid for: more than half of it, or a hundred. */
export const isDear = (n: number, ennui: number): boolean => n >= PLENTY || (n >= CHEAP && 2 * n > ennui);
export const sayLeft = (n: number, ennui: number): string => `You have ${ennui}, and ${ennui - n === 0 ? 'none' : ennui - n} would be left.`;
/** What a hand is about to pay, and what for, where that is dear. What is paid for bit by bit is told of when it is begun, all of it, and not again by whoever goes on. */
export function dearly(game: Pick<Game, 'pastimes' | 'step' | 'look'>, life: Life, card: DoCard): { n: number; what: string } | undefined {
  const { p, key, args } = card;
  const costs = game.pastimes.get(p)?.deeds[key]?.costs?.(life.pastimes[p]?.s, args, game.look(life, p));
  if (!costs) return undefined;
  // Whether it takes anything is what somebody is about to find out, and nobody tells them.
  const [, most, unless] = /^(\d+) ennui(, unless .*)$/.exec(costs) ?? [];
  if (unless !== undefined) return isDear(Number(most), life.ennui) ? { n: Number(most), what: unless } : undefined;
  const last = (x: Life) => x.spent.findLast((y) => y.by === 0);
  const next = game.step(life, { do: 'deed', ...card });
  const [was, paid] = [last(life), last(next)];
  if (!paid || paid === was || paid.at !== life.now || paid.what === was?.what) return undefined;
  const wants = (x: Life) => wantsOf(p, x.pastimes[p]!.s).all.filter((y) => !y.small);
  const whole = wants(life).find((x) => wants(next).some((y) => y.key === x.key && x.n - y.n === paid.n))?.n;
  const n = whole ?? paid.n;
  return isDear(n, life.ennui) ? { n, what: ` ${paid.what}${n > paid.n ? `, ${paid.n} of it now and the rest bit by bit` : ''}` } : undefined;
}
/** What there is worth having, for whoever has plenty and has not asked: once of something large, and once of what is learnt by heart. `key` is what is remembered of having said it. */
export function plenty(game: Game, { life, said }: Pick<Session, 'life' | 'said'>): { key: string; text: string } | undefined {
  if (life.ennui < PLENTY) return undefined;
  const [want, cost] = [wanted(life).find((x) => !x.small && x.say === undefined && x.n <= life.ennui), learning(life)];
  if (want && !said.plenty) return { key: 'plenty', text: `You have ${life.ennui} ennui, which is more than anybody needs. In the ${game.pastimes.get(want.p)!.name} there is something that takes ${want.n} of it.` };
  if (cost !== undefined && gone(life) === 0 && !said.heart && life.deal.some((p) => memoryOf(life, p, game.pastimes)))
    return { key: 'heart', text: `You have ${life.ennui} ennui, which is more than anybody needs. For ${cost} at a time this life can be learnt by heart, and when it ends you keep ${NUMBERS[placesIn(life) + 1]!} things of it and not ${NUMBERS[placesIn(life)]!}.` };
  return undefined;
}

/**
 * How much more than usual can be kept of this life, and what there is to go through for that. It stays the same element, and is laid out anew by `draw`, which says whether there is anything to be said. `then` is
 * called after each go. In `brief` for whoever has just read how much is kept.
 */
export function byHeart(game: Game, session: Session, then: () => void, brief = false): { el: HTMLElement; draw(): boolean } {
  const el = h('div', { class: 'by-heart' });
  const list = [...game.pastimes.values()].filter((p) => p.no > 0);
  /** What has just been gone through, in between what was made of it. */
  let said: HTMLElement | undefined;
  /** What somebody is about to go through, and is told first what that comes to. */
  let about: string | undefined;
  const the = (p: string) => `the ${game.pastimes.get(p)!.name}`;

  function go(p: string) {
    const { life } = session;
    const [tale, words] = [memoryOf(life, p, game.pastimes), BY_HEART[gone(life)]!];
    if (!tale || !session.send({ do: 'learn', p })) return;
    about = undefined;
    said = h('div', { class: 'learnt', role: 'status', tabindex: '-1' }, words[0] !== '' && h('p', { class: 'note' }, words[0]), h('p', {}, introduced(tale, sayTale(tale, game.pastimes))), h('p', { class: 'note' }, words[1]));
    draw();
    then();
    said.focus({ preventScroll: true });
    said.scrollIntoView({ block: 'nearest' });
  }

  /** What is dear is asked about first, and whoever only wanted to look has looked. */
  function choose(p: string | undefined) {
    const { life } = session;
    if (p !== undefined && !isDear(learning(life)!, life.ennui)) return go(p);
    const was = about;
    about = p;
    draw();
    const key = el.querySelector<HTMLElement>(p === undefined ? `[data-learn="${was}"]` : '[data-key="through"]');
    key?.focus({ preventScroll: true });
    key?.scrollIntoView({ block: 'nearest' });
  }
  function asks(p: string, cost: number, n: number, places: number): HTMLElement {
    const { ennui } = session.life;
    return h('div', { class: 'sure' },
      h('p', {}, `For ${cost} ennui you go through something that has happened in ${the(p)}, and can read it here. That is ${n + 1 === GOES ? 'the last' : `the ${['first', 'second', 'third'][n]!}`} of ${NUMBERS[GOES]} times. ${n + 1 === GOES ? 'After it' : 'After the last of them'} you can keep a ${NTH[places + 1]!} thing when this life ends, and not before.`),
      h('p', {}, sayLeft(cost, ennui)),
      h('div', { class: 'row' }, h('button', { class: 'main', 'data-key': 'through', onclick: () => go(p) }, `Go through it (${cost} ennui)`), h('button', { onclick: () => choose(undefined) }, 'Not now')));
  }

  function draw(): boolean {
    const { life } = session;
    const [places, cost, open] = [placesIn(life), learning(life), life.deal.filter((p) => life.pastimes[p])];
    if (cost === undefined && gone(life) === 0) return false;
    const [n, most] = [gone(life) % GOES, mostGone(list, life)];
    const all = cost === undefined ? [] : open.flatMap((p) => { const tale = memoryOf(life, p, game.pastimes); return tale ? [{ p, tale }] : []; });
    const empty = open.filter((p) => !all.some((x) => x.p === p));
    /** What it would change to go through this one. */
    const changes = (p: string) => mostGone(list, { learnt: goneThrough(life, p) })?.id !== most?.id;
    if (!all.some((x) => x.p === about) || life.ennui < cost!) about = undefined;
    el.replaceChildren(...[
      h('p', {}, cost === undefined ? 'At the end of this life you can keep five things. Your head is full.'
        : `${brief ? '' : `At the end of this life you keep ${NUMBERS[places]!} things. `}A ${NTH[places + 1]!} has to be learnt by heart: ${NUMBERS[GOES]} times you go through something that has happened in this life, until there is nothing left in it.`),
      cost !== undefined && h('p', { class: 'goes', role: 'img', 'aria-label': `${n} of ${GOES} times` }, ...Array.from({ length: GOES }, (_, i) => h('i', { class: i < n && 'done' }))),
      said,
      about !== undefined ? asks(about, cost!, n, places) : all.length > 0 && h('div', { class: 'on-offer' }, h('p', {}, life.ennui < cost! ? `It takes ${cost} ennui each time, and you have ${life.ennui}.` : `What do you go through? It takes ${cost} ennui.`),
        ...all.map(({ p, tale }) => h('button', { class: 'wide', 'data-learn': p, disabled: life.ennui < cost!, onclick: () => choose(p) }, h('span', {}, `Something in ${the(p)}`),
          h('small', {}, `from ${sayTime(life.now - tale.at)} ago${changes(p) ? `. ${capital(the(p))} would come again` : ''}`)))),
      cost !== undefined && empty.length > 0 && h('p', { class: 'note' }, `In ${listed(empty.map(the))} nothing has happened${gone(life) > 0 ? ' since' : ''} that is worth it.`),
      h('p', { class: 'note' }, `${most ? `${capital(the(most.id))} comes again in the next life, whatever you keep, since you have gone through it${life.learnt[most.id]!.n > 1 ? ' most' : ''}. That leaves room for one other that you keep something of.` : 'Of the places that do not come in every life, the one that you go through most comes again, whatever you keep, and leaves room for one other that you keep something of.'} The more you keep beyond three, the more there is that will not be as it was.`),
    ].filter((x) => x !== false && x !== undefined));
    return true;
  }
  return { el, draw };
}

/** Where ennui comes from, what it could be for and where it went, for whoever touches the number. */
export function ennuiSheet(game: Game, session: Session, shown: string, goTo: (p: string, want: string) => void, refresh: () => void, see: (x: Habit) => void): HTMLElement {
  const box = h('div', {});
  const name = (p: string) => game.pastimes.get(p)!.name;
  const heart = byHeart(game, session, () => { refresh(); main(); });
  const draw = (...body: (HTMLElement | false | undefined)[]) => box.replaceChildren(...body.filter((x) => x !== false && x !== undefined));

  function sayWant({ p, key, n, most = n, say }: Wanted): HTMLElement {
    const { ennui } = session.life;
    const costs = most > n ? `${n} to ${most} ennui` : `${n} ennui`;
    return h('button', { class: 'wide', onclick: () => goTo(p, key) }, h('span', {}, `${name(p)}: ${say ?? 'there is something'}`),
      h('small', {}, `${costs}${ennui < n ? `, and you have ${ennui}` : ''}${say ? '' : '. You will be told there what it is'}`));
  }

  /** All that ennui could be for. Undefined while there is nothing. */
  function wants(): HTMLElement | undefined {
    const { life } = session;
    const all = wanted(life);
    const large = all.filter((x) => !x.small);
    const sum = large.reduce((n, x) => n + x.n, 0);
    const soon = life.ennui < SPARE ? [] : life.deal.filter((p) => life.pastimes[p] && wantsOf(p, life.pastimes[p].s).soon).map((p) => `the ${name(p)}`);
    if (all.length + soon.length === 0) return undefined;
    return h('div', { class: 'on-offer' }, h('h3', {}, 'What it could be for'),
      ...large.map(sayWant), large.length > 1 && sum > life.ennui && h('p', { class: 'note' }, `Together that is ${sum}, and you have ${life.ennui}.`),
      ...all.filter((x) => x.small).map(sayWant),
      soon.length > 0 && h('p', { class: 'note' }, `In ${listed(soon)} nobody has asked for anything large yet. They will. It takes between ${LARGE[0]} and ${LARGE[1]}.`));
  }

  /** What is missing for something can be had from a habit, and then a hand has its work again. */
  function short(): HTMLElement | false {
    const { life } = session;
    const n = backFor(life);
    return tooDear(life, game.pastimes).length > 0 && n > 0 && life.habits.some(givesBack) && h('div', {}, h('h3', {}, 'When a little is missing'),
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
    inFrames(judgeAll(game, session, tell, shown), () => [...lines.values()].some((x) => x.isConnected));
  }

  function main() {
    const { life } = session;
    const often = Object.keys(life.tired).filter((id) => { const [p = '', key = ''] = id.split('.'); return !!game.pastimes.get(p)?.deeds[key]; }).map((id) => [id, felt(life, id)] as const).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 4).flatMap(([id, n]) => {
      const [p = '', key = ''] = id.split('.');
      const deed = game.pastimes.get(p)?.deeds[key];
      // Nobody is bored by what they pay for with it.
      const costs = life.pastimes[p] && deed?.costs?.(life.pastimes[p].s, {}, game.look(life, p));
      return deed && !costs?.includes('ennui') ? [h('li', {}, `${capital(deed.chore ?? deed.say.replace(/( ?\{\w+\})+/g, ' …'))}: “${sayTired(n)}”, and ${sayMore(isEmpty(game, life, p, key) ? 0 : boredom(life, n + 1, isAsked(life, p, key, deed.answers)), !!deed.dull)} more the next time.`)] : [];
    });
    const went = inOne(life.spent).map(({ n, what, by, at }) => {
      const x = life.habits.find((y) => y.id === by);
      const who = x ? h('button', { class: 'who-did', onclick: () => see(x) }, `“${nameIn(game, life, x)}”`) : 'a habit since forgotten';
      return h('li', {}, `${n} ${what}, `, ...(by === 0 ? [] : ['by ', who, ', ']), `${sayTime(life.now - at)} ago.`);
    });
    const [some, more, keep] = [wants(), heart.draw(), keeping(game, session, () => { refresh(); main(); })];
    draw(
      some, more && h('div', {}, h('h3', {}, 'What you will remember'), heart.el), short(),
      (went.length > 0 || keep) && h('div', {}, h('h3', {}, 'Where it goes, beside habits'), went.length > 0 && h('ul', {}, ...went), keep),
      (!!some || more || went.length > 0 || !!keep) && h('h3', {}, 'Where it comes from'),
      h('p', {}, 'It comes of doing something by hand that you have done before. What is new to you has none in it, and the oftener you do it, the more there is, until your hand goes numb.'),
      h('p', {}, `Where nothing has asked for it there is little ennui in it, whatever it is and whatever you do in turn: ${idle(life) > 0 ? `${idle(life)} more ennui in all, for now` : 'none, for now'}. What is new to you brings some of that back, and an hour away all of it.`),
      h('p', {}, 'What a habit does bores nobody. Nor does being away, unless something kept coming up and nobody answered it.'),
      often.length > 0 && h('div', {}, h('h3', {}, 'What you are tired of'), h('ul', {}, ...often)),
      h('p', { class: 'note' }, 'It is what habits are paid with. The more tired you are of a thing, the less it takes never to do it again, and then you begin anew with being tired of it. An hour away wakes a numb hand as well.'));
  }
  main();
  return box;
}
