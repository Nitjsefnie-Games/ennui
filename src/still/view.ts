import './view.css';
import { titles } from '../core/vary.ts';
import type { Pastime } from '../core/types.ts';
import { h } from '../ui/dom.ts';
import type { View } from '../ui/view.ts';
import { stateOf } from './rules.ts';

/** Seconds for which a name can be read under the door. */
const PASSING = 14;

/**
 * A chair and a door that is shut. Light comes from under it, somebody goes by out there when a habit does something, and those who
 * have sat down are cards on the floor. All of the page is the one thing there is to press, and it is the way out.
 */
export const stillView = (pastimes: ReadonlyMap<string, Pastime>, leave: () => void): View => ({
  ownControls: true,
  describe(life) {
    const s = stateOf(life);
    const named = titles(pastimes, life);
    const who = (s?.beside ?? []).flatMap(({ id }) => named.get(id) ?? []).map((x) => `“${x}”`);
    return `You are sitting in a room with a chair and a door. The door is shut, and whatever goes on goes on behind it.${who.length > 0 ? ` Beside you: ${who.join(', ')}.` : ''}${s && s.heard.say !== '' && life.now - s.heard.at <= PASSING ? ` Through the wall: ${s.heard.say}` : ''}`;
  },

  mount(stage, host) {
    const [shade, name, floor] = [h('i', {}), h('p', { class: 'next-door' }), h('div', { class: 'floor' })];
    // A finger ends a stay wherever it has gone, and what it touched last is not pressed.
    const out = h('button', { class: 'get-up', onclick: leave, ontouchend: (e: TouchEvent) => { e.preventDefault(); leave(); } }, h('span', { class: 'unseen' }, 'Get up'));
    stage.append(h('div', { class: 'still-room' },
      h('div', { class: 'wall', 'aria-hidden': 'true' }, h('div', { class: 'door' }), h('div', { class: 'gap' }, shade), name),
      h('div', { class: 'ground', 'aria-hidden': 'true' }, h('div', { class: 'chair' }, h('b', {}), h('b', {}), h('b', {}), h('b', {})), floor)), out);
    out.focus({ preventScroll: true });
    let [heard, sat] = [-1, ''];
    return {
      draw(life) {
        const s = stateOf(life);
        if (!s) return;
        if (s.heard.at !== heard) {
          heard = s.heard.at;
          name.textContent = s.heard.say;
          // Begun anew each time that somebody goes by.
          for (const el of [shade, name]) {
            el.classList.remove('goes');
            void el.offsetWidth;
            el.classList.add('goes');
          }
        }
        name.hidden = life.now - heard > PASSING;
        const now = s.beside.map((x) => x.id).join();
        if (now === sat) return;
        sat = now;
        const named = titles(pastimes, host.life());
        floor.replaceChildren(...s.beside.map(({ id }) => h('span', {}, named.get(id) ?? '')));
      },
      destroy() {},
    };
  },
});
