import { h } from './dom.ts';

/** A list that shows all of what is chosen in it, in as many lines as that takes: a list by itself cuts it off where its arrow is. The list lies over the words, unseen, and is what is pressed. */
export function whole(list: HTMLSelectElement): HTMLElement {
  const said = h('span', { 'aria-hidden': 'true' });
  const tell = () => { said.textContent = list.selectedOptions[0]?.textContent ?? ''; };
  list.addEventListener('change', tell);
  tell();
  return h('span', { class: 'in-full' }, said, list);
}
