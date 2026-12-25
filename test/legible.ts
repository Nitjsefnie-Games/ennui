export interface Line {
  /** What is wrong with it. */
  how: 'cut' | 'covered' | 'outside' | 'over' | 'border' | 'pale';
  text: string;
  /** What lies there as well, or how far it goes over the edge. */
  by: string;
  /** Where it is: classes from the outside to the inside. */
  at: string;
}

/** The lines of a page that cannot be read. It runs on the page itself, and so has everything that it needs within it. */
export function unreadable(): Line[] {
  type Box = { left: number; right: number; top: number; bottom: number };
  const root = [...document.querySelectorAll<HTMLElement>('dialog[open]')].at(-1) ?? document.querySelector<HTMLElement>('#game')!;
  const found: Line[] = [];
  const name = (el: Element) => { const c = el.getAttribute('class')?.trim().replace(/\s+/g, '.'); return c ? `.${c}` : el.localName; };
  const path = (el: Element) => { const all: string[] = []; for (let x: Element | null = el; x && x !== root && all.length < 5; x = x.parentElement) all.unshift(name(x)); return all.join(' '); };
  const up = function* (el: Element) { for (let x: Element | null = el; x; x = x.parentElement) yield x; };
  const say = (how: Line['how'], text: string, by: string, el: Element) => found.push({ how, text, by, at: path(el) });

  // Everything that can be seen answers to a finger for as long as this takes, so that it can be asked what lies on top.
  const all = document.createElement('style');
  all.textContent = '* { pointer-events: auto !important; } .unseen, .unseen * { pointer-events: none !important; }';
  document.head.append(all);

  /** Whether it is on a sheet, or on a page that goes on as a whole. */
  const isPage = (el: Element): boolean => [...up(el)].some((x) => x.matches('dialog') || (/auto|scroll/.test(getComputedStyle(x).overflowY) && x.clientHeight > innerHeight / 2));
  /** What shows of an element, and what of it is on the screen without anything being moved. */
  const window_ = (el: Element, scrolls: boolean): Box => {
    const box = { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity };
    let [across, down] = [false, false];
    let placed = 'static';
    for (const x of up(el)) {
      const css = getComputedStyle(x);
      if (placed === 'fixed') break;
      if (placed === 'absolute' && css.position === 'static') continue;
      const r = x.getBoundingClientRect();
      const clips = (o: string) => o === 'hidden' || o === 'clip' || (scrolls && (o === 'auto' || o === 'scroll'));
      if (!scrolls && /auto|scroll/.test(css.overflowX) && x.scrollWidth > x.clientWidth + 1) across = true;
      if (!scrolls && /auto|scroll/.test(css.overflowY) && x.scrollHeight > x.clientHeight + 1) down = true;
      if (clips(css.overflowX) && !across) { box.left = Math.max(box.left, r.left); box.right = Math.min(box.right, r.right); }
      if (clips(css.overflowY) && !down) { box.top = Math.max(box.top, r.top); box.bottom = Math.min(box.bottom, r.bottom); }
      const cut = /inset\(([^)]*)\)/.exec(css.clipPath)?.[1]?.split(' ').map((v) => parseFloat(v));
      if (cut && scrolls) box.bottom = Math.min(box.bottom, r.bottom - (cut[2] ?? cut[0]!));
      placed = css.position;
    }
    if (!across) { box.left = Math.max(box.left, 0); box.right = Math.min(box.right, innerWidth); }
    if (!down) { box.top = Math.max(box.top, 0); box.bottom = Math.min(box.bottom, innerHeight); }
    return box;
  };

  const rgb = (c: string): [number, number, number, number] => { const v = c.match(/[\d.]+/g)!.map(Number); return c.startsWith('color(srgb') ? [v[0]! * 255, v[1]! * 255, v[2]! * 255, v[3] ?? 1] : [v[0]!, v[1]!, v[2]!, v[3] ?? 1]; };
  const light = (c: readonly number[]) => c.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
  /** How far a text stands out from what is behind it, where that is one colour. */
  const contrast = (el: Element): number | undefined => {
    let [r, g, b, a] = rgb(getComputedStyle(el).color);
    let ground: [number, number, number, number] | undefined;
    for (const x of up(el)) {
      const css = getComputedStyle(x);
      if (!ground) {
        if (css.backgroundImage !== 'none') return;
        const c = rgb(css.backgroundColor);
        if (c[3] > 0 && c[3] < 1) return;
        // What is painted lies between a page and what is written on it.
        if (c[3] === 1 && x.matches('html, body, #game, .stage')) return;
        if (c[3] === 1) ground = c;
      }
      // What is paler as a whole is so together with its own ground, and is only asked about where the ground is further out.
      if (!ground) a *= Number(css.opacity);
    }
    if (!ground) return;
    const seen = [r, g, b].map((v, i) => v * a + ground![i]! * (1 - a));
    const [hi, lo] = [light(seen), light(ground)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  };

  /** The key that a text is on, within its border, where one can see where that is. What is on a slip of its own there may hang over. */
  const keyOf = (el: Element): Box | undefined => {
    for (const x of up(el)) {
      const css = getComputedStyle(x);
      const wide = [css.borderTopWidth, css.borderRightWidth, css.borderBottomWidth, css.borderLeftWidth].map(parseFloat) as [number, number, number, number];
      const isSeen = Math.min(...wide) > 0 || rgb(css.backgroundColor)[3] >= 0.3;
      if (!x.matches('button, summary')) {
        if (isSeen) return;
        continue;
      }
      const r = x.getBoundingClientRect();
      return isSeen ? { left: r.left + wide[3], right: r.right - wide[1], top: r.top + wide[0], bottom: r.bottom - wide[2] } : undefined;
    }
    return;
  };

  const lines: { box: Box; el: Element; text: string }[] = [];
  const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (texts.nextNode()) {
    const node = texts.currentNode as Text;
    const el = node.parentElement!;
    if (!node.data.trim() || el.closest('.unseen, select, option, textarea, [hidden]') || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    range.selectNodeContents(node);
    const size = parseFloat(getComputedStyle(el).fontSize);
    const text = node.data.trim().replace(/\s+/g, ' ');
    const [laid, shown, key] = [window_(el, false), window_(el, true), keyOf(el)];
    const short = text.length > 70 ? `${text.slice(0, 70)}…` : text;
    let worst: { how: Line['how']; by: string } | undefined;
    for (const r of range.getClientRects()) {
      if (r.width < 2) continue;
      // Of the room that a line has, that in which the letters are.
      const middle = (r.top + r.bottom) / 2;
      const box = { left: r.left, right: r.right, top: middle - size * 0.34, bottom: middle + size * 0.34 };
      const past = Math.max(laid.left - box.left, box.right - laid.right, laid.top - box.top, box.bottom - laid.bottom);
      const off = Math.max(-box.left, box.right - innerWidth, -box.top, box.bottom - innerHeight);
      const scrolled = Math.max(shown.top - box.top, box.bottom - shown.bottom, shown.left - box.left, box.right - shown.right);
      // There is a key beside it that has the rest of it.
      if (past > 2 && el.closest('.in-brief')?.querySelector('button:not([hidden])')) continue;
      if (past > 2) { worst ??= { how: off >= past - 1 && !root.matches('dialog') ? 'outside' : 'cut', by: `${Math.round(past)} px` }; continue; }
      // Letters that touch the border of their key are as good as over it.
      const near = key ? Math.min(box.left - key.left, key.right - box.right, box.top - key.top, key.bottom - box.bottom) : Infinity;
      if (near < 1) worst ??= { how: 'border', by: `${Math.round(-near)} px` };
      if (scrolled > 2) {
        // A page that scrolls as a whole is cut off somewhere, and everybody knows that it goes on. A small window on the page is not one.
        const partly = box.left < shown.right - 4 && box.right > shown.left + 4 && box.top < shown.bottom - 2 && box.bottom > shown.top + 2;
        if (partly && !(isPage(el) && Math.max(shown.top - box.top, box.bottom - shown.bottom) > 2)) worst ??= { how: 'cut', by: `${Math.round(scrolled)} px, and it scrolls` };
        continue;
      }
      // Whatever lies over it is something else than what it is in.
      const step = Math.max(6, (box.right - box.left) / 12);
      const over = new Map<Element, number>();
      let asked = 0;
      const across = [box.right + 1.5];
      for (let x = box.left + 2; x < box.right - 2; x += step) across.push(x);
      // A label with a ground of its own that begins where the last letter ends touches that already.
      for (const x of across) for (const y of [box.top + 1, middle, box.bottom - 1]) {
        // What is out of the window is hidden by nothing.
        if (y < shown.top || y > shown.bottom) continue;
        asked++;
        const top = document.elementFromPoint(x, y);
        if (!top || top.contains(el) || el.contains(top)) continue;
        // Only what has something of its own there hides anything.
        let hides: Element | undefined;
        for (const z of up(top)) {
          if (z.contains(el)) break;
          const css = getComputedStyle(z);
          if (css.opacity === '0') break;
          // A line that is drawn as a background hides nothing.
          if (rgb(css.backgroundColor)[3] > 0.3 || (css.backgroundImage !== 'none' && !/ [0-4](\.\d+)?px/.test(css.backgroundSize)) || css.backdropFilter !== 'none') { hides = z; break; }
        }
        if (hides) over.set(hides, (over.get(hides) ?? 0) + 1);
      }
      const staysOver = (z: Element) => (isPage(el) ? [...up(z)].find((x) => getComputedStyle(x).position === 'sticky') : undefined);
      // The name of a sheet and what stays below it may each have a part of it.
      const gone = [...over].reduce((sum, [z, n]) => sum + (staysOver(z) ? n : 0), 0);
      for (const [z, n] of over) {
        // What stays in sight lies over whatever goes on under it, in whole rows. Under the name of a sheet whoever reads on has read that, and what begins under its foot nobody sees.
        const stays = staysOver(z);
        // What is painted over the rest of such a row answers to no finger.
        const painted = (at: '::before' | '::after') => parseFloat(getComputedStyle(stays!, at).height) || 0;
        const { top: from, bottom: to } = stays ? stays.getBoundingClientRect() : box;
        if (stays && (gone >= asked * 0.9 || (from < box.top ? stays.matches('.head, .foot, .at-foot') || to + painted('::after') > box.bottom : from - painted('::before') < box.top))) continue;
        if (n > asked * 0.06) worst ??= { how: 'covered', by: `${path(z)} “${(z.textContent ?? '').trim().slice(0, 30)}”` };
      }
      lines.push({ box, el, text: short });
    }
    if (worst) say(worst.how, short, worst.by, el);
    const enough = size >= 24 || (size >= 18.66 && Number(getComputedStyle(el).fontWeight) >= 700) ? 3 : 4.5;
    const has = contrast(el);
    if (has !== undefined && has < enough) say('pale', short, `${has.toFixed(1)} to 1`, el);
  }
  // What goes on in a small window on the page says so.
  for (const el of root.querySelectorAll<HTMLElement>('*')) {
    const more = el.scrollHeight - el.clientHeight - el.scrollTop;
    // One that is half of the page is the page.
    if (more < 9 || el.clientHeight > innerHeight / 2 || !/auto|scroll/.test(getComputedStyle(el).overflowY) || !el.checkVisibility() || el.matches('textarea, select')) continue;
    const words = (el.textContent ?? '').trim();
    if (words && ![...(el.parentElement?.querySelectorAll('.under') ?? [])].some((x) => x.checkVisibility())) say('cut', `${words.slice(0, 70)}…`, `${Math.round(more)} px of it are below, and nothing says so`, el);
  }
  // Two texts in one place: neither can be read, whichever is on top.
  for (const [i, a] of lines.entries()) for (const b of lines.slice(i + 1)) {
    if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const [wide, high] = [Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left), Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top)];
    if (wide > 3 && high > 2) {
      const [x, y] = [(Math.min(a.box.right, b.box.right) + Math.max(a.box.left, b.box.left)) / 2, (Math.min(a.box.bottom, b.box.bottom) + Math.max(a.box.top, b.box.top)) / 2];
      // What is under something else altogether is not seen, and has been said above if it should be.
      const top = document.elementFromPoint(x, y);
      if (top && [a, b].every(({ el }) => ![...up(top)].some((z) => !z.contains(el) && rgb(getComputedStyle(z).backgroundColor)[3] > 0.6))) say('over', a.text, `“${b.text}” ${Math.round(wide)}×${Math.round(high)} ${path(b.el)}`, a.el);
    }
  }
  all.remove();
  return found;
}
