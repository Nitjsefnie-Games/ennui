# Building a pastime

Spoiler-free. [`DESIGN.md`](DESIGN.md) holds the laws; this file says how a pastime fits the code and what makes one
good. What each pastime is about is in [`SPOILERS.md`](SPOILERS.md).

## The parts

A pastime is one folder, `src/pastimes/<id>/`:

- `rules.ts` implements `Pastime` from `src/core/types.ts`: state, beats, signals (*when*), senses (*if*), deeds
  (*do*), tales (the Chronicle's words). Pure: no DOM, clock or `Math.random`. `tsconfig.core.json` checks it without
  the DOM types, and the page lives nights with it in a worker, which gets the state as a structured clone: plain data and no more.
- `view.ts` implements `View` from `src/ui/view.ts`. It draws state and sends deeds, and decides nothing. Its `left` answers whoever presses the
  name of the page they are on: one sentence, in the voice of the place, on what is still open there. It says that something is, and never how it is done, and names
  only what this player has met. Of a finished place it says that nothing waits there, in the words of `over`. The page says that only to whoever has seen all that there is, and until then names what is still to come there, or what there is to do for its own sake (`free` in `src/pastimes/wants.ts`). Its `now` tells whoever spent the evening there how it stands in the morning, first what they are waiting for.
  Its `became` says in one sentence what came overnight of somebody or something that a hand had to do with in the evening before (paid for, promised, put somewhere), or who has waited for the player, wherever the evening was spent. What is about several of them is a list: the most telling sentence of a night begins the morning, and one with somebody's name in it is likely to be that.
  Its `nothing` is a few sentences that are true of any press that came to nothing, in the voice of the place. The page says one of them wherever a press has neither done nor said
  anything, after what the deed's `because` says was in the way, and never the same twice in a row, so a view need not see to that. After it stands what was pressed, “You pressed ‘Dov’.”, and never before it with a colon, where somebody who speaks is named, and the next press takes it away, or it would be read as the answer to that one.
  Its `held` is what it says instead of a press on what is chosen already. What the view itself knows was in the way it hands on with `host.hinder`. Whatever can be pressed and is no button is marked `data-press`, with its name.
  Its `decides` puts a choice for ennui among what is on offer, and opens on a sheet on which each choice says what would come of it before anybody pays: for something that has no place in the picture. Its `want` is the key in `pastimes/wants.ts`. A deed that only a hand can do (`handOnly`) cannot be taken back, so there a choice is made with one press and carried out with another. A deed without `costs` takes nothing there, and `put` is a key for whoever would like to put by what is missing.
  Its `kept` gives the Chronicle what was told of those whom a hand has done something with, for a pastime in which one line soon pushes another away.
- its own style sheet, imported by the view, with every selector under `[data-pastime='<id>']`.
- `sounds.ts`, if it is to be heard, exports `Sounds` from `src/ui/hearing.ts`: a few touches of one material for a deed that is
  done, for a signal that comes, for a tale, and one for whatever goes wrong. What has no line there is silent.
- `met.ts` exports `met(s, ctx)`: whom somebody meets there who has been given the whole life by somebody else and knows nobody, the best first (`Meeting` in `src/pastimes/meet.ts`). Each has something at stake at this
  moment, says so in a sentence or two, and has one press that does something about it. What the page is about stands in `ABOUT` there.
- `hint.ts`, for the boredom test alone, implements `Hint` from `src/pastimes/hint.ts`: what somebody good at it would do,
  when trying everything on offer in turn is no way to play it.

It is added to `src/pastimes/index.ts` (the order of a first life), `src/pastimes/views.ts`, `src/pastimes/sounds.ts`, `src/pastimes/meet.ts`, and, when it gives other
pastimes something, `src/pastimes/gifts.ts`. `test/contract.test.ts` then covers it. `src/pastimes/ember/` is the
smallest complete example.

## Rules of the contract

- **State is plain JSON of whole numbers, strings and booleans.** Work in integers from 0 to 1000.
- **Chance is `ctx.roll(salt, n)`.** It depends on the life, the moment and the salt, never on what the player did, so
  the same night can be lived again with a different habit. Use a different salt for every question asked in one beat.
- **A beat returns the ticks until the next one.** A tick is a second. Pick the slowest beat that still feels alive, and
  a slower one once `ctx.folded`. Thirty days of every pastime together must catch up in half a second in CI, so
  aim for 60 ms of thirty days each, folded, and 120 ms open. In a later life they have 425 ms, measured by themselves (`node test/month.ts 425 foretold,nudge`). After three days with nobody there the core makes every beat last
  four times as long, so what takes a time of its own is counted in beats, or in `ctx.now` where a late beat does no harm.
- **`ctx.here` is when somebody was last there,** looking or doing. What is new waits for them, and what they come back to
  is something to decide. Whoever watches their habits work counts as there, although no hand moves.
- **`ctx.looked` says whether its page is the one on the screen,** up to a second behind the hand: ask it in a beat, and not in a `can`. Which one that is comes with the time that passes (`at`, beside `here`), so the
  same inputs still give the same life; a night that is only looked at has nobody looking at any page. Whoever goes back to a pastime that has folded
  wants it awake, so while it is looked at it keeps the pace it had when it was open. Two things keep that from paying:
  - **What it sends does not become more by it:** as many rounds count as if nobody had looked, for good and for ill. Ask
    `ctx.counts(round)` once at the beginning of each round that comes by itself, with the ticks such a round takes when nobody looks, and
    leave out what it `send`s when the answer is no: of all the days lived while somebody looks, one in every slow day counts. A round that
    takes longer than a beat keeps the answer in the state. What somebody has called for, by hand or by habit, does not ask. What is read
    through `gives` is how things stand, and there is no more of it for being looked at. Habits are called by every round and may act wherever
    they like, also elsewhere: what they do there is theirs, and not a gift.
  - **Turning pages hurries nothing.** Name both lengths of a beat in `beats`, and return them from `beat`: half a slow beat that is left
    becomes half a quick one, and back. Where a beat is as short for whoever is there but looks elsewhere, name the same length twice: after
    an absence nobody then waits for the end of a long one. This is only about the beat. A pastime that keeps in its state when its next
    round is due (`until`) brings that nearer itself while it is looked at, and never nearer than a round would follow the last one for whoever stays.
- **`ctx.written` is when a habit was last written.** One that waits for what is already so hears of it only if the pastime
  signals it once more, so on the first beat after that signal again whoever and whatever still waits.
- **Everything a player can do is a deed,** so everything can be a habit. Only what comes once is
  `handOnly`: following a crack, or a choice that a life offers a single time. So is finding something out that waits for the player, where another deed has it told, for a habit as well.
  And so is one thing on a page where habits do all the rest, if what they do is what it is made of: without it a first habit takes the page out of the player's hands (`round` in pastime 3).
- **A deed that chooses among things has slots.** The view brings the controls for it; the page around it only
  offers to make it a habit, in the words of its `chore`: “Leave digging to habit”. One without slots can have a `chore` as well: without it the offer is “Never ask them all again”, right beside a button that begins and ends in the same words. That offer stays until the habit is had, also while the deed cannot be done and has no button, so what “it” is has to be plain without one: “Leave shelving stones to habit”. Offer habits selectors that keep meaning something later: "the youngest", "the one it is about"
  (`ctx.subject`), "wherever the last one was". `fits` says which of them a hand's choice would have answered to.
  When many habits would answer the same signal with it, `called` names each after what it does: by the names of those it is about where
  it is given the state, as a card says them, and where it is not by something that stays so whoever they are (“the fourth of yours”).
  The second is what is kept with the habit, so its name goes along when somebody else takes that place. When doing it is a
  puzzle for a while, `tires` keeps “Never do this again” away until it no longer is, and when a finger does it many times in
  one go, `goes` makes the whole go tire once. A habit written from nothing begins with the
  first option of every slot; where that can do nothing about a signal, `starts` names one that can. On a phone a
  choice of more than 35 letters takes two lines in the editor. Where there are many, `sort` names the heading that each of them stands under there: “By what they are like”. Whatever would find nobody at this moment has `NOBODY_NOW` for its heading, which stands last. The order of the choices themselves stays the same whoever is there: what the page tries by itself goes by it. A selector with the name of a sense (`@is-sings`, `is-sings`) is offered once that sense has been met.
  What the habit has to do with stands above all of them without that.
- **A deed may cost ennui,** a hand and a habit alike: `can` asks whether `ctx.ennui` is enough, `because` says so when it is not, and `act` takes it with
  `ctx.spend`, with whom and what it is for (“to tell Rook about Corrie”), which can be read afterwards. It then competes with habits, and nobody is paid for being bored by it.
  A habit can empty the purse in a night, so give it a sense of what is left, and say in `costs` what it takes, which stands on the card before anybody has paid for it, and beside the press that wakes several at once.
  What is only promised ends in “, later”: “about 34 ennui, later”. The page says so as a habit promises it, with the way to that habit.
  Its `because` says “it takes 32 ennui to …, and there was less than that”, in these words: a habit that was short of it three times running is told apart by them, and says so.
  A deed that takes something else that is short says so there as well: “20 sacks”. That stands on its button, too.
- **What bores a hand has been asked for.** `answers` names the signal that does so, once for each time that it comes, and so does any signal here whose subject is among the choices of the deed, once for each of those it is about. All else that a hand does, everywhere together, has only so much ennui in it (`isAsked` and `IDLE` in
  `src/core/habits.ts`). So a deed that is good for something has its signal, and no signal comes of itself just because a hand does the same thing over and over.
- **Not every time is the same thing again.** Where a deed has thirty things to choose from, `dull` says whether it is more of the same to do it like this. What has something
  new in it makes no ennui, and does not bring its habit nearer.
- **To have been right is worth something.** A deed that takes a thought says so (`thought`), and its `act` says whether the hand was right. Then there is ennui in it, as much each time, and none for having done it before or for having been wrong.
- **A card can ask about the habit that it is on:** while a sense is asked for a card `ctx.habit` is that habit, and 0 wherever else it is read, as for whoever is only shown what it is.
- **Signal what a habit would want to answer,** once when it starts and rarely while it lasts. A deed that `answers` a
  signal makes the Chronicle say so when an absence was full of it and nothing was done. Sense what would make someone
  hesitate. `shows` names the tales that tell how it went with that: “coughs passed on” for *someone starts to cough*. Whoever tries a habit
  for it is told of those before anything else, also that there were none, so name what a player would write that habit for. Of those that are neither `bad` nor `dear` say with `better` whether there had better be more or fewer. Where it is a number of something that is there, and nothing that happens, `part` names that part of `fares` in the place of `shows`. Where nothing tells of it leave both out. How often a signal came is never said: what stays wrong comes up again and again, and more of it says nothing.
- **Meet things on purpose.** `ctx.first('sense', …)` puts a sense into the language; signals and deeds are met by
  happening. A control or a card the player has no use for yet is not shown yet: make `can` false until then.
  A deed that nobody could do yet is asked again after everything that happens in its pastime, a hundred thousand times in a month, so its `can` and `options` say no at once and make no list.
  `means` on a sense says what it measures and whose doing counts, where its name does not: a time in breaths, a share, something of which there is only one for all habits. It stands on the card for whoever has just chosen it, with what it is at that moment. Whoever looks through the words for one finds it by that as well, and a signal by the `many` of the tales that it `shows`.
  Several that are only there now and then share a `needs`, the very same function, and stand next to each other: they are asked it once for all of them. One that takes ennui says there that it takes so much, before anybody lays out what there is to choose.
- **A habit that did nothing says why,** and has it from the pastime without being told. When a deed did no good, that is the tale it told
  at that moment, if it was a bad one or worth 3 or more. When it could not be done, it is what its `because` says was in the way, and
  another choice that would have done. Every deed that a habit can do has a `because`, with an answer to whatever `can` can say no to: it
  completes “It could not be done, because …” in the pastime's own words, as something that was so then, since it is read later: “Hew wanted
  something loud, and not an egg”. It names whoever it was, and says what a player could not have seen: “everybody who could be sent knew
  something”. Of several reasons it says the one that somebody could do something about. A choice that is offered to a habit and that `can` always
  says no to is a fault, and shows here first. A choice that is not among the `options` for a habit, and
  can do nothing, is said to be gone, so what has gone may not stay among them, and what cannot be yet is not offered.
  Whoever has the last minutes lived again is told the same where their own hand could not do this time what it did then.
- **`stands` is what a hand arranges and leaves standing when it goes:** where somebody is and what they have been told, what a line says, a slip under a sign. In the morning the night is lived once more with each
  thing that a hand had changed in the evening put back as it was, so that the hand gets its due like any habit. `by` names the deeds that arrange it, `read` gives each thing by a name of its own as short text, `back` puts some of them back,
  with all that is only there because of them, and `say` completes “With your own hands you …”. What a habit has changed after the hand is not the hand's, and nobody has to see to that here. The save keeps that text for an evening and a night, so `back` has to take what an older version of `read` has written. A place takes part only where all three are
  so: it is still there after hours, it can be put back by itself, and a night with it differs from one without it in the same direction whatever chance does. A candle that is trimmed, somebody
  who is put somewhere in a village that dies out and is born anew several times a night, and a channel that the sea has worked on since are none of that, and such a place says nothing.
- **`chosen` names what a player has won or chosen that goes on working by itself:** a thing that hangs over a table, an answer that people live by. Where something goes wrong it is lived again without each of them, as without each habit, and the one without which it would
  not have is named with what it `does`. So `without` takes it away and leaves nothing in its place, and what is gone is not among them any more. What works once and is over is none.
- **`settled` puts what a hand has settled for as long as the life lasts into the state in which a night began.** That night can be lived again, and somebody who has just changed what their habits look after
  wants to know what those make of it as it is by now. What was told of the night stays as it was.
- **`touches` says what on the page a deed does something to,** by the name under which the view asks for it, and what was done, seen from there:
  “put Osk there”. What the deed is about is called *them* or *it* in its own line (“put them at the Field”): by that it is told apart from where it happens, and a habit has undone what a hand did only if it did something to that. Where the view says what a pressed thing is, it puts `host.habits(what, name)` into that line, and a player gets from there to
  the habits that had a hand in it. It is nothing while there are few habits, or none that had. No rule may lean on it, and asking changes nothing.
  Where a pastime says what it `lacks` it is asked at every deed of a habit, right after `can`, so it has to be as cheap as that.
  Where the deed breaks something off that nobody else could go on with, `breaks` says so, with the names of the moment and as a night can count it. Whoever writes a habit reads that before it is theirs, so it is there only where it is a loss, and hardly ever: a warning that is wrong once is not read again.
- **`whose` says what has brought a thing to where it is,** by the names that `touches` has for things: a habit by its number, a hand, or neither, where everybody has moved up by one on the first of spring. Whoever asks whose doing it is reads that first, and what habits have done
  there after it. So a place in which something moves by itself writes down in its state what moved it, for as long as it stands there, and says so where that is not known. On a tale `whose` completes “Behind it was …” by the data of the tale, where that was no habit: a habit that was only the last to be asked about it is then not taken for the one that did it.
- **A deed of no pastime.** The core has one of its own, `mind.leave`: a habit that does it leaves be what was called, and no habit after
  it is asked. It can do so just now, or until somebody is back, which means nothing to whoever is there. Until then no habit at all is asked about
  the same signal with the same subject, so give a signal the subject by which a second asking is the same thing over again. What was left be
  counts as answered, and whoever was not asked remembers it as a call `by` that habit. The deed is never offered to a hand.
  - A signal that comes once and then waits for an answer is marked `once`: it can be left be for the moment and no longer.
  - A card may have a `p` that is no pastime. `placeOf` tells where a habit belongs.
  - The order of the habits is the order of their turns. One that begins to leave something be is asked first, and any can be given another turn (`turn`).
- **In a tale's data a name is a name and nothing else** (`{ who: 'Dov' }`): in a line about somewhere else, people are introduced.
- **`tell` takes the signal whose handling led here,** so the Chronicle can point at the habit and card to blame. Its
  weight fades each time its like is told in one story, and the narrator stays silent below 2: weigh a rare line from 8
  up, an everyday one 2 to 5, and 12 or more what has to be said in any case.
- **What is large weighs 16 or more,** and stands on the page of its place until somebody has been there and has read it, or has had it before them there for as long as that takes: something found that opens the way on, somebody lost whom a hand has placed, the end of what was worked towards for long. It is a handful in an hour, of all pastimes together, so
  what is large the first time is mostly 12 or 14 after that. What is there to be answered in any case, and what comes of a hand that is looking on, need not be.
  From 14 on what is told waits there for whoever is on another page, and is not said over that: of what is less than large only the latest, and nothing that has a `stays`, since that can be seen there.
  What is told of somebody whom the player has promised something stands there as well, from 5 on, so what is only talk about them weighs less. Whom that is the page knows by the names in the `say` of what ennui is put by for, and in what `ctx.spend` was told, so say there and in the data of a tale who it is, by name.
- Name what happens often in `many`, for when it is only counted: “137 strangers, one shoe each”.
  That name can also stand on a card of the player's, or before a number of its own where a change is tried on nights to come (“Births: 40 a night, and not 22”), and a line can be cut down to its first sentence, so both have to say by themselves what happened.
  Every telling has to be so at the moment at which it is told. One that is not always so (“nobody has taken the place yet”) gets a word in its data where it is not, and says something else then. A tale from an older save has no such
  word, so what was said without it stays as it was. Nor does it have what a line has come to name since: it is told then in words that are so on any occasion, or without the sentence that names what nobody has written down.
  So a new telling comes after those that there are, and one that has come to need more has words for whoever does not have it.
- **`stays` on a tale says whether what it tells of is there still:** “the wall is empty”, a custom, somebody who waits for an answer. Told in an absence for the first time in a life, and still so when somebody comes
  back, it stands under a heading of its own in the morning, unless it is what the morning begins with, and no card of the player's keeps it back. So mark what a player would run to look at, and not what happens every week.
  On the page it keeps a question from being said once it has been answered: whatever asks for something has one, or a `so` where the morning need not begin with it.
- **`so` on a tale says whether it is still true,** with the data it was told with: “nobody knows how to make candles any more”, until somebody does. A line can wait behind others for minutes, and is asked again when its turn comes: what is not
  so any more is not said, and a large line that nobody has read goes once it is over. So whatever names its moment (“the snow has gone”, “it is that day”) has one, and where the same moment comes again its day is among the data. It is for whatever can be over soon and is nothing to look at in the morning, which is what `stays` is for. What goes for every line of a place, such as that whoever it names is still alive, no tale has to ask for: the place says it once, in the `names` of its `tongue(…)`, and a new line is held to it from the first day. A line that asks nothing of its own is said to be late after a minute and a half, and is left out after three, so what is so for longer had better ask.
- **What went most wrong in a night, and what went best,** is chosen from the tales, and has a heading of its own in the morning, with the habit behind it: a kind that is `bad` and was told much more often than the night before, or one that somebody looks after (`dear`) or a habit waits for (`shows`). So all signals of one thing
  name the same tales in `shows`, and a kind that can become fewer has its `many`. A tale of 8 or more that nobody was to blame for is what somebody would tell a friend, and is told there as well.
- **`help` on a tale says where something can still be done** about what it tells of, by a name as in `touches`, or '' for the page itself, and nothing once it is too late or has been seen to. Whoever is on another page is led there by
  the line, and by the name of the page, which is marked until they have been there. From 14 on it waits there as well, for as long as it can be helped. What cannot be helped any more is not said there at all. So tell of trouble when it can be seen coming, once for each time, with 12 or more, and ask in
  `help` whether a hand would make a difference: it is asked twice a second while the mark is there, and never in a night. A `bad` tale with `help`, in a place that `lacks` something, is taken for one that many habits had a hand in: the morning looks for whoever did most towards it among those that `touches` names for what was lacking then. The view finds the name in `host.about` as it is mounted, and opens with that asked about.
- **`waits` says who waits for an answer,** and for how long yet: “Una would like your word”, “8 days”. The page names them wherever the player is, and leads there, so it holds only what has its answers on the page at that moment, in the order in
  which the page asks. What waits for as long as anybody likes has no `left`, and is not named any more to whoever has been there. What there is to want for ennui stands in `pastimes/wants.ts`, and here only where it runs out.
- **`comes` on a deed names the tales that tell what came of it,** where that is some time later: whom somebody was sent to look for, what became of a thing that was left somewhere, how a contest ended. So every deed by which a hand takes part in something names all the ways in which that can end. Where a hand has done it the first of those tales
  stands on the page of its place until it has been read, however little it weighs, and before anything else that waits to be said, and not once more when it happens to somebody whom nobody has sent.
- **`gives` and `takes` are read one name at a time,** and only when somebody asks. List them in `pastimes/gifts.ts`. Whatever ennui can be used up for stands in `pastimes/wants.ts`, and the button that opens it on the page is marked `data-want` with its key: the sheet about ennui presses it for whoever comes from there. Whatever takes a great deal of ennui says in its gifts that it is open, and how much is put by for it: `busyElsewhere` and
  `putByElsewhere` ask all the others, so that nobody asks for another such thing before the last one is put by, and `savesForTwo` that nobody saves for three, a word that they have given among them. The gift that says so is true only until there is an answer. In the `can` of a deed that takes ennui a habit has to leave what `keptElsewhere` says: that is what is put by, and what the player keeps from all habits.
- **`fares` says how well it goes,** from 0 to 1000, puts an average of that into a sentence, and names what it goes `by`, so
  that a night called worse says why. It gives the number as its `parts`, each of them something to be seen there, and the core adds them up. `words` says
  each part in two ways, for a night that had more of it and for one that had less: “more light”, “less light”. The first is also what a player can say they want most, after “You want”, once there is some of it. Each has to be true whenever the part is
  larger or smaller, whatever else has changed: “grain for more of them”, where it is counted by the head. So a part depends on no other, and what a limit
  takes from all of them together (a barn that runs low, however many there are) is a part without a key, which is never named. So is what is added to all of them alike, as long as it is never less than nothing: each of them then counts for as much more. It goes by what somebody sees who looks at the place at that moment, never by
  what comes back by itself alone, and nothing that is bad for the place makes it more. It has to count what goes on being wrong, which
  the tales do not: going dark once and staying dark is worse than going dark ten times. What cannot go on for long, an empty barn, counts as
  well. A night is told by its average and, where its last moment gets another sentence, by that one too: each has to be true of every state that
  gets it, and to read well after “By the morning, …”. Beside a night that is drawn stands only the first, since there its end can be seen. Of
  two nights it is said when the worse one has the better morning, but not in the short lists of habits, nor where they come to the same number, or where one
  sentence tells of two pairs of them.
  `counted` names those parts of which anybody can say how many there are (people), with what each one adds to the part, so that a habit can be told by their number. The morning begins with how many there were, the most in between and how many there are, so they have to be as many as the page says. With `wanes` the page finds out by trial whose doing it is that there are fewer and fewer of them, or that they stay so few, for as long as it says yes.
- **`lacks` says what there is none of** although it is needed, such as grain, where `fares` can be content all the same. Whoever comes back is told of it once in a while, and goes
  and looks, so it is there only when the page shows the same at that moment. `what` is where on the page it is lacking, by the name that `touches` has for that. A
  deed that leaves a thing with less says in its touch which it was that it took (`less`), by a name of the pastime's own, and `still` tells by that name whether it is missing
  still: whoever was sent away from the Field is, until they are back there or dead, and only once they would have brought something in. The habits that took what is missing are asked about: the page lives the last few minutes again without
  each of them, and `host.harm` names those without which it would not be lacking, or several where it takes them together. The view of a pastime that can lack something puts that where the eye is, into room that is there in any case. Whatever was taken before those minutes, and what is over
  in the moment in which it happens, names nobody there: a tale names the habit for it. `when` is the signal that a habit for it would wait for.
- **`eases` says what a hand can do at this moment about what is lacking at a place on the page,** what helps most first, each with the words of the button, with what anybody could guess would come of it, and with what is so once it is done.
  Whoever is told of the trouble elsewhere can press it there. It has to be made by the function that makes the answers on the page, or the two will say something else of the same trouble one day. Nothing that costs somebody dear is offered away from where that can be seen.
- **`moves` says what habits take from a thing and add to it,** by the names that `touches` has for things: “people out of the Field”, “people there”. Where something is lacking for a good part of the nights to come, the page counts what all habits
  together do to the thing at which it is lacking, and says it: whoever writes the next one needs to know that, and no card tells it of itself.
- **`sends` says where on its page something is made that is sent elsewhere,** by the name under which it is sent. The core notes which signals came of what was sent, so whoever has too much of it hears where it comes from. `say` is that
  cause in a sentence, and never what to do about it. `less` holds deeds that leave less to be sent: the page tries them, says that something helps and where, and names none of them.
- **`dear` says what somebody who looks after it minds more than any number,** the dearest first: how often a tale is told in a night (births), or a part that `fares` is made of
  (what they know). A habit without which less is good of that is never said to do harm, whatever all the rest comes to, so it holds only what a player would be sorry for in a bargain.
  A tale with `bad` in it is a loss: it is told in the evening to whoever has never met it, by its `many`, so that names what is lost and not how. All ways to lose the same thing belong there, or a habit that loses it another way is said to make no difference.
- **`mended` says what has become well** between an evening and a morning, in a sentence each that is true of the morning: “Nothing is forgotten any more.” It is told as readily as what went wrong, once, when it is new.
- **`tasks` are nights that somebody here asks for,** and that no hand can bring about: only habits, mostly two or three together, and best of all in more than one place. One is asked for at a time. One with `times` can be had more than once, and asks for something else each time. One with `untilFolded` is not asked for once the page has folded. `needs` says what has to be so, and the core
  counts it, on the nights that are tried beforehand and on the one that comes: how often a tale is told or habits do a deed, for how much of the night something is so by the words of the senses, also on every second or third time only (`every`) or once so much of the night is over (`after`), how many habits do anything in a place (`hands`), and how things stand as somebody goes and when they are back. A sense without `steps` and `options` that nothing ever meets is offered to no card, and a need can ask it all the same.
  What a hand could see to before it goes needs its `evening`. `amiss` has a line for each need, for the morning after it was not met: it says how it went, and never what to do, by the number that the need came to and by whatever else was told that night (`told`): where nothing was done at all it is not what it is where something was done in vain. Before a task is there measure it on a dozen nights in several saves, the first evening among them, and on evenings a minute after one another, as the page begins its nights (`eveOf` in `src/ui/sleeper.ts`): what the habits of the evening have brought about by the last second goes on into the night, whatever is on the slate:
  what players have anyway fulfils it on next to none of them, no single plain habit does on more than half, and two sets that go about it in different ways do on nine of ten.
  A need says what is wanted in 25 letters at most, which is a line on a phone, and after a comma for how long or how often. Whoever moves a limit later gives it as a pair, `limit(d, [now, before])`, and `MEASURED` to what `asks` returns: a night that is under way in a save keeps what was asked.
  `stays` says in a sentence or two what there is of it from then on, in this life and the next ones, in whichever place that is: something small to come upon, true on any day, and never of any use.
- **A life ends, and another begins.** `later` keeps a pastime out of first lives, and `last` puts it at the end of every other one, after those that the
  seed deals, also of one that began before there was such a pastime. `memories` offers what of it can be kept,
  beside its habits and words, and takes it back in when it begins again: a person, a law, a thing. What is taken in is felt
  at once. `ctx.again` counts the lives that have finished this pastime before: whoever has does not want its first hour
  again. `ctx.before` holds the habits of the life before, and `ctx.habits` those of this one, to be read and never changed. `along` in `memories` names what goes into the next life by itself: it takes none of the
  places there are for what is kept, has everything in its `data` that it needs there, and brings its pastime into the deal.
- **A change to released state raises `v` and adds a migration,** with a save from before it in `test/saves/`.

## What belongs to no pastime

Beside `mind.leave` there are rooms (`Room` in `src/core/types.ts`): places in no deal, open for whoever comes upon them in any life. One
that is `always` there nobody has to find: it opens by itself, also in a save from before it, and that is no first. With `goesOn` it takes
something along into the next life, and `leaves` and `returns` tell it that somebody goes or is back. What a pastime has to know of them:

- **`ctx.subject` can come from somewhere else.** A signal that belongs to no pastime hands on what a habit was called about. So a deed finds “the
  one it is about” by its subject alone, whichever signal it comes with. A selector looks at its first letter (`g7`, `c40`), and
  finds nobody when that is not one of its own.
- **A deed can be taken from the hand** (`bars`), and habits go on doing it. Nothing in a pastime may count on a hand for what is not
  `handOnly`. What is `handOnly` always stays the hand's.
- **A word on a card can be the player's own.** `now` beside `say` gives it, from the state. It gives nothing while there is no such thing, and
  then no card is offered for it. Whatever says a card uses `sayWord`, `sayWhen` and `sayIf` with the life.
- **A night here** (`ctx.beside`) has all of this as it is at that moment. A house has none of it.

## Where a rule of a life asks

What rewrites a rule (`src/twists/`) can call a habit whose signal has not come: `mind.ask`. A pastime need do nothing about it, but may be
surprised: its deeds are then tried at any moment, and with a `subject` that another signal was about. `can` has to be right about both.

- **Such a call is `asked`.** It wears no card, leaves nothing be for longer than the moment, and meets whatever the deeds are `about`,
  since a habit now has to ask itself what its signal used to say.
- **`quiet` on a signal** keeps the Chronicle from bringing up that nobody did anything about it. `unanswered` of a rule can do the same for one time.
- **`otherwise` on a signal of a room** is what is left for whoever sees to all that nobody else does: nothing signals it, and a habit that waits for it is asked about whatever came, right after all others have let it pass. What it does something about counts as answered. Nothing that is `quiet` is brought to it, so mark as `quiet` whatever is no trouble.
- **`thing` on a sense** names what it goes by where `say` is about something else: “who is on the list”. Whoever tells who changes that says it.
- **`aside` on a deed** makes a card that says how the others are done: “nudge nobody”. It is never carried out. Whoever made it looks for it on the habit.
- **`single`** is for a rule that picks one of all who wait for the same thing, and **`apart`** for two that are too much for one life.

## Lives beside this one

A pastime with `asks: true` gets `ctx.beside`, and with it nights that never were: `live(plan)` gives one back as a `Night`,
which `judge` and `parting` hold against another. The pastime itself is in none of them, and nothing done in them reaches the
life outside.

- **A plan is all there is to keep.** It is plain JSON, and the same plan is the same night on every device. Keep the seed, what was
  done and the cards that were changed, never a `Night` or a list of habits that `ctx.before` holds anyway.
- **In a house** (`house: { seed, deal }`) everything dealt is open, folded and finished before, chance comes from that seed, and
  only the `habits` of the plan look after it. Take the deal from `beside.deal`. Every house begins in the dark at the same time
  of the year, so give it an `age`: that long the same habits have looked after it before the night begins. With `until` it was somebody
  else's until then, and the habits of the plan begin with the night: hold many walls against each other in such a house, since it grows old once for all of them.
- **Here,** without a house, it is this life from this moment on, with the player's habits unless the plan has others. Two nights
  here can only be held against each other when both are asked for in the same beat, and each is lived anew every time it is
  asked for.
- **`twists` are the rules of that life:** none, unless the plan names them.
- **`doings` are what a hand does and what is sent from outside,** each so many seconds `after` the night has begun. `offers(plan)`
  says what of both there could be at the end of a night, so ask it of a plan that is only as long as the moment is late. What has
  a `visit` is sent, and a hand cannot do it.
- **A pastime says in `visits` what can come to it from outside:** a gale. `come` is the function that runs when it comes by
  itself, so that the same is signalled and told, and `can` says whether it could at this moment. In the player's own life nobody can
  send one, by hand or by habit.
- **To draw a night** ask for it `closely`: it then has what every sense said at each look (`seen`) and every signal (`heard`).
  What was heard says as well what every sense of that pastime `saw` just then, before anybody had answered.
  Ask that of the night that is drawn and not in a search: in a house of five it more than doubles what an hour costs.
- **`variants(plan, habit)` are the ways to change one card,** and `card` in each says which: 0 is the *when*, and -1 one that was added.
  With the better habit found, that names what gave way. `parting` between the two nights says when it mattered, and gives an
  *if* that held the habit back on one of them: the old one when it was dropped or loosened, the new one when one was added,
  and none when it was a *when* or a *do* that changed.
- **Spread the work.** `live(plan, upTo)` lives a night in a house only so far, its `age` first, and gives nothing back until
  `upTo` has come to both together. Count in the
  state how far it is, raise that in each beat, and count the ways that have been tried. What has been lived in houses is remembered beside
  the state, for the last hundred or so nights, so nothing is lived twice, and after a load it is lived again up to where it was.
- **What it costs,** in milliseconds on a CI machine, of which a phone takes four times as many:

  | | one hour | eight hours |
  |---|---|---|
  | a house of two | 2 | 5 |
  | a house of five | 3 | 13 |
  | here, five of them folded | 2 | 13 |
  | here, five of them open | 31 | 46 |
  | every card of a habit with nothing to choose (71 ways), in a house of two | 143 | 380 |
  | every card of a habit with slots (about 245 ways), in a house of two | 275 | 1400 |

  An `age` comes on top: one day is 1 in a house of the first pastime alone and 8 in a house of two, a week 5 and 30. It is lived again for
  every set of habits, so for a search a day is old enough.

- **What can be afforded.** While somebody is there, one night in a house of two for each second, or half of one in a house of five:
  an hour of attention has room for 3600 nights, or every card of fourteen habits with slots. Try the cards of the one habit that
  gave way, over an hour, and it is answered in four minutes, or in one with four such hours to a beat. Every card of thirty-four
  habits over eight hours takes more than two hours of attention: do not. Here, one or two nights in an evening, when
  something is about to be shown anyway.
- **With nobody there** do nothing a minute after `ctx.here`, and go on when somebody is back. One night of eight hours for the whole absence is
  all right, however long that was. A search is not, and neither is a night as long as the absence: thirty days in a house of two
  take 110, in a house of five 290.
- **An hour tells more than a night.** One deed more or less changes a few things in the hour after it. After eight hours a village has
  gone another way altogether, and which night was worse says little about the deed.

## What makes one good

1. **One verb, and the first minute teaches it without a word of instruction.** One thing on screen, one thing to do.
   The second control arrives when the player needs it.
2. **Two things pull against each other in every deed,** so doing it always, or never, is wrong. That is what makes a
   habit worth writing and worth rewriting.
3. **It surprises on a schedule.** Something new, as `DESIGN.md` defines it, at least every four minutes of attention, by hand or by habit.
   Write the list of firsts before the code, with the minute each should arrive.
4. **It goes stale honestly.** Something in the world drifts, over hours, so that yesterday's habit is good, not best,
   and one sensible edit repairs it. Never to ruin. The tale that says that a habit has done the same too often is marked `stale`: for as long as its cards say what they said the page of habits does not call it one that can stay.
5. **Failing is a line worth reading** and teaches the thing that failed.
6. **It finishes.** The crack shows itself, is followed by playing well, and the pastime then becomes something the next
   ones feel: it gives or sends an amount they can read, and it can still go wrong.
7. **It looks like nothing before it.** Its own palette, type and layout, made for a thumb at 390 px first, then for a
   desk. Working with a keyboard and a screen reader is part of done: real buttons, `describe`, focus that stays put.
   What does not fit at 390 by 664, a phone with the bars of its browser, goes into `beyond` (`src/ui/beyond.ts`),
   which says how much more there is. Small text has a contrast of 4.5 to 1 in every light its page can stand in, and
   `test/contrast.test.ts` works that out from the colours: a new page, or a new ground on an old one, gets its line
   there. Where ink and paper change with the light, they change at the same moment.
   `test/legible.test.ts` opens the pages of some saves in a browser as wide as a phone and names every line that is cut
   off, covered, written over another or too pale: a page that can stand in a new way gets a line in its list. What is
   written on a canvas it cannot see, so names there find a free place for themselves (`beside` in `src/pastimes/tide/chart.ts`).
8. **A question says that it is one,** and what comes of saying nothing, on the page and for as long as it can be answered. Whatever is open on the page and waits for the player, a question or the words
   to choose from, is marked `data-asks` on the element that holds the answers, for as long as that is not `hidden`. On a phone the page around it then folds what is on offer and what else there is to do into one line (`src/ui/fold.ts`). For whoever has pressed that line the page is `aside` until something else is asked, which `data-about` beside that mark tells apart: a page without room for both puts its answers away meanwhile, and what brings them back there is marked `data-answers`.
   Where nothing is open and the screen is low, what is on offer has a low row, or stands beside what there is to do where that is one thing or two. The page of the first pastime keeps the row, since it is read there for the first time.
   Where one or two deeds of that row belong to what is open, the mark names them by their keys (`data-asks="grant refuse"`), and they stay beside the line.
   A page with buttons of its own for what can be begun there, beside that row, marks the element that holds them `data-ways`, and each that is wanted just now is `called`, or `begun` where somebody has only got up from it for a moment. Where nothing is asked a phone then shows one of all that there is, and the line leads to the others.
   What nobody has ever begun, in this life or in another, is not put behind any of them: such a button has `data-new`, its key, and `data-name`, what the line calls it, and a decision has its name as `fresh`. It stands there first until it has been there for a minute or was pressed, which is kept with the save, and where two are new at once the line names the other. Whatever else is on offer or can be done there is counted as new until somebody has had it back once.
   The question itself can be read whole at 390 by 664 for as long as its answers are on the page: it stands before all else that is said there, and what there is no room for beside it waits. One that is decided without the player says how long it waits, and that time does not run out while a hand is seeing to it.
   An answer that holds for as long as the life lasts is chosen with one key and said with another, further down (`forLife` in `src/ui/forlife.ts`): it comes where there was something to go on with, and no tap that was meant for that may settle it.
   Leave the mark out where the answers stand in the shared row of buttons, and where they open into room that is there in any case.
9. **Time stands still behind what is there to be read.** Whatever covers the picture with something to read, and does not live by time itself, is marked `data-still` for as long as it is there. Nobody dies behind it, and each deed done on it takes a second. What does live by time says so. A page is as it was left for five seconds after somebody has read on a sheet, so no day begins before they have looked.

## The sounds

They are for a player who has the page open beside other work, and tell what a habit does from what goes wrong. They are off until
asked for, and tell nothing that cannot be seen as well, on the pastime's own page or in the Chronicle.

- **One material for each pastime,** unlike all the others, made of tones and of air (`Touch`), without recordings.
- **What is done is a touch or two. What comes, comes nearer. What goes wrong falls, and takes longer about it:** the same in every
  material, so that whoever knows one pastime can tell it in the next. It is never an alarm.
- **Few.** What happens oftenest is best left out. The ear (`src/ui/hearing.ts`) lets two through at once, gets used to each sound
  and forgets it again within minutes, and hears a pastime that is not on the page through a wall. Two things that share a sound
  tire it together, so a small mishap that is told often has one of its own and does not use up the large ones.

## The voice

One narrator: dry, brief, a little bitter, fonder of the player than it admits. It reports; it never instructs, never
explains a rule, never congratulates. No exclamation marks, no jokes about games, no numbers where a word will do.
One or two sentences. If a line would work in another game, cut it. Kinds told often need several tellings:
they are used one after the other, and once each of them has been heard twice in one sitting, what is worth less than 12 is only counted. A kind with
a single telling, or without a `many` to be counted by, goes on being told, less and less.
A pastime that is watched for hours remembers what it has said, by `src/pastimes/tongue.ts`: its state keeps a `Voice`, it counts the company there has been with `attend`, and it
tells through the `tell` of its own `tongue(…)`, which has `told` of all its tales. No telling then comes back within an hour of somebody being there, and once all of them have been heard the thing is only counted.
A telling can be so on some occasions only (`when`, `is`, `has`, `from`), a joke for one time in a life (`once`), or one part of a story in instalments (`serial`). What is true of this moment alone comes first,
so most of them should be of that kind, and each kind of tale has at least one that is always true, for a night and for older saves. What else is so is worked out in the last argument of `tell`, which is
asked for only when somebody is there to hear it. Whatever a hand has done is answered each time, where the deeds go through `noticed`. Tellings that open alike sound like the same one: let the first words differ as well.
To the core it hands `how` with each tale: `way` is the telling, and `quiet` says that it is counted and never said aloud. Of the others each is said, however often its like has happened.
The pastime on screen is heard first. Another one is heard when its line is grave (12 or more), or when it has been quiet for a while.

## The boredom test

`npm run bored` plays whole lives with the five players of `DESIGN.md` and fails when one of its limits is broken; a build
that fails it is not deployed. The players know the contract and nothing else, so a pastime is played as soon as it is in
`src/pastimes/index.ts`. While building, play yours alone: `npm run bored -- --pastime 3 --player greedy --seed 1`. Every
life is the same each time for the same seed. `--firsts`, `--edits` and `--doings` say more, and `--help` lists the rest.

- **Longest gap** is the longest stretch of attention in which nothing was new, with the first on either side of it and
  what the player did meanwhile. Times are minutes and seconds of attention: time away does not count. "Nothing called
  for it" means the player only watched, which is worse than a gap spent busy.
- **The list of firsts** shows when each arrived, counted from the pastime's opening. Fill a gap with something that
  happens because of what the player did, not with a line that is due by then.
- **Return** says what there was to decide in the first half minute back that was at no moment of the last visit: a deed
  or a choice in one, a habit to be had, a card that is worn or to blame. A deed that only shows what has been waiting
  (`handOnly`, `light` and with a signal it `answers`) is no decision; what it shows can be one. New cards and places are
  counted beside it and do not make up for it. Many firsts with nobody there mean that an absence uses up what a player
  would have enjoyed finding.
- **Left alone** gives a full set of habits, one for each signal that a deed plainly answers, three days without anyone.
  It says how the pastime fares at first, after that, and after one edit that helps (the first one found, or the best
  with `--edits`). The likeliest edits are tried first: those that would do something else than is done anyway, and are
  ahead after the first minutes or hours. The search stops after several hundred edits, and then counts as having found
  none. When none helps, nothing has gone stale or the habits were never good. `--edits` with one player and seed tries
  all of them, and lists every habit with what the best edit of each of its cards gains; a card that nothing gains by
  changing is right, or does not matter, and one without a line had nothing to try or was never called for. "Not worth
  doing" there means that a habit does more good when it all but stops. A pastime that says how it `fares` and has come to less
  than 150 of a thousand by then is ruined, whatever an edit would do for it, and that is a broken limit.
- **Never done by hand** lists deeds that no player had a use for. A deed only a habit does is fine; one that nobody
  does needs a reason to exist.
- **Life 2** is the life after the one that the same player has just finished, played to the same limits: `--life 2` plays it
  alone. What was met in the first is not new in it. It says how many of its firsts, by the same names, were met before: less
  than half may be, once there are two pastimes that only later lives are dealt. How habits fare when left alone is judged in
  first lives only, since a later one may leave a pastime half done.
- **BORING** at the end lists every broken limit, with its seed and minute, and what a test that took too long was doing meanwhile. A player that found no crack is there with
  the gap it gave up in: either the crack is hidden too well or the pastime needs a hint.

## Before it is ready

- `npm run check`, `npm run bored` and the tests of what changed; CI runs the rest.
- Play it in a real browser at 390 px and on a wide screen, from its first minute to its crack, and once from a save left
  alone for eight hours. Fix what bored you.
