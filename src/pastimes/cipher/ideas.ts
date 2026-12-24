import type { Clause, Idea, PlainWord } from './tongue.ts';

/**
 * What any two signs come to when one is laid on top of the other, where that is no doing of somebody’s (those are in `made.ts`): the word, what happens in the yard as it is said, and what there is to say of it. `all` is everybody.
 * Whatever two signs are not here come to nothing, and that has an answer as well: see `coin-none` in `words.ts`.
 */
const TABLE = `
fire*fire|blaze|fire grow|The fire has met itself, and they get on.
fire*water|steam|water rise, fire shrink|They have met halfway. Neither of them got what it wanted.
fire*tree|charcoal|tree shrink|The tree has gone black at one end, and can be written with.
fire*bird|phoenix|bird go, bird come, bird rise|The bird is gone, and then it is there again and pretends that it had been planned.
fire*wind|spark|fire rise|Something has jumped off the fire, and is looking for a new position.
fire*door|oven|fire sleep|The door is shut on the fire. Something in there begins to smell good.
fire*cat|hearth|cat sleep, fire come|The cat has moved in front of it before anybody had got to the end.
fire*moon|sun|moon grow, fire grow|For a moment it is noon, and nobody is dressed for it.
fire*stone|brick||One stone is as square as if it had been told to be.
fire*me|fever|me sing|You are quite warm, and have three very good ideas.
water*fire|soup|water shrink|Something simmers. Everybody has moved a little closer without mentioning it.
water*water|sea|water grow|There is no other side to it now.
water*tree|willow|tree shrink, water come|The tree has let its hair down into the water, and sighs.
water*bird|duck|bird fall|The bird sits on the water, and is offended when it floats.
water*wind|wave|water rise, water fall|The water gets up, looks round, and lies down again a little further on.
water*door|tap|water shrink|It drips. It will go on dripping when nobody can find it any more.
water*cat|insult|cat go|The cat has been wet for less than a second. It will be mentioned for years.
water*moon|tide|water grow, moon come|The water has leaned over to where the moon is, and calls that a coincidence.
water*stone|well|water fall|One can hear the stone for a long time, and then the water.
water*me|tears|water come|It is only the onions, you say. There are no onions.
tree*fire|torch|fire rise|The tree lends a branch, and asks for it back at once.
tree*water|boat|tree fall, water come|The tree lies down on the water, and is surprised at how well that goes.
tree*tree|hedge|tree grow|There are two of them, very close, and nothing gets through but gossip.
tree*bird|nest|bird sleep|There is a heap of twigs in the tree, and somebody says that it is an apartment.
tree*wind|rustle|wind come, tree come|The tree has a great deal to say, and it is all the same word.
tree*door|cupboard|door sleep|Something is hanging in there that used to fit you.
tree*cat|ambush|cat rise|There are two eyes in the tree. The bird has not counted them yet.
tree*moon|owl|bird come, bird sleep|Somebody up there would like to know who.
tree*stone|root|tree fall|The tree has got hold of a stone, below, where nobody looks, and does not let go.
tree*me|swing|me rise|You go up, you come back, and you have got nowhere. Once more, you say.
bird*fire|firefly|bird shrink, fire shrink|It is very small, and has brought its own light.
bird*water|gull|bird sing|The bird has a sandwich now. Nobody had seen it buy one.
bird*tree|woodpecker|bird come, tree come|Somebody knocks at the tree. The tree does not open.
bird*bird|gossip|bird sing|Two of them put their heads together, and look at you, and put them together again.
bird*wind|feather|bird go|The wind has kept one. It turns it over and over, and cannot find where the bird was fixed to it.
bird*door|cage|bird sleep, door sleep|There is a very small door round the bird. It sings, but in another key.
bird*cat|accident|cat eat bird|“That was an accident,” says the cat. There is a feather on its lip.
bird*moon|nightingale|bird sing, moon come|It sings at an hour at which one would throw a shoe at anybody else.
bird*stone|egg|bird sleep|The bird sits on a stone, and has expectations.
bird*me|whistle|bird come|You do it badly. The bird comes all the same, to show you how it goes.
wind*fire|bellows|fire grow|Somebody breathes on the fire, and it is flattered.
wind*water|spray|water shrink, wind come|Everybody has a little of the water on them. The cat has made a note of it.
wind*tree|leaf|tree shrink|One comes down, and takes its time about it.
wind*bird|kite|bird rise|There is a string on the bird. It has decided to think of that as company.
wind*wind|whirlwind|wind grow|The wind has found its own tail.
wind*door|draught|door come, wind come|It comes in where the door is not quite shut. You could swear that you know it.
wind*cat|sneeze|cat rise, cat fall|The cat goes off like a trap, and looks round for whoever it was.
wind*moon|cloud|moon sleep|Something has been put over the moon. It can be heard breathing under it.
wind*stone|sand|wind come|The wind has been at the stone for a while, and there is no hurry, it says.
wind*me|cold|wind shrink|Your nose is running. The wind says that it had meant well.
door*fire|lantern|fire shrink, door come|There is a light behind four small windows, and it goes wherever one carries it.
door*water|dam|water sleep, door sleep|The water leans on the door, and waits for somebody to need something from the other side.
door*tree|bark|tree come|The tree is shut. One could knock.
door*bird|cuckoo|bird come, bird go|A small door opens, somebody shouts the hour, and it is not that hour.
door*wind|window|wind come|It is a door for looking. The wind uses it as it uses all of them.
door*door|corridor|door grow|Behind the door there is a door. Somebody has had plans.
door*cat|indecision|cat go, cat come|The cat wants to go out. The door is open. The cat wants to have wanted to.
door*moon|keyhole|moon shrink|There is just enough of the moon in it to see that somebody is looking.
door*stone|threshold|door come|One leaves things there, and falls over them.
door*me|home|door come, fire come|You are on the right side of it, for once.
cat*fire|purr|cat sleep|It is a noise like a small mill. Nobody knows what it grinds.
cat*water|fish|cat come|There is a tail in the water. The cat says that this is a matter for experts.
cat*tree|regret|cat rise|The cat is up there, and it had looked different from below.
cat*bird|patience|cat come, bird come|The cat looks at the bird, and has time.
cat*wind|hiss|cat grow|The cat is twice as large as it was, and it is mostly air.
cat*door|scratch|door come|There are four lines on the door, very even. It could be writing.
cat*cat|rival|cat come many|There are two of them. They have both been here longer.
cat*moon|mouse|cat come|Something grey has run along the wall, and only the cat has not seen it.
cat*stone|sphinx|cat sleep|The cat lies there with its paws in front of it, and knows something about you.
cat*me|lap|cat come|The cat has sat down. You will not be going anywhere.
moon*fire|lamp|moon come, fire come|It is hung up where one hits one’s head on it.
moon*water|pearl|moon shrink|There is a very small moon in the water, and an oyster that says nothing.
moon*tree|apple|tree come|Something round and pale hangs in the tree. It is not ripe before midnight.
moon*bird|bat|bird rise|The bird hangs upside down, and says that it is the others.
moon*wind|ghost|moon shrink|Something white has gone through the yard without touching the ground. It has greeted the door.
moon*door|night|moon come, door sleep|The door is shut, and it is dark on both sides.
moon*cat|witch|cat sing|The cat sits very straight. Somebody behind it is looking for a broom.
moon*moon|month|moon shrink, moon grow|It has gone all the way round, and nobody can say where the time went.
moon*stone|silver|moon come|The stone shines a little. The magpies have been told.
moon*me|loneliness|moon come|The two of you look at each other. One of you ought to say something.
stone*fire|flint|fire come|There is a fire asleep in the stone, and one has to hit it.
stone*water|ice|water sleep|One can walk on the water now. The cat tries it with one paw.
stone*tree|fossil|tree sleep|There was a leaf on the stone, and by now there is a stone on the leaf.
stone*bird|gargoyle|bird sleep|Somebody with wings sits on the edge and makes a face. It has begun to rain out of its mouth.
stone*wind|dust|wind come|It is on everything. Somebody has written “you” in it with a finger.
stone*door|tomb|door sleep|It is a door that is meant seriously.
stone*cat|paperweight|cat sleep|The cat has sat down on what you were reading.
stone*moon|crater||Something has hit the moon, a long time ago. It had not wanted to bring it up.
stone*stone|wall|stone come|One on top of the other, and the next one between them. Now there is this side and the other.
stone*me|grudge||You have carried that one about for years, and could tell anybody who asked how heavy it is.
me*fire|cook|fire come|Everybody asks whether they can help, and nobody means it.
me*water|bath|water come|It is too hot, and then it is right, and then it is over.
me*tree|hermit|tree come|You have sat down under the tree, and would like to be asked why.
me*bird|scarecrow|bird go|You hold out both your arms. The bird has gone, and you had liked it.
me*wind|shiver|wind come|It goes down your back like a cold spoon.
me*door|neighbour|door come|There is somebody on the other side of it who has your candle, and probably your sugar.
me*cat|servant|cat grow|It has been explained to you. You are to open things.
me*moon|poet|moon come|You have looked up, and have said “O”. It is a beginning.
me*stone|headache||It is just above the left eye, and it is cutting something there.
me*me|boredom||You have met yourself, and neither of you had anything new to tell.
fire*come|light|fire come|Somebody has come in, and everybody can see who.
fire*go|ash|fire sleep|What is left of it is grey, and gets everywhere.
fire*sleep|ember|fire sleep|It is only pretending. You of all people know that.
fire*grow|bonfire|fire grow|Somebody has put a chair on it. It was one with a history.
fire*shrink|candle|fire shrink|It has begun with one of these, you say. Nobody has asked what.
fire*rise|smoke|fire rise|It goes straight up, as if somebody were expecting it.
fire*fall|meteor|fire fall|Something has come down with a tail on, and has made itself a hole to live in.
fire*sing|crackle|fire come|It is telling the wood what became of the last piece.
fire*eat|glutton|fire eat tree|The fire has had the tree, and is looking at the furniture.
fire*become|temper|fire grow|It was nothing, and then somebody said “calm down”.
water*come|source|water come|It has been on its way for a long time, below everybody’s feet.
water*go|drought|water go|There is a ring where the water stood, and in it another one, and then nobody.
water*sleep|pond|water sleep|It lies there and holds the sky for somebody.
water*grow|flood|water grow|It has come up as far as the second shelf, and is reading there.
water*shrink|drop|water shrink|There is one. It hangs, and hangs, and everybody has stopped talking.
water*rise|fountain|water rise|It goes up for no reason, and people sit round it for hours.
water*fall|cascade|water fall|It has gone over the edge, and is delighted, and wants to go again.
water*sing|brook|water sing|It tells everything twice, and has never got to the end.
water*eat|mud|water grow|The water has had some of the yard. What is left would like to keep your shoe.
water*become|weather|water rise, water fall|It is one thing, and then another, and one can always talk about it.
tree*come|seed|tree come, tree shrink|All of it is in there, folded very small, the shade too.
tree*go|stump|tree go|One can sit on it now, and count what it had been through.
tree*sleep|winter|tree sleep|It has put everything away, and is not at home to anybody.
tree*grow|orchard|tree grow|There are enough of them for somebody to steal from.
tree*shrink|bush|tree shrink|The tree has thought better of it. It is all round now, with something rustling in it.
tree*rise|mast|tree rise|It stands up straight, and looks for land.
tree*fall|timber|tree fall|It is called out first, and then everybody knows which way they should have run.
tree*sing|fiddle|tree sing|There is a tune in the tree. One has to saw at it, but nicely.
tree*eat|compost|tree grow|It has had its own leaves again. It says that they improve with age.
tree*become|paper|tree sleep|It lies down, very flat, and waits for somebody to have a thought.
bird*come|spring|bird come, tree grow|Now it is official. The bird has it in writing.
bird*go|autumn|bird go, tree shrink|It has left, and has taken the good weather along.
bird*sleep|tuck|bird sleep|There is no head on the bird. It is under the wing, with the light off.
bird*grow|ostrich|bird grow|It is far too large to fly, and has decided that flying is common.
bird*shrink|wren|bird shrink|There is next to nothing of it, and it has a voice like a gate.
bird*rise|lark|bird rise|It climbs up its own song, and one hears where it has got to.
bird*fall|landing|bird fall|That looked as if it had been meant. It walks about for a while to prove it.
bird*sing|morning|bird sing|It is announced, and nobody had voted for it.
bird*eat|crumbs|bird come|There is something on the ground that was a loaf, before the bird had a look at it.
bird*become|swan|bird grow|Everybody had been rude to it, and now they are all very embarrassed.
wind*come|gust|wind come|Something has gone by that was in a hurry, and all the hats went with it.
wind*go|stillness|wind go|One can hear the dust sit down.
wind*sleep|hush-a-bye|wind sleep|The wind has lain down behind the wall, and only its feet are still moving.
wind*grow|gale|wind grow|One does not discuss that with anybody. One holds on to something.
wind*shrink|breeze|wind shrink|It turns over one page for you, and it is the wrong one.
wind*rise|balloon|wind rise|Something round is leaving. Below it somebody small is still holding their hand up.
wind*fall|windfall|wind fall, tree come|There are apples in the grass. Nobody did that, says the wind.
wind*sing|flute|wind sing|There is a hole, and the wind goes through it, and somebody has called it art.
wind*eat|hole|wind grow|There is a hole in the wall, and the wind has it that it was always hungry just there.
wind*become|rumour|wind come|It went out as a word about the cat, and has come back as something about you.
door*come|entrance|door come|Everybody has straightened their back.
door*go|exit|door come|It looks just like the entrance, only that one is relieved.
door*sleep|lock|door sleep|It is shut, and it means you.
door*grow|gate|door grow|Something could come through there on a horse.
door*shrink|letterbox|door shrink|It is too small for anybody but bad news.
door*rise|attic|door rise|There is a door in the ceiling, and behind it everything that nobody could throw away.
door*fall|trapdoor|door fall|It was the floor until just now.
door*sing|hinge|door sing|It wants oil. It has wanted oil since before there was any.
door*eat|mouth|door come|It has opened and shut once, on nothing. One would like to stand a little to the side.
door*become|excuse|door go|There was a way in there a moment ago. It says that it is very sorry.
cat*come|coincidence|cat come|The cat was going that way in any case.
cat*go|errand|cat go|The cat has something to see to, and it is nobody’s business.
cat*sleep|noon|cat sleep|It is exactly in the middle of the day, and of the only warm place.
cat*grow|tiger|cat grow|It is still the cat, it says, only that one listens now.
cat*shrink|kitten|cat shrink|It falls over its own feet, and has forgiven them already.
cat*rise|wardrobe|cat rise|It is up there with its back to the wall, and has the whole room in order.
cat*fall|feet|cat fall|All four of them, as always. The cat looks bored by it.
cat*sing|midnight|cat sing|Now everybody knows what time it is, in the whole street.
cat*eat|breakfast|cat eat bird|It has never had any, it says, not once in all its life. There is still some of it on its chin.
cat*become|cushion|cat sleep|It has no legs any more, and no beginning, and is warm all round.
moon*come|evening|moon come|Somebody puts a chair outside.
moon*go|dawn|moon go, fire come|The moon has gone, and has left the door open behind it.
moon*sleep|darkness|moon sleep|One puts out a hand, and somebody else’s is there already.
moon*grow|cheese|moon grow|It is quite round. The mice have written a letter about it.
moon*shrink|sickle|moon shrink|What is left of it is thin, and has an edge.
moon*rise|horizon|moon rise|It has pushed itself up on both elbows, over there where the world stops.
moon*fall|coin|moon fall|It rolls, and rolls, and falls over. It was tails.
moon*sing|wolf|moon come, cat sing|Somebody in the hills has an opinion about the moon, and tells it to the moon.
moon*eat|eclipse|moon shrink|There is a bite out of it. The cat was here all the time, and has witnesses.
moon*become|werewolf|moon grow, cat grow|The cat looks at its paws. They had been smaller at tea-time.
stone*come|avalanche|stone come|It began with one, who had only wanted to look over the edge.
stone*go|slingshot||It is gone, and a good way off there is a window less.
stone*sleep|bed||It is a hard one, but it has a view.
stone*grow|mountain||Nobody had seen it move. It is where the horizon was.
stone*shrink|pebble||It is just right for a pocket, and will be there in ten years.
stone*rise|pillar||Somebody will have to be put on top of that, now that it is there.
stone*fall|thud||Nobody says anything. Everybody counts their feet.
stone*sing|bell||It has been struck, and goes on saying so.
stone*eat|toothache||That was the wrong side to bite on.
stone*become|statue||It has begun to look like somebody, and they have not been told.
me*come|hello|me sing|Everything looks up. You had not thought any further than that.
me*go|goodbye|me sing|You say it, and stay, and now it is awkward.
me*sleep|pillow||There is a dent in it that nobody else would fit.
me*grow|birthday|me grow|You are one more than you were. Nobody has sung, and you are grateful.
me*shrink|doubt||You had been quite sure, until you said it aloud.
me*rise|yawn|me rise|It goes round. The cat has it, and then the door.
me*fall|love||One does not climb into that, it says here. One is walking along, and then there is no floor.
me*sing|hum|me sing|You had not noticed that you did it. Everybody else had.
me*eat|lunch|me sing|It was not worth sitting down for, and you are sitting.
me*become|stranger|me sing|You go past the water, and somebody looks out of it whom you have met somewhere.
come*fire|campfire|fire come|Everybody sits round it, and nobody can see who is behind them.
come*water|harbour|water come|Something is tied up there that was all over the world, and it smells of it.
come*tree|picnic|tree come|There is a cloth on the grass, and the ants have sent somebody ahead.
come*bird|postman|bird come|It has something in its beak that is addressed to you. There is postage to pay.
come*wind|news|wind come|It is all over the yard already, and nobody has read it.
come*door|knock|door come|Three times, and then nothing. That is always the worst of it.
come*cat|dinnertime|cat come|The cat is there before the word is out.
come*moon|moth|moon come|Something small has set out for the moon, and has got as far as the lamp.
come*stone|delivery|stone come|It has been left with the neighbours.
come*me|invitation|me sing|It has your name on it, and the date is yesterday.
go*fire|extinguish|fire sleep|You know this one from the other side.
go*water|swim|water come|One goes in as far as the knees, and thinks about it.
go*tree|walnut|tree shrink|It has rolled a good way from the tree. They were not on speaking terms.
go*bird|migrant|bird go|It has two homes, and complains about the weather in both.
go*wind|sail|wind come|Something large and white has understood the wind, and is taken along.
go*door|slam|door sleep|That was the last word, and it was the door’s.
go*cat|shoo|cat go|The cat goes, slowly, as if it had just thought of it.
go*moon|journey|moon come|You have looked it up. It is further than it looks, and there is nothing open on the way.
go*stone|hopscotch||One leg, then the other. Somebody is watching from a window, and wishes that they were asked.
go*me|holiday|me sing|You are not here. This is somebody else, who waters the tree.
sleep*fire|warmth|fire come|It has got as far as the toes.
sleep*water|raft|water sleep|One lies on it, and is somewhere else in the morning.
sleep*tree|hammock|tree come|Nobody has ever got out of one with any dignity.
sleep*bird|eiderdown|bird sleep|It is full of feathers. The bird would like to know whose.
sleep*wind|sough|wind sleep|It is a very old noise. One turns over, and is glad of the wall.
sleep*door|bedroom|door sleep|There is a shoe in front of it, and then a sock, and then the other shoe.
sleep*cat|blanket|cat sleep|It is warm and heavy, and has got claws in one corner.
sleep*moon|sleepyhead|moon sleep|The moon has overslept. It was dark, it says, how should it have known.
sleep*stone|grave||It has been said very quietly, and everybody has taken their hat off to be on the safe side.
sleep*me|nap||It was only going to be a quarter of an hour.
grow*fire|smoulder|fire come|One cannot see anything yet. The carpet can.
grow*water|puddle|water grow|It was a spill, and it has ambitions.
grow*tree|shade|tree grow|There is somewhere to sit now, and all of it is taken by the cat.
grow*bird|goose|bird grow|It has a long neck, and a longer memory.
grow*wind|trouble|wind grow|Somebody has said that it could not get any worse.
grow*door|house|door grow|There was a door, and somebody has gone and put a house round it.
grow*cat|fur|cat grow|It is on your sleeve, on the bread, and in the inkwell.
grow*moon|pumpkin|moon grow|It lies on the ground, orange and very pleased. Somebody is already cutting it a face.
grow*stone|hill||One gets up there out of breath, and says that it was worth it.
grow*me|beard|me grow|You had only meant not to do anything for a while.
shrink*fire|match|fire shrink|There is a very small fire asleep on the end of it. You have struck a few in your time.
shrink*water|dew|water shrink|It is on everything in the morning, and nobody has seen it arrive.
shrink*tree|twig|tree shrink|The bird has already measured it.
shrink*bird|fly|bird shrink|It is on the window, on the inside, and is quite sure of the glass.
shrink*wind|whisper|wind shrink|It was meant for one of you, and all of you have heard it.
shrink*door|drawer|door shrink|It opens as far as the thing that is stuck in it.
shrink*cat|whisker|cat shrink|That is how wide the world has to be, it says, and not one hair less.
shrink*moon|button|moon shrink|It is round, with two holes in it, and somebody’s coat has been open since.
shrink*stone|salt||A little goes a long way. Somebody has taken a lot.
shrink*me|child||Everything is higher up than it was, and somebody has written “no” on most of it.
rise*fire|chimney|fire rise|It is where the fire goes when it has had enough of everybody.
rise*water|mist|water rise|The far side of the yard has not come today.
rise*tree|fruit|tree come|It hangs exactly one hand higher than you can reach.
rise*bird|roof|bird rise|Somebody is walking about up there, with very small steps, and will not say why.
rise*wind|wing|bird rise|There is only one of it. One goes round in circles.
rise*door|hatch|door rise|Something has knocked from inside, and there is a crack in it already.
rise*cat|shelf|cat rise|There was a vase on it.
rise*moon|moonrise|moon rise|It takes its time, like somebody who knows that there is nothing after them.
rise*stone|arch||All of them want to fall down, and are in each other’s way.
rise*me|stairs|me rise|You have got to the top, and do not know what you had come for.
fall*fire|lightning|fire fall|You count, one, two, and there it is, and the bird is under the tree, which is the wrong place.
fall*water|rain|water fall, tree grow|It has begun with one on the nose.
fall*tree|axe|tree fall|The tree looks at it, and recognises the handle.
fall*bird|snow|bird sleep|It is quite quiet, and white, and somebody has walked across it with three toes.
fall*wind|chill|wind fall|It came in at the bottom, and is feeling its way up.
fall*door|breach|door fall|Whoever it was has not knocked.
fall*cat|pounce|cat fall|It has got it. It was a leaf.
fall*moon|moonlight|moon come|There is a piece of it on the floor, with the window drawn on it.
fall*stone|gravity||Everybody had felt it coming, and now they know what to call it.
fall*me|bruise||It is blue, and then it is green, and at the end nobody believes how large it was.
sing*fire|kettle|fire sing|It begins very low, and by the end one has to run.
sing*water|gargle|water sing|It is a song, if one holds one’s head back.
sing*tree|cricket|tree come|There is somebody in there with one leg on the other, and it is going to be a long evening.
sing*bird|choir|bird come many|All of them come in at the same time, but for one, who has been waiting to come in later.
sing*wind|howl|wind sing|It is only the wind. It is always only the wind.
sing*door|doorbell|door come|Everybody looks at everybody else.
sing*cat|complaint|cat sing|It is a long one, and there are several of you in it.
sing*moon|serenade|moon come|A window goes up. Something is emptied out of it.
sing*stone|hymn||Nobody knows the second verse. They sing it all the louder.
sing*me|applause|me sing|It was one person, and they stopped when they noticed.
eat*fire|pepper|fire grow|Somebody has said that it is not hot at all. Nobody is looking at them now, out of kindness.
eat*water|gulp|water shrink|There was more in that cup.
eat*tree|beetle|tree shrink|One can hear it at night, in the furniture. It is getting on well.
eat*bird|pie|bird go|There is a lid on it, and it was singing a moment ago.
eat*wind|hiccup|wind come|Everybody has a cure for it, and all of them are frightening.
eat*door|termite|door shrink|The door is only paint by now. One should be polite to it.
eat*cat|scandal|cat go, cat come|Nobody would do that. The cat is asking who has thought of it.
eat*moon|biscuit|moon shrink|It was round, and there are crumbs on the sky.
eat*stone|molar||It has been at the back all your life, and only now you hear from it.
eat*me|mosquito||You cannot see it. It can see you.
become*fire|anger|fire grow|It is very warm in here, and nobody knows who has begun.
become*water|sweat|water come|Somebody has been asked a simple question.
become*tree|oak|tree grow|One stands there. After forty years one is asked for shade.
become*bird|fledgling|bird come|It is out. It looks at the world, and then at what is left of the egg, and would like to compare.
become*wind|vagabond|wind come|They had a house once. There was too much wall in it.
become*door|opportunity|door come|It has knocked. You were in the bath.
become*cat|laziness|cat sleep|It is an art, and needs a great deal of room.
become*moon|baldness|moon come|It has come by itself. One is told that it is a good shape.
become*stone|petrify||Nobody moves. Something with snakes on has gone by.
become*me|mirror|me sing|It does everything that you do, and has never once begun.
come*eat|dine|cat come|There are three forks. The cat has chosen the bird.
go*eat|forage|bird come|It is all there, one only has to know which of them one dies of.
sleep*eat|crave|cat come|It is three in the morning, and somebody is standing in front of the cupboard in the light of it.
grow*eat|devour|cat grow|There was a plate as well.
shrink*eat|nibble|bird come|It is hardly a bite. It has been hardly a bite eleven times now.
rise*eat|brunch|bird rise|It is too late for the one and too early for the other, and so there are both.
fall*eat|graze|tree shrink|Something large has its head in the grass, and looks up only to see who else is there.
sing*eat|beg|cat sing|It has such eyes. It had breakfast an hour ago, twice.
eat*come|swallow|water come|It is gone, and one can see it go down.
eat*go|bolt|cat go|There was a bill.
eat*sleep|siesta|cat sleep|The whole yard has undone the top button.
eat*grow|feast|cat grow|Tomorrow everybody is going to eat nothing but a radish.
eat*shrink|diet|cat shrink|It begins on Monday. It is never Monday.
eat*rise|burp|water rise|It came from somewhere. Everybody looks at the bird.
eat*fall|crumb|bird come|It is on the floor now, and so it belongs to the bird. That is an old law.
eat*sing|compliment|bird sing|Somebody has asked what was in it, and is told, and is quiet.
eat*eat|gorge|cat grow|There is one more. There is always one more.
eat*become|digestion|cat sleep|What was a fish an hour ago is on its way to being a cat.
come*become|arrive|bird come|It takes them a while. Their feet are here, and the rest is still on the way.
become*come|appear|cat come|There was nobody, and there is somebody, and they say that they had been there all the time.
become*go|escape|bird go|There are two sheets, tied together, out of the window.
become*sleep|hypnosis|cat sleep|You are getting very tired. It had not even begun yet.
become*grow|adolescence|tree grow|All of it grows, but not at the same time.
become*shrink|modesty|bird shrink|It says that it was nothing. One had better not ask twice, or one hears how much nothing it was.
become*rise|promotion|bird rise|It has a better chair now, and nobody to talk to.
become*fall|disgrace|bird fall|They still greet it. They do it with one finger less.
become*sing|parrot|bird sing|It has said what you have said, and it sounded cleverer.
become*eat|appetite|cat come|One was not hungry at all. Then somebody has fried an onion.
become*become|fidget|bird come|It has tried the other leg, and now the first one again.
grow*become|blossom|tree grow|It does that every year, and every year people stop and say so.
sleep*become|cocoon|bird sleep|Whoever is in there went in with a great many legs.
sing*become|enchant|cat sing|Everybody has forgotten what they had been about to say.
fall*become|shard|moon fall|It was a cup. There are eleven of it now.
rise*become|butterfly|bird rise|It cannot remember having been anything else, and one had better not show it pictures.
go*become|exile|bird go|There is a town over there whose name nobody can say.
shrink*become|thingamajig|bird shrink|It was there a moment ago. It had something to do with a … no.
not*come|hide|cat sleep|There are two feet under the curtain. Nobody says anything.
not*go|stay|cat come|Nobody moves. One can do that very hard, it turns out.
not*sleep|wake|all sing|All eyes are open. Some of them had been in the middle of something.
not*grow|enough||It has gone quiet. Nobody had known that there was a word for it.
not*shrink|insist||It says it once more, a little louder.
not*rise|sit|bird fall|The bird sits. The cat sits. For a moment it looks like a family.
not*fall|balance|bird rise|Do not talk to it now.
not*sing|tact||Everybody knows it, and nobody has mentioned it.
not*eat|fast|cat shrink|The cat has not had anything since it last had something.
not*become|remain||It has been this for a long time, and has got rather good at it.
not*fire|frost|fire shrink|There are flowers on the window, and they are not from anybody.
not*water|thirst|water shrink|Somebody has put a glass down where everybody can hear it.
not*tree|desert|tree go|One can see a very long way, and there is nothing in it.
not*bird|worm|bird go|It has put its head out, and has looked both ways, and has never felt better.
not*wind|doldrums|wind sleep|Nothing moves. Somebody has licked a finger and is holding it up, out of politeness.
not*door|prison|door go|There are four walls, and all of them mean it.
not*cat|dog|cat go|Somebody wags. The cat has left without a word.
not*moon|starlight|moon go|There is so little of it, and so many of them are at it.
not*stone|sponge|water shrink|It looks like one, and then one sits on it.
not*me|somebody|cat come|It was somebody else. It is always somebody else, and nobody has ever caught them.
not*not|yes||Somebody has thought of that for quite a while. They have nodded.
not*many|few||They say that they know that one. It was the first thing that they ever cut.
not*then|never||It is a very large word for its size. Everybody has stepped back from it.
many*fire|stars|fire come many|They stand a long way apart, and all of them have been left burning.
many*water|ocean|water grow|Somebody has put a toe into it, and calls that travelling.
many*tree|forest|tree grow|One goes in for a stick, and comes out in a story.
many*bird|flock|bird come many|All of them turn at once. None of them has said “now”.
many*wind|storm|wind grow|All of the winds have turned up, and each has been told that it was invited alone.
many*door|town|door come|Behind each of them somebody thinks that it is too loud here.
many*cat|disorder|cat come many|There are several of them, and there is one warm place.
many*moon|year|moon come|There were twelve of them, and one that somebody has borrowed.
many*stone|road|stone come|They lie one behind the other, and so everybody believes that it goes somewhere.
many*me|crowd|me sing|You are all here. Nobody lets you get a word in.
many*come|party|all come|There is somebody in the kitchen whom nobody knows, and who is doing the washing-up.
many*go|procession|bird go|Everybody follows whoever is in front, and whoever is in front has only wanted to go home.
many*sleep|sermon|all sleep|It has got to the third point. There are nine.
many*grow|weeds|tree grow|They have come by themselves. It is a kind of compliment.
many*shrink|glitter||You will find it on you for the rest of the year.
many*rise|ovation|all rise|One has stood up, and now all the others have to.
many*fall|hail|water fall|It rattles on everything, and then the sun comes out, as if it had been somebody else.
many*sing|racket|all sing|Everybody has begun at the same time, and has finished one after the other.
many*eat|ants|bird shrink|They have a system. The biscuit is leaving by the back door.
many*become|fashion|bird come|All of them have the same hat on, and each of them has it that they were the first.
many*not|nobody||That is who it was, then. They get the blame for a good deal.
many*many|arithmetic||They have begun to count, and have run out of fingers, and look at yours.
many*then|habit||You have heard that word before. You have rather a lot of them.
then*come|soon|bird come|It has been that for quite a while.
then*go|yesterday|moon go|It was here only a moment ago, and it is no use running.
then*sleep|bedtime|moon come|One more story. That was what they said the last time.
then*grow|future|tree grow|It is going to be large. Everybody has begun to save for it.
then*shrink|memory|moon shrink|It gets smaller each time that one takes it out to look at it, and brighter.
then*rise|suspense|bird rise|“And then,” it says, and there the page ends.
then*fall|consequence|bird fall|It was bound to come. Somebody had put it on the very edge.
then*sing|encore|bird sing|It had only been waiting to be asked. It has prepared eleven.
then*eat|dessert|cat come|There is another stomach for that. The cat has three.
then*become|destiny|bird come|It says that it had always known. It had been looking for a post as a duck.
then*then|later||You had that one ready, one can tell.
then*not|unless||There is always one of those. It stands at the end, in smaller signs.
then*many|again||And again. They have got it at once.
then*me|fate|me sing|It has your handwriting, on the whole.
then*fire|fuse|fire shrink|It hisses along the wall quite cheerfully. One would like to know where to.
then*water|leak|water come|There is a bucket for it. There is always a bucket.
then*tree|acorn|tree come|It is going to be a very large one, it says, and asks you not to stand there.
then*bird|omen|bird come|It has flown past on the left. Somebody says that they had been going to stay in anyway.
then*wind|forecast|wind come|Bright, it says, with some of the other thing.
then*door|plan|door come|One goes in here, and comes out there with the money. It cannot go wrong.
then*cat|suspicion|cat come|There is no more milk. All of you look at the same place.
then*moon|calendar|moon come|Somebody has put a cross on the fourteenth, and nobody knows why any more.
then*stone|milestone|stone come|It says how far it is, but not to what.
come*not|absence|cat go|There is a chair, and nobody on it, and everybody looks there.
go*not|loyalty|cat come|The cat has stayed. It was asleep on your coat.
sleep*not|insomnia|all sing|It knows how many boards there are in the ceiling.
sing*not|hush|all sleep|Somebody has put a finger to their lips, and now everybody has to cough.
eat*not|leftovers|cat come|It is still perfectly good. That has been said of it for three days.
become*not|stubbornness|cat sleep|It is not going to, it says, and it had not even been asked yet.
me*not|innocence||You were in bed at the time. The candle can bear it out, up to a point.
cat*not|denial|cat come|The cat has never seen that vase before in its life.
door*not|gap|door go|One can see right through there, to where somebody is looking back.
fire*not|ashtray|fire sleep|That was meant to be a vase. The cat has an opinion on vases.
water*not|towel|water go|It has hung there, and has waited for its hour.
bird*not|quiet|bird sleep|Something has stopped, and only now one hears that it had been there.
moon*not|cellar|moon sleep|There is something down there that hums. It is probably the jam.
grow*not|bonsai|tree shrink|It has been this tall for seventy years, and has seen a great many hats from below.
fall*not|glue|bird rise|One had better let go of it before one says anything else.
fire*many|fireworks|fire rise|Everybody says “ah”. The bird has moved.
me*many|family|me sing|They all have your nose, and all of them had a better idea.
cat*many|litter|cat come many|There were four in the drawer. Now one knows why it did not shut.
stone*many|mosaic|stone come|From close by it is only stones. From over there it is a duck.
door*many|choice|door come|Behind one of them there is a goat.
bird*many|jury|bird come many|They sit in a row, and have made up their minds before you came in.
eat*many|cutlery|cat come|There is a small one, right at the outside. Everybody waits for somebody else to begin.
sing*many|canon|bird sing|The second one begins when the first has got to the cat, and nobody knows how to stop.
me*then|tomorrow|moon come|You will do it then. You have never yet done anything on that day.
cat*then|revenge|cat come|It has forgotten nothing. There is something in your shoe.
moon*then|sunrise|moon go, fire grow|They have waited up for it, and now they are asleep.
eat*then|washing-up|water come|Everybody has suddenly remembered something.
sleep*then|alarm|all sing|It has gone off. It has gone off again. Somebody has hit it, and it is under the bed now, going off.
door*then|surprise|door come|They have all jumped out from behind it. It is the wrong person.
bird*then|supper|cat eat bird|One should not say that so near to the cat.
come*then|appointment|bird come|It is at ten. It is a quarter past, and they say that they were here at ten.
come*many|queue|bird come many|Nobody knows what for. There must be something to it, or there would not be so many.
go*then|farewell|bird go|They wave until it is round the corner, and then they wave a little more, to be sure.
`;
export interface Meant { say: string; does: readonly Clause[]; tells: string }
export const IDEAS: Readonly<Record<string, Meant>> = Object.fromEntries(TABLE.trim().split('\n').map((x) => {
  const [key, say, does, tells] = x.split('|') as [Idea, string, string, string];
  return [key, { say, tells, does: does.split(', ').flatMap((c) => {
    const [w, d, o] = c.split(' ') as [PlainWord | 'all' | '', Clause['d'], Clause['o'] | 'many' | undefined];
    return w === '' ? [] : [{ w: w === 'all' ? '' : (w as Clause['w']), d, o: o === 'many' || !o ? '' : o, ...(o === 'many' && { many: true as const }) }];
  }) }];
}));
