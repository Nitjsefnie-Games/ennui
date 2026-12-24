import { h, reduced } from './dom.ts';

type Box = Pick<DOMRect, 'top' | 'bottom'>;
type Boxed = Pick<Element, 'getBoundingClientRect'>;

/** So many pixels of a thing may be out of sight before it counts as cut off. */
const HARDLY = 6;
/** A line round a thing may lie a little outside of it. */
const EDGE = 2;

/** How many things lie above and below a window, and how much of its foot is taken up by those of `uncut` that it cuts through. */
export function cutOff({ top, bottom }: Box, boxes: readonly Box[], uncut: readonly Box[]): { above: number; below: number; foot: number } {
  const through = uncut.filter((x) => x.top < bottom && x.bottom > bottom + HARDLY);
  const from = Math.min(bottom, ...through.map((x) => x.top));
  return {
    above: boxes.filter((x) => x.top < top - HARDLY).length, below: boxes.filter((x) => x.bottom > bottom + HARDLY).length,
    // A piece is better than nothing, where nothing whole is left above it.
    foot: uncut.some((x) => x.bottom > top + HARDLY && x.bottom <= from + HARDLY) ? bottom - from : 0,
  };
}

/** The rows of a text, for one that is cut off between two of them where there is no room for all of it. */
export function rowsOf(text: Element): Boxed[] {
  const all = document.createRange();
  all.selectNodeContents(text);
  return [...all.getClientRects()].map((x) => ({ getBoundingClientRect: () => x }));
}

/** Puts something that scrolls into a window that says how much there is above and below, and goes there. What is `uncut` is there or it is not, and never cut through at its foot. */
export function beyond(of: HTMLElement, items: () => Iterable<Boxed>, uncut = items): { el: HTMLElement; look(): void } {
  const go = (by: 1 | -1) => h('button', { class: by < 0 ? 'over' : 'under', 'data-at': by < 0 ? 'over' : 'under', hidden: true, onclick: () => of.scrollBy({ top: by * of.clientHeight * 0.8, behavior: reduced() ? 'auto' : 'smooth' }) });
  const [up, down] = [go(-1), go(1)];
  const cut = () => {
    const boxes = (all: Iterable<Boxed>) => [...all].map((x) => x.getBoundingClientRect()).filter((x) => x.height > 0);
    return cutOff(of.getBoundingClientRect(), boxes(items()), boxes(uncut()));
  };
  /** Going on in it changes nothing about how much of it there is, and is not to be held up by asking. */
  const look = (scrolls = false) => {
    const at = of.scrollTop;
    const lift = (how: string) => { for (const el of [up, down]) el.style.position = how; };
    // Where they have a row of their own it is taken from the window, so it is asked first whether anything is cut off without it. They are not hidden for that, or whoever goes by keys would lose their place.
    if (!scrolls) lift('absolute');
    let { above, below, foot } = cut();
    if (!scrolls) lift('');
    if (!scrolls && above + below > 0) {
      [up.hidden, down.hidden] = [above === 0, below === 0];
      if (of.scrollTop !== at) of.scrollTop = at;
      ({ above, below, foot } = cut());
    }
    for (const [el, n, way] of [[up, above, '▴'], [down, below, '▾']] as const) {
      el.hidden = n === 0;
      const say = `${way} ${n} more`;
      if (el.textContent !== say) el.textContent = say;
    }
    of.style.clipPath = foot > 0 ? `inset(0 0 ${foot + EDGE}px)` : '';
  };
  of.addEventListener('scroll', () => look(true), { passive: true });
  new ResizeObserver(() => look()).observe(of);
  return { look: () => look(), el: h('div', { class: 'goes-on' }, of, up, down) };
}
