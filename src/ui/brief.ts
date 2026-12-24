import { h } from './dom.ts';

/** A text that stands over what somebody is at work on, in so few lines that both are in sight, with one press for all of it and for what else there is (`rest`). Whoever has pressed that has all of whatever is said there after it. */
export function brief(said: HTMLElement, rest?: HTMLElement): HTMLElement {
  const key = h('button', { class: 'who-did', hidden: true, 'aria-expanded': 'false', onclick: () => { const all = el.classList.toggle('all'); key.textContent = all ? 'less' : 'more'; key.setAttribute('aria-expanded', String(all)); } }, 'more');
  const el = h('div', { class: 'in-brief' }, said, rest, key);
  const fit = () => {
    if (el.classList.contains('all')) return;
    // The key takes room from the last line, and so it is asked without it whether there is too much.
    key.hidden = true;
    key.hidden = said.scrollHeight <= said.clientHeight + 2 && !rest?.textContent;
  };
  for (const x of [said, rest]) if (x) new MutationObserver(fit).observe(x, { childList: true, characterData: true, subtree: true });
  new ResizeObserver(fit).observe(said);
  return el;
}
