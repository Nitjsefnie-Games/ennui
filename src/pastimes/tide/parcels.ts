import type { TaleSpec } from '../../core/types.ts';
import type { Kind, Tide } from './rules.ts';

/**
 * What they send each other once the river and the sea have found each other: parcels that the river is not to know of, though it carries them. It keeps its eyes shut for
 * that. Each of them answers the one before it, and asks for the next.
 */
export const PARCELS: readonly (Kind | 'sea')[] = ['beaver', 'heron', 'folk', 'swan', 'otter', 'crab', 'heron', 'beaver', 'swan', 'folk', 'crab', 'sea'];
/** The one among them that the river has written itself, and carries as it does its letters. */
export const OWN = 6;

const cap = (x: unknown): string => String(x ?? 'somebody').replace(/^./, (c) => c.toUpperCase());
const d = (x: unknown): string => String(x ?? 'somebody');
/** Whom it goes to where that is not whom it is meant for: so that the river does not put two and two together. */
const PASSES: readonly ((meant: string, to: string) => string)[] = [
  (_, to) => `So that nobody guesses anything, it goes to ${to}, who will pass it on.`,
  (meant, to) => `${cap(to)} is to have it first, and will hand it over to ${meant} without a word.`,
  (meant, to) => `That is why it says ${to} on it. ${cap(meant)} knows.`,
  (_, to) => `The river has asked who it was for, and has been told: ${to}. Which is true, as far as it goes.`,
];
/** The river's own it has given to somebody else because it does not like to ask outright. */
const SHY = (_: string, to: string): string => `In the end it has put ${to} on it, who is to pass it on. One does not like to ask outright.`;
/** And where whom it is meant for is not here. */
const KEEPS: readonly ((meant: string, to: string) => string)[] = [
  (meant, to) => `${cap(meant)} is away just now, and ${to} is to keep it.`,
  (meant, to) => `But ${meant} has gone off somewhere. ${cap(to)} has a dry place for such things.`,
  (meant, to) => `As long as ${meant} is not here it can be left with ${to}.`,
];
/** Whoever was away has come for it, since what is in it is about them. */
const CAME: typeof KEEPS = [
  (meant, to) => `${cap(meant)} has been back for a moment, and has fetched it from ${to}.`,
  (meant) => `${cap(meant)} has come by for the post, and has not stayed.`,
  (meant, to) => `${cap(to)} has sent for ${meant}, who came at once, and went again.`,
];
/** What stands on it as it lies by the spring, and what is in it. `x.meant` is there where somebody else keeps it. */
const comes = (no: number, stays: TaleSpec<Tide>['stays'], say: (who: string) => string): [string, TaleSpec<Tide>] =>
  [`parcel-${no}`, { ...(stays && { stays }), say: [(x) => `${say(d(x.meant ?? x.to))}${x.meant ? ` ${(x.away ? KEEPS[no % KEEPS.length]! : no === OWN + 1 ? SHY : PASSES[no % PASSES.length]!)(d(x.meant), d(x.to))}` : ''}`] }];
const holds = (no: number, say: (who: string) => string): [string, TaleSpec<Tide>] => [`opened-${no}`, { say: [(x) => `${x.away ? `${CAME[no % CAME.length]!(d(x.meant), d(x.to))} ` : ''}${say(d(x.meant ?? x.to))}`] }];
const lies = (s: Tide): boolean => !!s.post && s.post.at >= 0 && !s.post.goes;

export const parcelTales: Readonly<Record<string, TaleSpec<Tide>>> = Object.fromEntries([
  comes(1, lies, (who) => `There is a parcel by the spring, for ${who}. “Not for the river” is written on it, twice. The river will carry it all the same, with its eyes shut. It does not notice sand in its way like that, and only goes round what holds.`),
  holds(1, (who) => `“It lies down every evening,” says a note in the parcel, “and in the morning the bed is somewhere else. Can one make one that stays where it is?” Nobody has signed it. ${cap(who)} has read it three times, and has put a pencil behind one ear.`),
  comes(2, undefined, (who) => `Another parcel, for ${who}, and the river is not to know. There is a piece of string in it. One can feel that from the outside.`),
  holds(2, (who) => `How wide is the river when it lies down? ${cap(who)} is not to ask it, only to find out. ${cap(who)} has stood in it up to the knees for a whole tide, with the string, and has written “eleven”. Under that it says: “It breathes.”`),
  comes(3, undefined, (who) => `This one is for ${who}. It is from somebody who builds beds, and has never been in one.`),
  holds(3, (who) => `What goes into a bed? ${cap(who)} has made a list. A blanket, something for the head, and somebody who says good night. “That is the difficult one,” it says beside the last.`),
  comes(4, undefined, (who) => `A parcel for ${who}. It weighs nothing at all, and says on the outside that this is just what it is about.`),
  holds(4, (who) => `There was an empty pillow in it. ${cap(who)} has looked at the pillow, and then for quite some time into the water. It has gone back full. “They are from the left side,” says the note. “Nobody ever sees the left side.”`),
  comes(5, undefined, (who) => `This parcel is for ${who}. “Not for the river” is written on it, and “Not a word”, and “We mean you”.`),
  holds(5, (who) => `${cap(who)} has told everybody. The geese have been told, and a boat that came by, and the fog. Nobody has believed a word. It is the best kept secret on the whole shore now.`),
  comes(6, undefined, (who) => `For ${who}. They would like to know where to put the thing, and have sent a map along. There is nothing on it yet.`),
  holds(6, (who) => `${cap(who)} has drawn a cross on the map, and has gone sideways from there for as long as the paper lasted, and has drawn another one. “It has to be long,” it says between the two. “It is never all in one place.”`),
  comes(7, undefined, (who) => `This one is no parcel. The writing leans downhill. It is from the river, for ${who}, and the river is carrying it with its eyes open.`),
  holds(7, (who) => `“Have I done something?” the river asks. “They all stop talking when I come past.” ${cap(who)} has written “No”, and then “Wait”, and has torn up the rest. Nobody has caught any fish today.`),
  comes(8, undefined, (who) => `A parcel for ${who}. “Quickly” is written on it. The knots have been tied by somebody who has no hands.`),
  holds(8, (who) => `The bed is finished, and it is too short. ${cap(who)} has measured again, with the string. It is right at the top, and it is right in the middle, and at the bottom there is always some river left over. Where does it stop?`),
  comes(9, undefined, (who) => `This parcel is for ${who}. There is something in it that has to be practised.`),
  holds(9, (who) => `Who is going to say good night to the river? They have all tried it. One was too short, and one had to laugh. Then ${who} said it, once, not very loudly, and three of them fell asleep.`),
  comes(10, undefined, (who) => `For ${who}. The paper is still warm from somebody having thought about it, and smells of sawdust.`),
  holds(10, (who) => `And what does one say in the morning, if they are still there? ${cap(who)} has thought about that for longer than about the list. “Nothing,” the answer says. “One has put the kettle on.”`),
  comes(11, undefined, (who) => `A parcel for ${who}, with a shell on it for a stamp. Nobody who lives here has sent it.`),
  holds(11, () => 'It is from the sea, and so was the very first one. “It gets here every day, and is so tired,” the sea writes. “You cannot find the end of it because its feet are with me. I thought that you knew. I can hold that side.”'),
  comes(12, lies, () => 'This is the last one. The foot end is in it, and it is to go all the way out to the sea. They have all gone quiet on the shore, and this time the river has not asked why.'),
  holds(12, () => 'In the evening the river has come down with its eyes shut, and has lain down, and has stopped. Nobody had ever heard that. Somebody has said good night to it. In the morning it was still there, all of it, with its feet in the sea. It has a place of its own now, and comes back to it.'),
]);
