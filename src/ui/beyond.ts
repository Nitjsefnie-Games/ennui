import { h, reduced } from './dom.ts';

type Box = Pick<DOMRect, 'top' | 'bottom'>;
type Boxed = Pick<Element, 'getBoundingClientRect'>;

/** So many pixels of a thing may be out of sight before it counts as cut off. */
export const HARDLY = 6;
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

/** The rows of a text, for one that is cut off between two of them where there is no room for all of it. A paragraph within it is no row: asked of all of it at once, a browser names that as well. */
export function rowsOf(text: Element): Boxed[] {
  const [words, one] = [document.createTreeWalker(text, NodeFilter.SHOW_TEXT), document.createRange()];
  const rows: Boxed[] = [];
  while (words.nextNode()) {
    one.selectNodeContents(words.currentNode);
    rows.push(...[...one.getClientRects()].map((x) => ({ getBoundingClientRect: () => x })));
  }
  return rows;
}

/** Puts something that scrolls into a window that says how much there is above and below, and goes there. What is `uncut` is there or it is not, and never cut through at its foot. `what` they are is said where something else beside it goes on as well. */
export function beyond(of: HTMLElement, items: () => Iterable<Boxed>, uncut = items, what?: readonly [one: string, many: string]): { el: HTMLElement; look(): void } {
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
      const say = `${way} ${n} more${what ? ` ${what[Number(n > 1)]}` : ''}`;
      if (el.textContent !== say) el.textContent = say;
    }
    of.style.clipPath = foot > 0 ? `inset(0 0 ${foot + EDGE}px)` : '';
  };
  of.addEventListener('scroll', () => look(true), { passive: true });
  new ResizeObserver(() => look()).observe(of);
  return { look: () => look(), el: h('div', { class: 'goes-on' }, of, up, down) };
}

/** Where across a sheet it is asked what the foot of it cuts through. */
const ACROSS = [0.12, 0.3, 0.5, 0.7, 0.88];
/** A key is as whole as a row is, and a card that is higher than this goes on below like the sheet itself. */
const KEY = 90;
/** The rows and keys that the edge of what `stays` in sight cuts through, which is at `y`: whatever shows lies on the side that `way` points to. */
function cutAt(sheet: HTMLElement, stays: HTMLElement, y: number, way: 1 | -1): DOMRect[] {
  const { left, width } = stays.getBoundingClientRect();
  const there = new Set(ACROSS.flatMap((x) => [2, 9].map((by) => document.elementFromPoint(left + width * x, y + way * by))).filter((x) => x && x !== sheet && sheet.contains(x) && !stays.contains(x)) as Element[]);
  const keys = [...there].flatMap((x) => x.closest('button, .in-full, input, canvas') ?? []);
  const lines = [...there].filter((x) => [...x.childNodes].some((z) => z.nodeType === 3)).flatMap(rowsOf);
  const beyond = way < 0 ? EDGE : -EDGE;
  return [...keys, ...lines].map((x) => x.getBoundingClientRect()).filter((x) => x.height < KEY && x.top < Math.min(y, y + beyond) && x.bottom > Math.max(y, y + beyond));
}
/** What stays at the foot of a sheet lies over whatever goes on below it, and the numbers of the nights at its head, or the field for a word, over what goes on above. A row that either would cut in two is not seen before all of it is. Gives back what to call with each body that the sheet gets. */
export function wholeRows(sheet: HTMLElement): (body: HTMLElement) => void {
  const uncut = (of: HTMLElement, all: readonly number[]) => of.style.setProperty('--uncut', `${Math.ceil(Math.max(0, ...all))}px`);
  const look = () => {
    const [foot, head] = [sheet.querySelector<HTMLElement>('.at-foot:not(:empty), .foot'), sheet.querySelector<HTMLElement>('.asked > .nights-asked:not(.brief) > table, .seek')];
    if (foot) {
      const { top } = foot.getBoundingClientRect();
      uncut(foot, cutAt(sheet, foot, top, -1).map((x) => top - x.top + EDGE));
    }
    if (head) {
      const { bottom } = head.getBoundingClientRect();
      uncut(head, cutAt(sheet, head, bottom, 1).map((x) => x.bottom - bottom + EDGE));
    }
  };
  sheet.addEventListener('scroll', look, { passive: true });
  const grows = new ResizeObserver(look);
  return (body) => {
    grows.disconnect();
    grows.observe(body);
  };
}
