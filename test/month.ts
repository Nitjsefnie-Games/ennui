import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { twists } from '../src/twists/index.ts';
import type { Past } from '../src/twists/past.ts';
import { took } from './speed.ts';

/**
 * What a month away costs in a later life: `node test/month.ts LIMIT RULE,RULE ...` says it for each pair of rules in a line of its own, in milliseconds. By itself in a process, as a
 * player has it: the test runner turns every import into a lookup, and after sixty other lives the same month takes a quarter longer. The first pair pays for most of the compiling.
 */

const game = createGame(pastimes, twists);
const old = read(readFileSync(new URL('./saves/v4-finished.json', import.meta.url), 'utf8'), game.pastimes).life;
const kept = ['Strike a match', 'Cup a hand round it', 'Feed it tallow'].map((n) => game.keepable(old).find((k) => k.kind === 'habit' && k.say === n)!);
/** The next life with these rules, whatever the seed would have dealt. */
function under(rules: readonly string[]): Life {
  for (let seed = old.seed; seed < old.seed + 1000; seed++) {
    const life = game.step({ ...old, seed }, { do: 'end', keep: kept });
    if (rules.every((r) => life.twists.includes(r))) return life;
  }
  throw new Error(`No seed deals a life under ${rules.join(' and ')}.`);
}

const [limit, ...pairs] = process.argv.slice(2);
for (const pair of pairs) {
  const rules = pair.split(',');
  let life = under(rules);
  // Everything is open and nothing is left out: whoever goes on at once has the least to show for it.
  for (const next of life.deal.slice(1)) {
    for (const to = life.now + 30; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 5, here: true });
    const last = life.deal.findLast((id) => life.pastimes[id])!;
    life = { ...life, pastimes: { ...life.pastimes, past: { ...life.pastimes.past!, s: { ...(life.pastimes.past!.s as Past), told: last } } } };
    life = game.step(life, { do: 'deed', p: 'past', key: 'go' });
    assert(next in life.pastimes, `${last} was not left for ${next}`);
  }
  const written = { name: 'x', when: { p: 'foretold', key: 'ill' }, ifs: [], dos: [{ p: 'ember', key: 'shield', args: {} }] };
  if (rules.includes('foretold')) life = game.step({ ...life, ennui: 100, wonder: 1000, firsts: { ...life.firsts, 'signal:foretold.ill': 0 } }, { do: 'write', habit: written });
  assert(life.habits.length > 2, 'there are too few habits for a later life');
  const ms = took(`thirty days under ${rules.join(' and ')}`, Number(limit), () => game.step(life, { do: 'pass', to: life.now + 30 * 86_400 }));
  console.log(`${pair} ${ms}`);
}
