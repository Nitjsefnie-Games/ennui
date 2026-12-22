import type { Life, Pastime } from '../core/types.ts';
import { sounds } from '../pastimes/sounds.ts';
import { h } from './dom.ts';
import { Ear, type Sound } from './hearing.ts';

/** Beside the save and not in it: this is about the device, not about a life. */
const KEY = 'ennui-sound';
/** Between a thing and what came of it. */
const APART = 0.35;

/** A note that is heard, or one that is struck out: the style sheet shows one of the two. */
const NOTE = `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="7.4" cy="18" rx="3.6" ry="2.8" transform="rotate(-20 7.4 18)"/>
  <path d="M10.6 17V4c.4 3 4.4 3 4.4 7"/><path class="heard" d="M17.6 13.4a5 5 0 0 1 0 6M20.4 11a8.6 8.6 0 0 1 0 10.8"/><path class="struck" d="M3 5.5 21 20.5"/></svg>`;

/** What belongs to no pastime: a pen. The narrator puts it to paper, and a habit is signed with it. */
export const own = {
  said: [{ pitch: 2600, to: 3400, air: 2, up: 0.03, out: 0.1, loud: 0.045 }, { at: 0.12, pitch: 3200, to: 2300, air: 2, up: 0.04, out: 0.16, loud: 0.045 }],
  made: [
    { pitch: 2400, to: 3300, air: 2, up: 0.05, out: 0.14, loud: 0.03 }, { at: 0.16, pitch: 3300, to: 2100, air: 2, up: 0.05, out: 0.2, loud: 0.03 },
    { at: 0.45, pitch: 620, of: [1, 2.6], out: 0.07, loud: 0.07 },
  ],
} satisfies Record<string, Sound>;

const air = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ctx: BaseAudioContext): AudioBuffer {
  let some = air.get(ctx);
  if (some) return some;
  some = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const all = some.getChannelData(0);
  for (let i = 0; i < all.length; i++) all[i] = Math.random() * 2 - 1;
  air.set(ctx, some);
  return some;
}

/** Plays a sound into `out`, never twice quite the same. */
export function play(ctx: BaseAudioContext, out: AudioNode, sound: Sound, loud: number, after = 0): void {
  const bend = 0.97 + Math.random() * 0.06;
  for (const touch of sound) for (const [i, k] of (touch.of ?? [1]).entries()) {
    const at = ctx.currentTime + after + (touch.at ?? 0);
    const top = at + (touch.up ?? 0.003);
    // What rings above the rest is fainter, and is gone sooner.
    const end = top + touch.out / (1 + i / 2);
    const gain = ctx.createGain();
    // Air that goes through a narrow gap is thin, and is made up for, so that as loud means as loud in every material.
    const thin = touch.air ? 90 * Math.sqrt(touch.air / Math.sqrt(touch.pitch * (touch.to ?? touch.pitch)) * (ctx.sampleRate / 44_100)) : 1;
    const peak = (touch.loud * loud * thin) / (1 + i);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, top);
    gain.gain.exponentialRampToValueAtTime(peak / 1000, end);
    const slide = (pitch: AudioParam) => {
      pitch.setValueAtTime(touch.pitch * k * bend, at);
      if (touch.to) pitch.exponentialRampToValueAtTime(touch.to * k * bend, end);
    };
    let source: AudioScheduledSourceNode;
    if (touch.air) {
      const gap = ctx.createBiquadFilter();
      gap.type = 'bandpass';
      gap.Q.value = touch.air;
      slide(gap.frequency);
      const wind = ctx.createBufferSource();
      wind.buffer = noise(ctx);
      wind.loop = true;
      wind.connect(gap).connect(gain);
      wind.start(at, Math.random() * 2);
      source = wind;
    } else {
      const tone = ctx.createOscillator();
      slide(tone.frequency);
      tone.connect(gain);
      tone.start(at);
      source = tone;
    }
    source.stop(end);
    gain.connect(out);
  }
}

/** Where sounds go: straight to the ear, or through the wall. */
export function room(ctx: BaseAudioContext): { near: GainNode; far: BiquadFilterNode; shut(): void } {
  const near = ctx.createGain();
  const far = ctx.createBiquadFilter();
  far.frequency.value = 2000;
  far.Q.value = -3;
  far.connect(near).connect(ctx.destination);
  return { near, far, shut: () => near.disconnect() };
}

/** Lets a life be heard, once somebody has asked for it. It decides nothing, and tells nothing that the page does not. */
export class Speaker {
  readonly button = h('button', { class: 'ear', 'aria-label': 'Sound', onclick: () => this.#turn(!this.#on) });
  readonly #ear: Ear;
  #on = localStorage.getItem(KEY) === 'on';
  #ctx: AudioContext | undefined;
  #room: ReturnType<typeof room> | undefined;

  constructor(pastimes: ReadonlyMap<string, Pastime>) {
    this.#ear = new Ear(pastimes, sounds);
    this.button.innerHTML = NOTE;
    this.#show();
    // A browser lets nothing sound before the first press.
    for (const press of ['click', 'keydown']) addEventListener(press, () => this.#wake());
    document.addEventListener('visibilitychange', () => (document.hidden ? this.#hush() : this.#ctx && this.#wake()));
  }

  did(p: string, key: string): void {
    this.#ear.did(p, key);
  }

  hear(life: Life, front: string, shut: boolean): void {
    const [ctx, room] = [this.#ctx, this.#room];
    if (!room || ctx?.state !== 'running') return void this.#ear.listen(life, front, true);
    const heard = this.#ear.listen(life, front, shut);
    for (const [i, { sound, loud, near }] of heard.entries()) play(ctx, near ? room.near : room.far, sound, loud, i * APART);
  }

  /** One of its own, which answers something that is on top of the page. */
  say(sound: Sound, after = 0): void {
    if (this.#room && this.#ctx?.state === 'running') play(this.#ctx, this.#room.near, sound, 1, after);
  }

  #turn(on: boolean) {
    this.#on = on;
    localStorage.setItem(KEY, on ? 'on' : 'off');
    this.#show();
    if (!on) return this.#hush();
    this.#wake();
    play(this.#ctx!, this.#room!.near, own.said, 1);
  }

  #show() {
    this.button.setAttribute('aria-pressed', String(this.#on));
    this.button.title = this.#on ? 'Sound is on' : 'Sound is off';
  }

  #wake() {
    if (!this.#on || document.hidden) return;
    this.#ctx ??= new AudioContext();
    this.#room ??= room(this.#ctx);
    if (this.#ctx.state !== 'running') void this.#ctx.resume();
  }

  /** At once, and nothing of it is left for later. */
  #hush() {
    this.#room?.shut();
    this.#room = undefined;
    void this.#ctx?.suspend();
  }
}
