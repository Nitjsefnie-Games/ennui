import type { Game } from '../core/game.ts';
import { backFor, felt, givesBack, tedium } from '../core/habits.ts';
import { GOES, learning, placesIn } from '../core/lives.ts';
import type { Life } from '../core/types.ts';
import { LARGE, wantsOf, type Want } from '../pastimes/wants.ts';
import { h } from './dom.ts';
import type { Session } from './session.ts';
import { inFrames, judgeAll, numberOf, sayVerdict, verdictOf } from './verdict.ts';
import { capital, listed, nameIn, sayTime, sayTired } from './words.ts';

const NTH = ['', '', '', 'third', 'fourth', 'fifth'];
export const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five'];
/** With so much somebody has some to spare, and is told as well where nobody has asked for anything yet. */
const SPARE = 30;

/** What comes of each time that a life is gone through to know it by heart. The last of each eight makes room for one thing more. */
const BY_HEART: readonly ((often: string | undefined) => string)[] = [
  () => 'You begin at the beginning. It was dark, and there was a match. You say that until there is nothing left in it.',
  () => 'The same again, without looking. You leave something out, and only notice because it was the best of it.',
  (often) => (often ? `“${often}.” You say it over to yourself until it is not words any more, only something that a mouth does.` : 'You say your own name over to yourself. It wears off sooner than you had thought.'),
  () => 'You go through everybody who has been here, in the order in which they went. Somebody puts their head round the door, to ask whether they were meant.',
  () => 'Backwards, this time. It makes more sense than you would like.',
  () => 'You get to the end, and cannot say whether you have only just begun. That is said to be how it goes in.',
  () => 'Somebody asks what you are doing. You tell them, from the beginning. They had to see to something.',
  () => 'You could say it in your sleep, and by now you do. There is room for one thing more.',
  () => 'From the beginning. The beginning looks at you as if you had met.',
  () => 'There is a place at which you always go wrong. It has become your favourite.',
  () => 'You say it to the candle. The candle moves its lips.',
  () => 'There are parts by now that you remember, and that have not happened. They are among the better ones.',
  (often) => `Your habits listen at the door. ${often ? `“${often}” says that it was not like that. It was resting at the time.` : 'One of them says that it was not like that. It was resting at the time.'}`,
  () => 'You try not to think of it, to see whether it has stuck. It takes that for an invitation.',
  () => 'It bores you before you have got to it. That saves a great deal of time.',
  () => 'There is nothing left in it that could be forgotten. There is room for a fifth thing, and after that your head is full.',
];

/** Something large that somebody could want, and where. */
export interface Wanted extends Want { p: string }
export const wanted = (life: Life): Wanted[] =>
  life.deal.flatMap((p) => (life.pastimes[p] ? wantsOf(p, life.pastimes[p].s).all.map((x) => ({ ...x, p })) : []));
/** What could be had with what there is, by where it is: whoever has not looked since something was added to it has something to find out. */
export const affordable = (life: Life): string[] =>
  [...wanted(life).filter((x) => !x.small && x.n <= life.ennui).map((x) => `${x.p} ${x.key}`), ...((learning(life) ?? Infinity) <= life.ennui ? [`${placesIn(life)}`] : [])];

/** How much more than usual can be kept of this life, and what the next of it takes. `then` is called after each go. In `brief` for whoever has just read how much is kept. */
export function byHeart(game: Game, session: Session, then: () => void, brief = false): HTMLElement | undefined {
  const { life } = session;
  const [places, cost] = [placesIn(life), learning(life)];
  if (cost === undefined && life.learnt === 0) return undefined;
  const n = life.learnt % GOES;
  const often = life.habits.reduce<Life['habits'][number] | undefined>((a, x) => (x.done > (a?.done ?? 0) ? x : a), undefined);
  return h('div', { class: 'by-heart' },
    h('p', {}, cost === undefined ? 'At the end of this life you can keep five things. Your head is full.'
      : `${brief ? '' : `At the end of this life you keep ${NUMBERS[places]!} things. `}A ${NTH[places + 1]!} has to be learnt by heart: you go through this life from the beginning, eight times over, until there is nothing left in it.`),
    cost !== undefined && h('div', { class: 'row' },
      h('button', { class: 'main', 'data-key': 'learn', disabled: life.ennui < cost, onclick: () => { if (session.send({ do: 'learn' })) then(); } }, `Go through it (${cost} ennui)`),
      h('span', { class: 'goes', role: 'img', 'aria-label': `${n} of ${GOES} times` }, ...Array.from({ length: GOES }, (_, i) => h('i', { class: i < n && 'done' })))),
    // Below the key, so that it stays where the finger is.
    life.learnt > 0 && h('p', { class: 'learnt', role: 'status' }, BY_HEART[life.learnt - 1]!(often && nameIn(game, life, often))),
    h('p', { class: 'note' }, 'It does not go unnoticed. The more you keep beyond three, the more there is in the next life that will not be as it was.'));
}

/** Where ennui comes from, what it could be for and where it went, for whoever touches the number. */
export function ennuiSheet(game: Game, session: Session, shown: string, goTo: (p: string) => void, refresh: () => void): HTMLElement {
  const box = h('div', {});
  const name = (p: string) => game.pastimes.get(p)!.name;
  const draw = (...body: (HTMLElement | false | undefined)[]) => box.replaceChildren(...body.filter((x) => x !== false && x !== undefined));

  function sayWant({ p, n, most = n, say }: Wanted): HTMLElement {
    const { ennui } = session.life;
    const costs = most > n ? `${n} to ${most} ennui` : `${n} ennui`;
    return h('button', { class: 'wide', onclick: () => goTo(p) }, h('span', {}, `${name(p)}: ${say ?? 'there is something'}`),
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
    const missing = [...wanted(life).filter((x) => !x.small).map((x) => x.n), learning(life) ?? 0].filter((x) => x > life.ennui);
    return missing.length > 0 && n > 0 && life.habits.some(givesBack) && h('div', {}, h('h3', {}, 'When a little is missing'),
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
        lines.get(x.id)!.textContent = v ? `${numberOf(v)} ${sayVerdict(game, life, x, v)}`.trim() : '…';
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
    const often = Object.keys(life.tired).map((id) => [id, felt(life, id)] as const).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 4).flatMap(([id, n]) => {
      const [p = '', key = ''] = id.split('.');
      const deed = game.pastimes.get(p)?.deeds[key];
      // Nobody is bored by what they pay for with it.
      const costs = life.pastimes[p] && deed?.costs?.(life.pastimes[p].s, {}, game.look(life, p));
      return deed && !costs?.includes('ennui') ? [h('li', {}, `${capital(deed.chore ?? deed.say.replace(/( ?\{\w+\})+/g, ' …'))}: “${sayTired(n)}”, and ${tedium(n + 1)} more the next time${deed.dull ? ', unless there is something new in it' : ''}.`)] : [];
    });
    const went = life.spent.toReversed().map(({ n, what, by, at }) => {
      const x = life.habits.find((y) => y.id === by);
      return h('li', {}, `${n} ${what}${by === 0 ? '' : `, by ${x ? `“${nameIn(game, life, x)}”` : 'a habit since forgotten'}`}, ${sayTime(life.now - at)} ago.`);
    });
    const [some, heart] = [wants(), byHeart(game, session, () => { refresh(); main(); (box.querySelector<HTMLElement>('[data-key="learn"]:enabled') ?? box.closest('dialog')?.querySelector<HTMLElement>('.head button'))?.focus(); })];
    draw(
      some, heart && h('div', {}, h('h3', {}, 'What you will remember'), heart), short(),
      (!!some || !!heart) && h('h3', {}, 'Where it comes from'),
      h('p', {}, 'It comes of doing something by hand that you have done before. What is new to you has none in it, and the oftener you do it, the more there is, until your hand goes numb.'),
      h('p', {}, 'What a habit does bores nobody. Nor does being away, unless something kept coming up and nobody answered it.'),
      often.length > 0 && h('div', {}, h('h3', {}, 'What you are tired of'), h('ul', {}, ...often)),
      went.length > 0 && h('div', {}, h('h3', {}, 'Where it went, beside habits'), h('ul', {}, ...went)),
      h('p', { class: 'note' }, 'It is what habits are paid with. The more tired you are of a thing, the less it takes never to do it again, and then you begin anew with being tired of it. An hour away wakes a numb hand as well.'));
  }
  main();
  return box;
}
