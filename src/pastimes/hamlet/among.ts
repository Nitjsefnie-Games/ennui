import type { Life } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import { forLife } from '../../ui/forlife.ts';
import type { Host } from '../../ui/view.ts';
import { over } from './bucket.ts';
import { onCoat } from './button.ts';
import { amid, costs, costsAt, hangs, HOURS, isOn, SAYS, sayings, type Saying } from './coat.ts';
import { HATES } from './signs.ts';
import { aboutHand, aboutThem, LAST_TO_KNOW, type Say } from './whispers.ts';
import { find, folk, grown, PLACE_SAY, type Hamlet, type Person, type Trait } from './rules.ts';

/** In a box 44 by 60, like everybody: the coat on its hook, and somebody in it. */
const COAT = 'M16 13q6-4 12 0l7 4q3 2 3.500 6l3.500 21-6 1-3-14 2 26H9l2-26-3 14-6-1 3.500-21q.5-4 3.500-6z';
/** Its buttons, from above. What was given away is missing, and the last to go is the one at the top. */
const DONE_UP = [24, 32, 40].map((y) => `M21 ${y}h2v2h-2z`);
const coat = (s: Hamlet): string => COAT + DONE_UP.slice(0, onCoat(s)).join('');
const HOOK = 'M20.500 12V6a3 3 0 1 1 5 2l-1.500-1.500a1 1 0 1 0-1.500-.5v6z';
const WORN = 'M12 9q2-1 4-1l1-6h10l1 6q2 0 4 1v2H12zM18 11h8v3h-8zM15 57h6v3h-7zM23 57h6l1 3h-7z';

/** How the day ends, the first four times and after that. */
const EVENINGS: readonly ((heads: number) => string)[] = [
  () => 'You walk back with them. Somebody has seen your sleeve. “You want to be careful with candles,” they say, and hold the door open.',
  () => 'They sit down on the wall together after work. A place is left on it. Nobody has said anything about that. It is only somewhat wider than the others.',
  () => 'A child has walked behind you all day, and has done your walk. You had not known that you had one. Everybody else had.',
  (heads) => `They have known all along. It is mentioned over the soup, in passing: there are ${heads} of them, and they do know each other. They had made the coat themselves, going by the size of the hand. “You looked so bored up there,” somebody says. “We thought that you might like a day out.”`,
];
const AFTER = [
  () => 'They have laid a spoon for you. It is the good one. Nobody looks up as you sit down, and that has taken them some practice.',
  () => 'Somebody asks whether you will be wanting the coat again, and when. It is because of the soup.',
  () => 'They have kept something back for you to do. It is the lamp. You are said to be good with lamps.',
  () => 'On the way back one of them takes your arm, since it is steep there. It is not steep. They had thought that you might not know that.',
  () => 'There is some pushing over who sits next to you. In the end nobody does, and all of them have seen to it that they can look.',
  () => 'They want to know what they look like from up there. Small, you say. It goes round the table, and they seem to be pleased with it.',
];
/** What they say to each other, by what somebody has said to them. */
const SAID: Readonly<Record<Saying, string>> = { mend: 'They are sorry, you know', teach: 'How do you do that?', stay: 'Nobody does that as you do', hand: 'It means well', look: 'They keep looking at you' };
const TIMES = ['It is morning.', 'It is noon.', 'The shadows are getting long.', 'It is getting dark.'];

/** What the button to it says, or nothing where there is none. */
export function sayCoat(s: Hamlet, ennui: number): string {
  return isOn(s) ? 'Back into the coat' : !hangs(s) ? '' : ennui < costs(s) ? `The coat: ${ennui} of ${costs(s)}` : 'The coat on the hook';
}
/** What somebody has said: about the hand, by what it has done with them, and then about themselves. */
export function overheard(s: Hamlet, i: number, called: (habit: number) => string | undefined): string[] {
  const { n, beside } = s.coat!;
  const { who, told, of = 0, what, about, mine, odd } = beside[i]!;
  const p = find(s, who);
  if (!p) return ['Whoever stood there is not there any more.'];
  // A day in the coat from before it was written down which of it is said goes by the hour.
  const pick = (all: readonly Say[], x: string, which: number = (n * HOURS + i) % all.length) => all[which]?.(p.name, x, over(s));
  const them = aboutThem(told, p.trait);
  const which = typeof mine === 'number' ? mine : undefined;
  if (told === 'goat' || told === 'soul' || told === 'small') return [pick(them, '', which) ?? them[0]!(p.name, '', '')];
  const rule = odd === 'rule' && called(p.by);
  const hand = odd === 'hand' ? `“It was the hand that put me here,” says ${p.name}. “Itself. I have not washed that shoulder since.”`
    : rule ? `“I used to be somewhere else,” says ${p.name}. “Then there was a rule. It is called ‘${rule}’. One would like to know who calls it that.”`
    : odd === 'paid' && p.paid ? `“It sat up with me for a whole night once, and told me about ${p.paid},” says ${p.name}. “I had only asked what time it was.”`
    : odd === 'bucket' ? `“It has a bucket,” says ${p.name}. “It said so itself. Nobody had the heart.”` : pick(aboutHand(n), '', about);
  const x = told === 'cross' ? find(s, of)?.name : told === 'wish' ? PLACE_SAY[p.wish] : told === 'knows' ? what && SAYS[what] : String(folk(s) + 1);
  // Whatever it was about can be over by the time that it is read once more.
  const own = x === undefined ? undefined : mine === 'last' ? LAST_TO_KNOW(p.name, x) : pick(them, x, which);
  return [hand, own].filter((line) => line !== undefined);
}

/** What can be seen on them from there. */
const signs = (s: Hamlet, p: Person): string => (p.trait === 'goat' ? '' : p.hate !== 0 && find(s, p.hate) ? HATES : p.sulks ? '–' : p.at !== '' && grown(s, p) && p.wish !== p.at && s.open.includes(p.wish) ? '?' : '');
const SIGNS: Readonly<Record<string, string>> = { [HATES]: ', who has fallen out with somebody', '–': ', who has sat down', '?': ', who would like to be somewhere else' };
/** The day as one of them: who is about, beside whom somebody stands, what they say, and in the evening what there is to say to them. */
export function among(host: Host, figure: Readonly<Record<Trait, string>>, one: (d: string, looks: string) => Node, named: (habit: number) => string | undefined, close: () => void): { el: HTMLElement; update(s: Hamlet, ennui: number): void; focus(): void } {
  const hour = h('p', { class: 'hour' });
  const scene = h('div', { class: 'scene', 'aria-hidden': 'true' });
  const crew = h('div', { class: 'round', role: 'group', 'aria-label': 'Beside whom you could stand' });
  const spoken = h('div', { id: 'said-in-a-coat', class: 'spoken', role: 'status' });
  const answers = h('div', { class: 'choice' });
  const el = h('div', { class: 'evening among', role: 'group', 'aria-label': 'A day as one of them', 'aria-describedby': spoken.id, hidden: true, 'data-still': true }, hour, scene, spoken, crew, answers);
  let print = '';
  /** Whoever has heard the last of them goes on to the evening by themselves, and from there to what they could say. */
  let late: 0 | 1 | 2 = 0;
  const goes = (to: 1 | 2) => () => { late = to; update(state(host.life()), host.life().ennui); focus(); };
  const looks = (s: Hamlet, p: Person) => (grown(s, p) ? '' : 'small');
  const leave = (say: string) => h('button', { class: 'bed', onclick: close }, say);

  function saying(s: Hamlet, ennui: number): { time: string; lines: string[]; buttons: HTMLElement[]; here: Person[] } {
    const n = s.coat!.beside.length;
    const all = amid(s);
    if (!isOn(s)) {
      const enough = ennui >= costs(s);
      return { time: 'It hangs by the doors.', here: [], lines: [
        'Whoever puts it on is one of them for a day. You can stand beside three of them, and hear what nobody says to a hand.',
        `In the evening you can say one thing yourself, going by what you have heard, and they say it to each other from then on, and live by it.${s.coat!.says ? ` So far they say: “${SAID[s.coat!.says]}”` : ''}`,
        ...(s.coat!.n > 0 && costs(s) > costsAt(s.coat!.n - 1) ? [`It was ${costsAt(s.coat!.n - 1)} ennui the last time. Somebody has brushed it since, and that is on the bill.`] : []),
      ], buttons: [
        h('button', { class: 'telling', 'aria-disabled': String(!enough), onclick: () => (enough ? host.deed('coat', { what: 'coat' }) : host.hinder(`It takes ${costs(s)} ennui, and there is less than that.`)) }, enough ? `Put it on (${costs(s)} ennui)` : `You are not bored enough (${ennui} of ${costs(s)} ennui)`),
        leave('Leave it there'),
      ] };
    }
    const words = sayings(s);
    if (n === 0) late = 0;
    if (n === 0 && words.length === 0) return { time: TIMES[0]!, here: all, lines: ['It smells of tallow, and comes down to your ankles. You have walked right through the middle of them, and nobody has looked twice.', 'Beside whom do you stand?'], buttons: [leave('Step out for a moment')] };
    if (words.length === 0) return { time: TIMES[n]!, here: all, lines: overheard(s, n - 1, named), buttons: [leave('Step out for a moment')] };
    if (late === 0) return { time: TIMES[HOURS - 1]!, here: [], lines: overheard(s, n - 1, named), buttons: [h('button', { class: 'telling', onclick: goes(1) }, 'Walk back with them'), leave('Step out for a moment')] };
    const times = s.coat!.n;
    if (late === 1) return { time: TIMES[HOURS]!, here: [], lines: [(EVENINGS[times] ?? AFTER[(times - EVENINGS.length) % AFTER.length]!)(folk(s))], buttons: [h('button', { class: 'telling', onclick: goes(2) }, 'Say something before you go'), leave('Step out for a moment')] };
    return { time: `One thing, and they live by it until you come and say another.${s.coat!.says ? ` So far: “${SAID[s.coat!.says]}”` : ''}`, here: [], lines: [],
      buttons: [...forLife(words.map(({ what, say, then }) => ({ value: what, say, then })), 'verdict', (what) => { host.deed('murmur', { what }); close(); }), leave('They will have to wait for that')] };
  }
  function update(s: Hamlet, ennui: number) {
    if (!s.coat) return;
    const { time, lines, buttons, here } = saying(s, ennui);
    const { beside } = s.coat;
    const last = late ? undefined : beside.at(-1);
    const now = [time, ...lines, ...buttons.map((x) => `${x.textContent}${x.getAttribute('aria-disabled')}`), ...here.map((p) => p.id), beside.length].join('|');
    if (now === print) return;
    print = now;
    hour.textContent = time;
    el.classList.toggle('asks', late === 2 && isOn(s));
    const [p, foe] = [last && find(s, last.who), last?.of && find(s, last.of)];
    scene.replaceChildren(...(late && isOn(s) ? beside.flatMap(({ who }) => find(s, who) ?? []).map((x) => one(figure[x.trait], looks(s, x))) : []), one(coat(s) + (isOn(s) ? WORN : HOOK), 'you'), ...(p ? [one(figure[p.trait], looks(s, p))] : []), ...(foe ? [one(figure[foe.trait], `far ${looks(s, foe)}`)] : []));
    spoken.replaceChildren(...lines.map((x) => h('p', {}, x)));
    const had = el.contains(document.activeElement);
    crew.hidden = here.length === 0;
    crew.replaceChildren(...here.map((x) => {
      const was = beside.some((y) => y.who === x.id);
      const el = h('button', { class: `one ${looks(s, x)}${was ? ' left' : ''}`, 'aria-disabled': String(was), 'data-mark': signs(s, x), 'aria-label': `Stand beside ${x.name}${SIGNS[signs(s, x)] ?? ''}`, onclick: () => (was ? host.hinder(`You have stood beside ${x.name} today.`) : host.deed('beside', { who: `p${x.id}` })) }, h('span', {}, x.name));
      el.prepend(one(figure[x.trait], ''));
      return el;
    }));
    answers.replaceChildren(...buttons);
    if (had) focus();
  }
  const state = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
  const focus = () => (crew.querySelector<HTMLElement>('button:not([aria-disabled="true"])') ?? answers.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
  return { el, update, focus };
}
