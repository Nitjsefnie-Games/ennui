import { h } from './dom.ts';
import { sayLeft } from './ennui.ts';

/** An answer that holds for as long as the life lasts. `then` is what comes of it, as far as anybody can guess. One that is `not` to be had yet can be chosen, and not said. */
export interface Answer { value: string; say: string; then: string; not?: boolean }

/** What there would be left of it for the one that is chosen, by what each of them takes. Where they do not all take the same, nobody can say that before. */
export function sayChosen(all: readonly number[], ennui: number, chosen?: number): string {
  const [least, most] = [Math.min(...all), Math.max(...all)];
  const n = chosen ?? least;
  return chosen === undefined && least !== most ? `It takes ${least} to ${most} ennui, and you have ${ennui}.` : n > ennui ? `It takes ${n} ennui, and you have ${ennui}.` : sayLeft(n, ennui);
}

const COUNT = ['', 'this', 'these two', 'these three', 'these four', 'these five', 'these six'];
/** What the bar says for as long as nothing is chosen: how many answers there are, and how many of them nobody can have seen yet, since they lie `below` it. */
export const sayFirst = (n: number, below = 0): string => n > 1 && below > 0 ? `One of ${COUNT[n] ?? `these ${n}`} first · ${below < n ? `${below} more` : 'all below'} ↓` : `Choose ${n > 1 ? 'one of ' : ''}${COUNT[n] ?? `these ${n}`} first`;

/**
 * The keys for a choice that holds for a life. They come where a moment before there was something to go on with, so a press on one of them only chooses it,
 * however often it is pressed: what says it is a key of its own, below all of them. `picks` hears which one is chosen.
 */
export function forLife(answers: readonly Answer[], looks: string, says: (value: string) => void, quotes = false, picks?: (value: string) => void): HTMLElement[] {
  let chosen: Answer | undefined;
  const say = h('button', { class: 'for-life', disabled: true, 'data-key': 'for-life', onclick: () => { if (chosen) says(chosen.value); } }, sayFirst(answers.length));
  const all = answers.map((x) => {
    const el = h('button', { class: looks, 'aria-pressed': 'false', 'data-key': `is-${x.value}`, onclick: () => {
      chosen = x;
      // Not every press takes the focus along, and its frame would stay on another answer than the one that is chosen.
      el.focus({ preventScroll: true });
      for (const y of all) y.setAttribute('aria-pressed', String(y === el));
      say.disabled = !!x.not;
      picks?.(x.value);
      say.textContent = `So be it: ${quotes ? `“${x.say}.”` : x.say}`;
    } }, h('b', {}, quotes ? `“${x.say}.”` : `${x.say}.`), ' ', h('small', {}, x.then));
    return el;
  });
  // On a sheet that it does not fit on the bar lies over the last of them, and one of which not even the first words are to be seen might as well not be there.
  const counts = () => { if (!chosen) say.textContent = sayFirst(all.length, all.filter((x) => x.firstElementChild!.getBoundingClientRect().bottom > say.getBoundingClientRect().top).length); };
  let sheet: Element | null = null;
  // The sheet is there for whatever comes after it as well.
  const rolled = () => { if (say.isConnected) counts(); else sheet?.removeEventListener('scroll', rolled); };
  const watcher = new ResizeObserver(() => { sheet = say.closest('.sheet') ?? sheet; sheet?.addEventListener('scroll', rolled, { passive: true }); rolled(); });
  for (const x of [...all, say]) watcher.observe(x);
  return [...all, say];
}
