import type { Life } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import { forLife } from '../../ui/forlife.ts';
import type { Host } from '../../ui/view.ts';
import { over } from './bucket.ts';
import { amid, costs, hangs, HOURS, isOn, knowers, SAYS, sayings, type Beside, type Saying } from './coat.ts';
import { HATES } from './signs.ts';
import { find, folk, grown, PLACE_SAY, type Hamlet, type Person, type Trait } from './rules.ts';

/** In a box 44 by 60, like everybody: the coat on its hook, and somebody in it. */
const COAT = 'M16 13q6-4 12 0l7 4q3 2 3.500 6l3.500 21-6 1-3-14 2 26H9l2-26-3 14-6-1 3.500-21q.5-4 3.500-6zM21 24h2v2h-2zM21 32h2v2h-2zM21 40h2v2h-2z';
const HOOK = 'M20.500 12V6a3 3 0 1 1 5 2l-1.500-1.500a1 1 0 1 0-1.500-.5v6z';
const WORN = 'M12 9q2-1 4-1l1-6h10l1 6q2 0 4 1v2H12zM18 11h8v3h-8zM15 57h6v3h-7zM23 57h6l1 3h-7z';

type Say = (n: string, x: string, it: string) => string;
/** What they say about whoever it is that moves them about, to somebody who is one of them. */
const ABOUT: readonly Say[] = [
  (n) => `“It means well,” says ${n}. Nobody had asked.`,
  (n) => `“Do you think that it sleeps?” asks ${n}, and points up with an elbow. “It has sat there for as long as anybody can remember. Nobody has ever seen it do anything else.”`,
  (n) => `“If it points at you, go,” says ${n}. “It is quicker. And it is always so pleased.”`,
  (n) => `“They say that it is bored,” says ${n}. “Up there, with a candle and a whole wall. We have a field.”`,
  (n) => `“You have to look busy,” ${n} tells you, without moving their lips. “It goes for whoever is only standing about.”`,
  (n) => `“It dropped somebody once,” says ${n}. “It picked them up again and looked round, to see whether anybody had noticed. We had all noticed.”`,
  (n) => `“One gets used to it,” says ${n}. “It has cold fingers.”`,
  (n) => `“It breathes,” says ${n}. “In summer one does not hear it. In winter one is glad of that.”`,
];
/** And once they have said that they know who it is. */
const TO_YOU: readonly Say[] = [
  (n) => `“I would never say it to its face,” says ${n}, to your face. “But it has got better at it.”`,
  (n) => `“It has walked about among us, they say, in a coat,” says ${n}, and picks a thread off your sleeve. “One would notice a thing like that.”`,
  (n) => `${n} says that it is a good sort, on the whole, rather loudly, and in the direction of your collar.`,
  (n) => `“If it were here,” says ${n}, “I would tell it to go to bed now and then.” There is a pause. “But it is not here.”`,
];
/** What they say of themselves, and what of it is meant for nobody. */
const CONFIDES: Readonly<Record<Exclude<Beside['told'], 'temper'>, readonly Say[]>> = {
  goat: [(n) => `${n} looks at you for a long time. It takes your sleeve into its mouth, gently, and lets go of it again. It is not going to tell anybody.`],
  soul: [
    (n) => `“It does not suit you,” says ${n}, without turning round. “I have not said anything. The others are enjoying it so much.”`,
    (n) => `“Back to front,” says ${n}, and goes on working. You turn the coat round. “No,” says ${n}. “It was right before.”`,
  ],
  small: [
    (n) => `“Are you the one from up there?” asks ${n}, who is small. Three people have a cough at the same time.`,
    (n) => `${n}, who is small, has put a hand into your sleeve to see where it ends. It has not come to the end yet.`,
    (n) => `${n} is small, and wants to know whether you have brought anything. You have brought a coat. ${n} has seen that.`,
  ],
  cross: [
    (n, x) => `“I have nothing against ${x},” says ${n}. “I have only stopped talking to ${x}, and I count what ${x} eats.”`,
    (n, x) => `“If ${x} came and said one word I would let it go,” says ${n}. “I have told everybody so. Except for ${x}.”`,
    (n, x, it) => `“It is about the ${it},” says ${n}. “${x} knows what was said. I have forgotten it. But ${x} knows.”`,
    (n, x) => `“I am waiting for ${x} to be sorry,” says ${n}. “I am a patient person. I could go on like this for ever.”`,
  ],
  sulks: [
    (n) => `“I asked three times,” says ${n}, from below. “Then I sat down. One is heard up there, they say, if one sits for long enough.”`,
    (n) => `“I am not tired,” says ${n}, who is sitting on the ground. “I am an example.”`,
  ],
  wish: [
    (n, x) => `“It is all right here,” says ${n}, and looks across to ${x} for a while. “It is all right.”`,
    (n, x) => `“I would have been good at ${x},” says ${n}. “Here I am only here.”`,
    (n, x) => `“Do not tell anybody,” says ${n}. “But when nobody is looking I face towards ${x}.”`,
    (n, x) => `“Have you ever been at ${x}?” asks ${n}. You have not. “No,” says ${n}. “One is not asked.”`,
  ],
  knows: [
    (n, x) => `${n} knows ${x}, and would tell anybody. “But they would have to ask,” says ${n}, “and they are all so busy.”`,
    (n, x) => `“I could explain ${x} to you,” says ${n}. You say that this would be nice. ${n} had not expected that, and has to think where it begins.`,
    (n, x) => `“Nobody thanks one for knowing ${x},” says ${n}. You thank them. “That is not how I meant it,” says ${n}, and is pleased until noon.`,
  ],
};
const TEMPER: Readonly<Record<Trait, Say>> = {
  looks: (n) => `“There is somebody up there,” says ${n}. “I wave, now and then. It would be rude not to.”`,
  thrifty: (n) => `“That is a good coat,” says ${n}, and feels the hem. “There are four coats in that.”`,
  counts: (n, x) => `“With you that makes ${x},” says ${n}. “This morning it was one fewer. I am not saying anything. I only count.”`,
  afraid: (n) => `“You are not going back out there tonight?” asks ${n}. “I would leave a light on. I leave one on in any case.”`,
  hungry: (n) => `“Are you going to finish that?” asks ${n}. You were not eating anything. “It was worth a try,” says ${n}.`,
  gentle: (n) => `${n} does up the one button that you had forgotten. Nothing is said about it, by either of you.`,
  sings: (n) => `${n} is humming, and stops when you join in. “Nobody has ever known the second verse,” says ${n}. You have hummed the second verse.`,
  why: (n) => `“Why is your sleeve burnt?” asks ${n}. “Why only the one? Why do you hold it like that? Why do you not say?”`,
  tells: (n) => `“I am not supposed to say this,” says ${n}, and says it. Half of it you had known. The other half was about you.`,
  restless: (n) => `${n} was about to tell you something, and has had to see to something else. You have the first half of the sentence. It was going to be a good one.`,
  stubborn: (n) => `“I stand here because I want to,” says ${n}. “It has had the same idea. That is a coincidence.”`,
  goat: (n) => n,
};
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
];
/** The day on which it is no secret any more. */
const KNOWN = EVENINGS.length;
/** What they say to each other, by what somebody has said to them. */
const SAID: Readonly<Record<Saying, string>> = { mend: 'They are sorry, you know', teach: 'How do you do that?', stay: 'Nobody does that as you do', hand: 'It means well' };
const TIMES = ['It is morning.', 'It is noon.', 'The shadows are getting long.', 'It is getting dark.'];

/** What the button to it says, or nothing where there is none. */
export function sayCoat(s: Hamlet, ennui: number): string {
  return isOn(s) ? 'Back into the coat' : !hangs(s) ? '' : ennui < costs(s) ? `The coat: ${ennui} of ${costs(s)}` : 'The coat on the hook';
}
/** What somebody has said: about the hand, by what it has done with them, and then about themselves. */
export function overheard(s: Hamlet, i: number, called: (habit: number) => string | undefined): string[] {
  const { n, beside } = s.coat!;
  const { who, told, of = 0, what } = beside[i]!;
  const p = find(s, who);
  if (!p) return ['Whoever stood there is not there any more.'];
  const way = n * HOURS + i;
  const pick = (all: readonly Say[], x = '') => all[way % all.length]!(p.name, x, over(s));
  if (told === 'goat' || told === 'soul' || told === 'small') return [pick(CONFIDES[told])];
  const rule = p.by !== 0 && called(p.by);
  const about = n >= KNOWN ? pick(TO_YOU) : i === 0 && p.kept && p.at !== '' ? `“It was the hand that put me here,” says ${p.name}. “Itself. I have not washed that shoulder since.”`
    : i === 1 && rule ? `“I used to be somewhere else,” says ${p.name}. “Then there was a rule. It is called ‘${rule}’. One would like to know who calls it that.”`
    : i === 2 && p.paid ? `“It sat up with me for a whole night once, and told me about ${p.paid},” says ${p.name}. “I had only asked what time it was.”`
    : i === 2 && s.bucket.whose === 'yours' ? `“It has a bucket,” says ${p.name}. “It said so itself. Nobody had the heart.”` : pick(ABOUT);
  const foe = find(s, of);
  const mine = told === 'cross' && foe ? pick(CONFIDES.cross, foe.name) : told === 'wish' ? pick(CONFIDES.wish, PLACE_SAY[p.wish]) : told === 'sulks' ? pick(CONFIDES.sulks)
    : told === 'knows' && what ? (knowers(s, what) === 1 && way % 2 === 0 ? `“When I am gone nobody will know ${SAYS[what]},” says ${p.name}. “I have mentioned it. They all said that it was a pity.”` : pick(CONFIDES.knows, SAYS[what]))
    : TEMPER[p.trait](p.name, String(folk(s) + 1), '');
  return [about, mine];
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
    if (late === 1) return { time: TIMES[HOURS]!, here: [], lines: [(EVENINGS[times] ?? AFTER[times % AFTER.length]!)(folk(s))], buttons: [h('button', { class: 'telling', onclick: goes(2) }, 'Say something before you go'), leave('Step out for a moment')] };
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
    scene.replaceChildren(...(late && isOn(s) ? beside.flatMap(({ who }) => find(s, who) ?? []).map((x) => one(figure[x.trait], looks(s, x))) : []), one(isOn(s) ? COAT + WORN : COAT + HOOK, 'you'), ...(p ? [one(figure[p.trait], looks(s, p))] : []), ...(foe ? [one(figure[foe.trait], `far ${looks(s, foe)}`)] : []));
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
