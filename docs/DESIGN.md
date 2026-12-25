# Ennui: design

This file is spoiler-free. It says what the game must be; [`SPOILERS.md`](SPOILERS.md) says what is in it.

## The problem this game exists to solve

Idle games die of one disease. The first hour is all discovery. Then the player understands the machine, every
later unlock is a bigger number on the same machine, and the only thing left to do is wait. Robot Islands, our
earlier game, has hundreds of skill nodes and five tiers, and still goes quiet once its loop is understood: more
content of a kind the player already knows is not new.

What does keep an idle player is building the thing that plays for them. The good part is the evening you write
the rule, the morning you read what it did, and the case you had not thought of.

So Ennui makes two promises:

1. **The verb changes.** Progress never means doing the same thing with larger numbers. It means a different game.
2. **Mastery is automation, and automation is written by the player.** What you have understood, you hand over.
   What you handed over keeps running underneath, and it can still surprise you.

## The loop

1. **Pick up a pastime.** A pastime is a small, complete game with one verb of its own.
2. **Do it by hand.** The first time something happens it gives Wonder. Each repetition gives less Wonder and more
   Ennui, until the hand goes numb and there is next to nothing in it. Having been right is dull as well: a habit
   that the player has thought of brings some, once, the first time that it does what it was written for.
3. **Form a habit.** Ennui is spent to turn exactly what you have been repeating into a Habit: a short stack of
   *when / if / do* cards, prefilled from what you actually did. The more tired of it you are, the cheaper it is.
4. **Leave.** Habits run while you are away, by the same rules as when you watch.
5. **Come back to a story.** The Chronicle tells what happened, picks the two or three moments that mattered, and
   names the habit and the card behind each. From every entry you can open that card.
6. **Notice the crack.** Every pastime hides one thing its own rules cannot explain. Following it opens the next
   pastime, and the one you leave folds up into a working part of it.
7. **Forget.** At the end of a life you choose what to remember. The next life deals different pastimes and
   changes some rules, so an old plan is a starting point, never a solution.

## Laws

A change that breaks one of these is wrong, however good it is otherwise.

1. **No unlock is only a multiplier.** Each unlock adds a decision, a rule, a card or a place. Numbers may grow as
   a consequence, never as the reward.
2. **No waiting walls.** When the player wants to act, there is something worth deciding. Time passing is never the
   only way forward.
3. **The player's rules do the work.** Every action a hand can do, a Habit can do, through the same code. A page
   where habits do all the rest may keep one thing for the hand, if what they do is what it is made of. The game
   never sells a ready-made "auto" button.
4. **Nothing runs untouched forever.** The world drifts, so a Habit that was good goes stale, slowly and visibly,
   and the Chronicle shows where. It degrades to "less good", never to "you lost everything".
5. **Absence is not punished.** No streaks, no daily rewards, no decay to ruin, no notifications.
6. **Failure is funny or informative,** and best when it is both.
7. **The interface is part of the game.** A pastime may look and read nothing like the previous one. It must still
   work with a thumb on a 390 px wide screen, with a keyboard, with reduced motion and with a screen reader.
8. **Surprises stay surprising.** Nothing player-facing outside the game reveals one: no README, issue title, pull
   request title, commit subject, release note, devlog post or screenshot. Refer to a pastime by its number.

## The boredom test

Boredom is a build failure. Simulated players play the real game core in CI, and the build measures how long each
goes without anything new.

- **Something new** is a first: a decision not offered before, a rule, card or place first met, a way of failing
  not seen before, a Chronicle line of a new kind. A larger number is never a first.
- **The players:** one plays greedily, one does the least it can, one keeps rewriting its habits, one checks in
  twice a day, and one leaves for a week.
- **The limits, to start with:**
  - in the first hour of attention, no more than 4 minutes without a first;
  - after that, no more than 20 minutes of attention without one, for the whole life;
  - the life after it keeps to the same limits, and what was met in an earlier life is not new in it;
  - the twice-a-day player finds at least one decision at every return that was not there at the last;
  - a set of habits left alone for three days does worse than the same set with one sensible edit;
  - a pastime left alone for as long is worn and not ruined: where it says how it fares, that is at least 150 of a thousand, on the middle one of three days
    that begin alike and go by other chances;
  - what a pastime says it lacks is lacking for no more than a quarter of a night once four habits have been written against it;
  - a later life has less than half of its firsts in common with the lives before it.
- It runs on fixed seeds, the lives side by side and each in under a minute, and prints the longest gap, where it was
  and what the player was doing. A limit moves only with a playtest note that says why.

Bots show where nothing happens. They cannot show whether what happens is any good, so every release is also
played by hand in a real browser, and the notes from that go in the devlog, spoiler-free.

## Shape of the code

- TypeScript, strict, built with Vite into static files. No server, no account, no telemetry. A dependency at run
  time needs a reason that a few lines of our own cannot answer.
- **A pure core:** the whole game is `step(state, input) → state`, seeded and deterministic, with no clock, no DOM
  and no floating-point order dependence. The interface only draws state and sends inputs.
- **One contract for the rules of a life.** What rewrites a rule for a whole life lives in `src/twists/`, reaches the game
  through a few hooks in the core, and never knows a pastime by name.
- **One contract for pastimes.** A pastime is a folder that implements the contract: its state, its actions, what a
  Habit can sense and do there, its drift, its crack, its Chronicle lines, its view, and what it becomes once
  folded. The core knows the contract and never a pastime by name, so pastimes can be built side by side.
- **Time away is computed, not replayed on screen:** thirty days catch up in under two seconds on a phone, and give
  the same state as thirty days of watching.
- **Saves are sacred.** Versioned from the first build, migrated forward, never dropped, and exportable as text.
- Tests read as rules of the game. A test pins behaviour a player could notice, not wording or layout.

## Order of building

1. **A game that can be played on day one.** Core, contract, Habits, Chronicle, saves, the first two pastimes, the
   boredom test, and a deploy to GitHub Pages on every merge. Small and finished beats broad and stubbed.
2. **The rest of the first life,** one pastime at a time or several side by side, each behind the boredom test.
3. **Forgetting,** the deal, and the rule changes.
4. **What `SPOILERS.md` keeps for last.**

`SPOILERS.md` is a starting point. Whoever builds the game may replace anything in it with something better; the
laws and the boredom test are what stay.
