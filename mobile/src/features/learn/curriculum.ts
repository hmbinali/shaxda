import type { PointId } from "@shaxda/game-engine";
import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import {
  formsJare,
  replyWith,
  type Beat,
  type PlayAction,
} from "./lessonEngine";
import { positions } from "./positions";

const copy = learnOnboarding.beats;

const place = (point: PointId, player: "A" | "B" = "B"): PlayAction => ({
  type: "place",
  player,
  point,
});
const move = (from: PointId, to: PointId, player: "A" | "B" = "B") =>
  ({ type: "move", player, from, to }) satisfies PlayAction;
const is =
  (expected: PlayAction) =>
  (action: PlayAction): boolean =>
    JSON.stringify(action) === JSON.stringify(expected);

/**
 * The six lessons that come before the first game, in the order a player
 * meets each idea in a real game. See docs/mobile/learn-onboarding.md.
 */
export const coreBeats = [
  {
    id: "dhig",
    title: copy.dhig.title,
    initial: positions.empty,
    steps: [
      {
        kind: "do",
        text: copy.dhig.first,
        nudge: copy.dhig.nudge,
        mark: "always",
        // Any empty point is accepted, but 24 rings at once hide the board.
        // The four corners of the outer square are enough to show the way.
        suggest: ["O1", "O3", "O5", "O7"],
      },
      replyWith(place("M6"), place("I4"), place("M2")),
      {
        kind: "do",
        text: copy.dhig.second,
        nudge: copy.dhig.nudge,
        mark: "never",
      },
      replyWith(place("I4"), place("M2"), place("O8")),
    ],
    done: copy.dhig.done,
  },
  {
    id: "jare",
    title: copy.jare.title,
    initial: positions.twoInLine,
    steps: [
      {
        kind: "do",
        text: copy.jare.complete,
        nudge: copy.jare.completeNudge,
        accepts: is(place("O3", "A")),
        mark: "always",
      },
      replyWith(place("M5")),
      {
        kind: "do",
        text: copy.jare.block,
        nudge: copy.jare.blockNudge,
        accepts: is(place("M7", "A")),
        mark: "always",
      },
    ],
    done: copy.jare.done,
  },
  {
    id: "buuxa",
    title: copy.buuxa.title,
    initial: positions.nearlyFull,
    steps: [
      {
        kind: "do",
        text: copy.buuxa.last,
        nudge: copy.buuxa.lastNudge,
        mark: "always",
      },
      replyWith(),
      {
        kind: "do",
        text: copy.buuxa.remove,
        nudge: copy.buuxa.removeNudge,
        mark: "never",
      },
      // The opponent breaks the learner's jare, as a real opponent would.
      replyWith({ type: "removeInitial", player: "B", point: "O2" }),
    ],
    done: copy.buuxa.done,
  },
  {
    id: "dhaqaaq",
    title: copy.dhaqaaq.title,
    initial: positions.openBoard,
    steps: [
      {
        kind: "do",
        text: copy.dhaqaaq.first,
        nudge: copy.dhaqaaq.firstNudge,
        // M6 touches four lines, so the board shows every direction at once.
        accepts: (action) => action.type === "move" && action.from === "M6",
        mark: "always",
      },
      replyWith(move("O3", "O4")),
      {
        kind: "do",
        text: copy.dhaqaaq.second,
        nudge: copy.dhaqaaq.secondNudge,
        mark: "never",
      },
    ],
    done: copy.dhaqaaq.done,
  },
  {
    id: "qabasho",
    title: copy.qabasho.title,
    initial: positions.oneMoveFromJare,
    steps: [
      {
        kind: "do",
        text: copy.qabasho.find,
        nudge: copy.qabasho.findNudge,
        accepts: (action, state) => formsJare(state, action),
        mark: "afterMiss",
      },
      {
        kind: "do",
        text: copy.qabasho.capture,
        nudge: copy.qabasho.captureNudge,
        mark: "never",
      },
    ],
    done: copy.qabasho.done,
  },
  {
    id: "guul",
    title: copy.guul.title,
    initial: positions.standingJare,
    steps: [
      {
        kind: "do",
        text: copy.guul.open,
        nudge: copy.guul.openNudge,
        accepts: is(move("O2", "M2", "A")),
        mark: "always",
      },
      replyWith(move("I7", "I8")),
      {
        kind: "do",
        text: copy.guul.close,
        nudge: copy.guul.closeNudge,
        accepts: (action, state) => formsJare(state, action),
        mark: "always",
      },
      {
        kind: "do",
        text: copy.guul.capture,
        nudge: copy.guul.captureNudge,
        mark: "never",
      },
    ],
    done: copy.guul.done,
  },
] as const satisfies readonly Beat[];

/** Rare rules. Listed on /learn; never part of the guided run. */
export const extraBeats = [
  {
    id: "irmaan",
    title: copy.irmaan.title,
    initial: positions.irmaan,
    jareContext: "irmaan",
    steps: [
      replyWith(move("I8", "I7")),
      {
        kind: "do",
        text: copy.irmaan.close,
        nudge: copy.irmaan.closeNudge,
        accepts: (action, state) => formsJare(state, action),
        mark: "always",
      },
      {
        kind: "do",
        text: copy.irmaan.capture,
        nudge: copy.irmaan.captureNudge,
        mark: "never",
      },
    ],
    done: copy.irmaan.done,
  },
  {
    id: "xannibaad",
    title: copy.xannibaad.title,
    initial: positions.blocked,
    steps: [
      {
        kind: "do",
        text: copy.xannibaad.makeSpace,
        nudge: copy.xannibaad.makeSpaceNudge,
        mark: "never",
      },
      replyWith(),
    ],
    done: copy.xannibaad.done,
  },
] as const satisfies readonly Beat[];

/** The guided run ends in the first game, which has no script. */
export const FIRST_GAME_ID = "ciyaar";

export const guideIds = [
  ...coreBeats.map(({ id }) => id),
  FIRST_GAME_ID,
] as const;
export type GuideId = (typeof guideIds)[number];

export const lessonTitles: Record<string, string> = {
  ...Object.fromEntries(
    [...coreBeats, ...extraBeats].map(({ id, title }) => [id, title]),
  ),
  [FIRST_GAME_ID]: copy.ciyaar.title,
};

export function findBeat(id: string): Beat | undefined {
  return [...coreBeats, ...extraBeats].find((beat) => beat.id === id);
}
