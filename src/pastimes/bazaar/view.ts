import './view.css';
import type { Life } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { icon, person } from './art.ts';
import { GOODS, QUALITIES, QUALITY_IS, QUALITY_SAY, ROAD_SAY, sayWant, type Kind, type Quality, type Want } from './goods.ts';
import { complete, doubted, fits, PLACES, type Bazaar, type Guest, type Sitter } from './rules.ts';
import { tales } from './tales.ts';

const state = (life: Life) => life.pastimes.bazaar!.s as Bazaar;
const capital = (x: string) => x[0]!.toUpperCase() + x.slice(1);
const list = (all: readonly string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);
const brings = (g: Guest) => (g.has === '' ? 'nothing' : list([GOODS[g.has].say, ...(g.more ? [GOODS[g.more].say] : [])]));
/** What it is, and what is known to come of it. */
function about(s: Bazaar, kind: Kind): string {
  const { is, then } = GOODS[kind];
  const out = kind === s.dud ? ' Out of fashion.' : kind === s.rage ? ' All the fashion.' : '';
  const back = then && s.known.includes(kind) ? ` Whoever gets it comes back with ${GOODS[then[0]].say}, wanting ${sayWant(then[1])}.` : '';
  return `${is.length > 0 ? capital(list(is.map((q) => QUALITY_IS[q]))) : 'Of no use to anybody'}.${out}${back}`;
}
/** The lying things that answer each want of somebody who sits, as far as they go round. */
function ticks(s: Bazaar, x: Sitter): boolean[] {
  const left = s.table.map((t) => t?.kind);
  // The particular first: a plain want can be met by more things.
  const order = x.wants.map((_, i) => i).sort((a, b) => Number(x.wants[b]! in GOODS) - Number(x.wants[a]! in GOODS));
  const met = x.wants.map(() => complete(s, x));
  for (const i of order) {
    const at = left.findIndex((k) => k && fits(s, k, x.wants[i]!));
    if (at < 0) continue;
    met[i] = true;
    left[at] = undefined;
  }
  return met;
}

/** Sets an attribute only when it changes, so that nothing is read out twice. */
function put(el: Element, key: string, value: string) {
  if (el.getAttribute(key) !== value) el.setAttribute(key, value);
}

type Chosen = { what: 'thing'; id: string } | { what: 'guest' | 'sitter'; id: number } | { what: 'cry' | 'turn' | 'known' } | undefined;

export const bazaarView: View = {
  describe(life) {
    const s = state(life);
    const lying = s.table.filter((t) => t).map((t) => GOODS[t!.kind].say);
    return [
      `On the table: ${lying.length > 0 ? list(lying) : 'nothing'}.`,
      ...s.guests.map((g) => `${g.name} brings ${brings(g)} and wants ${sayWant(g.want)}.`),
      ...s.sitters.map((x) => `${x.name} sits and waits for ${list(x.wants.map(sayWant))}.`),
      s.caravan.length > 0 && `The caravan has left ${list(s.caravan.map((k) => GOODS[k].say))}, and you may keep one.`,
      s.waits !== '' && 'There is dust on the road.',
    ].filter(Boolean).join(' ');
  },

  mount(stage, host) {
    const far = h('div', { class: 'far', 'aria-hidden': 'true' });
    const seats = h('div', { class: 'seats' });
    const gifts = h('div', { class: 'gifts', role: 'group', 'aria-label': 'What the caravan left: one of these is yours' });
    const queue = h('div', { class: 'queue' });
    const cloth = h('div', { class: 'cloth' });
    const below = h('div', { class: 'below' });
    const say = h('div', { class: 'say' });
    stage.append(far, gifts, seats, queue, cloth, below, say);
    let chosen: Chosen;
    let last: Life | undefined;
    let dragged = false;

    const now = () => state(host.life());
    const choose = (next: Chosen) => {
      chosen = next && chosen && JSON.stringify(next) === JSON.stringify(chosen) ? undefined : next;
      update(host.life());
    };
    const act = (key: string, args: Record<string, string> = {}) => {
      chosen = undefined;
      host.deed(key, args);
      update(host.life());
    };
    const suits = (s: Bazaar, kind: string, g: Guest) => fits(s, kind as Kind, g.want);
    const give = (kind: string, id: number) => act('swap', { give: kind, who: `g${id}` });
    const onThing = (kind: Kind) => {
      const g = chosen?.what === 'guest' ? now().guests.find((x) => x.id === (chosen as { id: number }).id) : undefined;
      if (g && suits(now(), kind, g)) give(kind, g.id);
      else choose({ what: 'thing', id: kind });
    };
    const onGuest = (g: Guest) => {
      if (chosen?.what === 'thing' && suits(now(), chosen.id, g)) give(chosen.id, g.id);
      else choose({ what: 'guest', id: g.id });
    };
    const onBelow = () => {
      if (chosen?.what === 'thing') act('stow', { what: chosen.id });
      else if (now().under && now().table.includes(null)) act('stow', { what: '@up' });
    };
    const drop = (e: KeyboardEvent) => { if (e.key === 'Escape' && chosen) choose(undefined); };
    stage.addEventListener('keydown', drop);

    /** A thing can also be carried to where it should go. */
    function carry(e: PointerEvent, el: HTMLElement, kind: Kind) {
      const [x, y] = [e.clientX, e.clientY];
      const pic = el.querySelector<SVGElement>('svg')!;
      const move = (m: PointerEvent) => {
        if (!dragged && Math.hypot(m.clientX - x, m.clientY - y) < 9) return;
        if (!dragged) {
          dragged = true;
          chosen = { what: 'thing', id: kind };
          update(host.life());
        }
        pic.style.translate = `${m.clientX - x}px ${m.clientY - y}px`;
      };
      const stop = (m: PointerEvent) => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', stop);
        removeEventListener('pointercancel', stop);
        pic.style.translate = '';
        if (!dragged) return;
        // The click that ends a drag is none.
        setTimeout(() => { dragged = false; });
        const under = m.type === 'pointerup' ? document.elementsFromPoint(m.clientX, m.clientY) : [];
        const at = under.map((u) => u.closest<HTMLElement>('.guest, .below')).find((u) => u);
        const g = now().guests.find((q) => at?.dataset.id === String(q.id));
        if (g && suits(now(), kind, g)) give(kind, g.id);
        else if (at?.classList.contains('below') && now().past.home !== undefined) onBelow();
        else choose(undefined);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', stop);
      addEventListener('pointercancel', stop);
    }

    // Elements stay while what they show stays, so that focus and motion do.
    const kept = new Map<string, HTMLElement>();
    function keep(key: string, make: () => HTMLElement): HTMLElement {
      const old = kept.get(key);
      if (old) return old;
      const made = make();
      kept.set(key, made);
      return made;
    }
    function fill(box: HTMLElement, all: HTMLElement[]) {
      // Those who go are taken away first: moving those who stay would start their motion again.
      for (const el of [...box.children]) if (!all.includes(el as HTMLElement)) el.remove();
      all.forEach((el, i) => { if (box.children[i] !== el) box.insertBefore(el, box.children[i] ?? null); });
    }
    const html = <T extends HTMLElement>(el: T, inner: string): T => { el.innerHTML = inner; return el; };
    const mark = (el: HTMLElement, name: string, on: boolean) => el.classList.toggle(name, on);

    function guest(s: Bazaar, g: Guest): HTMLElement {
      const el = keep(`g${g.id}`, () => {
        const b = h('button', { class: 'guest', 'data-id': g.id, onclick: () => { const q = now().guests.find((x) => x.id === g.id); if (q) onGuest(q); } });
        b.append(h('span', { class: 'want' }, sayWant(g.want)), html(h('span', { class: 'who' }), person(g.id, g.road)),
          html(h('span', { class: 'has' }), (g.has ? icon(g.has) : '') + (g.more ? icon(g.more) : '')), h('span', { class: 'name' }, g.name));
        if (g.because) mark(b, 'again', true);
        if (g.want in GOODS || g.want === 'any') mark(b, 'only', true);
        return b;
      });
      const open = chosen?.what === 'thing' && suits(s, chosen.id, g);
      mark(el, 'open', open);
      mark(el, 'chosen', chosen?.what === 'guest' && chosen.id === g.id);
      const going = g.till - s.n <= 4;
      mark(el, 'going', going);
      put(el, 'aria-label', `${g.name}, from ${ROAD_SAY[g.road]}, brings ${brings(g)}, wants ${sayWant(g.want)}${open ? ', and would take this' : ''}${going ? ', about to go' : ''}`);
      put(el, 'aria-pressed', String(chosen?.what === 'guest' && chosen.id === g.id));
      return el;
    }

    function sitter(s: Bazaar, x: Sitter): HTMLElement {
      const el = keep(`s${x.id}`, () => {
        const b = h('button', { class: 'sitter', onclick: () => choose({ what: 'sitter', id: x.id }) });
        b.append(html(h('span', { class: 'who' }), person(x.id, x.key.startsWith('jar') ? 'sea' : s.roads[x.id % s.roads.length]!, true)),
          h('span', { class: 'list' }, ...x.wants.map((w) => h('span', {}, sayWant(w).replace(/^something (?=\w+$)|^an? (jar of )?/, '')))));
        if (x.key.startsWith('jar')) mark(b, 'wet', true);
        return b;
      });
      const met = ticks(s, x);
      el.querySelectorAll('.list > span').forEach((li, i) => li.classList.toggle('met', met[i]!));
      const all = complete(s, x);
      mark(el, 'ready', all);
      mark(el, 'chosen', chosen?.what === 'sitter' && chosen.id === x.id);
      put(el, 'aria-label', `${x.name} waits for ${x.wants.map((w, i) => `${sayWant(w)}${met[i] ? ', which you have' : ''}`).join('; ')}`);
      return el;
    }

    function thing(s: Bazaar, i: number): HTMLElement {
      const t = s.table[i];
      if (!t) return keep(`empty${i}`, () => h('span', { class: 'thing none' }));
      const el = keep(`t${i}-${t.kind}-${t.since}`, () => {
        const b = h('button', { class: `thing ${t.kind}`, onclick: () => { if (!dragged) onThing(t.kind); } });
        b.innerHTML = icon(t.kind);
        b.append(h('span', {}, GOODS[t.kind].say.replace(/^(an?|the) /, '').replace('jar of muddy water', 'mud').replace('what was a fish', 'was a fish')));
        b.addEventListener('pointerdown', (e) => { if (e.button === 0) carry(e, b, t.kind); });
        return b;
      });
      const g = chosen?.what === 'guest' ? s.guests.find((x) => x.id === (chosen as { id: number }).id) : undefined;
      const me = chosen?.what === 'thing' && chosen.id === t.kind;
      mark(el, 'open', !!g && suits(s, t.kind, g));
      mark(el, 'chosen', me);
      mark(el, 'dud', t.kind === s.dud);
      put(el, 'aria-pressed', String(me));
      put(el, 'aria-label', `${capital(GOODS[t.kind].say)}. ${about(s, t.kind)}${g && suits(s, t.kind, g) ? ` ${g.name} would take it.` : ''}`);
      return el;
    }

    const chip = (text: string, on: boolean, go: () => void, off = false) => h('button', { class: `chip${on ? ' on' : ''}`, 'aria-pressed': String(on), disabled: off, onclick: go }, text);

    function saying(s: Bazaar): (Node | string)[] {
      const c = chosen;
      if (c?.what === 'thing') return [h('p', {}, h('b', {}, `${capital(GOODS[c.id as Kind].say)}. `), about(s, c.id as Kind))];
      if (c?.what === 'guest') {
        const g = s.guests.find((x) => x.id === c.id)!;
        const from = g.because ? ` You gave them ${GOODS[g.because].say} before.` : '';
        return [h('p', {}, h('b', {}, `${g.name}, `), `from ${ROAD_SAY[g.road]}, brings ${brings(g)} and wants ${sayWant(g.want)}${g.want in GOODS ? ' and nothing else' : ''}.${from}`),
          (s.past.waved !== undefined || s.guests.length === 3) && chip('Wave them on', false, () => act('wave', { who: `g${g.id}` }))].filter((x) => x !== false);
      }
      if (c?.what === 'sitter') {
        const x = s.sitters.find((q) => q.id === c.id)!;
        return [h('p', {}, tales[`sits-${x.key}`]!.say[0]!({ who: x.name })),
          complete(s, x) ? h('button', { class: 'chip on', onclick: () => act('hand', { who: `s${x.id}` }) }, 'Give them all of it') : ''];
      }
      if (c?.what === 'cry') return [h('p', {}, 'Call out for those who want'), h('div', { class: 'chips' }, ...QUALITIES.map((q) =>
        chip(QUALITY_SAY[q].replace('something ', ''), s.cries > 0 && s.cry === q, () => act('cry', { what: q }), (s.cries > 0 && s.cry === q) || doubted(s, q))))];
      if (c?.what === 'turn') return [h('p', {}, 'Turn the post towards'), h('div', { class: 'chips' }, ...s.roads.map((r) =>
        chip(ROAD_SAY[r] + (r === s.shut ? ', closed' : ''), s.post === r, () => act('turn', { road: r }), s.post === r)))];
      if (c?.what === 'known') return [h('ul', { class: 'known' }, ...s.known.map((k) => {
        const [back, want] = GOODS[k].then!;
        const li = h('li', { 'aria-label': `${GOODS[k].say} comes back as ${GOODS[back].say}, wanting ${sayWant(want as Want)}` });
        li.innerHTML = `${icon(k)}<i>→</i>${icon(back)}`;
        li.append(h('small', {}, `then ${want === 'food' ? 'food' : sayWant(want as Want).replace('something ', '')}`));
        return li;
      })), chip('Put it away', false, () => choose(undefined))];
      return [h('div', { class: 'chips' },
        s.past.voice !== undefined && chip(s.cries > 0 ? `Calling: ${QUALITY_IS[s.cry as Quality]}` : 'Call out', false, () => choose({ what: 'cry' })),
        s.past.post !== undefined && chip(s.post === '' ? 'The post' : `Post: ${ROAD_SAY[s.post]}`, false, () => choose({ what: 'turn' })),
        s.known.length > 1 && chip('What comes of what', false, () => choose({ what: 'known' })))];
    }
    let said = '';

    function update(life: Life) {
      last = life;
      const s = state(life);
      if (chosen?.what === 'thing' && !s.table.some((t) => t?.kind === (chosen as { id: string }).id)) chosen = undefined;
      if (chosen?.what === 'guest' && !s.guests.some((g) => g.id === (chosen as { id: number }).id)) chosen = undefined;
      if (chosen?.what === 'sitter' && !s.sitters.some((g) => g.id === (chosen as { id: number }).id)) chosen = undefined;
      const light = host.world('light', 700);
      const game = stage.closest<HTMLElement>('#game')!;
      game.classList.toggle('dark', light < 150);
      const focus = document.activeElement;
      // Where the focus goes when what had it is gone: to what is there now, or to the next of its kind.
      const box = focus?.parentElement;
      const place = box && box !== stage && stage.contains(box) ? [...box.children].indexOf(focus!) : -1;

      fill(seats, s.sitters.map((x) => sitter(s, x)));
      fill(queue, s.guests.map((g) => guest(s, g)));
      fill(cloth, Array.from({ length: PLACES }, (_, i) => thing(s, i)));
      const crowd = `${Math.floor(s.word / 90)}|${s.waits !== ''}`;
      if (far.dataset.is !== crowd) {
        far.dataset.is = crowd;
        far.replaceChildren(...Array.from({ length: Math.floor(s.word / 90) }, (_, i) => {
          const dot = h('i');
          dot.style.left = `${8 + ((i * 37) % 84)}%`;
          return dot;
        }), ...(s.waits !== '' ? [h('b')] : []));
      }
      gifts.hidden = s.caravan.length === 0;
      const left = `${s.caravan}|${s.table.includes(null)}`;
      if (gifts.dataset.is !== left) {
        gifts.dataset.is = left;
        gifts.replaceChildren(h('span', {}, s.table.includes(null) ? 'One of these is yours' : 'One of these is yours, when there is room'), ...s.caravan.map((k) => {
          const b = h('button', { 'aria-label': `Take ${GOODS[k].say}`, disabled: !s.table.includes(null), onclick: () => act('pick', { what: k }) });
          b.innerHTML = icon(k);
          return b;
        }));
      }
      below.hidden = s.past.home === undefined;
      const down = `${s.under?.kind}|${chosen?.what === 'thing'}|${s.table.includes(null)}`;
      if (below.dataset.is !== down) {
        const had = below.contains(focus);
        below.dataset.is = down;
        const b = h('button', { onclick: onBelow, disabled: chosen?.what !== 'thing' && !(s.under && s.table.includes(null)) });
        b.innerHTML = s.under ? icon(s.under.kind) : '';
        b.append(h('span', {}, chosen?.what === 'thing' ? (s.under ? 'swap with what is under the table' : 'put it under the table') : s.under ? `under the table: ${GOODS[s.under.kind].say}` : 'nothing under the table'));
        below.replaceChildren(b);
        if (had) b.focus();
      }
      for (const [key, el] of kept) if (!el.isConnected) kept.delete(key);
      const what = JSON.stringify([chosen, s.cry, s.cries > 0, doubted(s, s.doubt), s.post, s.shut, s.dud, s.rage, s.known.length, s.past.voice, s.past.post,
        chosen?.what === 'sitter' && complete(s, s.sitters.find((x) => x.id === (chosen as { id: number }).id)!)]);
      if (what !== said) {
        said = what;
        const at = [...say.querySelectorAll('button')].indexOf(focus as HTMLButtonElement);
        say.replaceChildren(...saying(s));
        if (at >= 0) say.querySelectorAll('button')[at]?.focus();
      }
      if (focus instanceof HTMLElement && focus !== document.activeElement && focus.isConnected) focus.focus();
      if (place >= 0 && !focus!.isConnected) {
        const near = [...(box!.isConnected ? box!.children : [])].slice(0, place + 1).reverse();
        [...near, ...cloth.children].find((x): x is HTMLButtonElement => x instanceof HTMLButtonElement && !x.disabled)?.focus();
      }
    }

    return {
      draw(life) {
        if (life !== last && !dragged) update(life);
      },
      destroy() {
        stage.removeEventListener('keydown', drop);
        stage.closest<HTMLElement>('#game')!.classList.remove('dark');
      },
    };
  },
};

