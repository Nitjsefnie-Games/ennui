import type { Life } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import { forLife } from '../../ui/forlife.ts';
import type { Host } from '../../ui/view.ts';
import { matters, MOST, PARTS, rest, share, TELLING, whole, type Side } from './bucket.ts';
import { keeping, PLACE_SAY, promised, TRAIT_SAY, type Hamlet, type Person, type Trait } from './rules.ts';

/** In a box 44 by 60, like everybody. */
export const PAIL = 'M11 35h22l-4 25H15zM10 36c0-19 24-19 24 0h-2.500c0-15-19-15-19 0z';
/** As many of either side as find a seat. */
const SEATS = 6;

/** What the button to it says, or nothing where there is nothing to hear. */
export function called(s: Hamlet, ennui: number): string {
  const { bucket: m } = s;
  return !matters(s) ? '' : m.told >= PARTS ? 'Whose bucket is it?' : m.told > 0 ? 'The rest of the bucket' : m.put ? `The bucket: ${Math.min(ennui, whole(s))} of ${whole(s)}` : 'The matter of the bucket';
}
/** What was said about it, for whoever has it to do. */
export const owing = (s: Hamlet): string => (matters(s) && s.bucket.put && s.bucket.told === 0 ? `You have said that you will hear about the bucket. It takes ${whole(s)} ennui.` : '');

/** What a night has made of it, for whoever settled it on the evening before or has said that they will listen. */
export function overnight(s: Hamlet, since: number): string | undefined {
  const { whose, when, sides: [a, b], at } = s.bucket;
  if (matters(s)) return s.bucket.told >= PARTS ? 'They have all waited for you. You have heard about the bucket, and have not said whose it is.' : s.bucket.put ? `The bucket has waited for you. You have said that you will hear about it, and it takes ${rest(s)} ennui${s.bucket.told > 0 ? ' more' : ''}.` : undefined;
  if (whose === '' || when < since) return undefined;
  if (whose === 'yours') return `Your bucket stands ${at === '' ? 'by the doors, with nothing in it' : `at ${PLACE_SAY[at]}`}, and is still yours. They have begun to fall out over a ladder.`;
  return whose === 'nobody' ? 'It has been nobody’s bucket for a whole night, and nobody has fallen out with anybody.' : `It has been ${(whose === 'first' ? a : b)!.name}’s bucket for a whole night. ${(whose === 'first' ? b : a)!.name}’s people have not asked you where to stand.`;
}
/** What will come of each answer, as far as anybody can guess. */
function guesses(a: Side, b: Side): readonly { whose: string; say: string; then: string }[] {
  const right = (x: Side, y: Side) => `Nobody hits ${x.name}’s people any more: whoever falls out with them goes somewhere else. ${y.name}’s people never again ask you for another place, and go where they like.`;
  return [
    { whose: 'first', say: `${a.name}’s`, then: right(a, b) }, { whose: 'second', say: `${b.name}’s`, then: right(b, a) },
    { whose: 'nobody', say: 'Nobody’s', then: 'All grudges end, and there is nothing left to fall out over. Whoever would have asks you for another place instead.' },
    { whose: 'yours', say: 'Mine', then: 'You will have a bucket, and can put it somewhere. They will have to find something else to fall out over.' },
  ];
}

/** The night on which all of it is told: those who hold with either side, the bucket between them, and what they say. */
export function hearing(host: Host, draw: (p: Person) => HTMLElement, close: () => void): { el: HTMLElement; update(s: Hamlet, ennui: number): void; focus(): void } {
  const hour = h('p', { class: 'hour' });
  const sides = [h('div', { class: 'hold' }), h('div', { class: 'hold' })] as const;
  const middle = h('div', { class: 'between', 'aria-hidden': 'true' });
  middle.innerHTML = `<i class="flame"></i><svg viewBox="8 18 28 43"><path fill-rule="evenodd" d="${PAIL}"/></svg>`;
  const spoken = h('div', { id: 'told-of-it', class: 'spoken', role: 'status' });
  const answers = h('div', { class: 'choice' });
  // The focus goes to an answer, and whoever hears the page is to hear first what it is an answer to.
  const el = h('div', { class: 'matter', role: 'group', 'aria-label': 'The matter of the bucket', 'aria-describedby': spoken.id, hidden: true, 'data-still': true }, hour, h('div', { class: 'both' }, sides[0], middle, sides[1]), spoken, answers);
  let said = '';
  /** Somebody has been asked, and has heard the last of it. */
  let asked = false;
  const on = () => host.deed('hear', { what: 'on' });
  const bed = (say: string) => h('button', { class: 'bed', onclick: close }, say);

  function saying(s: Hamlet, ennui: number): [string, string[], HTMLElement[]] {
    const { bucket: m } = s;
    const [a, b] = m.sides as [Side, Side];
    if (m.told === 0) {
      const enough = ennui >= whole(s);
      return ['They have all evening. They have had all evening for years.', [
        `It is told from the beginning, by ${a.name}’s people and by ${b.name}’s people, and it takes as much ennui as there is of it: ${whole(s)} as things stand, one more with every quarrel, and never more than ${MOST}. In the end they want to be told whose bucket it is. That is said once, and stands for as long as this life does.`,
        enough && ennui - whole(s) < keeping(s) ? `It leaves you ${ennui - whole(s) || 'no'} ennui, and it takes ${s.dead.some((d) => d.id === s.word.who) ? '' : 'about '}${keeping(s)} to keep your word to ${promised(s)!.name}.` : m.put ? 'You have said that you will hear it. No habit spends what is put by for that, and it does not run out.' : 'If you say that you will hear it, no habit spends what is put by for it. Nothing comes of saying nothing.',
      ], [
        ...(enough || m.put ? [h('button', { class: 'telling', 'aria-disabled': String(!enough), onclick: () => (enough ? on() : host.hinder(`It takes ${whole(s)} ennui to hear all of it, and there is less than that.`)) }, enough ? `Hear it from the beginning (${whole(s)} ennui)` : `You are not bored enough (${whole(s)} ennui)`)] : []),
        ...(m.put ? [h('button', { onclick: () => host.deed('defer', { what: 'bucket' }) }, 'Take back that you will hear it')] : enough ? [] : [h('button', { class: 'telling', onclick: () => host.deed('listen', { what: 'bucket' }) }, 'Say that you will hear it')]),
        bed('Not now'),
      ]];
    }
    const { hour: time, say, yes } = TELLING[m.told - 1]!;
    if (m.told < PARTS) asked = false;
    if (m.told < PARTS) {
      const next = share(s);
      return [time, [say(m)], [h('button', { class: 'telling', 'aria-disabled': String(ennui < next), onclick: () => (ennui < next ? host.hinder(`The next of it takes ${next} ennui.`) : on()) }, ennui < next ? 'You are not bored enough for the rest' : yes), bed('Get up for a moment')]];
    }
    if (!asked) return [time, [say(m)], [h('button', { class: 'telling', onclick: () => { asked = true; update(state(host.life()), 0); } }, 'So whose is it?'), bed('Get up for a moment')]];
    return [time, [`${a.name}’s people are whoever ${TRAIT_SAY[a.trait]}, and ${b.name}’s whoever ${TRAIT_SAY[b.trait]}. What you say now holds for as long as this life does.`], [...forLife(guesses(a, b).map(({ whose, ...x }) => ({ value: whose, ...x })), 'verdict', (whose) => { host.deed('judge', { whose }); close(); }, true), bed('They will have to wait for that')]];
  }

  function update(s: Hamlet, ennui: number) {
    const { sides: both, told } = s.bucket;
    if (both.length < 2) return;
    both.forEach(({ name, trait }, i) => {
      const there = s.people.filter((p) => p.trait === (trait as Trait)).slice(0, SEATS);
      const print = `${name}|${there.map((p) => p.id)}`;
      const box = sides[i]!;
      if (box.dataset.is === print) return;
      box.dataset.is = print;
      box.replaceChildren(h('div', { class: 'row' }, ...there.map(draw)), h('small', {}, `${name}’s people`));
    });
    const [time, lines, buttons] = saying(s, ennui);
    hour.textContent = time;
    el.classList.toggle('asks', told >= PARTS && asked);
    const print = lines.join() + buttons.map((x) => `${x.textContent}${x.getAttribute('aria-disabled')}`).join();
    if (print === said) return;
    said = print;
    const had = answers.contains(document.activeElement);
    spoken.replaceChildren(...lines.map((x) => h('p', {}, x)));
    answers.replaceChildren(...buttons);
    if (had) answers.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }
  const state = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
  return {
    el, update,
    focus: () => answers.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }),
  };
}
