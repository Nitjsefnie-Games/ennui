import { h } from '../../ui/dom.ts';
import type { Host } from '../../ui/view.ts';
import { asked, CALLED, coming, lamps, madeOf, type Got, type Picture, type Shape, type Size, SIZES, stageOf, stale, worth } from './hall.ts';
import { along, FIGURES, type Place } from './hands.ts';
import { came, spoils, wanted } from './roofs.ts';
import type { Ember } from './rules.ts';
import { says, theirs, wishes } from './tells.ts';

/** The same, small and still, for a button. */
export function icon(what: Shape): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-4 -4 108 108');
  svg.setAttribute('aria-hidden', 'true');
  const at: Place = (x, y) => [x, 100 - Math.max(0, y)];
  const r = (x: number) => x.toFixed(1);
  for (const p of FIGURES[what].parts) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let d = '';
    along(p, 0, at, (x, y) => { d += `M${r(x)} ${r(y)}`; }, (...c) => { d += `C${c.map(r).join(' ')}`; });
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

const FELT: Readonly<Record<Got, readonly [soft: string, loud: string]>> = { gasp: ['a gasp', 'GASP'], laugh: ['a laugh', 'LAUGH'], hush: ['quiet', 'HUSH'], yawn: ['a yawn', 'a yawn'], murmur: ['oh?', 'oh?'] };
/** So many of the last pictures there is room for. */
const ROOM = 7;

/** Somebody holds up their hands, and there is something on the wall. The wall is drawn by the page. */
export function show(host: Host, close: () => void): { el: HTMLElement; update(s: Ember): void; focus(): void } {
  const state = () => host.life().pastimes.ember!.s as Ember;
  const press = (e: Event, key: string, args: Record<string, string>) => {
    if ((e.currentTarget as HTMLElement).getAttribute('aria-pressed') === 'true') words.textContent = 'That is how you are holding them.';
    else host.deed(key, args);
  };
  const went = h('ol', { class: 'went', 'aria-label': 'So far' });
  const words = h('p', { class: 'happens', role: 'status' });
  /** What somebody would like tonight: struck out once it cannot be that any more, and bright for as long as it would be if it ended now. */
  const wish = h('p', { class: 'wished' }, h('span', {}), h('span', { class: 'unseen' }));
  const sizes = SIZES.map(({ value, say }) => h('button', { class: 'near', onclick: (e: Event) => press(e, 'hold', { how: value }) }, say));
  const near = h('div', { class: 'nears', role: 'group', 'aria-label': 'How near the flame' }, ...sizes);
  const made = h('div', { class: 'makes', role: 'group', 'aria-label': 'What your hands make' });
  const down = h('button', { class: 'enough' });
  const again = h('button', { class: 'enough', onclick: () => host.deed(asked(state()) ? 'sit' : 'raise', { whom: 'them' }) });
  /** Somebody down there has a hand half up, and one sees what it is going to be. Its place is kept for as long as they do that. */
  const wait = h('button', { class: 'enough half-up', onclick: () => host.deed('wait') }, h('span', {}, 'Not yet'), h('small', {}));
  /** The same for whoever does not see the button come. */
  const raised = h('p', { class: 'unseen', role: 'status' });
  /** It is they who show something, and somebody else who sits there. */
  const feels = h('div', { class: 'nears', role: 'group', 'aria-label': 'What they see of you' }, ...([['gasp', 'Gasp'], ['laugh', 'Laugh'], ['hush', 'Keep still']] as const).map(([what, say]) => h('button', { onclick: () => host.deed('feel', { what }) }, say)));
  const el = h('section', { class: 'hands', 'aria-label': 'Shadows', hidden: true }, wish, went, words, made, near, feels, raised, h('div', { class: 'ends' }, down, wait, again));
  down.addEventListener('click', () => { const { play } = state().hall; if (play) host.deed('lower'); if (!play || play.n === 0) close(); });
  let dealt = '';
  let rows = '';

  function update(s: Ember) {
    const had = el.contains(document.activeElement);
    changes(s);
    // What has just been pressed may be gone, and so may what was going to be.
    const now = document.activeElement as HTMLElement | null;
    if (had && !(el.contains(now) && now!.checkVisibility() && !(now as HTMLButtonElement).disabled)) focus();
  }
  const focus = () => [...el.querySelectorAll('button')].find((x) => x.checkVisibility() && !x.disabled)?.focus({ preventScroll: true });
  function changes(s: Ember) {
    const { play, over } = s.hall;
    const deal = play?.deal.join() ?? '';
    if (deal !== dealt) {
      dealt = deal;
      made.replaceChildren(...(play?.deal ?? []).map((x) => h('button', { 'data-what': x, onclick: (e: Event) => press(e, 'show', { what: x }) }, icon(x), x === 'clerk' ? 'chalk' : CALLED[x])));
    }
    // What most of them know already looks like it.
    const known = (b: HTMLElement, on: boolean) => {
      if (b.classList.toggle('known', on)) b.setAttribute('aria-description', 'They have seen that');
      else b.removeAttribute('aria-description');
    };
    for (const b of made.children as Iterable<Element> as Iterable<HTMLElement>) {
      b.setAttribute('aria-pressed', String(b.dataset.what === play?.what));
      known(b, !!play && stale(s, b.dataset.what as Shape, play.size));
    }
    sizes.forEach((b, i) => { b.setAttribute('aria-pressed', String(!!play && play.what !== '' && play.size === i)); b.disabled = !play || play.what === ''; known(b, !!play && play.what !== '' && stale(s, play.what, i as Size)); });
    near.hidden = made.hidden = !play;
    const wants = play && wanted(s.hall);
    wish.hidden = !wants;
    if (wants) {
      const so = play.n === 0 ? '' : wants.off?.(play) ? 'off' : came(wants, play, lamps(worth(s.hall, play, 'down'))) === 'got' ? 'met' : '';
      const say = [`${wishes(s)}.`, { '': '', off: ' It is not going to be that any more.', met: ' It would be that, if it ended now.' }[so]];
      if (wish.textContent !== say.join('')) wish.replaceChildren(h('span', {}, say[0]!), h('span', { class: 'unseen' }, say[1]!));
      wish.className = `wished ${so}`;
    }
    const next = coming(s);
    wait.hidden = !play || stageOf(s.hall) < 3;
    wait.disabled = !next;
    if (next) {
      const against = spoils(s.hall, next, madeOf(s, next));
      const say = `somebody has ${CALLED[next]} half up${against ? ', against the wish' : ''}`;
      const small = wait.lastElementChild!;
      if (small.textContent !== say) small.textContent = say;
      wait.classList.toggle('spoils', against);
    }
    const soon = next ? wait.lastElementChild!.textContent! : '';
    if (raised.textContent !== soon) raised.textContent = soon;
    const shown = s.hall.theirs;
    feels.hidden = !shown;
    el.classList.toggle('sits', !!shown);
    again.hidden = !!play || !!shown || !s.lit;
    const more = asked(s) ? 'Sit down on the chair' : 'Hold up your hands again';
    if (again.textContent !== more) again.textContent = more;
    const say = shown ? 'Get up for a moment' : !play ? 'Get up' : play.n === 0 ? 'Leave them be' : 'Take your hands down';
    if (down.textContent !== say) down.textContent = say;
    const row = play?.row ?? over?.row ?? [];
    const print = `${shown?.length}${asked(s)}${s.hall.seen}${row.length}${over?.how ?? ''}${play ? '' : over?.worth}`;
    if (print === rows) return;
    rows = print;
    went.replaceChildren(...(shown ? [] : row).slice(-ROOM).map(({ what, size, got, loud, by }: Picture) => h('li', { class: `felt-${got}${loud ? ' felt-loud' : ''}${by ? ' felt-by' : ''}`, 'data-size': size }, icon(what), h('span', {}, FELT[got][loud ? 1 : 0]))));
    words.textContent = shown ? theirs(host.life(), shown).say : says(s);
  }
  return { el, update, focus };
}
