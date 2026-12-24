import type { Bazaar } from './bazaar/rules.ts';
import type { Cipher } from './cipher/rules.ts';
import { present } from './cipher/yard.ts';
import type { Ember } from './ember/rules.ts';
import type { Skirmish } from './skirmish/rules.ts';
import type { Statute } from './statute/rules.ts';
import type { Tide } from './tide/rules.ts';

/** What the cat does on each page, for whoever asks after it. One is so for as long as it stays there. */
const DOES: Readonly<Record<string, readonly string[]>> = {
  ember: ['It is sitting in front of the candle with its eyes nearly shut. It was there first, by the look of it.', 'It is looking at the wall, at one of the roofs, and its tail is moving.', 'It lies on the warm side of the candle. You have the other one.'],
  hamlet: ['It has sat down in the only street that they have. They walk round it, and say good evening.', 'They have put out a bowl for it. That makes one more bowl.', 'It is asleep on a roof. The people under it are talking quietly.'],
  bazaar: ['It lies on the table, among the things, and has been asked for twice. It is not for anything.', 'It is sitting in the box that something came in.', 'It has looked at everything that there is on the table, and has put one paw on the fish.'],
  tide: ['It is standing just where the water stops, and lifts one foot after the other.', 'It has seen the heron. The heron has seen it. Neither of them has moved for some time.', 'It is digging. It looks round while it does, and would rather not be watched.'],
  skirmish: ['It is lying in the middle of the cloth, and has been counted on both sides.', 'It has gone over to the others to be stroked, and has come back.', 'It is playing with the thread. A fight from last week has come undone.'],
  statute: ['It has read the board, and has sat down with its back to it.', 'It is on a chair. Nobody has been able to find a line that says anything about that.', 'It is lying across the third line, so that one can only guess what is forbidden.'],
  cipher: ['It is sitting in front of the wall, and looks at the other one, who is on it. That one does not look round.', 'It would like to go in. When you hold the door it would like to think about it.', 'It is sharpening its claws on something that took somebody a year to cut.'],
  understudy: ['It has gone over to the neighbour’s, and is being told a great deal there.', 'It is walking along the wall between you. It belongs to whoever is opening a tin.', 'It is sitting before their cards, and one of the pins is missing.'],
};
/** Of what is not there on every page of that kind, whether it is there now: by the same places as above. */
const SO: Readonly<Record<string, readonly (((s: never) => boolean) | undefined)[]>> = {
  ember: [undefined, (s: Ember) => s.met.people, (s: Ember) => s.lit],
  bazaar: [(s: Bazaar) => s.table.some((t) => t), undefined, (s: Bazaar) => s.table.some((t) => t?.kind === 'fish')],
  tide: [undefined, (s: Tide) => !!s.folk.heron],
  skirmish: [undefined, undefined, (s: Skirmish) => s.raids > 0],
  statute: [undefined, undefined, (s: Statute) => s.laws.length > 2],
  cipher: [(s: Cipher) => present(s.yard, 'cat'), (s: Cipher) => present(s.yard, 'door')],
};
const ANYWHERE = ['It is somewhere about, and does not say what it is doing.'];
/** `s` is that page as it is now. */
export const doesAt = (p: string, since: number, s: unknown): string => { const all = (DOES[p] ?? ANYWHERE).filter((_, i) => SO[p]?.[i]?.(s as never) ?? true); return all[Math.floor(since / 7) % all.length]!; };
