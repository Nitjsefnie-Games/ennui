import { h } from '../../ui/dom.ts';
import type { Host } from '../../ui/view.ts';
import { ending, MOST, PARTS, rest, share, WATCHED, whole } from './end.ts';
import type { Ember } from './rules.ts';

/** What the button to it says, or nothing where there is nothing to watch. */
export function called(s: Ember, ennui: number): string {
  const { put, told } = s.end;
  return !ending(s) ? '' : told >= PARTS ? 'The next candle' : told > 0 ? 'The rest of the candle' : put ? `The candle: ${Math.min(ennui, whole(s))} of ${whole(s)}` : 'How a candle ends';
}
/** What waits for whoever has begun with it or said that they will. */
export function owing(s: Ember): string {
  if (!ending(s) || !s.end.put) return '';
  return s.end.told >= PARTS ? 'You have watched a candle to its end, and have not poured the next one yet.'
    : s.end.told > 0 ? `The candle that you were watching stands as low as you left it. The rest of it takes ${rest(s)} ennui.` : `There is a scratch in the candle, and you have said that you will watch it down. It takes ${whole(s)} ennui.`;
}

/** What a night has made of it, for whoever poured it on the evening before or has said that they will watch. */
export function overnight(s: Ember, since: number): string | undefined {
  if (owing(s)) return owing(s);
  if (s.kind === '' || s.end.at < since) return undefined;
  switch (s.kind) {
    case 'two': return `It was the first night for the candle with two wicks. ${!s.lit ? 'Neither of them is burning.' : s.two!.lit ? 'Both of them are burning.' : 'One of them is burning, and nobody has lit the other at it.'}`;
    case 'bees': return `It was the first night for the beeswax. ${s.calm < 20 ? 'Somebody has only just done something to it again.' : 'Nobody has done anything to it for a while, and it shows.'}`;
    case 'thick': return 'It was the first night for the thick candle. It has eaten whatever there was, and is looking at the dish.';
    default: return 'It was the first night for the new candle. It was very like the last one for the old.';
  }
}

/** What is known beforehand of each kind. */
const GUESSES: readonly { what: string; say: string; then: string }[] = [
  { what: 'two', say: 'One with two wicks', then: 'When one goes out the other burns on, so it is hardly ever dark. With both it is brighter than this one was. With one it is a good deal darker, until somebody lights one at the other. It eats for two, and in your hand it breathes for two.' },
  { what: 'bees', say: 'One of beeswax', then: 'It hardly smokes, and takes so little tallow that what they send may be too much. At a sigh it lies flat, and gets up again. The longer nobody touches it, the brighter it gets, and a hand held round it counts as touching.' },
  { what: 'thick', say: 'A thick one', then: 'Once it burns well it is very bright, and no draught puts it out. It smokes early, takes all the tallow there is, and melts as it burns. Cold tallow sets it again. A wick cut to below the puddle goes under, and is a long time about burning again.' },
  { what: 'same', say: 'The same again', then: 'It burns as this one did. Nobody will notice but you.' },
];

/** Somebody sits there and does nothing. The candle over it is drawn by the page, as low as it has got. */
export function vigil(host: Host, close: () => void): { el: HTMLElement; update(s: Ember, ennui: number): void; focus(): void } {
  const words = h('div', { class: 'told', role: 'status' });
  const answers = h('div', { class: 'answers' });
  const el = h('section', { class: 'vigil', 'data-still': true, 'aria-label': 'How a candle ends', hidden: true }, words, answers);
  let said = '';
  /** Somebody has sat in the dark for long enough. */
  let next = false;
  const up = (say: string) => h('button', { class: 'up', onclick: close }, say);
  const on = () => host.deed('watch', { what: 'end' });
  const state = () => host.life().pastimes.ember!.s as Ember;

  function saying(s: Ember, ennui: number): [string, string[], HTMLElement[]] {
    const { told, put } = s.end;
    if (told === 0) {
      const all = whole(s);
      const enough = ennui >= all;
      return [s.lit ? 'It is burning, as it does.' : 'It is out just now. Somebody will light it. Somebody always does.', [
        `To sit there until it is dark takes as much ennui as there is candle: ${put ? `${all}, from the scratch down` : `${all} just now, less when the tallow is low, and never more than ${MOST}`}. Then you pour the next one, and say what kind it is going to be, for as long as this life lasts.`,
        put ? 'What is poured on above the scratch does not count. No habit spends what is put by for it, and it does not run out.' : 'Whoever means to can scratch a mark in it where it stands. What is poured on after that does not count, and no habit spends what is put by for it. Nothing comes of saying nothing.',
      ], [
        ...(enough || put ? [h('button', { class: 'sit', 'aria-disabled': String(!enough), onclick: () => (enough ? on() : host.hinder(`It takes ${all} ennui to watch all of it, and there is less than that.`)) }, enough ? `Sit down and do nothing (${all} ennui)` : `You are not bored enough (${all} ennui)`)] : []),
        put ? h('button', { onclick: () => host.deed('rub', { what: 'end' }) }, 'Rub the mark out') : !enough && h('button', { class: 'sit', onclick: () => host.deed('scratch', { what: 'end' }) }, `Scratch a mark in it, at ${all}`),
        up('Not now'),
      ].filter((x) => x !== false)];
    }
    const { left: how, say, yes } = WATCHED[told - 1]!;
    if (told < PARTS) {
      next = false;
      const takes = share(s);
      const enough = ennui >= takes;
      return [how, [say], [h('button', { class: 'sit', 'aria-disabled': String(!enough), onclick: () => (enough ? on() : host.hinder(`The next of it takes ${takes} ennui.`)) }, enough ? yes : 'You are not bored enough for the rest'), up('Get up for a moment')]];
    }
    if (!next) return [how, [say], [h('button', { class: 'sit', onclick: () => { next = true; update(state(), 0); focus(); } }, yes), up('Get up for a moment')]];
    return ['It is dark. There is no hurry.', ['What kind of candle is it going to be? Your habits will go on doing what they have always done, and for most kinds that is not quite right any more.'],
      [...GUESSES.map(({ what, say: name, then }) => h('button', { class: 'kind', onclick: () => { host.deed('pour', { what }); close(); } }, h('b', {}, `${name}.`), ' ', h('small', {}, then))), up('Sit in the dark a little longer')]];
  }

  function update(s: Ember, ennui: number) {
    const [how, lines, buttons] = saying(s, ennui);
    el.classList.toggle('sat', s.end.told > 0);
    el.classList.toggle('asks', next && s.end.told >= PARTS);
    const print = [how, ...lines, ...buttons.map((x) => `${x.textContent}${x.getAttribute('aria-disabled')}`)].join();
    if (print === said) return;
    said = print;
    const had = answers.contains(document.activeElement);
    words.replaceChildren(h('p', { class: 'left-of-it' }, how), ...lines.map((x) => h('p', {}, x)));
    answers.replaceChildren(...buttons);
    el.scrollTop = 0;
    if (had) focus();
  }
  function focus() { answers.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); }
  return { el, update, focus };
}
