import { h } from '../../ui/dom.ts';
import { forLife } from '../../ui/forlife.ts';
import type { Host } from '../../ui/view.ts';
import { answers, called, crowds, heardOf, IN, loud, near, OUT, outward, speaker, speech, STEP, wants, whole, type Speaker } from './off.ts';
import type { Tide } from './rules.ts';

const cap = (x: string) => x.replace(/^./, (c) => c.toUpperCase());

/** What waits for whoever has said that they will, or has begun. */
export function owing(s: Tide): string {
  if (!wants(s) || !(s.off.put || s.off.begun)) return '';
  return s.off.begun ? 'The sea has kept your place, and somebody down there has not said yet what they came to say.' : `You have told the sea that it can have the day off. It takes ${whole(s)} ennui.`;
}
/** What a night has made of it, for whoever has told the sea on the evening before how it is to come in. */
export function overnight(s: Tide, since: number): string | undefined {
  if (owing(s)) return owing(s);
  if (s.off.at < since || s.off.how === '') return undefined;
  switch (s.off.how) {
    case 'mine': return 'It was the first night on which the sea came in as you did. It has not left out a single place at which you had stopped.';
    case 'stick': return s.stick < 0 ? 'The sea has asked in the night where the stick is. You have it in your hand.' : 'It was the first night with the stick. The sea has come as far as that each time, and on the big tide a step further, to see what was behind it.';
    case 'call': return `It was the first night on which the sea waited to be called. ${s.off.missed > 0 ? 'It is waiting still.' : 'It has only just been in.'}`;
    default: return undefined;
  }
}
/** What the chair out on the sand is for, and how far somebody is from it. */
export const chairSays = (s: Tide, ennui: number): string => (s.off.begun ? '' : `${Math.min(ennui, whole(s))}/${whole(s)}`);

/** How it goes with whoever stands there. */
function how(s: Tide, x: Speaker): string {
  const who = cap(called(x));
  const deep = near(s, x);
  if (heardOf(x) > 0 && !deep) return `${who} has stopped. The water is too far away to talk to.`;
  if (!deep) return `${who} waits for water up to the ring, and not over the line.`;
  if (loud(x)) return `${who} is tired of waiting, and speaks up.`;
  return s.water[x.at]! > x.damp[0] + 2 ? `${who} is getting wet feet.` : `${who} is talking to the sea.`;
}

/** Somebody is the sea for one tide. The shore over it is the page’s own, and a finger on it does the same as the thread here. */
export function filling(host: Host, close: () => void): { el: HTMLElement; update(s: Tide, ennui: number): void } {
  const line = h('p', { class: 'stands' });
  const words = h('div', { class: 'heard', role: 'status' });
  const slide = h('input', { type: 'range', min: OUT, max: IN, step: STEP, value: 120, 'aria-label': 'How far in the sea stands' });
  /** As far as one press goes, and once everybody has been heard: then there is nobody to come too near to. */
  const [LITTLE, LONG] = [2 * STEP, 6 * STEP];
  const press = (say: string, way: 1 | -1) => h('button', { 'aria-label': `${say}, a little further`, onclick: () => {
    const s = host.life().pastimes.tide!.s as Tide;
    const to = Math.max(OUT, Math.min(IN, Math.round(s.off.level / STEP) * STEP + way * (outward(s) ? LONG : LITTLE)));
    if (to === s.off.level) return host.hinder(`The sea does not go any further ${way > 0 ? 'in' : 'out'} than that.`);
    host.deed('pull', { to: String(to) });
  } }, say);
  const pull = h('div', { class: 'pull', role: 'group', 'aria-label': 'How far in the sea stands' }, press('Out', -1), slide, press('In', 1));
  const buttons = h('div', { class: 'does' });
  const el = h('section', { class: 'filling', 'aria-label': 'A day off for the sea', hidden: true }, line, words, pull, buttons);
  slide.addEventListener('input', () => host.deed('pull', { to: slide.value }));
  let said = '';
  /** Whoever has spoken last is there to be read until the next one has something to say. */
  let last = -1;
  /** Somebody has looked for long enough. */
  let bent = false;

  const spoken = (s: Tide) => { const x = s.off.who[last]; return x ? speech(x) : []; };

  function saying(s: Tide, ennui: number): [string, string[], HTMLElement[]] {
    const { off } = s;
    if (!off.on) {
      const all = whole(s);
      const enough = off.begun || ennui >= all;
      const other = s.drawn || s.choice !== '';
      const goes = () => (other ? host.hinder('Something else out there wants an answer first.') : enough ? host.deed('fillin', { what: 'sea' }) : host.hinder(`It takes ${all} ennui to be the sea, and there is less than that.`));
      return ['The sea would like a day off.', off.begun ? ['It has kept your place. Whoever had not said anything yet will come down again.'] : [
        `Somebody comes in for it, once, and goes out again. That takes ${all} ennui${off.put ? '' : ' just now, more the more of them live here, and never more than 60'}. Then you say how the sea is to come in, for as long as this life lasts.`,
        other ? 'But something else out there wants an answer first.' : off.put ? 'No habit spends what is put by for it, and it does not run out.' : 'Nothing comes of saying nothing.',
      ], [
        ...(enough || off.put ? [h('button', { class: 'go', 'aria-disabled': String(!enough || other), onclick: goes }, off.begun ? 'Be the sea again' : enough ? `Be the sea (${all} ennui)` : `You are not bored enough (${all} ennui)`)] : []),
        ...(off.begun ? [] : off.put ? [h('button', { onclick: () => host.deed('deny', { what: 'sea' }) }, 'Not this week')] : enough ? [] : [h('button', { class: 'go', onclick: () => host.deed('grant', { what: 'sea' }) }, `Tell it that you will, for ${all}`)]),
        h('button', { onclick: close }, 'Not now'),
      ]];
    }
    if (off.bare && !bent) return ['It is asleep.', [], [h('button', { class: 'go', onclick: () => { bent = true; update(host.life().pastimes.tide!.s as Tide, 0); } }, 'Bend down to it')]];
    if (off.bare) return ['What are you going to tell it?', [], forLife(answers.map(({ value, say, more }) => ({ value, say: cap(say), then: more })), 'choice', (how) => { host.deed('ask', { how }); close(); })];
    if (outward(s)) return ['Nobody else has come. Now out again, as far as you can.', spoken(s), []];
    const x = speaker(s);
    if (x && (heardOf(x) > 0 || last < 0)) last = off.no;
    const was = off.who[last];
    const now = x ? how(s, x) : crowds(s) ? 'The next one would have to stand in the water. Out a little.' : was?.wet ? 'You were too near.' : off.no === 0 ? 'Draw the water up with a finger, or press “In”. It takes its time.' : 'That was that. The next one comes down.';
    return [now, spoken(s), []];
  }

  function update(s: Tide, ennui: number) {
    if (!s.off.on) [last, bent] = [-1, false];
    const [now, lines, does] = saying(s, ennui);
    pull.hidden = !s.off.on || s.off.bare;
    if (document.activeElement !== slide || Math.abs(Number(slide.value) - s.off.level) > STEP) slide.value = String(s.off.level);
    slide.setAttribute('aria-valuetext', now);
    el.classList.toggle('asks', bent);
    if (line.textContent !== now) line.textContent = now;
    const print = [lines, does.map((x) => x.textContent! + x.getAttribute('aria-disabled'))].join();
    if (print === said) return;
    said = print;
    const had = buttons.contains(document.activeElement);
    words.replaceChildren(...lines.map((x) => h('p', {}, x)));
    buttons.replaceChildren(...does);
    if (had) buttons.querySelector('button')?.focus({ preventScroll: true });
  }
  return { el, update };
}
