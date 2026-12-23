import { quoted } from '../core/chronicle.ts';
import { h } from './dom.ts';
import { cut } from './words.ts';

/**
 * What is known only after the page is there has one line from the beginning, and it always fills that line: nothing below it moves when it comes, and no
 * gap stays. `waits` stands there until then.
 */
export function lateLine(waits: string, cls = ''): { el: HTMLElement; tell(say: string): void } {
  const el = h('p', { class: `late-line ${cls}`, role: 'status' }, h('i', {}, waits));
  return { el, tell(say) { el.textContent = quoted(say); } };
}

/** The same for what may be longer than a line: as many whole words as fit, and all of it behind them. `inside` is what is behind them where that is more than the same words. */
export function lateFold(waits: string, cls: string, inside?: HTMLElement): { el: HTMLDetailsElement; tell(say: string, more?: boolean): void } {
  const line = h('span', { role: 'status' });
  const full = inside ?? h('p', {});
  let [text, known, all] = [waits, false, false];
  const el = h('details', { class: `late-fold ${cls}` }, h('summary', { onclick: (e: Event) => { if (!el.classList.contains('opens')) e.preventDefault(); } }, line), full);
  const fit = () => {
    const some = cut(text, (x) => { line.textContent = quoted(x); return line.scrollWidth <= line.clientWidth; });
    line.textContent = quoted(some);
    el.classList.toggle('opens', known && (all || some !== text));
  };
  fit();
  new ResizeObserver(fit).observe(line);
  return { el, tell(say, more = !!inside) {
    [text, known, all] = [say, true, more];
    if (!inside) full.textContent = quoted(say);
    fit();
  } };
}
