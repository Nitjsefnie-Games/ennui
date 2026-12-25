import { quoted } from '../core/chronicle.ts';

type Child = Node | string | false | undefined;

/** Makes an element. Props starting with "on" are listeners, the rest attributes; false and undefined are left out. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  el.append(...children.filter((c): c is Node | string => c !== false && c !== undefined).map((c) => (typeof c === 'string' ? quoted(c) : c)));
  return el;
}

/** Puts other words where there have been some. Another node there would have the browser ask every rule of the page again that goes by what is inside of something (`:has`): on a page of 150 habits that is 40 ms on a phone, for each try at how many words fit. */
export function reword(el: HTMLElement, text: string): void {
  const one = el.firstChild;
  if (one?.nodeType === 3 && !one.nextSibling) (one as Text).data = text;
  else el.textContent = text;
}

/** Whether somebody has it before their eyes: it is laid out, and not above or below what the window shows. */
export function isSeen(el: Element | undefined): boolean {
  if (!el?.isConnected || !(el.checkVisibility?.() ?? true)) return false;
  const { top, bottom } = el.getBoundingClientRect();
  return bottom > 0 && top < innerHeight;
}

/** Whether nobody has come to it yet: it is not laid out, or below all that the window shows. */
export const isBelow = (el: Element): boolean => !el.isConnected || !(el.checkVisibility?.() ?? true) || el.getBoundingClientRect().top >= innerHeight;

export const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Marks the page for as long as somebody goes by keys: what has the focus is ringed for them alone. A browser rings it also after presses that no finger has made, and there it stays and looks like something that wants an answer. */
export function watchKeys(): void {
  const mark = (on: boolean) => document.documentElement.classList.toggle('by-keys', on);
  addEventListener('keydown', (e) => { if (e.key === 'Tab' || (e.key.startsWith('Arrow') && !(e.target as Element).matches('input, select, textarea'))) mark(true); }, true);
  addEventListener('pointerdown', () => mark(false), true);
}
