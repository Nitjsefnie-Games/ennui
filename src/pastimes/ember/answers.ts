import { h } from '../../ui/dom.ts';
import type { Host } from '../../ui/view.ts';
import { ENOUGH, type Guest } from './guests.ts';
import type { Ember } from './rules.ts';

/** What can be done about whoever has come to the light: one answer on each side of the candle, for as long as they stay. */
const SAY: Readonly<Record<Guest, { name: string; ways: readonly [how: string, say: string][] }>> = {
  moth: { name: 'A moth', ways: [['catch', 'catch the moth'], ['wave', 'wave it away']] },
  thief: { name: 'A thief in the candle', ways: [['pick', 'pick out the thief'], ['join', 'give it a place at the wick']] },
  fox: { name: 'A fox on the wall', ways: [['dog', 'show it a dog'], ['dark', 'show it the dark']] },
};

const SHORT = 'too little tallow for two';
const MORE = 'There is not enough in the dish for the two of them. It would take some tallow first.';

export function answers(host: Host, away: () => void): { el: HTMLElement; news: HTMLElement; update(s: Ember, hidden: boolean): void } {
  const el = h('div', { class: 'comes-by', role: 'group', hidden: true });
  /** They stay for some breaths only, so whoever cannot see them is told. */
  const news = h('p', { class: 'unseen', role: 'status' });
  let who = '';
  /** A place at the wick takes more tallow than there may be. Whoever sees to that in time can offer it still. */
  const poor = (on: boolean) => {
    const b = who === 'thief' && el.lastElementChild;
    if (!b || (b.ariaDisabled === 'true') === on) return;
    b.ariaDisabled = String(on);
    b.textContent = on ? SHORT : SAY.thief.ways[1]![1];
  };
  return {
    el, news,
    update(s, hidden) {
      const { guests } = s;
      const now = hidden ? '' : guests.who;
      el.classList.toggle('going', guests.left <= 2);
      if (now === 'thief') poor(s.wax < ENOUGH);
      if (now === who) return;
      const had = el.contains(document.activeElement);
      who = now;
      el.hidden = now === '';
      news.textContent = now && `${SAY[now].name}: ${SAY[now].ways.map(([how, say]) => (how === 'join' && s.wax < ENOUGH ? SHORT : say)).join(', or ')}.`;
      if (now !== '') {
        el.setAttribute('aria-label', SAY[now].name);
        el.replaceChildren(...SAY[now].ways.map(([how, say]) => h('button', { onclick: (e: Event) => ((e.currentTarget as HTMLElement).ariaDisabled === 'true' ? host.hinder(MORE) : host.deed(now, { how })) }, say)));
        if (now === 'thief') poor(s.wax < ENOUGH);
      }
      if (had) away();
    },
  };
}
