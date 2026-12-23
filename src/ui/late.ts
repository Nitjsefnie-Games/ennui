import { quoted } from '../core/chronicle.ts';
import { h } from './dom.ts';
import { cut } from './words.ts';

/**
 * What is known only after the page is there has one line from the beginning, and it always fills that line: nothing below it moves when it comes, and no
 * gap stays. `waits` stands there until then.
 */
export function lateLine(waits: string): { el: HTMLElement; tell(...say: (string | HTMLElement)[]): void } {
  const el = h('p', { class: 'late-line', role: 'status' }, h('i', {}, waits));
  return { el, tell(...say) { el.replaceChildren(...say.map((x) => (typeof x === 'string' ? quoted(x) : x))); } };
}

/** Something that opens, once there is anything behind it. That it does takes no room, and so nothing moves by it. */
export function lateDoor(cls: string, front: HTMLElement, behind: HTMLElement): { el: HTMLDetailsElement; opens(yes: boolean): void } {
  const summary = h('summary', { tabindex: -1, onclick: (e: Event) => { if (!el.classList.contains('opens')) e.preventDefault(); } }, front);
  const el = h('details', { class: `late-door ${cls}` }, summary, behind);
  return { el, opens(yes) {
    // What has been opened can be closed.
    el.classList.toggle('opens', yes || el.open);
    summary.tabIndex = yes || el.open ? 0 : -1;
  } };
}

/**
 * A line for what may be longer than a line: as many whole words as fit, and all of it behind them. `inside` is what is behind them where that is more than the same words. One of the class `two` has
 * room for two lines from the beginning: for a name of the player's own, which is read whole, and what there is to say of it. With `plain` it has no name in it.
 */
export function lateFold(waits: string, cls: string, inside?: HTMLElement): { el: HTMLDetailsElement; tell(say: string, more?: boolean): void } {
  const line = h('span', { class: 'cut', role: 'status' });
  const full = inside ?? h('p', {});
  const door = lateDoor(cls, line, full);
  let [text, known, all] = [waits, false, false];
  const cutTo = () => cut(text, (x) => { line.textContent = quoted(x); return line.scrollWidth <= line.clientWidth && line.scrollHeight <= line.clientHeight + 1; });
  const fit = () => {
    door.el.classList.remove('more');
    let some = cutTo();
    // A very long name is worth a third line: what tells it from the others may be its last word.
    if (door.el.classList.contains('two') && !door.el.classList.contains('plain') && some !== text && some.length <= text.lastIndexOf('”') + 1) {
      door.el.classList.add('more');
      some = cutTo();
    }
    line.textContent = quoted(some);
    door.opens(known && (all || some !== text));
  };
  fit();
  new ResizeObserver(fit).observe(line);
  return { el: door.el, tell(say, more = !!inside) {
    if (known && say === text && more === all) return;
    [text, known, all] = [say, true, more];
    if (!inside) full.textContent = quoted(say);
    fit();
  } };
}
