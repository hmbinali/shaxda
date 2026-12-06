// Plays the AI levels and reference bots against each other and prints the
// results. Run it after any change to the search or the scoring formula:
//
//   pnpm --filter @shaxda/ai arena                 standard ladder, 40 games each
//   pnpm --filter @shaxda/ai arena --games 100
//   pnpm --filter @shaxda/ai arena --pair adag,look:4 --games 20
//
// Bot names: random, greedy, look:<depth>, fudud, adag, adag:<positions>.
import { parseArgs } from "node:util";
import {
  greedyBot,
  levelBot,
  lookAheadBot,
  playMatch,
  randomBot,
} from "../src/arena.ts";

const { values } = parseArgs({
  options: {
    games: { type: "string", default: "40" },
    seed: { type: "string", default: "1" },
    pair: { type: "string", multiple: true },
  },
});

function bot(name) {
  const [kind, amount] = name.split(":");

  switch (kind) {
    case "random":
      return randomBot;
    case "greedy":
      return greedyBot;
    case "look":
      return lookAheadBot(Number(amount ?? 2));
    case "fudud":
      return levelBot("fudud");
    case "adag":
      return levelBot(
        "adag",
        amount === undefined ? undefined : Number(amount),
      );
    default:
      throw new Error(`unknown bot "${name}"`);
  }
}

const ladder = [
  "fudud,random",
  "fudud,greedy",
  "fudud,look:2",
  "adag,fudud",
  "adag,look:2",
  "adag,look:4",
];
const games = Number(values.games);
const seed = Number(values.seed);

console.log(`${games} games per pairing, seed ${seed}\n`);

for (const pairing of values.pair ?? ladder) {
  const [first, second] = pairing.split(",");
  const started = Date.now();
  const result = playMatch(bot(first), bot(second), {
    games,
    seed,
    openingRandomPlies: 2,
  });
  const seconds = ((Date.now() - started) / 1000).toFixed(0);

  console.log(
    `${first.padEnd(12)} vs ${second.padEnd(8)} ` +
      `${String(result.wins).padStart(3)} wins ` +
      `${String(result.draws).padStart(3)} draws ` +
      `${String(result.losses).padStart(3)} losses   ` +
      `score ${(result.score * 100).toFixed(0).padStart(3)}%   ` +
      `${result.averagePlies.toFixed(0)} actions/game   ${seconds}s`,
  );
}
