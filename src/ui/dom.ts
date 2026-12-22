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

export const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
