import { h } from '../../ui/dom.ts';
import type { Host } from '../../ui/view.ts';
import { person, stranger, svg, wool } from './art.ts';
import { clanOf, midway, type Skirmish } from './rules.ts';
import { arrives, AUNT, beside, choosing, DEAREST, evening, farewell, invited, laid, pleased, quarrels, ready, seating, sits, theOne, thought, whole, type Guest } from './supper.ts';
import type { Banner } from './words.ts';

const cap = (x: string) => x.replace(/^./, (c) => c.toUpperCase());

/** What waits for whoever has said that they are to be asked in, or has begun with it. */
export function owing(s: Skirmish): string {
  if (laid(s)) return seating(s) ? 'They are all in the hall, and nobody has told them yet where to sit.' : 'They are still sitting at your table. It has got rather late.';
  return thought(s) && s.supper.put ? `You have said that they are to be asked in. It takes ${whole(s)} ennui.` : '';
}
/** What a night has made of it, for whoever has asked one of them on the evening before to put the candle out. */
export function overnight(s: Skirmish, since: number): string | undefined {
  if (owing(s)) return owing(s);
  const { friend, at } = s.supper;
  if (at < since || friend === '') return undefined;
  const kept = s.recent[0] !== false;
  if (friend === 'nobody') return 'It was the first night after they had all sat at one table. They came as always, and wiped their feet.';
  return `It was the first night on which ${friend === 'aunt' ? 'the aunt has' : `the ones with the ${friend} have`} stood on your side. The last time that somebody came the candle ${kept ? 'stayed lit' : 'went out all the same'}.`;
}

const STAYING: Readonly<Partial<Record<Banner, string>>> = {
  onion: 'They shove whoever comes near.', boot: 'They throw a shoe at whoever is close, and it does not look who is in between.', ladle: 'They hold on. Nobody gets past them, and they do not get anywhere.',
  goose: 'They step aside, and shove whatever comes by.', pillow: 'They lie down for others to fall over, and help each other up.',
};

/** Everybody round one candle. It takes the place of the cloth for as long as somebody sits there. */
export function table(host: Host, close: () => void): { el: HTMLElement; update(s: Skirmish, ennui: number): void; stays(): boolean } {
  const round = h('div', { class: 'round', role: 'group', 'aria-label': 'The table' });
  const words = h('div', { class: 'talk', role: 'status' });
  const buttons = h('div', { class: 'does' });
  const el = h('section', { class: 'supper', 'aria-label': 'They are asked in', hidden: true }, round, h('div', { class: 'below' }, words, buttons));
  /** The chair that a finger has been on once. Whoever sits, sits, so it is asked twice. */
  let meant = -1;
  /** They have been asked in, and come as soon as whoever is there for the candle has gone. */
  let waiting = false;
  /** Whom a finger has been on once, to put the candle out. */
  let asking = '';
  let said = '';
  /** What was said when it had gone out. It is read before anybody goes home. */
  let last = '';
  let people: readonly string[] = [];
  const figure = (g: Guest) => (g.banner === '' ? person(g.trait, wool(Math.max(0, people.indexOf(g.name)))) : stranger(g.banner, []));
  /** Whether the candle was still burning when they went home. */
  const mark = (g: Guest) => svg('svg', { viewBox: '0 0 12 18', class: `was ${g.got}`, 'aria-hidden': 'true' }, svg('path', { d: 'M4 9h4v8H4z', class: 'wax' }), svg('path', { d: g.got === 'in' ? 'M6 8C4 6 8 5 6 2' : 'M6 1c3 4 3 7 0 7S3 5 6 1z', class: g.got === 'in' ? 'smoke' : 'flame' }));
  const redo = () => { said = ''; const life = host.life(); update(life.pastimes.skirmish!.s as Skirmish, life.ennui); };
  const press = (key: string, say: string, go: () => void, off = false) => h('button', { class: key, 'aria-disabled': String(off), onclick: go }, say);

  function drawRound(s: Skirmish) {
    const { chairs, guests, no } = s.supper;
    const n = chairs.length;
    const bad = quarrels(s.supper);
    const place = (at: number, far = 1): string => {
      const a = Math.PI / 2 + (at / n) * 2 * Math.PI;
      return `left:${(50 + 41 * far * Math.cos(a)).toFixed(1)}%;top:${(50 + 39 * far * Math.sin(a)).toFixed(1)}%`;
    };
    const who = (g: number): string => (g === AUNT ? 'the aunt' : g > AUNT ? 'you' : g < 0 ? 'an empty chair' : theOne(guests[g]));
    round.replaceChildren(
      h('div', { class: 'spread' }), svg('svg', { class: 'candle', viewBox: '0 0 40 50', 'aria-hidden': 'true' },
        svg('path', { d: 'M20 4c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z', class: 'flame' }), svg('path', { d: 'M14 27h12v17H14z', class: 'wax' }), svg('path', { d: 'M7 44h26l-4 5H11z', class: 'dish' })),
      ...bad.map(({ a }) => h('i', { class: 'rift', style: place(chairs.indexOf(a) + 0.5, 0.92) })),
      ...chairs.map((g, i) => {
        const [left, right] = beside(chairs, i).map(who) as [string, string];
        if (g === -1) {
          const el = h('button', { class: `seat${meant === i ? ' meant' : ''}`, style: place(i), 'data-key': `h${i}`, 'aria-pressed': String(meant === i), 'aria-label': `A chair between ${left} and ${right}`, onclick: () => {
            if (meant !== i) { meant = i; return redo(); }
            meant = -1;
            host.deed('seat', { chair: `h${i}` });
            redo();
          } }, meant === i ? 'here' : '');
          return el;
        }
        const it = guests[g];
        return h('div', { class: `seat taken${g === no - 1 && seating(s) ? ' last' : ''}`, style: place(i) }, g > AUNT ? svg('svg', { viewBox: '0 0 44 60', class: 'body', 'aria-hidden': 'true' }, svg('path', { d: 'M10 58V30h24v28M10 44h24M14 30V8h16v22', class: 'arms' })) : it ? figure(it) : person('aunt', '#8a5a6b'),
          it?.got ? mark(it) : '', h('span', {}, g > AUNT ? 'you' : it ? (it.banner === '' ? midway(it.name) : it.key === 'heard' ? 'a cousin' : it.banner) : 'the aunt'));
      }));
  }

  function saying(s: Skirmish, ennui: number): [string[], HTMLElement[]] {
    const x = s.supper;
    if (!laid(s)) {
      const all = whole(s);
      const enough = ennui >= all;
      const n = invited(s).length;
      return [[`They come through the door one after the other, ${COUNT[n] ?? 'all'} of them, theirs and yours, and you say on which chair each of them sits. In the end somebody has to put the candle out, and you say who. That holds for as long as this life lasts.`,
        x.put ? `It takes ${all} ennui. No habit spends what is put by for it, and it does not run out.` : `It takes ${all} ennui just now, more the more bands there are, and never more than ${DEAREST}. Nothing comes of saying nothing.`], [
        ...(enough || x.put ? [press('go', !enough ? `You are not bored enough (${all} ennui)` : waiting ? 'As soon as these have gone' : `Ask them in (${all} ennui)`, () => {
          if (!enough) return host.hinder(`It takes ${all} ennui to have them all sit down, and there is less than that.`);
          waiting = true;
          redo();
        }, !enough || waiting)] : []),
        ...(x.put ? [press('', 'Not this week', () => host.deed('uninvite', { what: 'all' }))] : enough ? [] : [press('go', `Say that they will be asked, for ${all}`, () => host.deed('invite', { what: 'all' }))]),
        press('', 'Not now', () => { waiting = false; redo(); close(); }),
      ]];
    }
    if (seating(s)) {
      const between = meant < 0 ? '' : (([a, b]) => (a === b ? `Between two empty chairs? Whoever sits, sits.` : `Between ${a} and ${b}? Whoever sits, sits.`))(beside(x.chairs, meant).map((g) => (g > AUNT ? 'you' : g < 0 ? 'an empty chair' : theOne(x.guests[g]))));
      const rule = 'It is the same cloth, turned over. Nobody can be sent anywhere tonight. Whoever put your candle out the last time talks of nothing else, and whoever did not cannot hear it any more. The others have something with one of yours.';
      return [[x.no === 0 ? rule : sits(x), arrives(x), between || (x.no === 0 ? 'Which chair?' : '')], []];
    }
    if (!choosing(s)) return [[...(x.course === 0 ? [sits(x)] : []), evening(x)], [press('go', ['Bring the soup', 'Go on', 'Go on', 'Go on'][x.course]!, () => host.deed('serve'))]];
    const glad = pleased(x);
    const not = [...new Set(x.guests.map((g) => g.banner))].filter((b): b is Banner => b !== '' && !glad.includes(b));
    const no = `${not.length > 2 ? `${cap(COUNT[not.length]!)} of the bands have` : `${cap(not.map((b) => `the one with the ${b}`).join(' and '))} ${not.length > 1 ? 'have' : 'has'}`} not had a good evening, and would say no.`;
    const all: readonly [value: string, name: string, more: string][] = [
      ...glad.map((b): [string, string, string] => [b, `The one with the ${b}`, `${STAYING[b] ?? ''} Two of them stay, and stand on your side from now on. Their kind does not come for it any more.`]),
      ['aunt', 'The aunt', 'She stays for a few days. There is only one of her, and she counts for two.'],
      ['nobody', 'Nobody', 'Let it burn. Whoever has had a good evening leaves somebody at home the next time.'],
    ];
    // All of them are in sight at once, and what would come of one is said when it has been touched.
    const one = all.find(([value]) => value === asking);
    const go = (value: string) => {
      // Asked twice, like a chair.
      if (asking === value) {
        last = farewell(value, clanOf(s, value as Banner)?.out ?? 0);
        asking = '';
        host.deed('snuffs', { who: value });
      } else asking = value;
      redo();
    };
    return [one ? [`${one[1]}. ${one[2]}`] : [evening(x), ...(not.length > 0 ? [no] : [])], all.map(([value, name]) =>
      h('button', { class: 'choice', 'data-key': `ask-${value}`, 'aria-pressed': String(value === asking), onclick: () => go(value) }, value !== asking ? name : value === 'nobody' ? 'Yes, let it burn' : value === 'aunt' ? 'Yes, the aunt' : 'Yes, this one'))];
  }

  function update(s: Skirmish, ennui: number) {
    const x = s.supper;
    people = s.people.map((p) => p.name);
    if (last !== '') {
      if (said === last) return;
      said = last;
      round.hidden = true;
      el.classList.remove('asks', 'seats');
      words.replaceChildren(h('p', {}, last));
      buttons.replaceChildren(press('go', 'Good night', () => { last = said = ''; close(); }));
      buttons.querySelector('button')!.focus({ preventScroll: true });
      return;
    }
    if (meant >= 0 && x.chairs[meant] !== -1) meant = -1;
    if (waiting) {
      if (laid(s) || ennui < whole(s)) waiting = false;
      else if (ready(s)) {
        waiting = false;
        host.deed('lay', { what: 'all' });
        return redo();
      }
    }
    // Whoever has asked them in waits for others to go, and that takes time.
    el.toggleAttribute('data-still', !waiting);
    const print = JSON.stringify([x.guests.length, x.chairs, x.no, x.course, x.put, meant, asking, laid(s) ? 0 : [whole(s), ennui >= whole(s), waiting]]);
    if (print === said) return;
    said = print;
    round.hidden = !laid(s);
    el.classList.toggle('asks', choosing(s));
    el.classList.toggle('seats', seating(s));
    const key = (document.activeElement as HTMLElement | null)?.dataset?.key;
    const had = el.contains(document.activeElement);
    if (laid(s)) drawRound(s);
    const [lines, does] = saying(s, ennui);
    const hall = seating(s) ? x.guests.slice(x.no + 1) : [];
    const now = seating(s) ? x.guests[x.no]! : undefined;
    words.replaceChildren(...lines.map((text, i) => (now && i === 1 ? h('div', { class: 'door' }, h('div', { class: 'stands-there' }, figure(now), now.got ? mark(now) : ''), h('p', {}, text)) : h('p', { class: now && i !== 1 ? 'aside' : '' }, text))),
      ...(hall.length > 0 ? [h('div', { class: 'hall', role: 'img', 'aria-label': `Still in the hall: ${hall.map(theOne).join(', ')}` }, h('span', {}, 'in the hall:'), ...hall.map((g) => figure(g)))] : []));
    buttons.replaceChildren(...does);
    el.querySelector('.below')!.scrollTop = 0;
    if (had) ((key ? el.querySelector<HTMLElement>(`[data-key="${key}"]`) : null) ?? buttons.querySelector<HTMLElement>('button') ?? round.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
  }
  return { el, update, stays: () => last !== '' };
}
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
