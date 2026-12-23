import { h } from '../../ui/dom.ts';
import type { Host } from '../../ui/view.ts';
import { person, thing } from './art.ts';
import { came, DEAREST, evening, HOURS, ready, rest, sayYours, share, SPARE, timeOf, turned, whole, wondered } from './keeping.ts';
import type { How } from './law.ts';
import type { Statute } from './rules.ts';
import { keyOf } from './words.ts';

/** What the button to it says, or nothing where nobody has asked. */
export const invited = (s: Statute, ennui: number): string => (!ready(s) || turned(s) ? '' : s.keep.put ? `${Math.min(ennui, whole(s))} of ${whole(s)}` : 'for a day');
/** What waits for whoever has begun with it or said that they will. */
export const owing = (s: Statute): string => (!wondered(s) || !s.keep.put ? '' : evening(s) ? 'You have been through a whole day by your own laws, and have not said yet how the board is to be read.'
  : s.keep.told > 0 ? `The board hangs the wrong way round, and you are halfway through a day by it. The rest takes ${rest(s)} ennui.` : `You have said that you will keep your own laws for a day. It takes ${whole(s)} ennui.`);
const FIRST: Readonly<Record<Exclude<How, ''>, string>> = {
  meant: 'It was the first night on which they went by what you had meant.', turns: 'It was the first night with days off.', names: 'It was the first night with names on the board.', letter: 'It was a night like any other for the board, and it was read to the letter.',
};
/** What a night has made of it, for whoever has said how it is to be read on the evening before, or has said that they will find out. */
export const overnight = (s: Statute, since: number): string | undefined => owing(s) || (s.how !== '' && s.keep.at >= since ? FIRST[s.how] : undefined);

/** What is known beforehand of each way of reading it. */
const GUESSES: readonly { how: string; say: string; then: string }[] = [
  { how: 'meant', say: 'By what I meant', then: 'What is nearly the same is the same: a duck will do for a goose, without your having to say so. Whoever is stopped for nearly doing it is stopped as well, harmless or not. What has to be said from then on is what something is not.' },
  { how: 'turns', say: 'With a day off', then: 'Every line has a day on which it does not hold, one after the other. Whoever knows that it is coming waits for it, and thinks of nothing cleverer. You say whose turn it is. Nobody will miss it.' },
  { how: 'names', say: 'By name', then: 'Beside each line stands whom it is about. There is room for three. They will think of nothing cleverer, with everybody looking, and nobody else is stopped by it. Nor is anybody else kept from anything.' },
  { how: 'letter', say: 'To the letter', then: 'As up to now. They would be a little disappointed, and very relieved.' },
];

/** Whoever has been through it in another life knows how it goes. */
const known = (host: Host): boolean => 'rule:statute.keeping' in host.life().known;

/** A day by their own laws. The board hangs with its back to them, and everybody is there. */
export function walk(host: Host): { el: HTMLElement; update(s: Statute, ennui: number): void } {
  const picture = h('div', { class: 'walk-picture', 'aria-hidden': 'true' });
  const words = h('div', { class: 'walk-told', role: 'status' });
  const answers = h('div', { class: 'walk-answers' });
  const el = h('section', { class: 'walk', 'data-still': true, 'aria-label': 'A day by your own laws', hidden: true }, picture, words, answers);
  let before = '';
  /** Somebody has heard how the day went, and is about to say how the board is read. */
  let asked = false;
  const go = (say: string, n: number, ennui: number) => h('button', { class: 'main', 'data-key': 'on', 'aria-disabled': String(ennui < n), onclick: () => (ennui >= n ? host.deed('hour', { what: 'day' }) : host.hinder(`The next hour takes ${n} ennui.`)) }, ennui >= n ? say : 'You are not bored enough for the next hour');

  function draw(s: Statute) {
    const { hour } = s.keep;
    const what = hour ? keyOf((hour.ways[Math.max(0, hour.did ?? 0)] ?? '').split(' ')[2] ?? '') : '';
    picture.replaceChildren(
      h('div', { class: 'back' }, h('i', {}), h('span', {}, ...Array.from({ length: HOURS }, (_, i) => h('b', { class: { 1: 'past', x: 'past broken', 0: 'past spared' }[s.keep.marks[i] ?? ''] ?? (i === s.keep.told - 1 ? 'now' : '') })))),
      h('div', { class: 'crowd' }, ...s.cast.slice(0, 8).map((p, i) => person(i, p.want === 'kid' ? 'child' : p.trait === 'goat' ? 'goat' : undefined, hour?.did === undefined ? 'down' : hour.law ? 'up' : 'out')), what && thing(what)),
    );
  }

  function saying(s: Statute, ennui: number): [HTMLElement[], (HTMLElement | false)[]] {
    const { keep } = s;
    const hour = keep.hour!;
    const p = (text: string, cls?: string) => h('p', { class: cls }, text);
    if (hour.did === undefined) {
      asked = false;
      const left = SPARE - keep.without;
      const act = (way: string) => () => { host.deed('act', { way }); };
      return [[p(timeOf(hour).at, 'dim'), p(timeOf(hour).say(hour.of))], [
        ...hour.ways.map((_, i) => h('button', { 'data-key': `way-${i}`, onclick: act(String(i)) }, `${sayYours(hour, i)}.`)),
        h('button', { class: 'spare', 'data-key': 'way-none', 'aria-disabled': String(left <= 0 && hour.free), onclick: () => (left > 0 || !hour.free ? act('none')() : host.hinder('You have done without twice already, and they have begun to feel sorry for you.')) },
          left === 2 ? 'Do without. That can be done twice' : left === 1 ? 'Do without. That can be done once more' : hour.free ? 'There is nothing more that you could do without' : 'Do without. This time everybody can see that there is no other way'),
      ]];
    }
    const did = hour.did < 0 ? undefined : p(`${sayYours(hour, hour.did)}.`, hour.law ? 'did bad' : 'did good');
    if (keep.told < HOURS) return [[p(timeOf(hour).at, 'dim'), ...(did ? [did] : []), p(came(s))], [go('Go on', share(s), ennui)]];
    if (!asked) return [[p(timeOf(hour).at, 'dim'), ...(did ? [did] : []), p(came(s))], [h('button', { class: 'main', 'data-key': 'on', onclick: () => { asked = true; before = ''; update(host.life().pastimes.statute!.s as Statute, host.life().ennui); } }, 'And then it is morning')]];
    const gone = s.laws.filter((l) => keep.broke.includes(l.id)).length;
    return [[p(keep.broke.length === 0 ? known(host) ? 'You have kept every one of them for a whole day. They are looking at you as one looks at somebody who has practised.' : `You have kept every one of them for a whole day. “So it can be done,” says ${keep.by}. Nobody had been sure of that, and you least.`
      : `“If you cannot, nobody has to,” says ${keep.by}. ${gone === 0 ? 'Whatever you broke is not on the board any more in any case.' : gone === 1 ? 'The line that you broke is wiped out.' : 'The lines that you broke are wiped out.'}`),
    p(known(host) ? 'They turn the board round again, and wait for you to say how it is to be read. Whatever you say holds for as long as this life lasts.' : 'They turn the board round again. “But how is one to read it?” Nobody has ever said. Whatever you say now holds for as long as this life lasts.')],
    GUESSES.map(({ how, say, then }) => h('button', { class: 'guess', 'data-key': `how-${how}`, onclick: () => { host.deed('readby', { how }); } }, h('b', {}, `${say}.`), ' ', h('small', {}, then)))];
  }

  function update(s: Statute, ennui: number) {
    const on = turned(s);
    el.hidden = !on;
    if (!on) { before = ''; return; }
    const [lines, buttons] = saying(s, ennui);
    const print = JSON.stringify([s.keep.told, s.keep.hour, s.keep.without, asked, buttons.map((x) => x && `${x.textContent}${x.getAttribute('aria-disabled')}`)]);
    if (print === before) return;
    before = print;
    const had = el.contains(document.activeElement) || document.activeElement === document.body;
    el.classList.toggle('asks', asked && evening(s));
    draw(s);
    words.replaceChildren(...lines);
    answers.replaceChildren(...buttons.filter((x): x is HTMLElement => !!x));
    el.scrollTop = 0;
    if (had) answers.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }
  return { el, update };
}

/** What there is to say about it before it is begun, in the place where the others are talked about. */
export function aboutDay(host: Host, s: Statute, ennui: number): (Node | string)[] {
  const all = whole(s);
  const enough = ennui >= all;
  const { put, by } = s.keep;
  return [
    h('p', { class: 'did asks' }, `${by} would like to know whether you keep them as well.`),
    h('div', { class: 'acts' },
      ...(enough || put ? [h('button', { class: 'main', 'data-key': 'begin', 'aria-disabled': String(!enough), onclick: () => (enough ? host.deed('hour', { what: 'day' }) : host.hinder(`It takes ${all} ennui to keep them for a whole day, and there is less than that.`)) }, enough ? `Begin (${all} ennui)` : `You are not bored enough (${all} ennui)`)] : []),
      ...(put ? [h('button', { 'data-key': 'unvow', onclick: () => host.deed('unvow', { what: 'day' }) }, 'Some other day')] : enough ? [] : [h('button', { class: 'main', 'data-key': 'vow', onclick: () => host.deed('vow', { what: 'day' }) }, `Say that you will (${all} ennui)`)])),
    h('p', {}, known(host) ? 'You know how it goes: the board to the wall, everybody along, and you with nothing but what you remember of it. A line that you break is wiped out. In the evening you say how it is to be read, for as long as this life lasts.' : 'They would turn the board to the wall and go along with you, from breakfast until the light is out. You would have to know by heart what it says, and what its words have come to mean. A line that you break is wiped out: if you cannot keep it, nobody has to. In the evening you say how the board is to be read, for as long as this life lasts.'),
    h('p', { class: 'dim' }, `It takes more ennui the more its words have come to mean, and never more than ${DEAREST}. ${put ? 'No habit spends what is put by for it.' : 'Nothing comes of saying nothing.'}`),
  ];
}
