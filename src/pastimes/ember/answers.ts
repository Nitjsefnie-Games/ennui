import { h } from '../../ui/dom.ts';
import type { Host } from '../../ui/view.ts';
import type { Guest } from './guests.ts';
import type { Ember } from './rules.ts';

/** What can be done about whoever has come to the light: one answer on each side of the candle, for as long as they stay. */
const SAY: Readonly<Record<Guest, { name: string; ways: readonly [how: string, say: string][] }>> = {
  moth: { name: 'A moth', ways: [['catch', 'catch the moth'], ['wave', 'wave it away']] },
  thief: { name: 'A thief in the candle', ways: [['pick', 'pick out the thief'], ['join', 'give it a place at the wick']] },
  fox: { name: 'A fox on the wall', ways: [['dog', 'show it a dog'], ['dark', 'show it the dark']] },
};

export function answers(host: Host, away: () => void): { el: HTMLElement; update(s: Ember, hidden: boolean): void } {
  const el = h('div', { class: 'comes-by', role: 'group', hidden: true });
  let who = '';
  return {
    el,
    update(s, hidden) {
      const { guests } = s;
      const now = hidden ? '' : guests.who;
      el.classList.toggle('going', guests.left <= 2);
      if (now === who) return;
      const had = el.contains(document.activeElement);
      who = now;
      el.hidden = now === '';
      if (now !== '') {
        el.setAttribute('aria-label', SAY[now].name);
        el.replaceChildren(...SAY[now].ways.map(([how, say]) => h('button', { onclick: () => host.deed(now, { how }) }, say)));
      }
      if (had) away();
    },
  };
}
