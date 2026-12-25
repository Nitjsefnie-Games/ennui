import { IDEAS } from './ideas.ts';
import type { Idea } from './tongue.ts';
import type { Body } from './yard.ts';

/**
 * What those in the yard would like, and what comes of it. A plot begins with a word that somebody has just made, asks for one thing after another, and ends in a sentence that is made of whatever it was given: it knows
 * of each no more than what it is good for, so that everybody hears another one.
 */

/** What a thing can be good for: how somebody asks for it, and all the words that will do. Whatever anybody could defend is among them. */
const TABLE = {
  food: ['something to eat', 'soup, duck, fish, egg, apple, mouse, crumbs, breakfast, cheese, lunch, picnic, dinnertime, walnut, goose, pumpkin, salt, fruit, pepper, pie, biscuit, brunch, siesta, feast, crumb, dessert, leftovers, supper, worm, beetle, cutlery, oven, cook, forage, dine, nibble, windfall, fly, ants, snow, swan, mosquito, ostrich, compost, diet, digestion, acorn, seed, orchard, moth, glutton, devour, gorge, swallow, litter, bark'],
  bed: ['something to lie on, or in', 'boat, hedge, nest, cupboard, cage, hearth, home, lap, tomb, bath, bed, pillow, cushion, bedroom, hammock, raft, eiderdown, blanket, grave, nap, siesta, harbour, pond, leaf, sand, snow, fur, cocoon, house, shelf, drawer, roof, compost, blossom, weeds, orchard, swing, sail, cloud, moonlight, warmth, ember, puddle, tuck, paper, attic, cellar, forest, hill, shade, wardrobe, wave, sea, picnic, kitten, root, feather, wing, town, mist, holiday'],
  light: ['something to see by', 'blaze, phoenix, spark, sun, torch, firefly, lantern, lamp, moonrise, light, ember, bonfire, candle, meteor, crackle, morning, dawn, campfire, match, lightning, moonlight, fireworks, starlight, stars, sunrise, glitter, silver, window, hearth, noon, spring, horizon, flint, fuse, evening, coin, mirror, smoulder, temper, charcoal, pearl, oven, chimney, poet, ice'],
  ride: ['something to get away on', 'phoenix, boat, wave, swing, gull, kite, whirlwind, tide, cloud, ostrich, balloon, gust, gale, exit, gate, trapdoor, slingshot, avalanche, goodbye, journey, swim, migrant, sail, holiday, raft, stairs, wing, road, escape, errand, gap, farewell, procession, vagabond, milestone, bolt, exile, goose, swan, mast, sleepyhead, flood, brook, shoo, bat, witch, storm, wolf, tiger, corridor, extinguish, window, hopscotch, plan, breeze, feet, duck, butterfly, ocean, spring, opportunity, slam'],
  hide: ['somewhere to hide', 'hedge, cupboard, cage, oven, well, keyhole, night, tomb, root, nest, cloud, dust, home, bush, hole, letterbox, attic, trapdoor, wardrobe, darkness, bed, blanket, bedroom, house, fur, drawer, chimney, mist, roof, snow, cellar, hide, forest, cocoon, tuck, orchard, corridor, crowd, ghost, midnight, eclipse, winter, compost, shade, wall, town, gap, prison, beard, eiderdown, pillow, sand, mountain, flock, leaf, bark, hatch, crater, absence, mouth, pond, ocean, sea, grave, hill, silver, stillness, thingamajig, stars'],
  sound: ['something to listen to', 'rustle, owl, gull, woodpecker, gossip, nightingale, whistle, cuckoo, purr, hiss, crackle, brook, fiddle, lark, morning, flute, rumour, hinge, midnight, wolf, thud, hum, kettle, gargle, cricket, choir, howl, doorbell, complaint, serenade, hymn, applause, news, knock, hiccup, burp, compliment, parrot, bell, slam, storm, racket, ovation, hail, encore, canon, alarm, sermon, whisper, wave, rain, fountain, cascade, leak, wren, sneeze, poet, procession, fireworks, party, avalanche, sough, gale, hello, goodbye, mosquito, suspense, insomnia, washing-up, tap, bellows, enchant, goose, duck, yes, stranger, swallow, flock, witch, breeze, weather, bat, hush-a-bye, scandal, jury, siesta, spring, choice, memory, ghost'],
  guest: ['somebody to talk to', 'phoenix, duck, owl, firefly, gull, woodpecker, nightingale, kite, cuckoo, rival, mouse, sphinx, bat, ghost, witch, fossil, gargoyle, cook, hermit, scarecrow, neighbour, servant, poet, swan, ostrich, wren, lark, tiger, kitten, wolf, werewolf, statue, stranger, postman, moth, migrant, sleepyhead, goose, child, fly, cricket, choir, beetle, termite, mosquito, fledgling, vagabond, mirror, parrot, butterfly, worm, dog, somebody, flock, crowd, ants, nobody, jury, family, litter, queue, goodbye, hello, party, town, forest, shard, love, mouth, wall, glutton, fish, doorbell, letterbox, night, oak, road, procession, home, snow, picnic, exile, gossip, orchard, mountain'],
  warm: ['something warm', 'blaze, steam, charcoal, phoenix, spark, oven, hearth, sun, brick, fever, soup, torch, lantern, home, lap, lamp, bath, light, ash, ember, bonfire, candle, smoke, temper, cushion, tiger, noon, campfire, warmth, eiderdown, bedroom, blanket, smoulder, fur, beard, match, chimney, kettle, pepper, pie, anger, sweat, kitten, dog, litter, purr, love, spring, compost, bellows, crackle, meteor, fireworks, morning, compliment, family, towel, pillow, bed, nest, wolf, poet, house, supper, breakfast, washing-up, party, hello, applause, cook, crowd, holiday, siesta, neighbour, fuse'],
  fright: ['something to frighten somebody with', 'blaze, phoenix, insult, ambush, owl, accident, sneeze, hiss, scratch, sphinx, bat, ghost, night, witch, gargoyle, tomb, scarecrow, shiver, headache, meteor, drought, flood, ostrich, gale, hole, trapdoor, tiger, midnight, darkness, wolf, eclipse, werewolf, avalanche, slingshot, thud, toothache, stranger, slam, grave, lightning, axe, chill, breach, pounce, howl, doorbell, termite, molar, mosquito, anger, petrify, mirror, dog, prison, worm, storm, jury, omen, future, fate, consequence, destiny, suspense, surprise, alarm, knock, revenge, wake, nobody, disorder, fuse, forecast, sermon, washing-up, birthday, baldness, swallow, devour, tide, wave, thirst, desert, racket, hail, fireworks, goose, trouble, bruise, cage, crater, gravity, cellar, adolescence, disgrace, scandal, beetle, exile, suspicion, diet, tomorrow, shard, mouse, mountain, bell, absence, weeds, ants'],
  excuse: ['something to say for itself', 'fever, insult, gossip, accident, draught, sneeze, cold, indecision, regret, patience, headache, temper, weather, excuse, coincidence, errand, rumour, birthday, doubt, yawn, love, news, sleepyhead, trouble, bruise, hiccup, anger, opportunity, laziness, adolescence, modesty, appetite, tact, forecast, yes, few, never, nobody, somebody, habit, soon, yesterday, later, unless, again, fate, plan, loyalty, insomnia, stubbornness, innocence, denial, tomorrow, surprise, appointment, thirst, balance, memory, consequence, destiny, gravity, complaint, diet, fashion, holiday, siesta, toothache, noon, thingamajig, hello, goodbye, boredom, grudge, tears, moonlight, serenade, arithmetic, compliment, crave, fidget, farewell, revenge, enough, bedtime, hypnosis, mirror, winter, spring, landing, scandal, promotion, exile, disgrace, family, bell, alarm, hymn, choice'],
  gift: ['something to give to somebody', 'feather, pearl, silver, apple, coin, seed, paper, fiddle, flute, button, kitten, picnic, cushion, balloon, kite, leaf, whistle, lantern, candle, pebble, delivery, invitation, walnut, blanket, twig, fruit, mirror, compliment, blossom, butterfly, glitter, mosaic, egg, cheese, biscuit, pie, soup, crumb, dessert, leftovers, towel, calendar, acorn, swan, stars, poet, encore, bell, love, serenade, applause, holiday, birthday, fireworks, fledgling, parrot, lamp, pillow, fur, match, salt, ashtray, bonsai, bed, house, light, sun, moonlight, windfall, orchard, pumpkin, goose, fish, brick, paperweight, whisker, dust, shard, cutlery, snow, sand, eiderdown, hammock, surprise, choir, dog, litter, promotion, supper, breakfast, lunch, statue, hello, warmth, bath, morning, ice, crumbs, fossil'],
  box: ['something to put it in', 'oven, well, boat, nest, cupboard, cage, letterbox, attic, wardrobe, drawer, cellar, tomb, home, hole, bed, house, pond, sea, mouth, trapdoor, harbour, shelf, pillow, cocoon, dam, chimney, bedroom, blanket, cushion, prison, pie, soup, pumpkin, egg, root, ashtray, sand, paper, grave, crater, fountain, sponge, bath, hammock, compost, eiderdown, keyhole, hatch, corridor, raft, leaf, towel, snow, ice, kettle, puddle, lantern, memory, lap, town, night, walnut, lock, mud, delivery, fur, beard, ocean, glue, forest, sail, dust, wall, oak, hill, mountain, hedge, bush'],
  wet: ['something wet', 'steam, soup, sea, wave, tap, tide, well, tears, spray, cloud, pearl, duck, fish, boat, dam, ice, bath, source, pond, flood, drop, fountain, cascade, brook, mud, weather, harbour, swim, puddle, dew, mist, rain, snow, kettle, gargle, gulp, sweat, hiccup, frost, sponge, ocean, storm, hail, leak, towel, washing-up, willow, autumn, winter, raft, sneeze, cold, fever, swan, gull, insult, kitten, lightning, mosquito, swallow, spring, toothache, thirst'],
  toy: ['something to play with', 'swing, feather, kite, whirlwind, leaf, mouse, balloon, kitten, coin, pebble, hopscotch, puddle, button, snow, fly, twig, shard, butterfly, fidget, ants, fireworks, stars, whistle, fiddle, flute, ice, sand, mud, wave, fish, rival, bell, doorbell, slam, slingshot, hide, surprise, party, paper, match, stairs, seed, walnut, dog, crumb, moth, whisker, sail, boat, raft, mosaic, arithmetic, parrot, spark, firefly, spray, moonlight, rustle, mirror, drawer, thingamajig, litter, child, pounce, fountain, acorn, brick, cushion, pillow, hammock, glitter, trapdoor, worm, beetle, keyhole, hatch, dust, bonfire, tap, choice, revenge, bat, gossip, hiccup, windfall, ghost'],
  high: ['something high up', 'sun, wave, swing, owl, gull, lark, kite, cloud, moonrise, nest, bat, stars, starlight, meteor, smoke, fountain, mast, attic, balloon, roof, chimney, mountain, hill, pillar, horizon, wing, stairs, shelf, wardrobe, promotion, lightning, rain, steam, hatch, arch, eclipse, cheese, moonlight, night, sail, fireworks, storm, oak, forest, month, witch, orchard, wall, evening, dawn, sunrise, butterfly, swan, snow, midnight, year, gargoyle, statue, apple, fruit, hail, avalanche, woodpecker, weather, balance, future, poet, torch, sickle, coin, ghost, whirlwind, cascade, phoenix, firefly, blaze, bonfire, migrant, flock, omen, darkness'],
  joy: ['something to look forward to', 'sun, home, lunch, spring, morning, evening, noon, breakfast, birthday, love, picnic, postman, dinnertime, delivery, invitation, journey, holiday, nap, siesta, feast, supper, brunch, dessert, party, fireworks, soon, bedtime, future, encore, tomorrow, sunrise, blossom, fruit, promotion, applause, serenade, bath, bed, warmth, surprise, news, hello, farewell, opportunity, orchard, fledgling, moonrise, kitten, litter, family, snow, year, month, autumn, dawn, later, appointment, plan, butterfly, revenge, windfall, swim, ovation, choir, escape, exit, calendar, apple, pie, choice, destiny, campfire, bonfire, compliment, harbour, midnight, weather, rain, dew, stars, again, pumpkin, soup, winter, leftovers, neighbour, letterbox, enough, hammock, lap'],
} as const;
export type Kind = keyof typeof TABLE;
const byWord = new Map(Object.entries(IDEAS).map(([key, { say }]) => [say, key as Idea]));
const listed = (all: string): Idea[] => [...new Set(all.split(', '))].flatMap((x) => byWord.get(x) ?? []);
const KINDS = Object.fromEntries(Object.entries(TABLE).map(([kind, [say, all]]) => [kind, { say, all: new Set(listed(all)) }])) as unknown as Readonly<Record<Kind, { say: string; all: ReadonlySet<Idea> }>>;
/** What somebody asks for: “something to eat”. */
export const sayKind = (kind: Kind): string => KINDS[kind].say;
export const isKind = (w: string, kind: Kind): boolean => KINDS[kind].all.has(w as Idea);
/** All that would do, for whoever plays by rule. */
export const allOf = (kind: Kind): readonly Idea[] => [...KINDS[kind].all];

/** What has been given so far, each in its marks, the word that it began with first: as it stands in a sentence, and at the beginning of one. */
export type Given = (i: number) => string;
export interface Ask {
  kind: Kind;
  /** Only a habit can do it, or an order on a nail: so many times, and not from the player's own mouth. */
  times?: number;
  say(w: Given, W: Given): string;
}
export interface Plot {
  who: Body;
  /** What the word is good for that it can begin with. Without it any will do. */
  opens?: Kind;
  asks: readonly Ask[];
  /** What it was all for. */
  ends(w: Given, W: Given): string;
}
export const PLOTS: Readonly<Record<string, Plot>> = {
  leaving: { who: 'cat', opens: 'food', asks: [
    { kind: 'ride', say: (w) => `The cat has had ${w(0)}, and says that it was not what it is used to, and that it is leaving. For good. It only needs something to get away on.` },
    { kind: 'bed', say: (_, W) => `${W(1)} stands ready by the wall, and the cat has gone round it twice. One does not set out without having slept, it says. It would need something to lie on.` },
  ], ends: (w) => `The cat has put ${w(2)} on ${w(1)}, and itself on ${w(2)}, and has been leaving ever since. Nobody is to wake it before it gets there. What is left of ${w(0)} is to be sent on.` },
  supper: { who: 'bird', opens: 'guest', asks: [
    { kind: 'food', say: (w) => `The bird has met ${w(0)}, and has said “do come by”, as one does. Now they are coming. It needs something to eat, and has only ever cooked worm.` },
    { kind: 'sound', say: (_, W) => `${W(1)} is on the table. Nobody says a word, and one can hear everybody chew. The bird would give a good deal for something to listen to.` },
  ], ends: (w, W) => `It was a great success. ${W(0)} has danced to ${w(2)}, as far as one can, with ${w(1)} in one hand. They are coming again on Thursday. The bird has asked what Thursday is, and there is no word for it here.` },
  behind: { who: 'door', opens: 'hide', asks: [
    { kind: 'guest', say: (w) => `There is something behind every other door, the door has heard, and now even ${w(0)} has more to it. It would like somebody to be behind it. They would only have to say “come in”.` },
    { kind: 'light', say: (_, W) => `${W(1)} lives behind the door now. One can hear them walk into things. They have asked, through the keyhole, for something to see by.` },
  ], ends: (w, W) => `Somebody has knocked at the door, and ${w(1)} has said “come in”, and there was a gleam of ${w(2)} at the bottom. The door has gone quite stiff with pride. ${W(0)} never had that, it says.` },
  rivals: { who: 'fire', opens: 'light', asks: [
    { kind: 'fright', say: (_, W) => `${W(0)}, somebody has said, and the fire has heard it. It would like to know what is wrong with the light that there is. It is going to show them. It needs something to frighten them with.` },
    { kind: 'excuse', say: (_, W) => `${W(1)} has worked. ${W(0)} has gone out, and is crying, and they are all looking at the fire. It needs something to say for itself, and rather quickly.` },
  ], ends: (w, W) => `${W(2)}, the fire has said. It was the worst that anybody has ever heard, and ${w(0)} had to laugh, and was alight again. Now the two of them sit there in the evening, and tell the others about ${w(1)}.` },
  packing: { who: 'tree', opens: 'ride', asks: [
    { kind: 'joy', say: (_, W) => `${W(0)} is all very well, the tree says, but it has roots. It has never been anywhere, and it is not going to begin now. Only it would like something to look forward to.` },
    { kind: 'box', say: (w) => `The tree is so much looking forward to ${w(1)} that it has begun to pack. It is four hundred years and one nest. It needs something to put it in.` },
  ], ends: (w, W) => `All that the tree has is in ${w(2)}, and that is on ${w(0)}, and the tree stands beside it and waves. It is a long goodbye, since nobody is going. ${W(1)} is tomorrow, it says. It says so every day.` },
  relative: { who: 'water', opens: 'wet', asks: [
    { kind: 'gift', say: (w) => `The water takes ${w(0)} for a relative, on the mother’s side, and wants to pay a visit. One does not turn up with nothing in one’s hands. It needs something to give.` },
    { kind: 'excuse', say: (w, W) => `The water has brought ${w(1)}. ${W(0)} has put it on the table, and has asked where the water has been for the last thousand years. It would like something to say for itself.` },
  ], ends: (w, W) => `${W(2)}, the water has said, and ${w(0)} has nodded: it had been just the same with them. They have both cried, and nobody could tell. ${W(1)} still lies between them, and each says that the other is to keep it.` },
  sleepless: { who: 'moon', opens: 'bed', asks: [
    { kind: 'warm', say: (w) => `The moon has heard about ${w(0)}. It has been up every night since there have been any, and nobody has ever offered. It would like to try it, with something warm.` },
    { kind: 'sound', times: 3, say: (w) => `The moon has ${w(0)}, and ${w(1)} up to its chin, and cannot sleep. It would like something to listen to, three times, and not from you: when you open your mouth it is awake. A habit would have to say it.` },
  ], ends: (w) => `At the third ${w(2)} the moon was asleep. They have all gone about on tiptoe, the water too. Then it woke, and has folded ${w(1)}, and has thanked ${w(0)}. It has dreamt that it was noon, it says, and that somebody had left it on.` },
  seeking: { who: 'wind', opens: 'toy', asks: [
    { kind: 'guest', say: (w) => `The wind has been playing with ${w(0)}, all by itself, and has won. It says that it was no pleasure. It would like somebody there who can lose.` },
    { kind: 'hide', say: (_, W) => `${W(1)} is to count to twenty, and the wind is to hide. It has never been anywhere where one could not hear it. It needs somewhere to hide.` },
  ], ends: (w, W) => `The wind is in ${w(2)}. One can hear it breathe. ${W(1)} has called “I give up” some time ago, and has gone home, and has taken ${w(0)} along. Nobody has the heart to tell the wind. It has never won so clearly.` },
  admirer: { who: 'bird', opens: 'gift', asks: [
    { kind: 'high', say: (w) => `Somebody has left ${w(0)} for the bird, and no name. It suspects somebody, and does not say whom. It would like to be seen thinking about it. For that it needs something high up.` },
    { kind: 'sound', say: (w) => `The bird is up there by ${w(1)}, thinking, so that everybody can see it. Nobody has said anything. It is going to answer in song, and has none. It would need something to listen to first.` },
  ], ends: (w) => `The bird has given them ${w(2)} from ${w(1)}, with all the verses. In the morning there was a second ${w(0)}, and beside it the print of a paw. The bird has decided not to have seen that.` },
  brave: { who: 'cat', opens: 'fright', asks: [
    { kind: 'excuse', say: (_, W) => `${W(0)}, somebody has said, and the cat was on top of the wall before the word was out. It had been going there in any case. Now they are all looking up at it. It needs something to say for itself.` },
    { kind: 'fright', times: 3, say: (_, W) => `${W(1)}, the cat has said, and nobody has laughed aloud. It is going to get used to it: ${W(0)}, or something else to be frightened of, three times, and not from you. With you it sees it coming. A habit would have to do it.` },
  ], ends: (w, W) => `At ${w(2)}, the third time, the cat has only opened one eye. There is nothing left that it is afraid of, it says, ${w(0)} least of all. Then a leaf came down. ${W(1)}, says the cat, from the top of the wall.` },
  fingers: { who: 'door', opens: 'excuse', asks: [
    { kind: 'gift', say: (_, W) => `The door has shut on somebody’s fingers. ${W(0)}, it has said, and has been told that this will not do, and that one gives people something. It needs something to give.` },
    { kind: 'warm', say: (w) => `They have taken ${w(1)} with the other hand. The fingers are to go into something warm, for an hour, and the door has offered to see to it.` },
  ], ends: (w) => `They have sat there for an hour, with their fingers in ${w(2)}, and the door has stood beside them, ajar, and has told them how it is when everybody only ever goes through. When they left they had ${w(1)} with them. They come by every day now, and it is always ${w(0)}.` },
  notice: { who: 'fire', opens: 'warm', asks: [
    { kind: 'joy', say: (w) => `With ${w(0)} one needs no fire, somebody has said, and it has heard. It is thinking of giving notice. Unless there were something to look forward to.` },
    { kind: 'toy', say: (_, W) => `${W(1)} is still a good way off, and until then the evenings are long. The fire would like something to play with. It has been told all its life that it is not to.` },
  ], ends: (w) => `The fire has played with ${w(2)}. There is no ${w(2)} any more, and a very contented fire. Whoever had ${w(0)} has got up to look, and has stayed. It is not giving notice before ${w(1)}, it says.` },
  rehearsal: { who: 'tree', opens: 'sound', asks: [
    { kind: 'hide', say: (_, W) => `${W(0)} has been practising in the tree since this morning. The tree is fond of music. It would like somewhere to hide.` },
    { kind: 'excuse', say: (w, W) => `The tree is in ${w(1)}, but for the upper two thirds. ${W(0)} has found it at once, and wants to know what it is doing there. It needs something to say for itself.` },
  ], ends: (w, W) => `${W(2)}, the tree has said, out of ${w(1)}. There is a piece on that by ${w(0)} now, in four parts, with all the repeats. In the end the tree has come out and joined in. It was the quickest way to the last verse.` },
  above: { who: 'water', opens: 'high', asks: [
    { kind: 'ride', say: (w) => `The water has ${w(0)} lying in it, quite plainly, and everybody says that it is up there. One of them must be wrong. It wants to go and look, and needs something to get there on.` },
    { kind: 'light', times: 3, say: (w) => `The water sits on ${w(1)}, and does not leave. What if it does not find its way back? It would like something to see by down here, three times, so that it can rely on it. You forget, it says. A habit does not.` },
  ], ends: (w, W) => `The water has been up there, on ${w(1)}. ${W(0)} is there as well, so both were right. But from there one sees a yard, a very long way down, and in it ${w(2)}, on again and on again. That was the best of it, it says.` },
  lost: { who: 'moon', opens: 'box', asks: [
    { kind: 'gift', say: (w) => `At night people lose things, and the moon sees where. Now that there is ${w(0)} it could keep them there. It would like to begin with something that somebody could be fond of.` },
    { kind: 'guest', say: (_, W) => `${W(1)} has been handed in, and lies there. Now somebody would have to come and ask for it. The moon has put on its good side, and hopes for somebody to talk to.` },
  ], ends: (w, W) => `${W(2)} has come, and has asked for ${w(1)}, and had to describe it, and to sit down for a moment. It got light over that. It was not theirs at all, and is back in ${w(0)}. But the moon had been so pleased, and they had not liked to say so.` },
  uninvited: { who: 'wind', opens: 'joy', asks: [
    { kind: 'gift', say: (w) => `Everybody has been told about ${w(0)} but the wind, on account of the last time. If it brought something they could not very well send it away. It needs something to give.` },
    { kind: 'food', times: 3, say: (w) => `They have let the wind in, for the sake of ${w(1)}. It stands by the wall and touches nothing. It would like something to eat, again and again, so as to have something in its hands: three times. You are going to forget it over the others. A habit is not.` },
  ], ends: (w, W) => `Nothing has blown over. The wind stood there all through ${w(0)} with ${w(2)} in both hands, and said thank you four times. Only at the end, by the door, it has sighed. They are still looking for the hats. ${W(1)} is in the tree.` },
  nobodys: { who: 'bird', asks: [
    { kind: 'box', say: (w) => `The bird has heard ${w(0)}, and has asked what one does with it. Nobody could say. It is going to keep it until somebody can, and needs something to put it in.` },
    { kind: 'light', say: (_, W) => `${W(0)} is in there, right at the back. It is night, and the bird cannot sleep. It has to look whether it is still there. It needs something to see by.` },
  ], ends: (w, W) => `The bird has looked, by ${w(2)}. ${W(0)} is still there. It has looked back. The bird has closed ${w(1)} again, very slowly, and is sitting on it until it is light.` },
  present: { who: 'cat', asks: [
    { kind: 'food', say: (w) => `The cat has caught ${w(0)}, and has laid it at your feet. One says something nice now, it says. It would also take something to eat.` },
    { kind: 'toy', say: (w, W) => `${W(1)} is gone. The cat has pushed ${w(0)} with one paw, and it does nothing. It would like something to play with that at least runs away.` },
  ], ends: (w, W) => `${W(2)} is under the cupboard now, and so is ${w(0)}, and what there was left of ${w(1)}. The cat has put it all there, one after the other. It sits in front of it, and looks at you. Somebody is to get it out.` },
  meaning: { who: 'tree', asks: [
    { kind: 'bed', say: (w) => `Somebody has asked the tree what ${w(0)} is, since it is so old. For that, the tree has said, it would have to lie down. It needs something to lie on.` },
    { kind: 'guest', say: (w) => `The tree is lying on ${w(1)}, and thinks about ${w(0)}. It has said “hm” once. It would be easier with somebody to talk to.` },
  ], ends: (w) => `The tree and ${w(2)} have talked it over until late, on ${w(1)}, and now both of them know what ${w(0)} is. They have agreed on it. It is not that at all, but they have agreed.` },
};

/** What somebody does with a word that they cannot use, each in their own way. */
const REFUSES: Readonly<Record<Body, readonly ((w: string) => string)[]>> = {
  cat: [(w) => `The cat has looked at ${w}, and then at you.`, (w) => `The cat has sat down on ${w}, so that nobody has to see it.`],
  bird: [(w) => `The bird has turned ${w} over, and has looked underneath.`, (w) => `The bird has tried ${w} with its beak, and has put it back.`],
  door: [(w) => `The door has tried ${w} the long way and the short way. It does not go in.`, (w) => `At ${w} the door has only creaked.`],
  tree: [(w) => `The tree has thought about ${w}. That took a while, and it was no.`, (w) => `The tree has let ${w} drop, very politely.`],
  water: [(w) => `The water has gone round ${w}.`, (w) => `The water has carried ${w} to the edge, and has left it there.`],
  moon: [(w) => `The moon has held ${w} up to itself, and has shaken its head.`, (w) => `The moon has looked past ${w}.`],
  wind: [(w) => `The wind has picked ${w} up, and has put it down somewhere else.`, (w) => `The wind has gone through ${w} once, and out again.`],
  fire: [(w) => `The fire has sniffed at ${w}, and has turned round.`, (w) => `The fire would burn ${w} for you, if that is any help.`],
};
export const sayRefuses = (who: Body, w: string, nth: number): string => REFUSES[who][nth % 2]!(w);
