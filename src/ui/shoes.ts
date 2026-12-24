import { h } from './dom.ts';

/** So many of them come. */
const PAIRS = 6;
const PAIR = '<svg viewBox="0 0 38 17" width="38" height="17" aria-hidden="true"><path d="M1 1h7c.6 3.4 2.6 5 6 5.8 3.2.8 4.6 2.2 4.6 5.2v1H1zM1 14h4.6v2H1zM8.6 14h10v1.2h-10z" fill="currentColor"/><path d="M20 1h7c.6 3.4 2.6 5 6 5.8 3.2.8 4.6 2.2 4.6 5.2v1H20zM20 14h4.6v2H20zM27.6 14h10v1.2h-10z" fill="currentColor"/></svg>';
/** Good shoes, put down side by side by whoever has heard that there is to be a night. */
export function goodShoes(): HTMLElement {
  return h('span', { class: 'good-shoes', 'aria-hidden': 'true' }, ...Array.from({ length: PAIRS }, (_, i) => { const el = h('i', { style: `--i:${i}` }); el.innerHTML = PAIR; return el; }));
}
