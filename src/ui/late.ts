import { quoted } from '../core/chronicle.ts';
import { h, isBelow, reword } from './dom.ts';
import { cut } from './words.ts';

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
 * What is known only after the page is there has its room from the beginning: nothing below it moves when it comes. `waits` stands there until then. It is a line for what may be longer than a line: as many whole words as fit, and all of them once it is opened. `inside` is what else there is behind it. One of the class `two` has
 * room for two lines from the beginning: for a name of the player's own, which is read whole, and what there is to say of it.
 * One of the class `all` says all of it, however long, since there is a number in it, but only while it is still below what the screen shows: whoever is reading there loses the line that they are at. In sight it keeps to its room, and opens.
 */
export function lateFold(waits: string, cls: string, inside?: HTMLElement): { el: HTMLDetailsElement; tell(say: string, more?: boolean): void } {
  const line = h('span', { class: 'cut', role: 'status' });
  const door = lateDoor(cls, line, inside ?? h('div', {}));
  let [text, known, all, mayGrow] = [waits, false, false, false];
  const cutTo = () => cut(text, (x) => { reword(line, quoted(x)); return line.scrollWidth <= line.clientWidth && line.scrollHeight <= line.clientHeight + 1; });
  const fit = () => {
    door.el.classList.remove('more', 'whole');
    let some = cutTo();
    // A very long name is worth a third line: what tells it from the others may be its last word. One that `grows` has it for whatever it says.
    if (door.el.classList.contains('two') && some !== text && (some.length <= text.lastIndexOf('”') + 1 || door.el.classList.contains('grows'))) {
      door.el.classList.add('more');
      some = cutTo();
    }
    const whole = door.el.open || (mayGrow && some !== text);
    if (whole) some = text;
    door.el.classList.toggle('whole', whole);
    reword(line, quoted(door.el.open ? text : some));
    door.opens(known && (all || some !== text));
  };
  fit();
  new ResizeObserver(fit).observe(line);
  door.el.addEventListener('toggle', fit);
  return { el: door.el, tell(say, more = !!inside) {
    if (known && say === text && more === all) return;
    // It may have been told more than once, and what has grown stays so.
    mayGrow ||= door.el.classList.contains('all') && isBelow(door.el);
    [text, known, all] = [say, true, more];
    fit();
  } };
}
